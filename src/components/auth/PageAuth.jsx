// ============================================================
// src/components/auth/PageAuth.jsx
// Page de connexion / inscription.
//
// Deux modes :
//   - "connexion"  : email + mot de passe + code famille
//   - "inscription": email + mot de passe + nom + couleur + code famille
//
// Le "code famille" est un identifiant court (ex: "BENALI2024")
// que tous les membres de la même famille utilisent pour
// partager les mêmes données. C'est simple et sans serveur.
//
// Props : aucune (la navigation se fait via onAuthChange)
// ============================================================

import { useState } from "react";
import { inscrire, connecter } from "../../lib/supabase";
import Icon from "../Icon";

// Couleurs disponibles pour les membres
const COULEURS = [
  "#E8A838", "#E86B8A", "#5BC4BF",
  "#7B8CDE", "#A8E86B", "#E87B5C",
  "#64B4FF", "#C87BE8",
];

const ONGLETS = [
  { k: "connexion",   l: "Connexion"   },
  { k: "inscription", l: "Inscription" },
];

export default function PageAuth() {
  const [mode,       setMode]       = useState("connexion"); // connexion | inscription
  const [email,      setEmail]      = useState("");
  const [mdp,        setMdp]        = useState("");
  const [nom,        setNom]        = useState("");
  const [couleur,    setCouleur]    = useState(COULEURS[0]);
  const [familleId,  setFamilleId]  = useState("");
  const [erreur,     setErreur]     = useState("");
  const [chargement, setChargement] = useState(false);

  async function handleSoumettre() {
    setErreur("");
    if (!email || !mdp || !familleId) {
      setErreur("Veuillez remplir tous les champs obligatoires.");
      return;
    }
    if (mode === "inscription" && !nom.trim()) {
      setErreur("Veuillez saisir votre prénom.");
      return;
    }
    if (mdp.length < 6) {
      setErreur("Le mot de passe doit contenir au moins 6 caractères.");
      return;
    }

    setChargement(true);
    try {
      if (mode === "inscription") {
        await inscrire({ email, motDePasse: mdp, nom, couleur, familleId });
      } else {
        await connecter({ email, motDePasse: mdp, familleId });
      }
      // La redirection est gérée automatiquement par AuthContext
      // qui détecte le changement de session
    } catch (err) {
      // Traduit les erreurs Supabase en français
      const msg = err.message || "";
      if (msg.includes("Invalid login credentials"))
        setErreur("Email ou mot de passe incorrect.");
      else if (msg.includes("User already registered"))
        setErreur("Cet email est déjà utilisé. Essayez de vous connecter.");
      else if (msg.includes("Email not confirmed"))
        setErreur("Vérifiez votre boîte mail pour confirmer votre compte.");
      else
        setErreur(msg || "Une erreur est survenue.");
    } finally {
      setChargement(false);
    }
  }

  // Soumission avec la touche Entrée
  function handleKeyDown(e) {
    if (e.key === "Enter") handleSoumettre();
  }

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

        {/* ── Onglets Connexion / Inscription ─────────────────────── */}
        <div className="mb-4 grid grid-cols-2 gap-1 rounded-2xl border border-white/[0.07] bg-panel/80 p-1">
          {ONGLETS.map(({ k, l }) => {
            const actif = mode === k;
            return (
              <button
                key={k}
                onClick={() => { setMode(k); setErreur(""); }}
                aria-pressed={actif}
                className={`cursor-pointer rounded-xl border-0 py-2.5 text-[14px] font-bold uppercase tracking-[0.12em] transition-all duration-200 ${
                  actif
                    ? "bg-amber/[0.14] text-amber shadow-[inset_0_0_0_1px_rgb(var(--c-amber)/0.28)]"
                    : "bg-transparent text-faint hover:text-muted"
                }`}
              >
                {l}
              </button>
            );
          })}
        </div>

        {/* ── Formulaire ──────────────────────────────────────────── */}
        <div className="card rounded-3xl p-5 sm:p-6" onKeyDown={handleKeyDown}>

          {/* Prénom (inscription seulement) */}
          {mode === "inscription" && (
            <div className="mb-4">
              <label className="input-label mb-1.5">Votre prénom</label>
              <input
                type="text"
                placeholder="ex : Karim"
                value={nom}
                onChange={e => setNom(e.target.value)}
                className="input-style"
                autoComplete="given-name"
              />
            </div>
          )}

          {/* Couleur (inscription seulement) */}
          {mode === "inscription" && (
            <div className="mb-4">
              <label className="input-label mb-2">Votre couleur</label>
              <div className="flex flex-wrap gap-2.5">
                {COULEURS.map(c => {
                  const actif = couleur === c;
                  return (
                    <button
                      key={c}
                      onClick={() => setCouleur(c)}
                      aria-label={`Choisir la couleur ${c}`}
                      aria-pressed={actif}
                      className={`h-8 w-8 cursor-pointer rounded-full border-0 transition-all duration-200 ${
                        actif ? "scale-110 ring-2 ring-cream/85 ring-offset-2 ring-offset-panel" : "opacity-75 hover:scale-105 hover:opacity-100"
                      }`}
                      style={{ background: c }}
                    />
                  );
                })}
              </div>
            </div>
          )}

          {/* Email */}
          <div className="mb-4">
            <label className="input-label mb-1.5">Email</label>
            <input
              type="email"
              placeholder="votre@email.com"
              value={email}
              onChange={e => setEmail(e.target.value)}
              className="input-style"
              autoComplete="email"
            />
          </div>

          {/* Mot de passe */}
          <div className="mb-4">
            <label className="input-label mb-1.5">Mot de passe</label>
            <input
              type="password"
              placeholder="minimum 6 caractères"
              value={mdp}
              onChange={e => setMdp(e.target.value)}
              className="input-style"
              autoComplete={mode === "inscription" ? "new-password" : "current-password"}
            />
          </div>

          {/* Code famille */}
          <div className="mb-2">
            <label className="input-label mb-1.5">Code famille</label>
            <input
              type="text"
              placeholder="ex : BENALI2024"
              value={familleId}
              onChange={e => setFamilleId(e.target.value.toUpperCase().replace(/\s/g, ""))}
              className="input-style uppercase tracking-widest"
              autoComplete="off"
            />
          </div>

          {/* Explication du code famille */}
          <p className="mb-4 text-[11px] leading-relaxed text-faint">
            {mode === "inscription"
              ? "Choisissez un code unique pour votre famille (ex : NOM + ANNÉE). Tous les membres utiliseront ce même code."
              : "Utilisez le même code que les autres membres de votre famille."
            }
          </p>

          {/* Message d'erreur */}
          {erreur && (
            <div className="mb-4 flex items-start gap-2 rounded-xl border border-danger/25 bg-danger/10 px-3.5 py-3 text-[13px] leading-snug text-danger">
              <Icon name="alert" className="mt-px h-4 w-4 shrink-0" />
              <span>{erreur}</span>
            </div>
          )}

          {/* Bouton soumettre */}
          <button
            onClick={handleSoumettre}
            disabled={chargement}
            className="btn-primary w-full"
          >
            {chargement
              ? "Chargement…"
              : mode === "connexion" ? "Se connecter" : "Créer mon compte"
            }
          </button>
        </div>

        {/* Note de sécurité */}
        <p className="mt-5 flex items-center justify-center gap-1.5 font-mono text-[10px] text-faint">
          <Icon name="lock" className="h-3 w-3" />
          Données sécurisées par Supabase · Auth JWT
        </p>
      </div>
    </div>
  );
}
