// ============================================================
// components/Toast.jsx
// Petit message de confirmation ou d'erreur qui apparaît
// en haut de l'écran pendant 3 secondes puis disparaît.
//
// Props :
//   toast → null (rien à afficher) OU { msg: string, type: "ok"|"err" }
//
// Exemple d'utilisation dans App.jsx :
//   <Toast toast={toast} />
//
// Le composant n'affiche rien si toast est null.
// ============================================================

import Icon from "./Icon";

export default function Toast({ toast }) {
  // Si pas de toast, on n'affiche rien du tout
  if (!toast) return null;

  const estErreur = toast.type === "err";

  return (
    // w-max : sans lui, left-1/2 limiterait la largeur à la moitié de l'écran
    <div
      role={estErreur ? "alert" : "status"}
      className={`fixed left-1/2 top-5 z-[999] flex w-max max-w-[92vw] -translate-x-1/2 animate-slideDown items-center gap-2.5 rounded-2xl border bg-raised/95 px-4 py-3 shadow-xl backdrop-blur-xl ${
        estErreur ? "border-danger/30" : "border-success/25"
      }`}
      style={{ fontFamily: "'Barlow Condensed', sans-serif" }}
    >
      <span
        className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full ${
          estErreur ? "bg-danger/15 text-danger" : "bg-success/15 text-success"
        }`}
      >
        <Icon name={estErreur ? "alert" : "check"} className="h-3.5 w-3.5" strokeWidth={2.4} />
      </span>
      <span className="min-w-0 break-words text-[12.5px] font-medium leading-snug tracking-wide text-cream">
        {toast.msg}
      </span>
    </div>
  );
}
