// ============================================================
// tailwind.config.js
// Configuration Tailwind CSS v3 — design system CarMileAge.
//
// Les couleurs sémantiques (canvas, panel, raised, cream,
// muted, faint, amber, ember, danger, warning, success, info)
// sont définies via des variables CSS dans src/index.css.
// Elles supportent les modificateurs d'opacité de Tailwind :
//   bg-panel/80, border-white/[0.08], text-danger/90…
//
// ⚠️ N'utilisez que des paliers d'opacité valides pour les
// couleurs Tailwind standard (white/5, white/10, white/20…)
// ou la notation arbitraire (white/[0.07]) — sinon la classe
// n'est pas générée et la bordure retombe sur currentColor.
// ============================================================

/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,jsx}",
  ],

  theme: {
    extend: {
      // ── Couleurs sémantiques (pilotées par variables CSS) ─────────
      colors: {
        canvas:  "rgb(var(--c-canvas) / <alpha-value>)",
        panel:   "rgb(var(--c-panel) / <alpha-value>)",
        raised:  "rgb(var(--c-raised) / <alpha-value>)",
        cream:   "rgb(var(--c-cream) / <alpha-value>)",
        muted:   "rgb(var(--c-muted) / <alpha-value>)",
        faint:   "rgb(var(--c-faint) / <alpha-value>)",
        amber:   "rgb(var(--c-amber) / <alpha-value>)",
        ember:   "rgb(var(--c-ember) / <alpha-value>)",
        danger:  "rgb(var(--c-danger) / <alpha-value>)",
        warning: "rgb(var(--c-warning) / <alpha-value>)",
        success: "rgb(var(--c-success) / <alpha-value>)",
        info:    "rgb(var(--c-info) / <alpha-value>)",
      },

      // ── Polices ────────────────────────────────────────────────────
      fontFamily: {
        condensed: ["'Barlow Condensed'", "Arial Narrow", "sans-serif"],
        mono:      ["'JetBrains Mono'", "ui-monospace", "monospace"],
      },

      // ── Ombres ─────────────────────────────────────────────────────
      boxShadow: {
        glow: "0 10px 26px -10px rgb(245 166 35 / 0.55), inset 0 1px 0 rgb(255 255 255 / 0.35)",
        card: "inset 0 1px 0 0 rgb(255 255 255 / 0.04), 0 20px 40px -28px rgb(0 0 0 / 0.9)",
        dock: "0 18px 45px -12px rgb(0 0 0 / 0.85)",
      },

      // ── Animations ─────────────────────────────────────────────────
      keyframes: {
        slideDown: {
          "0%":   { top: "-10px", opacity: "0" },
          "100%": { top: "20px",  opacity: "1" },
        },
        slideUp: {
          "0%":   { transform: "translateY(100%)" },
          "100%": { transform: "translateY(0)" },
        },
        fadeIn: {
          "0%":   { opacity: "0", transform: "scale(0.96) translateY(4px)" },
          "100%": { opacity: "1", transform: "scale(1) translateY(0)" },
        },
      },
      animation: {
        slideDown: "slideDown 0.3s ease",
        slideUp:   "slideUp 0.25s ease",
        fadeIn:    "fadeIn 0.2s ease",
      },

      // ── Largeur max pour le layout mobile ──────────────────────────
      maxWidth: {
        mobile: "480px",
      },
    },
  },

  plugins: [],
};
