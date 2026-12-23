// ============================================================
// components/Navigation.jsx
// Dock de navigation flottant en bas de l'écran.
// Chaque bouton correspond à un onglet de l'application.
//
// Props :
//   vue        → l'onglet actuellement actif (string)
//   setVue     → fonction pour changer d'onglet
//   nbUrgent   → affiche un point rouge sur "Pièces" si > 0
//   emailOk    → si false, affiche un point rouge sur "Email"
//                pour inviter l'utilisateur à le configurer
// ============================================================

import Icon from "./Icon";

// Liste des onglets de la navigation
// k = clé interne, icon = icône SVG, l = label affiché
const ONGLETS = [
  { k: "tableau", icon: "gauge",   l: "Tableau" },
  { k: "kilom",   icon: "pin",     l: "Km"      },
  { k: "pieces",  icon: "wrench",  l: "Pièces"  },
  { k: "journal", icon: "journal", l: "Journal" },
  { k: "config",  icon: "mail",    l: "Email"   },
];

export default function Navigation({ vue, setVue, nbUrgent, emailOk }) {
  return (
    <div
      className="pointer-events-none fixed inset-x-0 bottom-0 z-50 mx-auto w-full max-w-[480px] px-3 pb-3"
      style={{ paddingBottom: "max(0.75rem, env(safe-area-inset-bottom))" }}
    >
      <nav
        aria-label="Navigation principale"
        className="pointer-events-auto grid grid-cols-5 gap-1 rounded-[22px] border border-white/[0.08] bg-panel/90 p-1.5 shadow-dock backdrop-blur-xl"
        style={{ fontFamily: "'Barlow Condensed', sans-serif" }}
      >
        {ONGLETS.map(({ k, icon, l }) => {
          const actif = vue === k;

          // Point d'alerte rouge sur l'onglet concerné
          const afficherPoint = (k === "pieces" && nbUrgent > 0)
                             || (k === "config" && !emailOk);

          return (
            <button
              key={k}
              onClick={() => setVue(k)}
              aria-current={actif ? "page" : undefined}
              className={`relative flex min-h-[52px] cursor-pointer flex-col items-center justify-center gap-1 rounded-2xl px-1 py-2 text-[11px] font-bold uppercase leading-none tracking-[0.08em] transition-all duration-200 ${
                actif
                  ? "bg-amber/[0.13] text-amber shadow-[inset_0_0_0_1px_rgb(var(--c-amber)/0.24)]"
                  : "text-faint hover:bg-white/[0.04] hover:text-muted"
              }`}
            >
              <Icon
                name={icon}
                className={`h-[19px] w-[19px] ${actif ? "" : "opacity-85"}`}
                strokeWidth={actif ? 2.2 : 1.8}
              />
              <span>{l}</span>

              {afficherPoint && (
                <span className="absolute right-[20%] top-2 h-1.5 w-1.5 rounded-full bg-danger shadow-[0_0_0_2px_rgb(var(--c-panel))]" />
              )}
            </button>
          );
        })}
      </nav>
    </div>
  );
}
