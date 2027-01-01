// ============================================================
// components/RemplModal.jsx
// Modal (tiroir du bas) pour enregistrer le remplacement
// d'une pièce. S'ouvre quand on clique "Remplacer" sur une pièce.
//
// Props :
//   piece      → objet pièce { id, nom, icone, ... }
//   kmActuel   → number : pré-remplit le champ kilométrage
//   membres    → [{ id, nom, couleur }] : membres de la famille
//   moi        → id du membre connecté (sélectionné par défaut)
//   onConfirm  → async function({ piece, km, date, membre, note })
//   onClose    → function() : ferme la modale
// ============================================================

import { useState } from "react";
import { today } from "../utils";
import MembreSelector from "./MembreSelector";
import Icon from "./Icon";

export default function RemplModal({ piece, kmActuel, membres, moi, onConfirm, onClose }) {
  // État local du formulaire (la modale est remontée à chaque ouverture)
  const [rDate,   setRDate]   = useState(today());
  const [rKm,     setRKm]     = useState(kmActuel);
  const [rMembre, setRMembre] = useState(moi);
  const [rNote,   setRNote]   = useState("");
  const [enCours, setEnCours] = useState(false);

  const km     = parseInt(rKm, 10);
  const membre = membres.find(m => m.id === rMembre);
  const valide = km >= 0 && !!rDate && !!membre;

  async function handleConfirm() {
    setEnCours(true);
    await onConfirm({ piece, km, date: rDate, membre: membre.nom, note: rNote });
    setEnCours(false);
  }

  return (
    // Overlay sombre — clic dessus ferme la modale
    <div
      className="fixed inset-0 z-[200] flex items-end justify-center bg-black/70 backdrop-blur-sm"
      onClick={e => e.target === e.currentTarget && onClose()}
    >
      {/* Tiroir */}
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="rempl-titre"
        className="max-h-[92vh] w-full max-w-[480px] animate-[slideUp_0.25s_ease] overflow-y-auto rounded-t-[26px] border-t border-white/[0.1] bg-panel px-5 pb-7 pt-3"
        style={{ fontFamily: "'Barlow Condensed', sans-serif" }}
      >
        {/* Poignée */}
        <div className="mx-auto mb-5 h-1 w-10 rounded-full bg-white/15" aria-hidden="true" />

        {/* En-tête : icône + nom + fermeture */}
        <div className="mb-5 flex items-center gap-3">
          <div className="icon-tile">{piece.icone || "🔧"}</div>
          <div className="min-w-0 flex-1">
            <p className="eyebrow">Remplacement</p>
            <h2 id="rempl-titre" className="mt-1 break-words text-[20px] font-bold leading-tight text-cream">
              {piece.nom}
            </h2>
          </div>
          <button
            onClick={onClose}
            aria-label="Fermer"
            className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center self-start rounded-full border border-white/[0.06] bg-white/[0.04] text-muted transition-colors duration-200 hover:bg-white/[0.08] hover:text-cream"
          >
            <Icon name="x" className="h-4 w-4" strokeWidth={2} />
          </button>
        </div>

        {/* Sélection du membre */}
        <p className="eyebrow mb-2.5">QUI A EFFECTUÉ LE REMPLACEMENT ?</p>
        <MembreSelector membres={membres} valeur={rMembre} onChange={setRMembre} />

        {/* Date + Kilométrage côte à côte */}
        <div className="mb-4 grid grid-cols-2 items-end gap-3">
          <div className="min-w-0">
            <label htmlFor="rempl-date" className="input-label mb-1.5">Date</label>
            <input
              id="rempl-date"
              type="date" value={rDate}
              onChange={e => setRDate(e.target.value)}
              className="input-style"
            />
          </div>
          <div className="min-w-0">
            <label htmlFor="rempl-km" className="input-label mb-1.5">Kilométrage</label>
            <input
              id="rempl-km"
              type="number" value={rKm}
              onChange={e => setRKm(e.target.value)}
              className="input-style"
            />
          </div>
        </div>

        {/* Note optionnelle */}
        <div className="mb-5">
          <label htmlFor="rempl-note" className="input-label mb-1.5">Note (optionnel)</label>
          <textarea
            id="rempl-note"
            value={rNote} onChange={e => setRNote(e.target.value)}
            placeholder="ex : garage Slim, 4 500 DA..."
            className="input-style block h-20 resize-none"
          />
        </div>

        {/* Bouton confirmer */}
        <button onClick={handleConfirm} disabled={!valide || enCours} className="btn-primary">
          <Icon name="check" className="h-[18px] w-[18px] shrink-0" strokeWidth={2.6} />
          Confirmer le remplacement
        </button>

        {/* Bouton annuler */}
        <button onClick={onClose} className="btn-secondary mt-2.5">
          Annuler
        </button>
      </div>
    </div>
  );
}
