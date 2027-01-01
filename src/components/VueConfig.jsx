// ============================================================
// components/VueConfig.jsx
// Vue de configuration des notifications email via EmailJS.
//
// Cette vue permet à l'utilisateur de :
//   1. Saisir ses identifiants EmailJS (Service ID, Template ID, Public Key)
//   2. Définir l'adresse email destinataire
//   3. Choisir quand envoyer (urgent / bientôt)
//   4. Tester l'envoi manuellement
//
// Props :
//   config            → objet config actuel (sauvegardé)
//   emailStatus       → null | "sending" | "ok" | "err"
//   onSauvegarder     → function(nouvelleConfig) : sauvegarde la config
//   onEnvoyer         → function(config) : envoie les notifs maintenant
// ============================================================

import { useState } from "react";
import Icon from "./Icon";

export default function VueConfig({ config, emailStatus, onSauvegarder, onEnvoyer }) {

  // Copie locale pour l'édition (on ne sauvegarde qu'au clic "Sauvegarder")
  const [edit, setEdit] = useState({ ...config });

  // Met à jour un champ spécifique de la config en édition
  const maj = (champ, valeur) => setEdit(c => ({ ...c, [champ]: valeur }));

  const configComplete = config.serviceId && config.templateId
                      && config.publicKey  && config.emailTo;

  // Label, icône et style du bouton d'envoi selon l'état
  const boutonNotif = {
    null:     { label: "Envoyer un rapport maintenant",     icon: "send",  cls: "btn-bleu"   },
    sending:  { label: "Envoi en cours…",                   icon: "clock", cls: "btn-orange" },
    ok:       { label: "Email envoyé avec succès",          icon: "check", cls: "btn-vert"   },
    err:      { label: "Échec — vérifiez les identifiants", icon: "alert", cls: "btn-rouge"  },
  }[emailStatus] || { label: "Envoyer", icon: "send", cls: "btn-bleu" };

  return (
    <div className="px-4 pb-2 pt-4 sm:px-5" style={{ fontFamily: "'Barlow Condensed', sans-serif" }}>

      {/* Titre */}
      <h1 className="text-[24px] font-extrabold leading-none tracking-tight text-cream">
        Notifications Email
      </h1>
      <p className="eyebrow mb-4 mt-2">CONFIGURATION EMAILJS</p>

      {/* ── Guide de configuration ────────────────────────────────── */}
      <div className="mb-3 rounded-2xl border border-info/20 bg-info/[0.06] p-4">
        <div className="mb-3.5 flex items-center gap-2.5 text-info">
          <Icon name="mail" className="h-[18px] w-[18px] shrink-0" />
          <h2 className="text-[15px] font-bold leading-tight">Comment configurer en 4 étapes</h2>
        </div>
        <ol className="flex flex-col gap-3">
          <Etape n={1}>Créer un compte sur <Fort>emailjs.com</Fort> (gratuit)</Etape>
          <Etape n={2}>Ajouter un service email (Gmail, Outlook…)</Etape>
          <Etape n={3}>
            Créer un template avec les variables :
            <span className="mt-1.5 flex flex-wrap gap-1.5">
              {["{{to_email}}", "{{subject}}", "{{message}}"].map(v => (
                <code key={v} className="rounded-md border border-info/20 bg-info/10 px-1.5 py-0.5 font-mono text-[11px] text-info">
                  {v}
                </code>
              ))}
            </span>
          </Etape>
          <Etape n={4}>
            Copier <Fort>Service ID</Fort>, <Fort>Template ID</Fort> et <Fort>Public Key</Fort> ci-dessous
          </Etape>
        </ol>
      </div>

      {/* ── Barre de statut ──────────────────────────────────────── */}
      <div
        className={`mb-3 flex items-center gap-2.5 rounded-xl border px-3.5 py-3 font-mono text-[11px] leading-snug ${
          configComplete
            ? "border-success/25 bg-success/[0.08] text-success"
            : "border-warning/25 bg-warning/[0.08] text-warning"
        }`}
      >
        <Icon name={configComplete ? "check" : "alert"} className="h-4 w-4 shrink-0" strokeWidth={2.2} />
        <span>
          {configComplete
            ? "EmailJS configuré — notifications actives"
            : "Non configuré — remplissez les champs ci-dessous"}
        </span>
      </div>

      {/* ── Identifiants EmailJS ──────────────────────────────────── */}
      <div className="card mb-3 p-4 sm:p-5">
        <h2 className="mb-4 text-[14px] font-bold uppercase leading-none tracking-[0.1em] text-cream">
          Identifiants EmailJS
        </h2>

        {[
          { champ: "serviceId",  label: "SERVICE ID",         placeholder: "service_xxxxxxx"        },
          { champ: "templateId", label: "TEMPLATE ID",        placeholder: "template_xxxxxxx"       },
          { champ: "publicKey",  label: "PUBLIC KEY",         placeholder: "xxxxxxxxxxxxxxxxxxxx"    },
          { champ: "emailTo",    label: "EMAIL DESTINATAIRE", placeholder: "famille@email.com", type: "email" },
        ].map(({ champ, label, placeholder, type = "text" }) => (
          <div key={champ} className="mb-4 last:mb-0">
            <label htmlFor={`config-${champ}`} className="input-label mb-1.5">{label}</label>
            <input
              id={`config-${champ}`}
              type={type}
              placeholder={placeholder}
              value={edit[champ]}
              onChange={e => maj(champ, e.target.value)}
              className="input-style"
            />
          </div>
        ))}
      </div>

      {/* ── Déclencheurs de notification ─────────────────────────── */}
      <div className="card mb-4 px-4 pb-2 pt-4 sm:px-5 sm:pt-5">
        <h2 className="mb-1.5 text-[14px] font-bold uppercase leading-none tracking-[0.1em] text-cream">
          Quand envoyer ?
        </h2>

        <ToggleRow
          label="Pièces urgentes (dépassées)"
          sous="Notifier quand une pièce est en retard"
          valeur={edit.notifUrgent}
          onChange={v => maj("notifUrgent", v)}
        />
        <ToggleRow
          label="Pièces bientôt (80%+)"
          sous="Notifier quand une pièce approche la limite"
          valeur={edit.notifBientot}
          onChange={v => maj("notifBientot", v)}
          derniere
        />
      </div>

      {/* Bouton sauvegarder */}
      <button onClick={() => onSauvegarder(edit)} className="btn-primary">
        Sauvegarder la configuration
      </button>

      {/* Séparateur */}
      <div className="my-6 h-px bg-white/[0.07]" />

      {/* ── Envoi manuel ─────────────────────────────────────────── */}
      <p className="eyebrow mb-2.5">TEST & ENVOI MANUEL</p>

      <button
        onClick={() => onEnvoyer(edit)}
        disabled={emailStatus === "sending"}
        className={`flex min-h-[48px] w-full cursor-pointer items-center justify-center gap-2 rounded-xl px-4 py-3 text-[15px] font-bold uppercase leading-tight tracking-[0.08em] transition-all duration-200 disabled:cursor-wait ${boutonNotif.cls}`}
      >
        <Icon name={boutonNotif.icon} className="h-4 w-4 shrink-0" strokeWidth={2} />
        <span aria-live="polite">{boutonNotif.label}</span>
      </button>

      <p className="mt-3 text-center font-mono text-[11px] leading-relaxed text-faint">
        Les notifications sont aussi envoyées automatiquement
        à chaque mise à jour du kilométrage, une seule fois par alerte.
      </p>
    </div>
  );
}

// ── Sous-composants : étape numérotée + mot mis en avant ─────────────────────
function Etape({ n, children }) {
  return (
    <li className="flex items-start gap-2.5 text-[14px] leading-snug text-muted">
      <span
        aria-hidden="true"
        className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-info/30 bg-info/10 font-mono text-[10px] font-medium leading-none text-info"
      >
        {n}
      </span>
      <div className="min-w-0 flex-1">{children}</div>
    </li>
  );
}

function Fort({ children }) {
  return <strong className="font-bold text-cream">{children}</strong>;
}

// ── Sous-composant : ligne avec toggle switch ────────────────────────────────
function ToggleRow({ label, sous, valeur, onChange, derniere = false }) {
  return (
    <div className={`flex items-center justify-between gap-3 py-2.5 ${derniere ? "" : "border-b border-white/[0.06]"}`}>
      <div className="min-w-0">
        <div className="text-[15px] font-semibold leading-tight text-cream">{label}</div>
        <div className="mt-1 text-[11.5px] leading-snug text-faint">{sous}</div>
      </div>

      {/* Toggle switch : zone cliquable de 44px, piste visuelle de 24px */}
      <button
        type="button"
        role="switch"
        aria-checked={!!valeur}
        aria-label={label}
        onClick={() => onChange(!valeur)}
        className="flex h-11 w-12 shrink-0 cursor-pointer items-center justify-end rounded-xl border-0 bg-transparent"
      >
        <span
          className={`relative h-6 w-11 rounded-full border transition-colors duration-200 ${
            valeur ? "border-amber bg-amber" : "border-white/15 bg-white/[0.08]"
          }`}
        >
          <span
            className={`absolute left-[3px] top-[3px] h-4 w-4 rounded-full transition-all duration-200 ${
              valeur ? "translate-x-5 bg-[#1a1208]" : "translate-x-0 bg-muted"
            }`}
          />
        </span>
      </button>
    </div>
  );
}
