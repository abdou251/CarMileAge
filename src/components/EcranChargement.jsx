// ============================================================
// src/components/EcranChargement.jsx
// Écran affiché pendant le chargement initial (auth + données).
// Pastille de marque et anneau de chargement, centrés.
// ============================================================

import Icon from "./Icon";

export default function EcranChargement({ message = "Chargement…" }) {
  return (
    <div role="status" className="flex min-h-screen flex-col items-center justify-center gap-6 px-6">
      {/* Pastille de marque entourée de l'anneau de chargement */}
      <div className="relative flex h-24 w-24 items-center justify-center">
        <div className="absolute inset-0 animate-spin rounded-full border-2 border-white/10 border-t-amber" />
        <div
          className="flex h-12 w-12 items-center justify-center rounded-xl text-[#1a1208] shadow-glow"
          style={{ background: "linear-gradient(135deg,#ffc45c 0%,#f5a623 45%,#ff7a2f 100%)" }}
        >
          <Icon name="gauge" className="h-[26px] w-[26px]" strokeWidth={2.1} />
        </div>
      </div>
      <p className="text-center font-mono text-[10.5px] font-medium uppercase leading-relaxed tracking-[0.18em] text-faint">
        {message}
      </p>
    </div>
  );
}
