// ============================================================
// src/components/auth/PageFamille.jsx
// Affichée quand l'utilisateur est connecté mais n'appartient
// à aucune famille. Il peut :
//   - rejoindre une famille avec le code donné par un proche ;
//   - créer une nouvelle famille (un code est alors généré).
// ============================================================

import { useState } from "react";
import { useAuth } from "../../lib/AuthContext";
import { creerFamille, rejoindreFamille, deconnecter } from "../../lib/supabase";
import CadreAuth, { Message } from "./CadreAuth";

export default function PageFamille() {
  const { rafraichirFamille } = useAuth();
  const [code,    setCode]    = useState("");
  const [km,      setKm]      = useState("");
  const [erreur,  setErreur]  = useState("");
  const [enCours, setEnCours] = useState(false);

  const kmNombre = parseInt(km, 10);

  async function executer(action) {
    setErreur("");
    setEnCours(true);
    try {
      await action();
      await rafraichirFamille();   // App.jsx affiche alors l'application
    } catch (err) {
      const msg = err.message || "";
      if (msg.includes("CODE_INCONNU")) {
        setErreur("Ce code ne correspond à aucune famille. Vérifiez-le auprès de vos proches.");
      } else if (msg.includes("DEJA_MEMBRE")) {
        await rafraichirFamille(); // Déjà fait dans un autre onglet
      } else {
        console.error(err);
        setErreur("Une erreur est survenue. Réessayez.");
      }
    } finally {
      setEnCours(false);
    }
  }

  return (
    <CadreAuth>
      {erreur && <Message>{erreur}</Message>}

      {/* ── Rejoindre ───────────────────────────────────────────── */}
      <form
        className="card mb-4 rounded-3xl p-5 sm:p-6"
        onSubmit={e => { e.preventDefault(); executer(() => rejoindreFamille(code)); }}
      >
        <h2 className="text-[20px] font-extrabold leading-tight text-cream">Rejoindre ma famille</h2>
        <p className="mb-4 mt-1 text-[13px] leading-snug text-muted">
          Demandez le code à un membre : il se trouve dans son menu de profil.
        </p>
        <label htmlFor="famille-code" className="input-label mb-1.5">Code famille</label>
        <input
          id="famille-code"
          type="text"
          placeholder="ex : 7F3A91C2D04B"
          value={code}
          onChange={e => setCode(e.target.value.toUpperCase())}
          className="input-style mb-4 tracking-widest"
          autoComplete="off"
        />
        <button type="submit" disabled={enCours || !code.trim()} className="btn-primary">
          Rejoindre
        </button>
      </form>

      {/* ── Créer ───────────────────────────────────────────────── */}
      <form
        className="card rounded-3xl p-5 sm:p-6"
        onSubmit={e => { e.preventDefault(); executer(() => creerFamille(kmNombre)); }}
      >
        <h2 className="text-[20px] font-extrabold leading-tight text-cream">Créer une famille</h2>
        <p className="mb-4 mt-1 text-[13px] leading-snug text-muted">
          Vous êtes le premier ? Un code à partager avec vos proches sera généré.
        </p>
        <label htmlFor="famille-km" className="input-label mb-1.5">Kilométrage actuel de la voiture</label>
        <input
          id="famille-km"
          type="number"
          min="0"
          placeholder="ex : 120000"
          value={km}
          onChange={e => setKm(e.target.value)}
          className="input-style mb-4"
        />
        <button type="submit" disabled={enCours || !(kmNombre >= 0)} className="btn-secondary disabled:cursor-not-allowed disabled:opacity-40">
          Créer la famille
        </button>
      </form>

      <button
        onClick={() => deconnecter().catch(() => setErreur("La déconnexion a échoué. Réessayez."))}
        className="mx-auto mt-4 block cursor-pointer text-[13px] font-semibold text-muted underline-offset-4 hover:text-cream hover:underline"
      >
        Se déconnecter
      </button>
    </CadreAuth>
  );
}
