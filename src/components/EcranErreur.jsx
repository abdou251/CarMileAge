// ============================================================
// src/components/EcranErreur.jsx
// Affiché quand les données n'ont pas pu être chargées.
// ============================================================

import Icon from "./Icon";

export default function EcranErreur({ onReessayer }) {
  return (
    <div role="alert" className="mx-auto flex min-h-screen max-w-[340px] flex-col items-center justify-center gap-4 px-6 text-center">
      <div className="flex h-12 w-12 items-center justify-center rounded-full border border-danger/25 bg-danger/10 text-danger">
        <Icon name="alert" className="h-[22px] w-[22px]" />
      </div>
      <p className="text-[19px] font-extrabold leading-tight text-cream">Impossible de charger les données</p>
      <p className="text-[14px] leading-snug text-muted">Vérifiez votre connexion internet, puis réessayez.</p>
      <button onClick={onReessayer} className="btn-primary">Réessayer</button>
    </div>
  );
}
