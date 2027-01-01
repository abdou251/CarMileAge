// ============================================================
// components/VueTableau.jsx
// Vue principale "Tableau de bord".
// Affiche :
//   - Un panneau « instrument » avec le kilométrage actuel,
//     la date du dernier relevé et 3 stats rapides
//   - Les pièces qui nécessitent une attention (urgent + bientôt)
//   - Les 5 dernières activités du journal
//
// Props :
//   kmActuel     → number
//   pieces       → array de pièces
//   rempl        → objet { pieceId: { date, km, membre, note } }
//   journal      → array d'entrées du journal
//   nbUrgent     → number
//   nbBientot    → number
//   nbInconnu    → number : pièces sans remplacement enregistré
//   couleurs     → { nom du membre: couleur }
//   onRemplacer  → function(piece) : ouvre la modale de remplacement
//   calculerStatut → function(piece) : retourne le statut
// ============================================================

import { fmtDate } from "../utils";
import PieceCard from "./PieceCard";
import Icon from "./Icon";

const TICKS = Array.from({ length: 40 });

export default function VueTableau({
  kmActuel, pieces, rempl, journal,
  nbUrgent, nbBientot, nbInconnu, couleurs, onRemplacer, calculerStatut,
}) {
  // Filtre les pièces qui nécessitent une attention
  const piecesAlerte = pieces.filter(p => {
    const s = calculerStatut(p).statut;
    return s === "urgent" || s === "bientot";
  });

  const dernierKm = journal.find(e => e.type === "km");
  const activites = journal.slice(0, 5);

  return (
    <div className="px-4 pb-2 pt-4 sm:px-5">

      {/* ── Panneau instrument : kilométrage ─────────────────────────── */}
      <section className="relative overflow-hidden rounded-[24px] border border-white/[0.08] bg-panel p-5 shadow-card">
        <div
          className="pointer-events-none absolute inset-0"
          style={{ background: "radial-gradient(120% 90% at 100% 0%, rgb(var(--c-amber) / 0.17), transparent 55%)" }}
        />
        <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-amber/60 to-transparent" />

        {/* En-tête du panneau */}
        <div className="relative flex items-center justify-between gap-3">
          <div className="flex shrink-0 items-center gap-2">
            <span className="h-1.5 w-1.5 rounded-full bg-amber shadow-[0_0_10px_rgb(var(--c-amber)/0.9)]" />
            <span className="eyebrow whitespace-nowrap text-amber/90">Kilométrage actuel</span>
          </div>
          {dernierKm ? (
            <span
              className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-white/[0.08] bg-black/20 px-2.5 py-1 font-mono text-[10px] leading-none text-muted whitespace-nowrap"
              title={`Dernier relevé le ${fmtDate(dernierKm.date)}`}
            >
              <Icon name="clock" className="h-3 w-3 text-faint" />
              {fmtDate(dernierKm.date)}
            </span>
          ) : (
            <span className="shrink-0 whitespace-nowrap rounded-full border border-white/[0.08] bg-black/20 px-2.5 py-1 font-mono text-[10px] leading-none text-faint">
              Aucun relevé
            </span>
          )}
        </div>

        {/* Grand chiffre */}
        <div className="relative mt-4 flex items-end gap-2">
          <span
            className="font-mono text-[46px] font-medium leading-[0.85] tracking-[-0.04em] text-cream tabular-nums sm:text-[50px]"
            style={{ textShadow: "0 0 34px rgb(var(--c-amber) / 0.16)" }}
          >
            {kmActuel.toLocaleString("fr-FR")}
          </span>
          <span className="mb-0.5 font-mono text-[13px] font-medium tracking-[0.2em] text-amber">KM</span>
        </div>

        {/* Règle graduée décorative */}
        <div className="relative mt-4 flex h-3 items-end justify-between" aria-hidden="true">
          {TICKS.map((_, i) => (
            <span
              key={i}
              className={`w-px rounded-full ${
                i % 5 === 0 ? "h-3 bg-amber/55" : "h-1.5 bg-white/15"
              }`}
            />
          ))}
        </div>

        {/* 3 stats rapides intégrées */}
        <div className="relative mt-4 grid grid-cols-3 divide-x divide-white/[0.07] overflow-hidden rounded-2xl border border-white/[0.06] bg-black/25">
          <Stat valeur={nbUrgent}  label="Urgents" couleur={nbUrgent > 0 ? "text-danger" : "text-cream"} />
          <Stat valeur={nbBientot} label="Bientôt" couleur={nbBientot > 0 ? "text-warning" : "text-cream"} />
          <Stat valeur={pieces.length} label="Pièces" couleur="text-cream" />
        </div>
      </section>

      {/* ── Pièces nécessitant une attention ─────────────────────────── */}
      <section className="mt-6">
        <SectionTitre compteur={piecesAlerte.length} ton={nbUrgent > 0 ? "danger" : "warning"}>
          À surveiller
        </SectionTitre>

        {piecesAlerte.length > 0 ? (
          piecesAlerte.map(p => (
            <PieceCard
              key={p.id}
              piece={p}
              statut={calculerStatut(p)}
              dernierRemp={rempl[p.id]}
              onRemplacer={() => onRemplacer(p)}
              afficherSuppr={false}  // Pas de suppression depuis le tableau
            />
          ))
        ) : nbInconnu > 0 || pieces.length === 0 ? null : (
          <div className="flex items-center gap-3.5 rounded-2xl border border-success/20 bg-success/[0.05] p-4">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-success/25 bg-success/10 text-success">
              <Icon name="check" className="h-5 w-5" strokeWidth={2.4} />
            </div>
            <div>
              <div className="text-[16px] font-bold leading-tight text-cream">Tout est à jour</div>
              <div className="mt-0.5 text-[13px] leading-snug text-muted">
                Aucune pièce à remplacer dans l'immédiat.
              </div>
            </div>
          </div>
        )}

        {/* Sans historique, on ne peut pas affirmer que tout est à jour */}
        {nbInconnu > 0 && (
          <div className="flex items-center gap-3.5 rounded-2xl border border-white/10 bg-white/[0.03] p-4">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/[0.04] text-muted">
              <Icon name="wrench" className="h-5 w-5" />
            </div>
            <div>
              <div className="text-[16px] font-bold leading-tight text-cream">
                {nbInconnu} pièce{nbInconnu > 1 ? "s" : ""} sans historique
              </div>
              <div className="mt-0.5 text-[13px] leading-snug text-muted">
                Saisissez leur dernier remplacement dans l'onglet Pièces pour suivre leur état.
              </div>
            </div>
          </div>
        )}
      </section>

      {/* ── Dernières activités ──────────────────────────────────────── */}
      <section className="mt-6">
        <SectionTitre compteur={activites.length || null} ton="amber">
          Dernières activités
        </SectionTitre>

        {activites.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-white/10 bg-white/[0.015] px-5 py-8 text-center">
            <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-2xl border border-white/[0.06] bg-white/[0.03] text-faint">
              <Icon name="pin" className="h-5 w-5" />
            </div>
            <p className="text-[15px] font-bold text-muted">Aucune activité enregistrée</p>
            <p className="mx-auto mt-1 max-w-[250px] text-[13px] leading-snug text-faint">
              Commencez par enregistrer le kilométrage pour démarrer le carnet.
            </p>
          </div>
        ) : (
          <div className="overflow-hidden rounded-2xl border border-white/[0.07] bg-panel px-4">
            {activites.map((e, i) => (
              <EntreeJournal key={e.id} entree={e} couleurs={couleurs} derniere={i === activites.length - 1} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

// ── Sous-composants internes ──────────────────────────────────────────────

// Titre de section avec compteur et filet dégradé
function SectionTitre({ children, compteur, ton = "amber" }) {
  const tons = {
    danger:  "border-danger/30 bg-danger/10 text-danger",
    warning: "border-warning/30 bg-warning/10 text-warning",
    amber:   "border-amber/25 bg-amber/10 text-amber",
  };
  return (
    <div className="mb-3 flex items-center gap-2.5">
      <h2 className="eyebrow">{children}</h2>
      {compteur != null && compteur > 0 && (
        <span className={`inline-flex min-w-[20px] items-center justify-center rounded-full border px-1.5 py-0.5 font-mono text-[9.5px] font-medium leading-none ${tons[ton]}`}>
          {compteur}
        </span>
      )}
      <span className="h-px flex-1 bg-gradient-to-r from-white/[0.12] to-transparent" />
    </div>
  );
}

// Cellule de statistique dans le panneau instrument
function Stat({ valeur, label, couleur }) {
  return (
    <div className="px-2 py-3 text-center">
      <div className={`font-mono text-[22px] font-medium leading-none tabular-nums ${couleur}`}>
        {valeur}
      </div>
      <div className="mt-1.5 text-[11.5px] font-semibold uppercase tracking-[0.12em] text-faint">
        {label}
      </div>
    </div>
  );
}

// Ligne d'entrée dans le journal (aperçu du tableau de bord)
function EntreeJournal({ entree: e, couleurs, derniere }) {
  const estKm = e.type === "km";
  const delta = estKm && e.ancien != null ? e.km - e.ancien : null;

  return (
    <div className={`flex items-start gap-3 py-3.5 ${derniere ? "" : "border-b border-white/[0.05]"}`}>
      {/* Icône */}
      <div
        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-[11px] border text-[16px] leading-none ${
          estKm
            ? "border-white/[0.06] bg-white/[0.04] text-muted"
            : "border-success/20 bg-success/[0.07]"
        }`}
      >
        {estKm ? <Icon name="pin" className="h-4 w-4" /> : (e.icone || "🔧")}
      </div>

      {/* Infos */}
      <div className="min-w-0 flex-1">
        <div className="flex items-baseline justify-between gap-2">
          <div className="truncate text-[15.5px] font-bold leading-tight text-cream">
            {estKm ? "Kilométrage mis à jour" : e.pieceNom}
          </div>
          <div className="shrink-0 font-mono text-[13px] font-medium tabular-nums text-cream">
            {e.km.toLocaleString("fr-FR")}
            <span className="ml-1 text-[9px] tracking-[0.1em] text-faint">KM</span>
          </div>
        </div>

        <div className="mt-1 flex flex-wrap items-center gap-x-1.5 gap-y-1 font-mono text-[10px] leading-snug text-faint">
          <span>{fmtDate(e.date)}</span>
          <span className="text-white/20">·</span>
          <span style={{ color: couleurs[e.membre] || "rgb(var(--c-muted))" }}>
            {e.membre || "—"}
          </span>
          {delta != null && delta > 0 && (
            <span className="ml-0.5 rounded-full border border-success/20 bg-success/10 px-1.5 py-px text-[9.5px] font-medium leading-none text-success">
              +{delta.toLocaleString("fr-FR")} km
            </span>
          )}
          {!estKm && (
            <span className="ml-0.5 rounded-full border border-white/[0.08] bg-white/[0.04] px-1.5 py-px text-[9.5px] leading-none text-muted">
              Remplacement
            </span>
          )}
        </div>

        {e.note && (
          <div className="mt-1.5 text-[12.5px] italic leading-snug text-muted">
            {e.note}
          </div>
        )}
      </div>
    </div>
  );
}
