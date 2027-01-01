// ============================================================
// components/Header.jsx
// Barre du haut de l'application, toujours visible (sticky).
// Affiche :
//   - La marque CarMileAge (pastille instrument + wordmark)
//   - Le kilométrage actuel et le nombre de pièces suivies
//   - Une pastille d'état principale (urgences / bientôt / OK)
//   - Un indicateur discret des notifications email
//
// Props reçues depuis App.jsx :
//   kmActuel        → nombre (ex: 315000)
//   nbPieces        → nombre total de pièces suivies
//   nbUrgent        → nombre de pièces en état urgent
//   nbBientot       → nombre de pièces bientôt à remplacer
//   nbInconnu       → nombre de pièces sans historique
//   emailConfigured → boolean (email configuré ou non)
// ============================================================

import Icon from "./Icon";

export default function Header({ kmActuel, nbPieces, nbUrgent, nbBientot, nbInconnu, emailConfigured }) {
  const toutVaBien = nbUrgent === 0 && nbBientot === 0;

  return (
    <header className="flex items-center justify-between gap-2 px-4 py-3">

      {/* ── Marque + sous-titre ─────────────────────────────────── */}
      <div className="flex min-w-0 items-center gap-2.5">
        <div
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] text-[#1a1208] shadow-glow"
          style={{ background: "linear-gradient(135deg,#ffc45c 0%,#f5a623 45%,#ff7a2f 100%)" }}
        >
          <Icon name="gauge" className="h-[22px] w-[22px]" strokeWidth={2.1} />
        </div>

        <div className="min-w-0">
          <div className="truncate text-[20px] font-extrabold uppercase leading-none tracking-[0.07em] text-cream"
               style={{ fontFamily: "'Barlow Condensed', sans-serif" }}>
            Car<span className="text-amber">MileAge</span>
          </div>
          <div className="mt-1 truncate whitespace-nowrap font-mono text-[10px] leading-none tracking-[0.04em] text-faint">
            {kmActuel.toLocaleString("fr-FR")} KM
            <span className="hidden min-[400px]:inline">
              <span className="mx-1.5 text-white/20">·</span>
              {nbPieces} PIÈCE{nbPieces !== 1 ? "S" : ""}
            </span>
          </div>
        </div>
      </div>

      {/* ── Pastille d'état ─────────────────────────────────────── */}
      <div className="flex shrink-0 flex-col items-end gap-1.5">

        {nbUrgent > 0 ? (
          <span className="badge-rouge">
            <span className="relative flex h-1.5 w-1.5">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-danger opacity-60" />
              <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-danger" />
            </span>
            {nbUrgent} urgent{nbUrgent > 1 ? "s" : ""}
          </span>
        ) : nbBientot > 0 ? (
          <span className="badge-orange">
            <span className="h-1.5 w-1.5 rounded-full bg-warning" />
            {nbBientot} bientôt
          </span>
        ) : nbInconnu > 0 ? (
          <span className="badge-bleu">{nbInconnu} à saisir</span>
        ) : (
          <span className="badge-vert">
            <Icon name="check" className="h-3 w-3" strokeWidth={2.4} />
            Tout va bien
          </span>
        )}

        {/* Ligne secondaire : bientôt (si urgents aussi) + email */}
        {(!toutVaBien || emailConfigured) && (
          <div className="flex items-center gap-2 font-mono text-[9.5px] leading-none text-faint">
            {nbUrgent > 0 && nbBientot > 0 && (
              <span className="text-warning/90">{nbBientot} bientôt</span>
            )}
            {nbUrgent > 0 && nbBientot > 0 && emailConfigured && (
              <span className="text-white/15">·</span>
            )}
            {emailConfigured && (
              <span
                className="inline-flex items-center gap-1 text-info/85"
                title="Notifications email actives"
                aria-label="Notifications email actives"
              >
                <Icon name="mail" className="h-3 w-3" />
              </span>
            )}
          </div>
        )}
      </div>
    </header>
  );
}
