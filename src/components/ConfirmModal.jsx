// ============================================================
// components/ConfirmModal.jsx
// Boîte de dialogue de confirmation générique.
// Utilisée pour confirmer les suppressions (pièce, journal).
//
// Props :
//   ouvert    → boolean : afficher ou non la modale
//   titre     → string  : titre affiché (ex: "Supprimer ?")
//   message   → string  : description (ex: "Cette action est irréversible.")
//   libelle   → string  : texte du bouton de confirmation ("Supprimer" par défaut)
//   onOui     → fonction appelée si l'utilisateur confirme
//   onNon     → fonction appelée si l'utilisateur clique "Annuler"
//
// Exemple :
//   <ConfirmModal
//     ouvert={!!idASupprimer}
//     titre="Supprimer la pièce ?"
//     message="L'historique sera perdu."
//     onOui={() => supprimerPiece(idASupprimer)}
//     onNon={() => setIdASupprimer(null)}
//   />
// ============================================================

import Icon from "./Icon";

export default function ConfirmModal({ ouvert, titre, message, libelle = "Supprimer", onOui, onNon }) {
  if (!ouvert) return null;

  return (
    // Fond semi-transparent derrière la boîte
    <div className="fixed inset-0 z-[300] flex items-center justify-center bg-black/70 px-5 backdrop-blur-sm">
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="confirm-titre"
        aria-describedby="confirm-message"
        className="w-full max-w-[320px] animate-fadeIn rounded-3xl border border-white/[0.08] bg-panel p-6 text-center"
        style={{ fontFamily: "'Barlow Condensed', sans-serif" }}
      >
        {/* Icône d'alerte */}
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full border border-danger/25 bg-danger/10 text-danger">
          <Icon name="alert" className="h-[22px] w-[22px]" />
        </div>

        {/* Titre */}
        <h2 id="confirm-titre" className="mb-1.5 text-[19px] font-extrabold leading-tight text-cream">
          {titre}
        </h2>

        {/* Description */}
        <p id="confirm-message" className="mb-5 text-[13.5px] leading-relaxed text-muted">
          {message}
        </p>

        {/* Boutons */}
        <div className="flex gap-2.5">
          {/* Annuler */}
          <button onClick={onNon} className="btn-secondary min-w-0 flex-1">
            Annuler
          </button>

          {/* Confirmer (destructif) */}
          <button
            onClick={onOui}
            className="min-w-0 flex-1 cursor-pointer rounded-xl border border-danger/30 bg-danger/[0.12] px-3 py-3 text-[14px] font-bold uppercase tracking-[0.12em] text-danger transition-colors duration-200 hover:bg-danger/[0.18]"
          >
            {libelle}
          </button>
        </div>
      </div>
    </div>
  );
}
