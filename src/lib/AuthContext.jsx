// ============================================================
// src/lib/AuthContext.jsx
// Contexte React pour l'authentification.
//
// Pourquoi un contexte ?
//   La session utilisateur doit être accessible partout dans
//   l'app (App.jsx, composants, hooks...). Le Context API de
//   React permet de partager cette valeur sans "prop drilling"
//   (passer la prop à travers chaque composant intermédiaire).
//
// Utilisation dans un composant :
//   import { useAuth } from "../lib/AuthContext";
//   const { session, profil } = useAuth();
// ============================================================

import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { supabase, onAuthChange, chargerProfil, chargerFamille } from "./supabase";

// Création du contexte avec valeur par défaut null
const AuthContext = createContext(null);

// Provider : enveloppe toute l'application dans App.jsx
export function AuthProvider({ children }) {
  const [session, setSession] = useState(undefined); // undefined = chargement initial
  const [profil,  setProfil]  = useState(null);
  const [famille, setFamille] = useState(undefined); // undefined = chargement, null = aucune
  const [erreurFamille, setErreurFamille] = useState(false);

  useEffect(() => {
    // Charge la session existante au démarrage (depuis localStorage)
    supabase.auth.getSession().then(({ data: { session } }) => setSession(session));

    // Écoute les changements (connexion, déconnexion, refresh token)
    const { data: { subscription } } = onAuthChange(setSession);

    // Nettoyage à la destruction du composant
    return () => subscription.unsubscribe();
  }, []);

  // Recharge la famille (après création, adhésion ou départ).
  // En cas d'erreur, famille n'est PAS mise à null : on croirait sinon que
  // l'utilisateur n'a pas de famille et on lui proposerait d'en créer une.
  const rafraichirFamille = useCallback(async () => {
    setErreurFamille(false);
    try {
      setFamille(await chargerFamille());
    } catch (err) {
      console.error("Erreur famille:", err);
      setErreurFamille(true);
    }
  }, []);

  // Dépend de l'id et non de la session : celle-ci change à chaque refresh token
  const userId = session?.user?.id;
  useEffect(() => {
    setProfil(null);
    setFamille(undefined);
    if (!userId) return;
    chargerProfil().then(setProfil).catch(err => console.error("Erreur profil:", err));
    rafraichirFamille();
  }, [userId, rafraichirFamille]);

  const valeur = {
    session,                                   // Session Supabase (ou null)
    profil,                                    // Profil { id, nom, couleur } (ou null)
    famille,                                   // { id, code }, null ou undefined
    erreurFamille,                             // true si le chargement a échoué
    rafraichirFamille,
    estConnecte: !!session,                    // Boolean pratique
    chargementAuth: session === undefined,     // true pendant le chargement initial
  };

  return (
    <AuthContext.Provider value={valeur}>
      {children}
    </AuthContext.Provider>
  );
}

// Hook pour consommer le contexte facilement
export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth doit être utilisé dans <AuthProvider>");
  return ctx;
}
