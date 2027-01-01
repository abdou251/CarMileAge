// Exécute schema.sql dans un vrai PostgreSQL (PGlite) et vérifie les accès
// avec les mêmes rôles que Supabase (anon / authenticated).
import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { beforeEach, describe, expect, it } from "vitest";

const lire = f => readFileSync(new URL(f, import.meta.url), "utf8");
const SCHEMA = lire("../schema.sql");
// uuid-ossp n'est pas fourni par défaut dans PGlite : équivalent natif
const ANCIEN = lire("./fixtures/ancien-schema.sql")
  .replace(/create extension.*;/, "").replaceAll("uuid_generate_v4()", "gen_random_uuid()");

const [ALI, BEA, EVE] = ["a", "b", "e"].map(c => `${c.repeat(8)}-0000-4000-8000-000000000000`);
let db;

// Exécute une requête en tant qu'utilisateur connecté (ou anon si null)
async function en(user, sql, params = []) {
  await db.exec(`select set_config('app.uid', '${user ?? ""}', false); set role ${user ? "authenticated" : "anon"};`);
  try { return await db.query(sql, params); } finally { await db.exec("reset role"); }
}
const lignes = async (...a) => (await en(...a)).rows;
const inscrire = id => db.query("insert into auth.users values ($1, $2, '{}')", [id, id[0] + "@test.fr"]);
const code = async user => (await lignes(user, "select code from familles"))[0].code;

beforeEach(async () => {
  db = new PGlite();
  // Reproduit l'environnement Supabase, y compris ses droits par défaut larges
  await db.exec(`
    create role anon; create role authenticated;
    create schema auth;
    create table auth.users (id uuid primary key, email text, raw_user_meta_data jsonb);
    create function auth.uid() returns uuid language sql stable
      as $$ select nullif(current_setting('app.uid', true), '')::uuid $$;
    grant usage on schema auth, public to anon, authenticated;
    alter default privileges in schema public grant all on tables to anon, authenticated;
    alter default privileges in schema public grant execute on functions to anon, authenticated;
    create publication supabase_realtime;`);
});

describe("base neuve", () => {
  beforeEach(async () => {
    await db.exec(SCHEMA);
    for (const u of [ALI, BEA, EVE]) await inscrire(u);
    await en(ALI, "select creer_famille(100000)");
  });

  const TABLES = ["profiles", "familles", "membres_famille", "config_voiture", "pieces", "remplacements", "journal_km"];

  it("crée la famille avec ses pièces et le km saisi", async () => {
    expect(await lignes(ALI, "select km_actuel from config_voiture")).toEqual([{ km_actuel: 100000 }]);
    expect(await lignes(ALI, "select * from pieces")).toHaveLength(12);
    expect(await code(ALI)).toMatch(/^[0-9A-F]{12}$/);
  });

  it("refuse tout accès aux visiteurs non connectés", async () => {
    for (const t of TABLES) await expect(en(null, `select * from ${t}`)).rejects.toThrow(/permission denied/);
    await expect(en(null, "select creer_famille(1)")).rejects.toThrow(/permission denied/);
    await expect(en(null, "select rejoindre_famille('X')")).rejects.toThrow(/permission denied/);
  });

  it("isole les familles entre elles", async () => {
    const [{ id }] = await lignes(ALI, "select id from familles");
    await en(EVE, "select creer_famille(5)");
    expect(await lignes(EVE, "select * from config_voiture where famille_id = $1", [id])).toEqual([]);
    expect((await en(EVE, "update config_voiture set km_actuel = 1 where famille_id = $1", [id])).affectedRows).toBe(0);
    expect((await en(EVE, "delete from pieces where famille_id = $1", [id])).affectedRows).toBe(0);
    expect(await lignes(EVE, "select id from profiles")).toEqual([{ id: EVE }]);
    await expect(en(EVE, "insert into pieces (famille_id, nom) values ($1, 'x')", [id])).rejects.toThrow(/row-level security/);
    await expect(en(EVE, "update pieces set famille_id = $1", [id])).rejects.toThrow(/row-level security/);
    await expect(en(EVE, "update membres_famille set famille_id = $1", [id])).rejects.toThrow(/permission denied/);
    await expect(en(EVE, "insert into membres_famille values ($1, $2)", [EVE, id])).rejects.toThrow(/permission denied/);
  });

  it("rejoint avec le bon code seulement, puis peut quitter", async () => {
    const c = await code(ALI);
    await expect(en(BEA, "select rejoindre_famille('BENALI2024')")).rejects.toThrow("CODE_INCONNU");
    await en(BEA, "select rejoindre_famille($1)", [` ${c.toLowerCase().slice(0, 6)}-${c.slice(6)} `]);
    expect(await lignes(BEA, "select id from profiles")).toHaveLength(2);
    await expect(en(BEA, "select creer_famille(1)")).rejects.toThrow("DEJA_MEMBRE");
    await en(BEA, "select quitter_famille()");
    expect(await lignes(BEA, "select * from pieces")).toEqual([]);
    expect(await lignes(ALI, "select * from pieces")).toHaveLength(12);
  });

  it("enregistre km et journal ensemble, et n'accepte une baisse qu'en correction", async () => {
    const km = (v, corr = false) => en(ALI, "select * from enregistrer_km($1, '2026-01-01', 'Ali', '', $2)", [v, corr]);
    await km(1010000);
    await expect(km(101000)).rejects.toThrow("KM_INVALIDE");
    await db.exec("update pieces set alerte_envoyee = 'urgent'");
    await km(101000, true);
    expect(await lignes(ALI, "select km, km_ancien from journal_km order by km")).toEqual([
      { km: 101000, km_ancien: 1010000 }, { km: 1010000, km_ancien: 100000 },
    ]);
    expect(await lignes(ALI, "select 1 from pieces where alerte_envoyee is not null")).toEqual([]);
    // Journal invalide (membre null) → le km ne doit pas changer
    await expect(en(ALI, "select enregistrer_km(200000, '2026-01-01', null)")).rejects.toThrow();
    expect(await lignes(ALI, "select km_actuel from config_voiture")).toEqual([{ km_actuel: 101000 }]);
  });

  it("enregistre un remplacement et réarme l'alerte, sauf saisie plus ancienne", async () => {
    const [{ id }] = await lignes(ALI, "select id from pieces limit 1");
    const remp = (user, date) => en(user, "select enregistrer_remplacement($1, 1000, $2, 'Ali')", [id, date]);
    const alerte = async () => (await lignes(ALI, "select alerte_envoyee a from pieces where id = $1", [id]))[0].a;
    await db.exec("update pieces set alerte_envoyee = 'urgent'");
    await remp(ALI, "2026-05-01");
    expect(await alerte()).toBe(null);
    await db.exec("update pieces set alerte_envoyee = 'bientot'");
    await remp(ALI, "2020-01-01");
    expect(await alerte()).toBe("bientot");
    expect(await lignes(ALI, "select * from journal_km where type = 'remplacement'")).toHaveLength(2);
    await en(EVE, "select creer_famille(5)");
    await expect(remp(EVE, "2026-06-01")).rejects.toThrow("PIECE_INTROUVABLE");
  });

  it("active le temps réel", async () => {
    const { rows } = await db.query("select tablename from pg_publication_tables order by 1");
    expect(rows.map(r => r.tablename)).toEqual(["config_voiture", "journal_km", "pieces", "remplacements"]);
  });

  it("peut être relancé sans perdre de données ni réintégrer un membre parti", async () => {
    await en(ALI, "select enregistrer_km(100001, '2026-01-01', 'Ali')");
    await en(BEA, "select rejoindre_famille($1)", [await code(ALI)]);
    await en(BEA, "select enregistrer_km(100002, '2026-01-01', 'Bea')");
    await en(BEA, "select quitter_famille()");
    const avant = await code(ALI);
    await db.exec(SCHEMA);
    expect(await code(ALI)).toBe(avant);
    expect(await lignes(ALI, "select * from journal_km")).toHaveLength(2);
    expect(await lignes(BEA, "select * from familles")).toEqual([]);
  });
});

describe("mise à jour d'une base existante", () => {
  it("conserve les données, ferme l'accès et change le code", async () => {
    await db.exec(ANCIEN);
    for (const u of [ALI, BEA, EVE]) await inscrire(u);
    await db.exec(`
      insert into config_voiture (famille_id, km_actuel, updated_by, updated_at) values
        ('BENALI2024', 120000, '${ALI}', '2026-01-01'), ('BENALI2024', 315000, '${ALI}', '2026-02-01');
      insert into pieces (famille_id, nom, created_by) values ('BENALI2024', 'Huile', '${ALI}');
      insert into journal_km (famille_id, type, km, date_entree, membre_id, membre_nom) values
        ('BENALI2024', 'km', 120000, '2026-01-01', '${BEA}', 'Maman'),
        ('SANSCONFIG', 'km', 777, '2026-01-01', null, 'Papa');`);
    expect(await lignes(null, "select * from config_voiture")).toHaveLength(2); // l'ancienne faille

    await db.exec(SCHEMA);

    await expect(en(null, "select * from config_voiture")).rejects.toThrow(/permission denied/);
    expect(await lignes(ALI, "select km_actuel from config_voiture")).toEqual([{ km_actuel: 120000 }]);
    expect(await lignes(BEA, "select nom from pieces")).toEqual([{ nom: "Huile" }]);
    expect(await lignes(EVE, "select * from pieces")).toEqual([]);
    await expect(en(EVE, "select rejoindre_famille('BENALI2024')")).rejects.toThrow("CODE_INCONNU");
    await en(EVE, "select rejoindre_famille($1)", [await code(ALI)]);
    expect(await lignes(EVE, "select nom from pieces")).toHaveLength(1);
    expect((await db.query("select km_actuel from config_voiture where famille_id = 'SANSCONFIG'")).rows).toEqual([{ km_actuel: 777 }]);
  });
});
