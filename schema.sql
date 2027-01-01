-- ============================================================
-- schema.sql — CarMileAge
-- À exécuter dans l'éditeur SQL de Supabase
-- (Dashboard → SQL Editor → New Query → Coller → Run)
--
-- Ce fichier sert à la fois :
--   - à créer la base d'un nouveau projet ;
--   - à mettre à jour une base existante SANS perdre de données.
-- Il peut être relancé sans risque : il ne supprime aucune table,
-- et tout s'exécute dans une seule transaction.
--
-- Tables :
--   profiles        → nom et couleur de chaque utilisateur
--   familles        → une famille + son code d'invitation secret
--   membres_famille → qui appartient à quelle famille
--   config_voiture  → kilométrage actuel + config email
--   pieces          → pièces suivies
--   remplacements   → historique des remplacements
--   journal_km      → historique d'activité
--
-- Sécurité : les règles RLS comparent famille_id à la famille de
-- l'utilisateur connecté. L'appartenance ne peut être modifiée que
-- par les fonctions creer_famille / rejoindre_famille / quitter_famille.
-- ============================================================

begin;

-- ─────────────────────────────────────────────────────────────
-- 1. TABLES
-- ─────────────────────────────────────────────────────────────
create table if not exists public.profiles (
  id          uuid primary key references auth.users(id) on delete cascade,
  nom         text not null,
  couleur     text not null default '#E8A838',
  created_at  timestamptz default now()
);

create table if not exists public.familles (
  id          text primary key default gen_random_uuid()::text,
  -- 12 premiers caractères d'un UUID v4 = 48 bits aléatoires
  code        text not null unique
              default upper(left(replace(gen_random_uuid()::text, '-', ''), 12)),
  created_at  timestamptz default now()
);

-- user_id en clé primaire : un utilisateur n'a qu'une famille à la fois
create table if not exists public.membres_famille (
  user_id     uuid primary key references public.profiles(id) on delete cascade,
  famille_id  text not null references public.familles(id) on delete cascade,
  created_at  timestamptz default now()
);

create table if not exists public.config_voiture (
  id              uuid primary key default gen_random_uuid(),
  famille_id      text not null,
  km_actuel       integer not null default 0,
  email_service   text default '',
  email_template  text default '',
  email_pubkey    text default '',
  email_to        text default '',
  notif_urgent    boolean default true,
  notif_bientot   boolean default true,
  updated_at      timestamptz default now(),
  updated_by      uuid references auth.users(id)
);

create table if not exists public.pieces (
  id              uuid primary key default gen_random_uuid(),
  famille_id      text not null,
  nom             text not null,
  icone           text not null default '🔧',
  intervalle_km   integer not null default 0,
  intervalle_mois integer not null default 0,
  ordre           integer default 0,
  created_at      timestamptz default now(),
  created_by      uuid references auth.users(id)
);

-- Dernier niveau d'alerte déjà envoyé par email (null = aucun).
-- Partagé par toute la famille pour ne pas renvoyer les mêmes emails.
alter table public.pieces add column if not exists alerte_envoyee text
  check (alerte_envoyee in ('bientot', 'urgent'));

create table if not exists public.remplacements (
  id          uuid primary key default gen_random_uuid(),
  piece_id    uuid not null references public.pieces(id) on delete cascade,
  famille_id  text not null,
  date_remp   date not null,
  km_remp     integer not null,
  membre_id   uuid references auth.users(id),
  membre_nom  text not null,   -- dénormalisé pour affichage sans jointure
  note        text default '',
  created_at  timestamptz default now()
);

create table if not exists public.journal_km (
  id          uuid primary key default gen_random_uuid(),
  famille_id  text not null,
  type        text not null check (type in ('km', 'remplacement')),
  km          integer not null,
  km_ancien   integer,            -- uniquement pour type = 'km'
  date_entree date not null,
  membre_id   uuid references auth.users(id),
  membre_nom  text not null,
  piece_id    uuid references public.pieces(id) on delete set null,
  piece_nom   text default '',
  piece_icone text default '',
  note        text default '',
  created_at  timestamptz default now()
);


-- ─────────────────────────────────────────────────────────────
-- 2. REPRISE DES DONNÉES EXISTANTES (sans effet sur une base neuve)
-- ─────────────────────────────────────────────────────────────

-- Profils manquants (utilisateurs inscrits sans trigger)
insert into public.profiles (id, nom, couleur)
select u.id,
       coalesce(u.raw_user_meta_data->>'nom', split_part(u.email, '@', 1), 'Membre'),
       coalesce(u.raw_user_meta_data->>'couleur', '#E8A838')
from auth.users u
on conflict (id) do nothing;

-- Anciennes familles : l'ancien code reste l'identifiant interne, mais un
-- NOUVEAU code d'invitation aléatoire est généré (l'ancien était devinable).
-- Sont membres les utilisateurs ayant déjà enregistré quelque chose dans la
-- famille ; les autres devront saisir le nouveau code.
-- Les membres ne sont repris que pour les familles créées ici, pour qu'une
-- seconde exécution ne réintègre pas quelqu'un qui a quitté sa famille.
with nouvelles as (
  insert into public.familles (id)
  select famille_id from public.config_voiture
  union select famille_id from public.pieces
  union select famille_id from public.remplacements
  union select famille_id from public.journal_km
  on conflict (id) do nothing
  returning id
), activite as (
  select updated_by as user_id, famille_id from public.config_voiture
  union all select created_by, famille_id from public.pieces
  union all select membre_id,  famille_id from public.remplacements
  union all select membre_id,  famille_id from public.journal_km
)
insert into public.membres_famille (user_id, famille_id)
select distinct on (a.user_id) a.user_id, a.famille_id
from activite a
join nouvelles n on n.id = a.famille_id
where a.user_id is not null
group by a.user_id, a.famille_id
order by a.user_id, count(*) desc, a.famille_id
on conflict (user_id) do nothing;

-- Configs en double : on garde la plus anciennement modifiée, car les
-- doublons étaient insérés après coup avec les valeurs par défaut.
delete from public.config_voiture c
using (
  select id, row_number() over (
    partition by famille_id order by updated_at nulls last, id
  ) as rang
  from public.config_voiture
) d
where c.id = d.id and d.rang > 1;

alter table public.config_voiture alter column km_actuel set default 0;

-- Familles sans config : sans cette ligne, le km ne pourrait pas être enregistré
insert into public.config_voiture (famille_id, km_actuel)
select f.id, coalesce((select max(j.km) from public.journal_km j where j.famille_id = f.id), 0)
from public.familles f
where not exists (select 1 from public.config_voiture c where c.famille_id = f.id);


-- ─────────────────────────────────────────────────────────────
-- 3. CONTRAINTES ET INDEX
-- ─────────────────────────────────────────────────────────────
do $$
declare t text;
begin
  foreach t in array array['config_voiture', 'pieces', 'remplacements', 'journal_km'] loop
    if not exists (select 1 from pg_constraint where conname = t || '_famille_fk') then
      execute format(
        'alter table public.%I add constraint %I foreign key (famille_id)
           references public.familles(id) on delete cascade', t, t || '_famille_fk');
    end if;
  end loop;
end $$;

create unique index if not exists uniq_config_famille  on public.config_voiture(famille_id);
create index if not exists idx_membres_famille         on public.membres_famille(famille_id);
create index if not exists idx_pieces_famille          on public.pieces(famille_id);
create index if not exists idx_remplacements_piece     on public.remplacements(piece_id);
create index if not exists idx_remplacements_famille   on public.remplacements(famille_id);
create index if not exists idx_journal_famille         on public.journal_km(famille_id);
create index if not exists idx_journal_created         on public.journal_km(created_at desc);
drop index if exists public.idx_config_famille;        -- remplacé par l'index unique


-- ─────────────────────────────────────────────────────────────
-- 4. PROFIL CRÉÉ AUTOMATIQUEMENT À L'INSCRIPTION
-- ─────────────────────────────────────────────────────────────
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, nom, couleur)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'nom', split_part(new.email, '@', 1), 'Membre'),
    coalesce(new.raw_user_meta_data->>'couleur', '#E8A838')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();


-- ─────────────────────────────────────────────────────────────
-- 5. FONCTIONS
-- ─────────────────────────────────────────────────────────────

-- Famille de l'utilisateur connecté (null si aucune).
-- security definer : évite la récursion des règles RLS sur membres_famille.
create or replace function public.ma_famille_id()
returns text language sql stable security definer set search_path = '' as $$
  select famille_id from public.membres_famille where user_id = auth.uid();
$$;

-- Crée une famille avec sa config et les pièces par défaut
create or replace function public.creer_famille(p_km integer)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_user    uuid := auth.uid();
  v_famille text;
begin
  if v_user is null then raise exception 'NON_CONNECTE'; end if;
  if p_km is null or p_km < 0 then raise exception 'KM_INVALIDE'; end if;
  if public.ma_famille_id() is not null then raise exception 'DEJA_MEMBRE'; end if;

  insert into public.familles default values returning id into v_famille;
  insert into public.membres_famille (user_id, famille_id) values (v_user, v_famille);
  insert into public.config_voiture (famille_id, km_actuel, updated_by)
  values (v_famille, p_km, v_user);

  insert into public.pieces
    (famille_id, created_by, nom, icone, intervalle_km, intervalle_mois, ordre)
  select v_famille, v_user, p.*
  from (values
    ('Huile moteur',            '🛢️',  5000,  6,  1),
    ('Filtre à air',            '💨', 15000, 12,  2),
    ('Filtre habitacle',        '🌬️', 15000, 12,  3),
    ('Bougies d''allumage',     '⚡', 30000, 24,  4),
    ('Courroie distribution',   '⚙️', 60000, 48,  5),
    ('Plaquettes avant',        '🔴', 40000, 36,  6),
    ('Plaquettes arrière',      '🔴', 50000, 48,  7),
    ('Pneus',                   '🔵', 40000, 48,  8),
    ('Liquide de frein',        '🧪',     0, 24,  9),
    ('Liquide refroidissement', '❄️',     0, 24, 10),
    ('Batterie',                '🔋',     0, 48, 11),
    ('Amortisseurs',            '🔩', 80000, 60, 12)
  ) as p(nom, icone, km, mois, ordre);
end;
$$;

-- Rejoint une famille existante grâce à son code d'invitation
create or replace function public.rejoindre_famille(p_code text)
returns void language plpgsql security definer set search_path = '' as $$
declare v_famille text;
begin
  if auth.uid() is null then raise exception 'NON_CONNECTE'; end if;
  if public.ma_famille_id() is not null then raise exception 'DEJA_MEMBRE'; end if;

  select id into v_famille from public.familles
  where code = upper(regexp_replace(p_code, '[^0-9A-Za-z]', '', 'g'));
  if v_famille is null then raise exception 'CODE_INCONNU'; end if;

  insert into public.membres_famille (user_id, famille_id) values (auth.uid(), v_famille);
end;
$$;

-- Quitte la famille. Les données restent : on peut revenir avec le code.
create or replace function public.quitter_famille()
returns void language sql security definer set search_path = '' as $$
  delete from public.membres_famille where user_id = auth.uid();
$$;

-- Enregistre le kilométrage ET l'entrée du journal (tout ou rien).
-- p_correction autorise une valeur inférieure, pour réparer une faute de frappe.
-- security invoker : les règles RLS s'appliquent normalement.
create or replace function public.enregistrer_km(
  p_km integer, p_date date, p_membre text, p_note text default '',
  p_correction boolean default false
)
returns public.journal_km language plpgsql security invoker set search_path = '' as $$
declare
  v_famille text := public.ma_famille_id();
  v_ancien  integer;
  v_entree  public.journal_km;
begin
  select km_actuel into v_ancien from public.config_voiture
  where famille_id = v_famille for update;
  if not found then raise exception 'FAMILLE_INTROUVABLE'; end if;
  if p_km is null or p_km < 0 or p_km = v_ancien
     or (p_km < v_ancien and not coalesce(p_correction, false)) then
    raise exception 'KM_INVALIDE';
  end if;

  update public.config_voiture
  set km_actuel = p_km, updated_at = now(), updated_by = auth.uid()
  where famille_id = v_famille;

  -- Les alertes déjà envoyées reposaient sur le kilométrage erroné
  if p_km < v_ancien then
    update public.pieces set alerte_envoyee = null
    where famille_id = v_famille and alerte_envoyee is not null;
  end if;

  insert into public.journal_km
    (famille_id, type, km, km_ancien, date_entree, membre_id, membre_nom, note)
  values
    (v_famille, 'km', p_km, v_ancien, p_date, auth.uid(), p_membre, coalesce(p_note, ''))
  returning * into v_entree;
  return v_entree;
end;
$$;

-- Enregistre un remplacement ET l'entrée du journal (tout ou rien)
create or replace function public.enregistrer_remplacement(
  p_piece uuid, p_km integer, p_date date, p_membre text, p_note text default ''
)
returns public.journal_km language plpgsql security invoker set search_path = '' as $$
declare
  v_famille text := public.ma_famille_id();
  v_piece   public.pieces;
  v_entree  public.journal_km;
begin
  select * into v_piece from public.pieces where id = p_piece and famille_id = v_famille;
  if not found then raise exception 'PIECE_INTROUVABLE'; end if;
  if p_km is null or p_km < 0 then raise exception 'KM_INVALIDE'; end if;

  -- Une saisie a posteriori plus ancienne ne change pas l'état de la pièce
  if not exists (
    select 1 from public.remplacements where piece_id = p_piece and date_remp > p_date
  ) then
    update public.pieces set alerte_envoyee = null where id = p_piece;
  end if;

  insert into public.remplacements
    (piece_id, famille_id, date_remp, km_remp, membre_id, membre_nom, note)
  values
    (p_piece, v_famille, p_date, p_km, auth.uid(), p_membre, coalesce(p_note, ''));

  insert into public.journal_km
    (famille_id, type, km, date_entree, membre_id, membre_nom,
     piece_id, piece_nom, piece_icone, note)
  values
    (v_famille, 'remplacement', p_km, p_date, auth.uid(), p_membre,
     p_piece, v_piece.nom, v_piece.icone, coalesce(p_note, ''))
  returning * into v_entree;
  return v_entree;
end;
$$;


-- ─────────────────────────────────────────────────────────────
-- 6. RÈGLES D'ACCÈS (RLS)
-- ─────────────────────────────────────────────────────────────

-- Supprime toutes les anciennes règles de ces tables : une seule règle
-- "using (true)" oubliée suffirait à rouvrir l'accès à tout le monde.
do $$
declare r record;
begin
  for r in
    select tablename, policyname from pg_policies
    where schemaname = 'public' and tablename in
      ('profiles', 'familles', 'membres_famille', 'config_voiture',
       'pieces', 'remplacements', 'journal_km')
  loop
    execute format('drop policy %I on public.%I', r.policyname, r.tablename);
  end loop;
end $$;

alter table public.profiles        enable row level security;
alter table public.familles        enable row level security;
alter table public.membres_famille enable row level security;
alter table public.config_voiture  enable row level security;
alter table public.pieces          enable row level security;
alter table public.remplacements   enable row level security;
alter table public.journal_km      enable row level security;

create policy "Voir son profil et ceux de sa famille"
  on public.profiles for select to authenticated
  using (
    id = (select auth.uid())
    or id in (select user_id from public.membres_famille
              where famille_id = (select public.ma_famille_id()))
  );

create policy "Modifier son propre profil"
  on public.profiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

-- Lecture seule : l'écriture passe par les fonctions ci-dessus
create policy "Voir sa famille"
  on public.familles for select to authenticated
  using (id = (select public.ma_famille_id()));

create policy "Voir les membres de sa famille"
  on public.membres_famille for select to authenticated
  using (famille_id = (select public.ma_famille_id()));

create policy "Gérer la config de sa famille"
  on public.config_voiture for all to authenticated
  using (famille_id = (select public.ma_famille_id()))
  with check (famille_id = (select public.ma_famille_id()));

create policy "Gérer les pièces de sa famille"
  on public.pieces for all to authenticated
  using (famille_id = (select public.ma_famille_id()))
  with check (famille_id = (select public.ma_famille_id()));

create policy "Gérer les remplacements de sa famille"
  on public.remplacements for all to authenticated
  using (famille_id = (select public.ma_famille_id()))
  with check (famille_id = (select public.ma_famille_id()));

create policy "Gérer le journal de sa famille"
  on public.journal_km for all to authenticated
  using (famille_id = (select public.ma_famille_id()))
  with check (famille_id = (select public.ma_famille_id()));

-- Droits : rien pour les visiteurs non connectés (anon)
revoke all on public.profiles, public.familles, public.membres_famille,
  public.config_voiture, public.pieces, public.remplacements, public.journal_km
  from anon, authenticated;
grant select, update on public.profiles to authenticated;
grant select on public.familles, public.membres_famille to authenticated;
grant select, update on public.config_voiture to authenticated;
grant select, insert, update, delete
  on public.pieces, public.remplacements, public.journal_km to authenticated;

revoke execute on function
  public.handle_new_user(), public.ma_famille_id(), public.creer_famille(integer),
  public.rejoindre_famille(text), public.quitter_famille(),
  public.enregistrer_km(integer, date, text, text, boolean),
  public.enregistrer_remplacement(uuid, integer, date, text, text)
  from public, anon, authenticated;
grant execute on function
  public.ma_famille_id(), public.creer_famille(integer),
  public.rejoindre_famille(text), public.quitter_famille(),
  public.enregistrer_km(integer, date, text, text, boolean),
  public.enregistrer_remplacement(uuid, integer, date, text, text)
  to authenticated;


-- ─────────────────────────────────────────────────────────────
-- 7. TEMPS RÉEL
-- Sans cette publication, aucun changement n'est diffusé à l'app.
-- ─────────────────────────────────────────────────────────────
do $$
declare t text;
begin
  if not exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    create publication supabase_realtime;
  end if;
  foreach t in array array['config_voiture', 'pieces', 'remplacements', 'journal_km'] loop
    if not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = t
    ) then
      execute format('alter publication supabase_realtime add table public.%I', t);
    end if;
  end loop;
end $$;

commit;
