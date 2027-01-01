// ============================================================
// src/lib/supabase.js
// Client Supabase + toutes les fonctions d'accès à la base.
//
// Ce fichier centralise TOUTES les interactions avec Supabase.
// Les composants React n'importent jamais supabase directement —
// ils utilisent uniquement les fonctions exportées ici.
//
// SETUP :
//   1. Créer un projet sur supabase.com
//   2. Aller dans Project Settings → API
//   3. Copier "Project URL" et "anon public key"
//   4. Créer un fichier .env à la racine du projet :
//        VITE_SUPABASE_URL=https://xxxx.supabase.co
//        VITE_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIs...
// ============================================================

import { createClient } from "@supabase/supabase-js";
import { normaliserPiece } from "../utils";

// Les variables VITE_ sont exposées au frontend par Vite.
// Ne jamais mettre la SERVICE_ROLE key ici (frontend = public).
const SUPABASE_URL      = import.meta.env.VITE_SUPABASE_URL;
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
  console.error(
    "❌ Variables Supabase manquantes.\n" +
    "Créez un fichier .env avec :\n" +
    "  VITE_SUPABASE_URL=...\n" +
    "  VITE_SUPABASE_ANON_KEY=..."
  );
}

// Instance unique du client Supabase (singleton)
export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

// ─────────────────────────────────────────────────────────────
// AUTH — Authentification
// ─────────────────────────────────────────────────────────────

// Inscription d'un nouveau membre
// nom et couleur sont stockés dans user_metadata (profil)
// Si la confirmation par email est activée, data.session est null :
// l'utilisateur doit d'abord cliquer sur le lien reçu.
export async function inscrire({ email, motDePasse, nom, couleur }) {
  const { data, error } = await supabase.auth.signUp({
    email,
    password: motDePasse,
    options: {
      data: { nom, couleur },   // → stocké dans profiles via trigger
    },
  });
  if (error) throw error;
  return data;
}

// Connexion d'un membre existant
export async function connecter({ email, motDePasse }) {
  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password: motDePasse,
  });
  if (error) throw error;
  return data;
}

// Déconnexion
export async function deconnecter() {
  const { error } = await supabase.auth.signOut();
  if (error) throw error;
}

// Écoute les changements d'auth (connexion / déconnexion)
export function onAuthChange(callback) {
  return supabase.auth.onAuthStateChange((_event, session) => {
    callback(session);
  });
}


// ─────────────────────────────────────────────────────────────
// FAMILLE
// L'appartenance est stockée en base (table membres_famille) et
// vérifiée par les règles RLS. Elle ne peut être modifiée que par
// les fonctions SQL ci-dessous (voir schema.sql).
// ─────────────────────────────────────────────────────────────

// Famille de l'utilisateur connecté : { id, code }, ou null si aucune.
// Pas de filtre : les règles RLS ne laissent voir que sa propre famille.
export async function chargerFamille() {
  const { data, error } = await supabase.from("familles").select("id, code").maybeSingle();
  if (error) throw error;
  return data;
}

// Crée une famille, sa config et les pièces par défaut
export async function creerFamille(km) {
  const { error } = await supabase.rpc("creer_famille", { p_km: km });
  if (error) throw error;
}

// Rejoint une famille avec son code d'invitation
export async function rejoindreFamille(code) {
  const { error } = await supabase.rpc("rejoindre_famille", { p_code: code });
  if (error) throw error;
}

export async function quitterFamille() {
  const { error } = await supabase.rpc("quitter_famille");
  if (error) throw error;
}

// Membres de la famille : [{ id, nom, couleur }], du plus ancien au plus récent
export async function chargerMembres(familleId) {
  const { data, error } = await supabase
    .from("membres_famille")
    .select("profiles(id, nom, couleur)")
    .eq("famille_id", familleId)
    .order("created_at", { ascending: true });
  if (error) throw error;
  return (data || []).map(m => m.profiles).filter(Boolean);
}


// ─────────────────────────────────────────────────────────────
// CONFIG VOITURE
// ─────────────────────────────────────────────────────────────

// Charge la config (km + email) pour la famille
export async function chargerConfig(familleId) {
  const { data, error } = await supabase
    .from("config_voiture")
    .select("*")
    .eq("famille_id", familleId)
    .maybeSingle();

  if (error) throw error;
  return data;
}

// Met à jour le kilométrage et le journal en une seule transaction.
// correction = true autorise une valeur inférieure à l'actuelle.
// Retourne l'entrée de journal créée.
export async function enregistrerKm({ km, date, membre, note, correction }) {
  const { data, error } = await supabase.rpc("enregistrer_km", {
    p_km: km, p_date: date, p_membre: membre,
    p_note: note || "", p_correction: !!correction,
  });
  if (error) throw error;
  return data;
}

// Sauvegarde la configuration email
export async function sauvegarderConfigEmail(familleId, cfg) {
  const userId = (await supabase.auth.getUser()).data.user?.id;
  const { error } = await supabase
    .from("config_voiture")
    .update({
      email_service:  cfg.serviceId,
      email_template: cfg.templateId,
      email_pubkey:   cfg.publicKey,
      email_to:       cfg.emailTo,
      notif_urgent:   cfg.notifUrgent,
      notif_bientot:  cfg.notifBientot,
      updated_at:     new Date().toISOString(),
      updated_by:     userId,
    })
    .eq("famille_id", familleId);
  if (error) throw error;
}


// ─────────────────────────────────────────────────────────────
// PIÈCES
// ─────────────────────────────────────────────────────────────

// Charge toutes les pièces de la famille, triées par ordre
export async function chargerPieces(familleId) {
  const { data, error } = await supabase
    .from("pieces")
    .select("*")
    .eq("famille_id", familleId)
    .order("ordre", { ascending: true });
  if (error) throw error;
  return (data || []).map(normaliserPiece);
}

// Ajoute une nouvelle pièce
export async function ajouterPiece(familleId, piece) {
  const userId = (await supabase.auth.getUser()).data.user?.id;
  const { data, error } = await supabase
    .from("pieces")
    .insert({
      famille_id:      familleId,
      nom:             piece.nom,
      icone:           piece.icone,
      intervalle_km:   piece.intervalleKm,
      intervalle_mois: piece.intervalleMois,
      ordre:           piece.ordre || 99,
      created_by:      userId,
    })
    .select()
    .single();
  if (error) throw error;
  return normaliserPiece(data);
}

// Supprime une pièce (et ses remplacements via CASCADE)
export async function supprimerPiece(pieceId) {
  const { error } = await supabase
    .from("pieces")
    .delete()
    .eq("id", pieceId);
  if (error) throw error;
}

// Réserve l'envoi d'une alerte : seules les pièces pas encore signalées à ce
// niveau sont marquées, et leurs ids retournés. Si deux membres ont l'app
// ouverte, un seul obtient la pièce — donc un seul email part.
export async function reserverAlertes(pieceIds, niveau) {
  if (pieceIds.length === 0) return [];
  const { data, error } = await supabase
    .from("pieces")
    .update({ alerte_envoyee: niveau })
    .in("id", pieceIds)
    .or(`alerte_envoyee.is.null,alerte_envoyee.neq.${niveau}`)
    .select("id");
  if (error) throw error;
  return (data || []).map(p => p.id);
}

// Annule une réservation quand l'envoi de l'email a échoué
export async function libererAlertes(pieceIds) {
  if (pieceIds.length === 0) return;
  const { error } = await supabase
    .from("pieces").update({ alerte_envoyee: null }).in("id", pieceIds);
  if (error) throw error;
}


// ─────────────────────────────────────────────────────────────
// REMPLACEMENTS
// ─────────────────────────────────────────────────────────────

// Charge le dernier remplacement pour chaque pièce de la famille
// Retourne un objet { pieceId: { date, km, membre_nom, note } }
export async function chargerRemplacements(familleId) {
  const { data, error } = await supabase
    .from("remplacements")
    .select("*")
    .eq("famille_id", familleId)
    .order("date_remp",  { ascending: false })
    .order("created_at", { ascending: false });
  if (error) throw error;

  // On garde uniquement le remplacement le plus récent par pièce
  const map = {};
  for (const r of (data || [])) {
    if (!map[r.piece_id]) {
      map[r.piece_id] = {
        date:    r.date_remp,
        km:      r.km_remp,
        membre:  r.membre_nom,
        note:    r.note,
        id:      r.id,
      };
    }
  }
  return map;
}

// Enregistre un remplacement et le journal en une seule transaction.
// Retourne l'entrée de journal créée.
export async function enregistrerRemplacement({ piece, km, date, membre, note }) {
  const { data, error } = await supabase.rpc("enregistrer_remplacement", {
    p_piece: piece.id, p_km: km, p_date: date, p_membre: membre, p_note: note || "",
  });
  if (error) throw error;
  return data;
}


// ─────────────────────────────────────────────────────────────
// JOURNAL
// ─────────────────────────────────────────────────────────────

// Charge tout le journal, du plus récent au plus ancien
export async function chargerJournal(familleId) {
  const { data, error } = await supabase
    .from("journal_km")
    .select("*")
    .eq("famille_id", familleId)
    .order("created_at", { ascending: false })
    .limit(100);   // Limite à 100 entrées pour les performances
  if (error) throw error;
  return data || [];
}

// Supprime une entrée du journal
export async function supprimerJournal(entreeId) {
  const { error } = await supabase
    .from("journal_km")
    .delete()
    .eq("id", entreeId);
  if (error) throw error;
}


// ─────────────────────────────────────────────────────────────
// PROFIL UTILISATEUR
// ─────────────────────────────────────────────────────────────

// Charge le profil de l'utilisateur connecté
export async function chargerProfil() {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;

  const { data, error } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .single();
  if (error) throw error;
  return data;
}
