// ============================================================
// src/components/auth/PageAuth.jsx
// Page de connexion / inscription.
//
// Deux modes :
//   - "connexion"  : email + mot de passe
//   - "inscription": prénom + couleur + email + mot de passe
//
// Le choix de la famille se fait ensuite, dans PageFamille.
//
// Props : aucune (la navigation se fait via onAuthChange)
// ============================================================

import { useState } from "react";
import { inscrire, connecter } from "../../lib/supabase";
import CadreAuth, { Message } from "./CadreAuth";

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
  const [erreur,     setErreur]     = useState("");
  const [info,       setInfo]       = useState("");
  const [chargement, setChargement] = useState(false);

  async function handleSoumettre() {
    if (chargement) return;
    setErreur("");
    setInfo("");
    if (!email || !mdp) {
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
        const { session } = await inscrire({ email, motDePasse: mdp, nom: nom.trim(), couleur });
        // Pas de session : Supabase attend la confirmation de l'email
        if (!session) {
          setMode("connexion");
          setMdp("");
          setInfo(`Un email de confirmation a été envoyé à ${email}. Cliquez sur le lien reçu, puis connectez-vous.`);
        }
      } else {
        await connecter({ email, motDePasse: mdp });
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
    <CadreAuth>
        {/* ── Onglets Connexion / Inscription ─────────────────────── */}
        <div className="mb-4 grid grid-cols-2 gap-1 rounded-2xl border border-white/[0.07] bg-panel/80 p-1">
          {ONGLETS.map(({ k, l }) => {
            const actif = mode === k;
            return (
              <button
                key={k}
                onClick={() => { setMode(k); setErreur(""); setInfo(""); }}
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

          {info   && <Message type="info">{info}</Message>}
          {erreur && <Message>{erreur}</Message>}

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
    </CadreAuth>
  );
}
