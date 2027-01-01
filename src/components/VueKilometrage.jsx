// ============================================================
// components/VueKilometrage.jsx
// Vue pour enregistrer un nouveau kilométrage.
// Un membre sélectionne son nom, entre le nouveau km,
// la date, et une note optionnelle.
//
// Props :
//   kmActuel      → number : km actuel (pour affichage et validation)
//   membres       → [{ id, nom, couleur }] : membres de la famille
//   moi           → id du membre connecté (sélectionné par défaut)
//   onEnregistrer → async function({ km, date, membre, note, correction }) → boolean
// ============================================================

import { useState } from "react";
import { today } from "../utils";
import MembreSelector from "./MembreSelector";
import Icon from "./Icon";

export default function VueKilometrage({ kmActuel, membres, moi, onEnregistrer }) {
  // État local du formulaire
  const [membreId, setMembreId] = useState(moi);
  const [km,     setKm]     = useState(kmActuel);
  const [date,   setDate]   = useState(today());
  const [note,   setNote]   = useState("");

  const [correction, setCorrection] = useState(false);
  const [enCours,    setEnCours]    = useState(false);

  // Validation : le km saisi doit être supérieur à l'actuel, sauf si
  // l'utilisateur indique qu'il corrige une erreur de saisie
  const kmNombre  = parseInt(km, 10);
  const inferieur = kmNombre >= 0 && kmNombre < kmActuel;
  const kmValide  = kmNombre > kmActuel || (inferieur && correction);
  const membre    = membres.find(m => m.id === membreId);

  async function handleSoumettre() {
    setEnCours(true);
    const ok = await onEnregistrer({
      km: kmNombre, date, membre: membre.nom, note, correction: inferieur && correction,
    });
    setEnCours(false);
    // Le formulaire n'est vidé que si l'enregistrement a réussi
    if (ok) { setNote(""); setCorrection(false); }
  }

  return (
    <div className="px-4 pb-2 pt-4 sm:px-5" style={{ fontFamily: "'Barlow Condensed', sans-serif" }}>

      {/* Titre */}
      <h1 className="text-[24px] font-extrabold leading-none tracking-tight text-cream">
        Enregistrer le kilométrage
      </h1>
      <p className="eyebrow mb-4 mt-2">
        ACTUEL : {kmActuel.toLocaleString("fr-FR")} KM
      </p>

      {/* Formulaire */}
      <div className="card p-4 sm:p-5">

        {/* Sélection du membre */}
        <p className="eyebrow mb-2.5">QUI CONDUIT ?</p>
        <MembreSelector membres={membres} valeur={membreId} onChange={setMembreId} />

        {/* Km + Date côte à côte */}
        <div className="mb-4 grid grid-cols-2 items-end gap-3">
          <div className="min-w-0">
            <label htmlFor="km-valeur" className="input-label mb-1.5">NOUVEAU KILOMÉTRAGE</label>
            <input
              id="km-valeur"
              type="number"
              value={km}
              onChange={e => setKm(e.target.value)}
              min="0"
              className="input-style"
            />
          </div>
          <div className="min-w-0">
            <label htmlFor="km-date" className="input-label mb-1.5">DATE</label>
            <input
              id="km-date"
              type="date"
              value={date}
              onChange={e => setDate(e.target.value)}
              className="input-style"
            />
          </div>
        </div>

        {/* Note optionnelle */}
        <div className="mb-5">
          <label htmlFor="km-note" className="input-label mb-1.5">NOTE (OPTIONNEL)</label>
          <textarea
            id="km-note"
            value={note}
            onChange={e => setNote(e.target.value)}
            placeholder="ex : retour de Tizi Ouzou..."
            className="input-style block h-20 resize-none"
          />
        </div>

        {/* Correction : proposée seulement si la valeur est inférieure */}
        {inferieur && (
          <label className="mb-4 flex cursor-pointer items-start gap-2.5 rounded-xl border border-warning/25 bg-warning/[0.07] px-3.5 py-3 text-[14px] leading-snug text-cream">
            <input
              type="checkbox"
              checked={correction}
              onChange={e => setCorrection(e.target.checked)}
              className="mt-0.5 h-4 w-4 shrink-0 accent-amber"
            />
            <span>Le kilométrage actuel est faux, je le corrige à {kmNombre.toLocaleString("fr-FR")} km</span>
          </label>
        )}

        {/* Bouton soumission — désactivé si km invalide */}
        <button onClick={handleSoumettre} disabled={!kmValide || !date || !membre || enCours} className="btn-primary">
          Enregistrer
        </button>

        {/* Message d'aide si km invalide */}
        {km && !kmValide && (
          <p className="mt-3 flex items-center justify-center gap-1.5 text-center font-mono text-[12px] leading-snug text-danger/[0.85]">
            <Icon name="alert" className="h-3.5 w-3.5 shrink-0" />
            <span>Le kilométrage doit être supérieur à {kmActuel.toLocaleString("fr-FR")} km</span>
          </p>
        )}
      </div>
    </div>
  );
}
