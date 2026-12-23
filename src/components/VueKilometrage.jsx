// ============================================================
// components/VueKilometrage.jsx
// Vue pour enregistrer un nouveau kilométrage.
// Un membre sélectionne son nom, entre le nouveau km,
// la date, et une note optionnelle.
//
// Props :
//   kmActuel      → number : km actuel (pour affichage et validation)
//   onEnregistrer → function({ km, date, membre, note }) : appelée à la soumission
// ============================================================

import { useState } from "react";
import { today } from "../utils";
import { MEMBRES } from "../constants";
import MembreSelector from "./MembreSelector";
import Icon from "./Icon";

export default function VueKilometrage({ kmActuel, onEnregistrer }) {
  // État local du formulaire
  const [membre, setMembre] = useState(MEMBRES[0]);
  const [km,     setKm]     = useState(kmActuel);
  const [date,   setDate]   = useState(today());
  const [note,   setNote]   = useState("");

  // Validation : le km saisi doit être strictement supérieur à l'actuel
  const kmValide = parseInt(km) > kmActuel;

  function handleSoumettre() {
    const ok = onEnregistrer({ km: parseInt(km), date, membre, note });
    // Si l'enregistrement réussit, vide la note
    if (ok) setNote("");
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
        <MembreSelector valeur={membre} onChange={setMembre} />

        {/* Km + Date côte à côte */}
        <div className="mb-4 grid grid-cols-2 items-end gap-3">
          <div className="min-w-0">
            <label htmlFor="km-valeur" className="input-label mb-1.5">NOUVEAU KILOMÉTRAGE</label>
            <input
              id="km-valeur"
              type="number"
              value={km}
              onChange={e => setKm(e.target.value)}
              min={kmActuel + 1}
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

        {/* Bouton soumission — désactivé si km invalide */}
        <button onClick={handleSoumettre} disabled={!kmValide} className="btn-primary">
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
