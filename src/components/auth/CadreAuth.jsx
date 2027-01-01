// ============================================================
// src/components/auth/CadreAuth.jsx
// Mise en page commune aux écrans affichés avant l'application
// (connexion, choix de la famille) : halos, marque, note de sécurité.
// ============================================================

import Icon from "../Icon";

export default function CadreAuth({ children }) {
  return (
    <div
      className="relative flex min-h-screen items-center justify-center overflow-hidden px-4 py-10"
      style={{ fontFamily: "'Barlow Condensed', sans-serif" }}
    >
      {/* Halos d'ambiance */}
      <div className="pointer-events-none absolute -top-36 left-1/2 h-[420px] w-[520px] -translate-x-1/2 rounded-full bg-amber/[0.11] blur-[110px]" />
      <div className="pointer-events-none absolute -bottom-40 right-[-120px] h-[360px] w-[420px] rounded-full bg-info/[0.06] blur-[110px]" />

      <div className="relative w-full max-w-[400px]">

        {/* ── Marque ──────────────────────────────────────────────── */}
        <div className="mb-8 flex flex-col items-center text-center">
          <div
            className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl text-[#1a1208] shadow-glow"
            style={{ background: "linear-gradient(135deg,#ffc45c 0%,#f5a623 45%,#ff7a2f 100%)" }}
          >
            <Icon name="gauge" className="h-8 w-8" strokeWidth={2.1} />
          </div>
          <h1 className="text-[34px] font-extrabold uppercase leading-none tracking-[0.08em] text-cream">
            Car<span className="text-amber">MileAge</span>
          </h1>
          <p className="mt-2.5 font-mono text-[11px] tracking-[0.08em] text-muted">
            Le carnet d'entretien de la famille
          </p>
        </div>

        {children}

        {/* Note de sécurité */}
        <p className="mt-5 flex items-center justify-center gap-1.5 font-mono text-[10px] text-faint">
          <Icon name="lock" className="h-3 w-3" />
          Données sécurisées par Supabase · Auth JWT
        </p>
      </div>
    </div>
  );
}

// Bandeau d'erreur ou d'information
export function Message({ type = "err", children }) {
  const err = type === "err";
  return (
    <div
      role={err ? "alert" : "status"}
      className={`mb-4 flex items-start gap-2 rounded-xl border px-3.5 py-3 text-[13px] leading-snug ${
        err ? "border-danger/25 bg-danger/10 text-danger" : "border-info/25 bg-info/10 text-info"
      }`}
    >
      <Icon name={err ? "alert" : "mail"} className="mt-px h-4 w-4 shrink-0" />
      <span>{children}</span>
    </div>
  );
}
