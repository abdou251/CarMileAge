// ============================================================
// components/PieceCard.jsx
// Carte affichant une pièce et son état d'usure.
// Utilisée dans les vues "Tableau" (aperçu urgences)
// et "Pièces" (liste complète).
//
// Props :
//   piece          → objet { id, nom, icone, intervalleKm, intervalleMois }
//                    (accepte aussi intervalle_km / intervalle_mois)
//   statut         → objet retourné par calculerStatut()
//   dernierRemp    → objet { date, km, membre, note } ou undefined
//   onRemplacer    → function() : ouvre la modale de remplacement
//   onSupprimer    → function() : demande confirmation de suppression
//   afficherSuppr  → boolean : afficher ou non le bouton supprimer
// ============================================================

import { fmtDate } from "../utils";
import Icon from "./Icon";

// Styles par statut
const STATUTS = {
  urgent: {
    label: "Urgent",
    badge: "border-danger/30 bg-danger/[0.12] text-danger",
    dot: "bg-danger",
    bouton: "border-danger/30 bg-danger/10 text-danger hover:bg-danger/[0.16]",
    fond: "linear-gradient(180deg, rgb(var(--c-danger) / 0.08), rgb(var(--c-panel)) 70%)",
    bordure: "border-danger/25",
    accent: "from-danger to-ember",
  },
  bientot: {
    label: "Bientôt",
    badge: "border-warning/30 bg-warning/[0.10] text-warning",
    dot: "bg-warning",
    bouton: "border-warning/30 bg-warning/10 text-warning hover:bg-warning/[0.16]",
    fond: "linear-gradient(180deg, rgb(var(--c-warning) / 0.07), rgb(var(--c-panel)) 70%)",
    bordure: "border-warning/25",
    accent: "from-warning to-amber",
  },
  ok: {
    label: "OK",
    badge: "border-success/25 bg-success/[0.10] text-success",
    dot: "bg-success",
    bouton: "border-success/25 bg-success/[0.08] text-success hover:bg-success/[0.14]",
    fond: null,
    bordure: "border-white/[0.07]",
    accent: null,
  },
  inconnu: {
    label: "Inconnu",
    badge: "border-white/10 bg-white/[0.04] text-muted",
    dot: "bg-faint",
    bouton: "border-success/25 bg-success/[0.08] text-success hover:bg-success/[0.14]",
    fond: null,
    bordure: "border-white/[0.07]",
    accent: null,
  },
};

export default function PieceCard({
  piece, statut, dernierRemp,
  onRemplacer, onSupprimer, afficherSuppr = true,
}) {
  const etat = statut?.statut || "inconnu";
  const meta = STATUTS[etat] || STATUTS.inconnu;

  // Supporte les deux conventions de nommage (camelCase / snake_case)
  const intervalleKm   = piece.intervalleKm   ?? piece.intervalle_km   ?? 0;
  const intervalleMois = piece.intervalleMois ?? piece.intervalle_mois ?? 0;

  return (
    <article
      className={`relative mb-2.5 overflow-hidden rounded-2xl border p-3.5 transition-colors ${meta.bordure} ${meta.fond ? "" : "bg-panel"}`}
      style={meta.fond ? { background: meta.fond } : undefined}
    >
      {/* Liseré coloré à gauche pour les pièces en alerte */}
      {meta.accent && (
        <span className={`absolute inset-y-0 left-0 w-[3px] bg-gradient-to-b ${meta.accent}`} />
      )}

      {/* ── Ligne 1 : icône + nom + badge ─────────────────────────── */}
      <div className="flex items-start gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/[0.06] bg-white/[0.04] text-[19px] leading-none">
          {piece.icone || "🔧"}
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <h3 className="text-[17px] font-bold leading-tight tracking-[0.01em] text-cream">
              {piece.nom}
            </h3>
            <span className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-1 font-mono text-[10px] font-medium uppercase leading-none tracking-[0.05em] ${meta.badge}`}>
              <span className={`h-1.5 w-1.5 rounded-full ${meta.dot}`} />
              {meta.label}
            </span>
          </div>

          {(intervalleKm > 0 || intervalleMois > 0) && (
            <div className="mt-1.5 flex flex-wrap items-center gap-x-2 font-mono text-[10px] leading-none text-faint">
              {intervalleKm > 0 && <span>tous les {intervalleKm.toLocaleString("fr-FR")} km</span>}
              {intervalleKm > 0 && intervalleMois > 0 && <span className="text-white/20">•</span>}
              {intervalleMois > 0 && <span>tous les {intervalleMois} mois</span>}
            </div>
          )}
        </div>
      </div>

      {/* ── Barres de progression ─────────────────────────────────── */}
      {etat !== "inconnu" && (
        <div className="mt-3.5 flex flex-col gap-2">
          {intervalleKm > 0 && (
            <BarreProgression
              label="KM"
              prog={statut.progKm || 0}
              texte={texteRestant(statut.kmRestant, "km")}
            />
          )}
          {intervalleMois > 0 && (
            <BarreProgression
              label="MOIS"
              prog={statut.progTemps || 0}
              texte={texteRestant(statut.moisRestant, "mois")}
            />
          )}
        </div>
      )}

      {/* ── Pied de carte : dernier remplacement + actions ────────── */}
      <div className="mt-3.5 flex items-center justify-between gap-2 border-t border-white/[0.06] pt-3">

        {/* Info dernier remplacement */}
        <div className="min-w-0 flex-1">
          {dernierRemp ? (
            <>
              <div className="flex items-center gap-1.5 font-mono text-[10.5px] leading-snug text-muted">
                <Icon name="clock" className="h-3 w-3 shrink-0 text-faint" />
                <span className="truncate">
                  {fmtDate(dernierRemp.date)} · {dernierRemp.km.toLocaleString("fr-FR")} km · {dernierRemp.membre}
                </span>
              </div>
              {dernierRemp.note && (
                <div className="mt-0.5 truncate text-[12px] italic leading-snug text-faint" title={dernierRemp.note}>
                  {dernierRemp.note}
                </div>
              )}
            </>
          ) : (
            <div className="flex items-center gap-1.5 font-mono text-[10.5px] leading-snug text-faint">
              <Icon name="clock" className="h-3 w-3 shrink-0" />
              Jamais remplacé
            </div>
          )}
        </div>

        {/* Actions */}
        <div className="flex shrink-0 items-center gap-1.5">
          <button
            onClick={onRemplacer}
            className={`inline-flex h-8 cursor-pointer items-center justify-center rounded-[10px] border px-3.5 text-[13px] font-bold uppercase leading-none tracking-[0.08em] transition-colors ${meta.bouton}`}
            style={{ fontFamily: "'Barlow Condensed', sans-serif" }}
          >
            {dernierRemp ? "Remplacer" : "Saisir"}
          </button>

          {afficherSuppr && (
            <button
              onClick={onSupprimer}
              aria-label={`Supprimer ${piece.nom}`}
              className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-[10px] border border-white/[0.06] bg-white/[0.03] text-faint transition-colors hover:border-danger/30 hover:bg-danger/10 hover:text-danger"
            >
              <Icon name="x" className="h-3.5 w-3.5" strokeWidth={2} />
            </button>
          )}
        </div>
      </div>
    </article>
  );
}

// ── Sous-composant : une barre de progression ──────────────────────────────
// Pas exporté car uniquement utilisé dans PieceCard
function BarreProgression({ label, prog, texte }) {
  const pct = Math.min(Math.max(prog, 0), 1) * 100;
  const couleur =
    prog >= 1    ? "from-[#ff8a8a] to-[#ff5252]" :
    prog >= 0.8  ? "from-[#ffd27a] to-[#f5a623]" :
                   "from-[#7ef0be] to-[#31c98b]";

  return (
    <div className="flex items-center gap-2.5">
      {/* Label (KM ou MOIS) */}
      <span className="w-[30px] shrink-0 font-mono text-[10px] font-medium leading-none tracking-[0.08em] text-faint">
        {label}
      </span>

      {/* Piste + remplissage + repère des 80 % */}
      <div className="relative h-[6px] flex-1 overflow-hidden rounded-full bg-white/[0.07]">
        <div
          className={`h-full rounded-full bg-gradient-to-r transition-all duration-700 ${couleur}`}
          style={{ width: `${pct}%` }}
        />
        <span className="absolute left-[80%] top-0 z-10 h-full w-px bg-white/25" aria-hidden="true" />
      </div>

      {/* Texte à droite (restant ou dépassé) */}
      <span
        className={`w-[122px] shrink-0 whitespace-nowrap text-right font-mono text-[10px] font-medium leading-none ${
          prog >= 1 ? "text-danger" : prog >= 0.8 ? "text-warning" : "text-muted"
        }`}
      >
        {texte}
      </span>
    </div>
  );
}

// Formate le texte « X km restants » / « dépassé de X km »
function texteRestant(reste, unite) {
  if (reste == null) return "—";
  if (reste > 0) return `${reste.toLocaleString("fr-FR")} ${unite} restants`;
  if (reste === 0) return "à remplacer";
  return `dépassé de ${Math.abs(reste).toLocaleString("fr-FR")} ${unite}`;
}
