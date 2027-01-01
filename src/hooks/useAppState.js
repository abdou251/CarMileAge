// ============================================================
// src/hooks/useAppState.js
// Hook central — toutes les données viennent maintenant
// de Supabase au lieu de localStorage.
//
// Flux de données :
//   1. Au montage → charger toutes les données de la famille
//   2. Action utilisateur → enregistrer dans Supabase, puis mettre
//      à jour l'état local React
//   3. Realtime → Supabase envoie les changements des autres
//      membres en temps réel
//
// Kilométrage et remplacements passent par des fonctions SQL qui
// écrivent la donnée ET le journal ensemble : l'affichage n'est
// mis à jour qu'une fois l'enregistrement confirmé.
// ============================================================

import { useState, useEffect, useCallback } from "react";
import {
  supabase,
  chargerConfig, chargerPieces, chargerRemplacements, chargerJournal, chargerMembres,
  enregistrerKm as dbEnregistrerKm, sauvegarderConfigEmail,
  ajouterPiece as dbAjouterPiece, supprimerPiece as dbSupprimerPiece,
  enregistrerRemplacement, supprimerJournal as dbSupprimerJournal,
  reserverAlertes, libererAlertes,
} from "../lib/supabase";
import { calculerStatut, loadEmailJS, fmtDate, today } from "../utils";

export function useAppState(familleId) {
  // ── État des données ────────────────────────────────────────────────────
  const [kmActuel,  setKmActuel]  = useState(0);
  const [pieces,    setPieces]    = useState([]);
  const [rempl,     setRempl]     = useState({});
  const [journal,   setJournal]   = useState([]);
  const [membres,   setMembres]   = useState([]);
  const [config,    setConfig]    = useState({
    serviceId: "", templateId: "", publicKey: "",
    emailTo: "", notifUrgent: true, notifBientot: true,
  });

  // ── État UI ─────────────────────────────────────────────────────────────
  const [chargement, setChargement] = useState(true);  // premier chargement
  const [erreurChargement, setErreurChargement] = useState(false);
  const [toast,      setToast]      = useState(null);
  const [emailStatus,setEmailStatus]= useState(null);

  // ── Toast helper ────────────────────────────────────────────────────────
  function showToast(msg, type = "ok") {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3000);
  }

  // Ajoute une entrée en tête du journal. L'entrée peut arriver deux fois
  // (réponse de notre requête + temps réel) : on ignore la seconde.
  const ajouterEntree = useCallback(brute => {
    const entree = normaliserEntreeJournal(brute);
    setJournal(j => j.some(e => e.id === entree.id) ? j : [entree, ...j]);
  }, []);

  // ── Chargement initial de toutes les données ────────────────────────────
  const chargerTout = useCallback(async () => {
    setChargement(true);
    setErreurChargement(false);
    try {
      // Chargement en parallèle pour aller plus vite
      const [cfg, pcs, rpl, jnl, mbr] = await Promise.all([
        chargerConfig(familleId),
        chargerPieces(familleId),
        chargerRemplacements(familleId),
        chargerJournal(familleId),
        chargerMembres(familleId),
      ]);
      if (!cfg) throw new Error("Configuration de la famille introuvable");

      setKmActuel(cfg.km_actuel);
      setConfig({
        serviceId:   cfg.email_service   || "",
        templateId:  cfg.email_template  || "",
        publicKey:   cfg.email_pubkey    || "",
        emailTo:     cfg.email_to        || "",
        notifUrgent: cfg.notif_urgent,
        notifBientot:cfg.notif_bientot,
      });
      setPieces(pcs);
      setRempl(rpl);
      setJournal(jnl.map(normaliserEntreeJournal));
      setMembres(mbr);
    } catch (err) {
      console.error("Erreur chargement:", err);
      setErreurChargement(true);
    } finally {
      setChargement(false);
    }
  }, [familleId]);

  useEffect(() => { chargerTout(); }, [chargerTout]);

  // ── Realtime : écoute les changements en temps réel ────────────────────
  // Quand un autre membre enregistre un km ou un remplacement,
  // la page se met à jour automatiquement sans rechargement.
  useEffect(() => {
    const filter = `famille_id=eq.${familleId}`;
    const signaler = err => console.error("Erreur temps réel:", err);
    const rechargerPieces = () => chargerPieces(familleId).then(setPieces).catch(signaler);

    const channel = supabase
      .channel(`famille_${familleId}`)

      // Changements de config (km actuel)
      .on("postgres_changes",
        { event: "UPDATE", schema: "public", table: "config_voiture", filter },
        payload => setKmActuel(payload.new.km_actuel))

      // Nouveaux remplacements
      .on("postgres_changes",
        { event: "INSERT", schema: "public", table: "remplacements", filter },
        () => chargerRemplacements(familleId).then(setRempl).catch(signaler))

      // Nouvelles entrées de journal
      .on("postgres_changes",
        { event: "INSERT", schema: "public", table: "journal_km", filter },
        payload => ajouterEntree(payload.new))

      // Pièces ajoutées ou modifiées
      .on("postgres_changes",
        { event: "INSERT", schema: "public", table: "pieces", filter }, rechargerPieces)
      .on("postgres_changes",
        { event: "UPDATE", schema: "public", table: "pieces", filter }, rechargerPieces)

      // Suppressions : Supabase ne sait pas les filtrer et n'envoie que l'id,
      // on retire donc simplement la ligne si on la connaît.
      .on("postgres_changes",
        { event: "DELETE", schema: "public", table: "journal_km" },
        payload => setJournal(j => j.filter(e => e.id !== payload.old.id)))
      .on("postgres_changes",
        { event: "DELETE", schema: "public", table: "pieces" },
        payload => setPieces(p => p.filter(x => x.id !== payload.old.id)))

      .subscribe();

    // Nettoyage : désabonner quand le composant se démonte
    return () => { supabase.removeChannel(channel); };
  }, [familleId, ajouterEntree]);

  const emailConfigured = !!(config.serviceId && config.templateId && config.publicKey && config.emailTo);

  // ── Notifications auto quand km ou remplacements changent ───────────────
  useEffect(() => {
    if (emailConfigured) envoyerAlertesAuto();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [kmActuel, rempl]);

  // ── ACTIONS ─────────────────────────────────────────────────────────────
  // Chaque action retourne true si l'enregistrement a réussi, pour que les
  // formulaires ne se vident / ferment que dans ce cas.

  async function enregistrerKm({ km, date, membre, note, correction }) {
    try {
      const entree = await dbEnregistrerKm({ km, date, membre, note, correction });
      setKmActuel(km);
      ajouterEntree(entree);
      showToast(`Kilométrage mis à jour : ${km.toLocaleString("fr-FR")} km`);
      return true;
    } catch (err) {
      console.error(err);
      // Un autre membre a pu enregistrer un km plus élevé entre-temps
      showToast(err.message?.includes("KM_INVALIDE")
        ? "Le kilométrage doit être supérieur à l'actuel"
        : "Erreur lors de la sauvegarde", "err");
      return false;
    }
  }

  async function remplacerPiece({ piece, km, date, membre, note }) {
    try {
      const entree = await enregistrerRemplacement({ piece, km, date, membre, note });
      ajouterEntree(entree);
      showToast(`${piece.nom} remplacé(e)`);
    } catch (err) {
      console.error(err);
      showToast("Erreur lors de la sauvegarde", "err");
      return false;
    }
    // Relit la base : une saisie plus ancienne ne doit pas remplacer la dernière
    try {
      setRempl(await chargerRemplacements(familleId));
    } catch (err) {
      console.error(err);
      showToast("Enregistré, mais l'affichage n'a pas pu être actualisé", "err");
    }
    return true;
  }

  async function ajouterPiece({ nom, icone, intervalleKm, intervalleMois }) {
    try {
      const nouvelle = await dbAjouterPiece(familleId, {
        nom, icone, intervalleKm, intervalleMois, ordre: pieces.length + 1,
      });
      setPieces(p => p.some(x => x.id === nouvelle.id) ? p : [...p, nouvelle]);
      showToast(`${nom} ajouté(e)`);
      return true;
    } catch (err) {
      console.error(err);
      showToast("Erreur lors de l'ajout", "err");
      return false;
    }
  }

  async function supprimerPiece(id) {
    try {
      await dbSupprimerPiece(id);
      setPieces(p => p.filter(x => x.id !== id));
      showToast("Pièce supprimée");
    } catch (err) {
      console.error(err);
      showToast("Erreur lors de la suppression", "err");
    }
  }

  async function supprimerJournal(id) {
    try {
      await dbSupprimerJournal(id);
      setJournal(j => j.filter(x => x.id !== id));
    } catch (err) {
      console.error(err);
      showToast("Erreur lors de la suppression", "err");
    }
  }

  async function sauvegarderConfig(nouvelleConfig) {
    try {
      await sauvegarderConfigEmail(familleId, nouvelleConfig);
      setConfig(nouvelleConfig);
      showToast("Configuration sauvegardée");
    } catch (err) {
      console.error(err);
      showToast("Erreur lors de la sauvegarde", "err");
    }
  }

  // ── Alertes email ───────────────────────────────────────────────────────
  function piecesEnAlerte(cfg) {
    const avec = niveau => pieces.filter(p => getStatut(p).statut === niveau);
    return {
      urgentes:   cfg.notifUrgent  ? avec("urgent")  : [],
      prochaines: cfg.notifBientot ? avec("bientot") : [],
    };
  }

  // Automatique : uniquement les pièces pas encore signalées à la famille
  async function envoyerAlertesAuto() {
    const { urgentes, prochaines } = piecesEnAlerte(config);
    if (urgentes.length + prochaines.length === 0) return;

    const reservees = [];
    try {
      reservees.push(...await reserverAlertes(urgentes.map(p => p.id), "urgent"));
      reservees.push(...await reserverAlertes(prochaines.map(p => p.id), "bientot"));
    } catch (err) {
      // On envoie quand même ce qui a pu être réservé ; le reste le sera
      // au prochain changement de km
      console.error("Alertes non réservées:", err);
    }
    if (reservees.length === 0) return;

    const aEnvoyer = liste => liste.filter(p => reservees.includes(p.id));
    const ok = await envoyerRapport(config, aEnvoyer(urgentes), aEnvoyer(prochaines));
    if (!ok) await libererAlertes(reservees).catch(err => console.error(err));
  }

  // Manuel : rapport complet, même si les alertes ont déjà été envoyées
  async function envoyerNotifications(cfg) {
    if (!cfg.serviceId || !cfg.templateId || !cfg.publicKey || !cfg.emailTo) {
      showToast("Veuillez remplir tous les champs EmailJS", "err");
      return;
    }
    const { urgentes, prochaines } = piecesEnAlerte(cfg);
    await envoyerRapport(cfg, urgentes, prochaines);
  }

  async function envoyerRapport(cfg, urgentes, prochaines) {
    setEmailStatus("sending");
    try {
      const ejs = await loadEmailJS();
      ejs.init({ publicKey: cfg.publicKey });
      const ligne = p => {
        const s = getStatut(p);
        return `  • ${p.icone} ${p.nom}`
          + (s.kmRestant    !== null ? ` | KM: ${s.kmRestant > 0    ? s.kmRestant.toLocaleString("fr-FR") + " restants" : "DÉPASSÉ"}` : "")
          + (s.moisRestant  !== null ? ` | Temps: ${s.moisRestant > 0 ? s.moisRestant + " mois restants" : "DÉPASSÉ"}` : "");
      };
      const corps =
        `🚗 RAPPORT D'ENTRETIEN — CARMILEAGE\n${"━".repeat(38)}\n`
        + `📅 Date : ${fmtDate(today())} | 📍 Km : ${kmActuel.toLocaleString("fr-FR")} km\n\n`
        + (urgentes.length   ? `🔴 URGENT :\n${urgentes.map(ligne).join("\n")}\n\n`   : "")
        + (prochaines.length ? `🟡 BIENTÔT :\n${prochaines.map(ligne).join("\n")}\n\n` : "")
        + (urgentes.length + prochaines.length === 0 ? "Aucune pièce en alerte.\n\n" : "")
        + `${"━".repeat(38)}\nConnectez-vous à CarMileAge pour marquer les remplacements.`;

      await ejs.send(cfg.serviceId, cfg.templateId, {
        to_email: cfg.emailTo,
        subject:  `🚗 CarMileAge — ${urgentes.length} urgent(s), ${prochaines.length} bientôt`,
        message:  corps, km_actuel: kmActuel.toLocaleString("fr-FR") + " km",
      });

      setEmailStatus("ok");
      showToast(`Email envoyé à ${cfg.emailTo}`);
      setTimeout(() => setEmailStatus(null), 4000);
      return true;
    } catch (err) {
      console.error(err);
      setEmailStatus("err");
      showToast("Échec de l'envoi EmailJS", "err");
      setTimeout(() => setEmailStatus(null), 5000);
      return false;
    }
  }

  // ── Données calculées ───────────────────────────────────────────────────
  function getStatut(piece) {
    return calculerStatut(piece, rempl, kmActuel);
  }
  const compter   = statut => pieces.filter(p => getStatut(p).statut === statut).length;
  const nbUrgent  = compter("urgent");
  const nbBientot = compter("bientot");
  const nbInconnu = compter("inconnu");

  // Couleur de chaque membre par nom (le journal ne stocke que le nom)
  const couleurs = Object.fromEntries(membres.map(m => [m.nom, m.couleur]));

  return {
    // État
    kmActuel, pieces, rempl, journal, config, membres, couleurs,
    chargement, erreurChargement, toast, emailStatus,
    nbUrgent, nbBientot, nbInconnu, emailConfigured,
    // Actions
    chargerTout, enregistrerKm, remplacerPiece, ajouterPiece,
    supprimerPiece, supprimerJournal, sauvegarderConfig,
    envoyerNotifications, getStatut, showToast,
  };
}

// ── Normalisation : adapte les colonnes Supabase → format interne ─────────
// Supabase utilise snake_case, le frontend utilise camelCase.
function normaliserEntreeJournal(e) {
  return {
    id:       e.id,
    type:     e.type,
    km:       e.km,
    ancien:   e.km_ancien,
    date:     e.date_entree,
    membre:   e.membre_nom,
    pieceId:  e.piece_id,
    pieceNom: e.piece_nom,
    icone:    e.piece_icone,
    note:     e.note,
  };
}
