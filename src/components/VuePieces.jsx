// ============================================================
// components/VuePieces.jsx
// Vue de gestion des pièces.
// Permet de :
//   - Voir toutes les pièces avec leur état
//   - Filtrer par statut (Toutes / Urgentes / Bientôt / OK / À saisir)
//   - Ajouter une nouvelle pièce personnalisée
//   - Remplacer une pièce (ouvre la modale)
//   - Supprimer une pièce
//
// Props :
//   pieces          → array de pièces
//   rempl           → objet des remplacements
//   calculerStatut  → function(piece) → statut
//   onRemplacer     → function(piece) : ouvre modale remplacement
//   onAjouter       → async function({ nom, icone, intervalleKm, intervalleMois })
//   onSupprimer     → function(pieceId)
// ============================================================

import { useState } from "react";
import { ICONES_DISPONIBLES } from "../constants";
import PieceCard from "./PieceCard";
import Icon from "./Icon";

// Options de filtre (dot = pastille de couleur du statut)
const FILTRES = [
  { k: "tous",    l: "Toutes",   dot: null         },
  { k: "urgent",  l: "Urgentes", dot: "bg-danger"  },
  { k: "bientot", l: "Bientôt",  dot: "bg-warning" },
  { k: "ok",      l: "OK",       dot: "bg-success" },
  { k: "inconnu", l: "À saisir", dot: "bg-faint"   },
];

// Indique si un statut appartient à un filtre
function correspond(filtre, statut) {
  return filtre === "tous" || filtre === statut;
}

// Intervalle saisi → entier positif ; un champ vide vaut 0 (= ignorer)
function lireIntervalle(v) {
  return Math.max(0, parseInt(v, 10) || 0);
}

export default function VuePieces({
  pieces, rempl, calculerStatut,
  onRemplacer, onAjouter, onSupprimer,
}) {
  const [filtre,    setFiltre]    = useState("tous");
  const [showForm,  setShowForm]  = useState(false);

  // État du formulaire d'ajout de pièce
  const [nom,    setNom]    = useState("");
  const [icone,  setIcone]  = useState("🔧");
  const [intKm,  setIntKm]  = useState(10000);
  const [intMois,setIntMois] = useState(12);

  // Filtrage des pièces selon le filtre actif + compteurs des filtres
  const statuts = pieces.map(p => calculerStatut(p).statut);
  const piecesFiltrees = pieces.filter((_, i) => correspond(filtre, statuts[i]));
  const compter = k => statuts.filter(s => correspond(k, s)).length;

  const [enCours, setEnCours] = useState(false);

  async function handleAjouter() {
    setEnCours(true);
    const ok = await onAjouter({
      nom: nom.trim(), icone,
      intervalleKm: lireIntervalle(intKm), intervalleMois: lireIntervalle(intMois),
    });
    setEnCours(false);
    if (!ok) return;   // On garde la saisie pour pouvoir réessayer
    // Réinitialise le formulaire
    setNom(""); setIcone("🔧"); setIntKm(10000); setIntMois(12);
    setShowForm(false);
  }

  return (
    <div className="px-4 pb-2 pt-4 sm:px-5" style={{ fontFamily: "'Barlow Condensed', sans-serif" }}>

      {/* En-tête + bouton Ajouter */}
      <div className="mb-4 flex items-center justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-[24px] font-extrabold leading-none tracking-tight text-cream">
            Pièces & entretien
          </h1>
          <p className="eyebrow mt-2">
            {pieces.length} PIÈCES SUIVIES
          </p>
        </div>
        <button
          onClick={() => setShowForm(v => !v)}
          aria-expanded={showForm}
          className={`inline-flex min-h-[40px] shrink-0 cursor-pointer items-center gap-1.5 rounded-xl border px-3.5 text-[14px] font-bold tracking-wider transition-colors duration-200 ${
            showForm
              ? "border-white/10 bg-white/[0.04] text-muted hover:bg-white/[0.07] hover:text-cream"
              : "border-amber/30 bg-amber/10 text-amber hover:bg-amber/[0.16]"
          }`}
        >
          <Icon name={showForm ? "x" : "plus"} className="h-4 w-4" strokeWidth={2.2} />
          {showForm ? "Annuler" : "Ajouter"}
        </button>
      </div>

      {/* ── Formulaire d'ajout ─────────────────────────────────────── */}
      {showForm && (
        <div className="card mb-4 animate-fadeIn p-4 sm:p-5">

          {/* Grille de sélection d'icônes */}
          <div className="mb-4">
            <p className="input-label mb-2">ICÔNE</p>
            <div className="flex flex-wrap gap-2" role="group" aria-label="Icône de la pièce">
              {ICONES_DISPONIBLES.map(ic => {
                const actif = icone === ic;
                return (
                  <button
                    key={ic}
                    onClick={() => setIcone(ic)}
                    aria-label={`Choisir l'icône ${ic}`}
                    aria-pressed={actif}
                    className={`flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl border text-[18px] leading-none transition-all duration-200 ${
                      actif
                        ? "border-amber/60 bg-amber/[0.14] shadow-[0_0_0_3px_rgb(var(--c-amber)/0.12)]"
                        : "border-white/[0.07] bg-white/[0.03] hover:border-white/15 hover:bg-white/[0.06]"
                    }`}
                  >
                    {ic}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Nom */}
          <div className="mb-4">
            <label htmlFor="piece-nom" className="input-label mb-1.5">NOM DE LA PIÈCE</label>
            <input
              id="piece-nom"
              type="text"
              placeholder="ex : Filtre à huile"
              value={nom}
              onChange={e => setNom(e.target.value)}
              className="input-style"
            />
          </div>

          {/* Intervalles */}
          <div className="mb-5 grid grid-cols-2 items-end gap-3">
            <div className="min-w-0">
              <label htmlFor="piece-int-km" className="input-label mb-1.5">INTERVALLE (KM)</label>
              <input
                id="piece-int-km"
                type="number"
                value={intKm}
                onChange={e => setIntKm(e.target.value)}
                placeholder="0 = ignorer"
                className="input-style"
              />
            </div>
            <div className="min-w-0">
              <label htmlFor="piece-int-mois" className="input-label mb-1.5">INTERVALLE (MOIS)</label>
              <input
                id="piece-int-mois"
                type="number"
                value={intMois}
                onChange={e => setIntMois(e.target.value)}
                placeholder="0 = ignorer"
                className="input-style"
              />
            </div>
          </div>

          <button onClick={handleAjouter} disabled={!nom.trim() || enCours} className="btn-primary">
            Ajouter la pièce
          </button>
        </div>
      )}

      {/* ── Filtres ────────────────────────────────────────────────── */}
      <div className="mb-4 flex flex-wrap gap-2" role="group" aria-label="Filtrer les pièces">
        {FILTRES.map(({ k, l, dot }) => {
          const actif = filtre === k;
          return (
            <button
              key={k}
              onClick={() => setFiltre(k)}
              aria-pressed={actif}
              className={`inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-full border px-3 text-[13px] font-semibold tracking-[0.02em] transition-colors duration-200 ${
                actif
                  ? "border-transparent bg-amber/[0.13] text-amber shadow-[inset_0_0_0_1px_rgb(var(--c-amber)/0.3)]"
                  : "border-white/[0.07] bg-white/[0.03] text-muted hover:bg-white/[0.06] hover:text-cream"
              }`}
            >
              {dot && <span className={`h-1.5 w-1.5 rounded-full ${dot}`} />}
              {l}
              <span className={`font-mono text-[11px] tabular-nums ${actif ? "text-amber" : "text-faint"}`}>
                {compter(k)}
              </span>
            </button>
          );
        })}
      </div>

      {/* ── Liste des pièces filtrées ──────────────────────────────── */}
      {piecesFiltrees.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-white/10 bg-white/[0.015] px-5 py-8 text-center">
          <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-2xl border border-white/[0.06] bg-white/[0.03] text-faint">
            <Icon name="wrench" className="h-5 w-5" />
          </div>
          <p className="text-[15px] font-bold text-muted">
            Aucune pièce dans cette catégorie.
          </p>
          <p className="mx-auto mt-1 max-w-[250px] text-[13px] leading-snug text-faint">
            {pieces.length === 0
              ? "Ajoutez une première pièce pour suivre son entretien."
              : "Choisissez un autre filtre pour voir vos pièces."}
          </p>
        </div>
      ) : (
        piecesFiltrees.map(p => (
          <PieceCard
            key={p.id}
            piece={p}
            statut={calculerStatut(p)}
            dernierRemp={rempl[p.id]}
            onRemplacer={() => onRemplacer(p)}
            onSupprimer={() => onSupprimer(p.id)}
          />
        ))
      )}
    </div>
  );
}
