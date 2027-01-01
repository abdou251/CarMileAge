// ============================================================
// components/VueJournal.jsx
// Vue historique : liste toutes les actions enregistrées
// (mises à jour km + remplacements de pièces).
// Chaque entrée peut être supprimée.
//
// Props :
//   journal           → array d'entrées triées du plus récent au plus ancien
//   couleurs          → { nom du membre: couleur }
//   onSupprimer       → function(id) : supprime une entrée du journal
// ============================================================

import { fmtDate } from "../utils";
import Icon from "./Icon";

export default function VueJournal({ journal, couleurs, onSupprimer }) {
  return (
    <div className="px-4 pb-2 pt-4 sm:px-5" style={{ fontFamily: "'Barlow Condensed', sans-serif" }}>

      {/* Titre */}
      <h1 className="text-[24px] font-extrabold leading-none tracking-tight text-cream">
        Journal d'activité
      </h1>
      <p className="eyebrow mb-4 mt-2">
        {journal.length} ENTRÉE{journal.length !== 1 ? "S" : ""}
      </p>

      {/* Liste vide */}
      {journal.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-white/10 bg-white/[0.015] px-5 py-8 text-center">
          <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-2xl border border-white/[0.06] bg-white/[0.03] text-faint">
            <Icon name="journal" className="h-5 w-5" />
          </div>
          <p className="text-[15px] font-bold text-muted">Aucune activité enregistrée.</p>
          <p className="mx-auto mt-1 max-w-[250px] text-[13px] leading-snug text-faint">
            Les relevés de kilométrage et les remplacements apparaîtront ici.
          </p>
        </div>
      ) : (
        // Liste des entrées
        <div className="divide-y divide-white/[0.05] overflow-hidden rounded-2xl border border-white/[0.07] bg-panel px-4">
          {journal.map(e => (
            <EntreeJournal
              key={e.id}
              entree={e}
              couleurs={couleurs}
              onSupprimer={() => onSupprimer(e.id)}
            />
          ))}
        </div>
      )}
    </div>
  );
}

// ── Composant pour une entrée du journal ────────────────────────────────────
function EntreeJournal({ entree: e, couleurs, onSupprimer }) {
  const estKm = e.type === "km";
  const titre = estKm ? "Kilométrage" : e.pieceNom;
  const delta = estKm && e.ancien != null ? e.km - e.ancien : null;

  return (
    <div className="flex items-start gap-3 py-3.5">

      {/* Icône de type d'action */}
      <div
        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-[11px] border text-[16px] leading-none ${
          estKm
            ? "border-white/[0.06] bg-white/[0.04] text-muted"
            : "border-success/20 bg-success/[0.07]"
        }`}
      >
        {estKm ? <Icon name="pin" className="h-4 w-4" /> : (e.icone || "🔧")}
      </div>

      {/* Contenu */}
      <div className="min-w-0 flex-1">
        <div className="break-words text-[15.5px] font-bold leading-tight text-cream">
          {titre}
        </div>

        {/* Métadonnées */}
        <div className="mt-1 flex flex-wrap items-center gap-x-1.5 gap-y-1 font-mono text-[10px] leading-snug text-faint">
          <span>{fmtDate(e.date)}</span>
          <span className="text-white/20">·</span>
          {/* Nom du membre en couleur */}
          <span style={{ color: couleurs[e.membre] || "rgb(var(--c-muted))" }}>
            {e.membre}
          </span>
          {/* Delta km pour les entrées de type kilométrage */}
          {delta != null && (
            <span className={`whitespace-nowrap rounded-full border px-1.5 py-0.5 font-medium leading-none ${
              delta < 0 ? "border-warning/20 bg-warning/10 text-warning" : "border-success/20 bg-success/10 text-success"
            }`}>
              {delta < 0 ? "Correction " : "+"}{delta.toLocaleString("fr-FR")} km
            </span>
          )}
          {/* Tag pour les remplacements */}
          {!estKm && (
            <span className="rounded-full border border-white/[0.08] bg-white/[0.04] px-1.5 py-0.5 leading-none text-muted">
              Remplacement
            </span>
          )}
        </div>

        {/* Note si présente */}
        {e.note && (
          <div className="mt-1.5 break-words text-[13px] italic leading-snug text-muted">
            {e.note}
          </div>
        )}
      </div>

      {/* Kilométrage + bouton supprimer */}
      <div className="flex shrink-0 items-center gap-2">
        <div className="whitespace-nowrap text-right font-mono">
          <div className="text-[13px] font-medium leading-tight tabular-nums text-cream">
            {e.km.toLocaleString("fr-FR")}
          </div>
          <div className="mt-0.5 text-[10px] leading-none tracking-[0.1em] text-faint">KM</div>
        </div>
        <button
          onClick={onSupprimer}
          aria-label={`Supprimer l'entrée ${titre} du ${fmtDate(e.date)}`}
          className="-mr-1.5 flex h-8 w-8 cursor-pointer items-center justify-center rounded-[10px] border border-transparent bg-transparent text-faint transition-colors duration-200 hover:border-danger/25 hover:bg-danger/10 hover:text-danger"
        >
          <Icon name="trash" className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
