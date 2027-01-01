// ============================================================
// src/App.jsx — Composant racine avec authentification
//
// Flux de l'application :
//
//   1. Démarrage → AuthProvider vérifie s'il y a une session
//   2. Pas connecté  → afficher <PageAuth> (login/register)
//   3. Connecté sans famille → <PageFamille> (créer / rejoindre)
//   4. Connecté avec famille → charger ses données
//   5. Données prêtes → afficher le tableau de bord
//
// L'AuthProvider (dans main.jsx) enveloppe toute l'app et
// rend la session accessible via useAuth() partout.
// ============================================================

import { useState }         from "react";
import { useAuth }          from "./lib/AuthContext";
import { deconnecter, quitterFamille } from "./lib/supabase";
import { useAppState }      from "./hooks/useAppState";

// Auth
import PageAuth             from "./components/auth/PageAuth";
import PageFamille          from "./components/auth/PageFamille";
import EcranChargement      from "./components/EcranChargement";
import EcranErreur          from "./components/EcranErreur";

// UI globaux
import Header               from "./components/Header";
import Navigation           from "./components/Navigation";
import Toast                from "./components/Toast";
import ConfirmModal         from "./components/ConfirmModal";
import RemplModal           from "./components/RemplModal";
import Icon                 from "./components/Icon";

// Vues
import VueTableau           from "./components/VueTableau";
import VueKilometrage       from "./components/VueKilometrage";
import VuePieces            from "./components/VuePieces";
import VueJournal           from "./components/VueJournal";
import VueConfig            from "./components/VueConfig";

export default function App() {
  const { estConnecte, chargementAuth, profil, famille, erreurFamille, rafraichirFamille } = useAuth();

  // ── Si l'auth est en cours de vérification ──────────────────────────────
  if (chargementAuth) {
    return <EcranChargement message="Vérification de la session…" />;
  }

  // ── Si l'utilisateur n'est pas connecté → page d'auth ──────────────────
  if (!estConnecte) {
    return <PageAuth />;
  }

  // ── Famille : erreur, chargement, ou aucune ────────────────────────────
  if (erreurFamille) return <EcranErreur onReessayer={rafraichirFamille} />;
  if (famille === undefined) return <EcranChargement message="Chargement de la famille…" />;
  if (famille === null) return <PageFamille />;

  // ── Sinon → application principale (key : repart de zéro si on change) ──
  return (
    <AppPrincipale
      key={famille.id}
      profil={profil}
      famille={famille}
      onFamilleQuittee={rafraichirFamille}
    />
  );
}

// ── Composant interne : application principale (une fois connecté) ─────────
function AppPrincipale({ profil, famille, onFamilleQuittee }) {
  // Toutes les données et actions depuis Supabase
  const {
    kmActuel, pieces, rempl, journal, config, membres, couleurs,
    chargement, erreurChargement, toast, emailStatus,
    nbUrgent, nbBientot, nbInconnu, emailConfigured,
    chargerTout, enregistrerKm, remplacerPiece, ajouterPiece,
    supprimerPiece, supprimerJournal, sauvegarderConfig,
    envoyerNotifications, getStatut, showToast,
  } = useAppState(famille.id);

  // ── État UI ─────────────────────────────────────────────────────────────
  const [vue,              setVue]              = useState("tableau");
  const [pieceARemplacer,  setPieceARemplacer]  = useState(null);
  const [pieceASupprimer,  setPieceASupprimer]  = useState(null);
  const [journalASupprimer,setJournalASupprimer]= useState(null);
  const [showMenu,         setShowMenu]         = useState(false);
  const [confirmerDepart,  setConfirmerDepart]  = useState(false);

  // ── Chargement initial des données ──────────────────────────────────────
  if (chargement) {
    return <EcranChargement message="Chargement des données…" />;
  }

  if (erreurChargement) {
    return <EcranErreur onReessayer={chargerTout} />;
  }

  async function copierCode() {
    try {
      await navigator.clipboard.writeText(famille.code);
      showToast("Code copié");
    } catch {
      showToast("Copie impossible : recopiez le code affiché", "err");
    }
  }

  async function quitter() {
    setConfirmerDepart(false);
    try {
      await quitterFamille();
      await onFamilleQuittee();
    } catch (err) {
      console.error(err);
      showToast("Impossible de quitter la famille", "err");
    }
  }

  async function seDeconnecter() {
    setShowMenu(false);
    try {
      await deconnecter();
    } catch (err) {
      console.error(err);
      showToast("La déconnexion a échoué", "err");
    }
  }

  const initiale = (profil?.nom || "?").trim().charAt(0).toUpperCase() || "?";

  return (
    <div className="relative mx-auto min-h-screen max-w-[480px] bg-canvas/60 sm:border-x sm:border-white/[0.04]"
         style={{ fontFamily: "'Barlow Condensed', sans-serif" }}>

      {/* Texture de bruit très discrète */}
      <div className="pointer-events-none fixed inset-0 z-0 opacity-[0.035]"
           style={{ backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E")` }}
      />

      {/* ── Composants globaux ──────────────────────────────────────────── */}
      <Toast toast={toast} />

      {/* Montée à l'ouverture : le formulaire repart toujours de zéro.
          Ne se ferme que si l'enregistrement a réussi. */}
      {pieceARemplacer && (
        <RemplModal
          piece={pieceARemplacer}
          kmActuel={kmActuel}
          membres={membres}
          moi={profil?.id}
          onConfirm={async params => { if (await remplacerPiece(params)) setPieceARemplacer(null); }}
          onClose={() => setPieceARemplacer(null)}
        />
      )}

      <ConfirmModal
        ouvert={!!pieceASupprimer}
        titre="Supprimer la pièce ?"
        message="L'historique de remplacement sera perdu."
        onOui={() => { supprimerPiece(pieceASupprimer); setPieceASupprimer(null); }}
        onNon={() => setPieceASupprimer(null)}
      />

      <ConfirmModal
        ouvert={!!journalASupprimer}
        titre="Supprimer l'entrée ?"
        message="Cette action est irréversible."
        onOui={() => { supprimerJournal(journalASupprimer); setJournalASupprimer(null); }}
        onNon={() => setJournalASupprimer(null)}
      />

      <ConfirmModal
        ouvert={confirmerDepart}
        titre="Quitter la famille ?"
        message={`Vous ne verrez plus ses données. Notez le code ${famille.code} : il sera nécessaire pour revenir.`}
        libelle="Quitter"
        onOui={quitter}
        onNon={() => setConfirmerDepart(false)}
      />

      {/* ── Menu utilisateur (code famille, déconnexion) ─────────────────────────────── */}
      {showMenu && (
        <div
          className="fixed inset-0 z-[150] bg-black/50 backdrop-blur-[2px]"
          onClick={() => setShowMenu(false)}
        >
          <div
            className="card absolute right-4 top-[72px] w-60 animate-fadeIn overflow-hidden !rounded-2xl"
            style={{ fontFamily: "'Barlow Condensed', sans-serif" }}
            onClick={e => e.stopPropagation()}
          >
            {/* Info utilisateur */}
            <div className="flex items-center gap-3 border-b border-white/[0.06] px-4 py-3.5">
              <span
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[14px] font-extrabold text-[#10131b]"
                style={{ background: profil?.couleur || "#E8A838" }}
              >
                {initiale}
              </span>
              <div className="min-w-0">
                <div className="truncate text-[16px] font-bold leading-tight text-cream">
                  {profil?.nom || "Membre"}
                </div>
                <div className="mt-0.5 font-mono text-[10px] text-faint">
                  Membre de la famille
                </div>
              </div>
            </div>
            {/* Code à partager pour inviter un proche */}
            <div className="border-b border-white/[0.06] px-4 py-3.5">
              <div className="eyebrow">Code famille</div>
              <div className="mt-1.5 select-all font-mono text-[15px] tracking-[0.08em] text-cream">{famille.code}</div>
              <p className="mt-1.5 text-[12px] leading-snug text-muted">
                Donnez-le uniquement à vos proches : il donne accès à toutes vos données.
              </p>
              <div className="mt-2.5 flex items-center gap-4 text-[13px] font-bold">
                <button onClick={copierCode} className="cursor-pointer text-amber hover:underline">Copier</button>
                <button onClick={() => { setShowMenu(false); setConfirmerDepart(true); }} className="cursor-pointer text-muted hover:text-cream hover:underline">
                  Quitter la famille
                </button>
              </div>
            </div>
            {/* Bouton déconnexion */}
            <button
              onClick={seDeconnecter}
              className="flex w-full cursor-pointer items-center gap-2.5 px-4 py-3 text-left text-[14px] font-bold uppercase tracking-[0.08em] text-danger transition-colors hover:bg-danger/10"
            >
              <Icon name="logout" className="h-4 w-4" />
              Se déconnecter
            </button>
          </div>
        </div>
      )}

      <div className="relative z-10 pb-[112px]">

        {/* Header avec avatar cliquable */}
        <div className="sticky top-0 z-40">
          <div className="flex items-center border-b border-white/[0.06] bg-canvas/85 backdrop-blur-xl">
            <div className="min-w-0 flex-1">
              <Header
                kmActuel={kmActuel}
                nbPieces={pieces.length}
                nbUrgent={nbUrgent}
                nbBientot={nbBientot}
                nbInconnu={nbInconnu}
                emailConfigured={emailConfigured}
              />
            </div>

            {/* Avatar du membre connecté */}
            <button
              onClick={() => setShowMenu(v => !v)}
              aria-label="Ouvrir le menu du profil"
              aria-expanded={showMenu}
              className="mr-4 flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full border-0 text-[15px] font-extrabold text-[#10131b] transition-transform duration-200 hover:scale-105 active:scale-95"
              style={{
                background: profil?.couleur || "#E8A838",
                boxShadow: "0 0 0 2px rgb(var(--c-canvas)), 0 0 0 3.5px rgb(255 255 255 / 0.16)",
              }}
              title={profil?.nom || "Menu"}
            >
              {initiale}
            </button>
          </div>
        </div>

        {/* ── Vues ─────────────────────────────────────────────────────── */}
        {vue === "tableau" && (
          <VueTableau
            kmActuel={kmActuel}
            pieces={pieces}
            rempl={rempl}
            journal={journal}
            nbUrgent={nbUrgent}
            nbBientot={nbBientot}
            nbInconnu={nbInconnu}
            couleurs={couleurs}
            onRemplacer={setPieceARemplacer}
            calculerStatut={getStatut}
          />
        )}
        {vue === "kilom" && (
          <VueKilometrage
            kmActuel={kmActuel}
            membres={membres}
            moi={profil?.id}
            onEnregistrer={enregistrerKm}
          />
        )}
        {vue === "pieces" && (
          <VuePieces
            pieces={pieces}
            rempl={rempl}
            calculerStatut={getStatut}
            onRemplacer={setPieceARemplacer}
            onAjouter={ajouterPiece}
            onSupprimer={setPieceASupprimer}
          />
        )}
        {vue === "journal" && (
          <VueJournal journal={journal} couleurs={couleurs} onSupprimer={setJournalASupprimer} />
        )}
        {vue === "config" && (
          <VueConfig
            config={config}
            emailStatus={emailStatus}
            onSauvegarder={sauvegarderConfig}
            onEnvoyer={envoyerNotifications}
          />
        )}
      </div>

      <Navigation
        vue={vue}
        setVue={setVue}
        nbUrgent={nbUrgent}
        emailOk={emailConfigured}
      />
    </div>
  );
}
