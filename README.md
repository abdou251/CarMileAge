# 🚗 CarMileAge

Application familiale de suivi d'entretien automobile.
**React 18 + Vite + Tailwind CSS v3 + Supabase**

🔗 Démo : [car-mile-age.vercel.app](https://car-mile-age.vercel.app)

---

## 🚀 Installation & lancement

Nécessite **Node.js 22.19 ou plus récent** (version utilisée : voir `.node-version`).

```bash
# 1. Aller dans le dossier
cd CarMileAge

# 2. Installer les dépendances
npm install

# 3. Configurer les variables d'environnement
cp .env.example .env
# → Remplir VITE_SUPABASE_URL et VITE_SUPABASE_ANON_KEY

# 4. Lancer
npm run dev
```

Ouvrir **http://localhost:5173**

```bash
npm test         # tests (calculs + règles d'accès de schema.sql)
npm run lint     # analyse du code
npm run deploy   # build + mise en ligne sur Cloudflare Workers
```

Les variables `VITE_…` sont intégrées au moment du build : le fichier `.env` doit
être rempli avant `npm run deploy`.

---

## 🗄️ Configuration Supabase (obligatoire)

### Étape 1 — Créer un projet
1. Aller sur [supabase.com](https://supabase.com) → New Project
2. Choisir un nom, mot de passe DB, région (Europe West)

### Étape 2 — Créer la base de données
1. Dashboard → **SQL Editor** → New Query
2. Coller le contenu de **`schema.sql`** (à la racine du projet)
3. Cliquer **Run**

Le script peut être relancé sans risque : il ne supprime aucune donnée.

#### Mettre à jour une base créée avant les codes d'invitation

Les anciennes règles d'accès laissaient n'importe qui lire et modifier toutes les
données. Pour corriger une base existante :

1. Faire une sauvegarde (Dashboard → **Database** → **Backups**, ou `pg_dump`).
2. Exécuter **`schema.sql`**, puis déployer aussitôt la nouvelle version de l'app
   (l'ancienne version ne fonctionne plus avec les nouvelles règles).
3. Vérifier qui a été rattaché à chaque famille :

```sql
select m.famille_id, f.code, p.nom, u.email
from membres_famille m
join familles f on f.id = m.famille_id
join profiles p on p.id = m.user_id
join auth.users u on u.id = m.user_id
order by 1;
```

Les membres ayant déjà enregistré quelque chose sont rattachés automatiquement.
Les autres doivent saisir le **nouveau** code (les anciens codes, devinables, ne
fonctionnent plus). Pour retirer un inconnu :
`delete from membres_famille where user_id = '…';`

### Étape 3 — Récupérer les clés API
1. Dashboard → **Settings** → **API**
2. Copier **Project URL** et **anon public key**
3. Les coller dans votre fichier `.env` :

```env
VITE_SUPABASE_URL=https://xxxx.supabase.co
VITE_SUPABASE_ANON_KEY=eyJhbGci...
```

### Étape 4 — Activer l'authentification par email
1. Dashboard → **Authentication** → **Providers**
2. S'assurer que **Email** est activé
3. (Optionnel) Désactiver "Confirm email" pour les tests :
   Authentication → Settings → décocher "Enable email confirmations"

---

## 👨‍👩‍👧‍👦 Comment la famille s'inscrit

1. Le **premier membre** crée un compte, puis choisit **Créer une famille** et
   saisit le kilométrage actuel. Les pièces par défaut sont ajoutées.
2. Il trouve le **code famille** (généré aléatoirement) dans le menu de son profil
   et le transmet à ses proches.
3. Chaque autre membre crée son compte, puis choisit **Rejoindre ma famille**.
4. Toutes les données sont partagées en **temps réel** entre les membres.

> Le code donne accès à toutes les données de la famille : ne le publiez pas.

---

## 📁 Structure du projet

```
CarMileAge/
├── schema.sql                      ← À exécuter dans Supabase SQL Editor
├── .env.example                    ← Modèle pour les variables d'env
├── package.json
├── vite.config.js
├── tailwind.config.js
├── postcss.config.js
├── index.html
└── src/
    ├── main.jsx                    ← Point d'entrée (avec AuthProvider)
    ├── App.jsx                     ← Orchestrateur + gestion auth
    ├── index.css                   ← Tailwind + styles globaux
    ├── constants.js                ← Données fixes
    ├── utils.js                    ← Fonctions utilitaires pures
    ├── lib/
    │   ├── supabase.js             ← Client + toutes les fonctions DB
    │   └── AuthContext.jsx         ← Contexte d'authentification React
    ├── hooks/
    │   └── useAppState.js          ← État global + Realtime Supabase
    └── components/
        ├── auth/
        │   ├── CadreAuth.jsx       ← Mise en page commune
        │   ├── PageAuth.jsx        ← Page connexion/inscription
        │   └── PageFamille.jsx     ← Créer / rejoindre une famille
        ├── Icon.jsx                ← Icônes SVG inline
        ├── EcranChargement.jsx     ← Spinner de chargement
        ├── EcranErreur.jsx         ← Échec de chargement
        ├── Header.jsx
        ├── Navigation.jsx
        ├── Toast.jsx
        ├── ConfirmModal.jsx
        ├── MembreSelector.jsx
        ├── RemplModal.jsx
        ├── PieceCard.jsx
        ├── VueTableau.jsx
        ├── VueKilometrage.jsx
        ├── VuePieces.jsx
        ├── VueJournal.jsx
        └── VueConfig.jsx
```

---

## 🎨 Direction artistique

Le design s'inspire d'un **carnet de bord / tableau de bord automobile** :
fond encre profond, accents ambre-orangé, typographie condensée (Barlow Condensed)
et chiffres en JetBrains Mono. Les couleurs sémantiques (`canvas`, `panel`, `raised`,
`cream`, `muted`, `faint`, `amber`, `ember`, `danger`, `warning`, `success`, `info`)
sont définies comme variables CSS dans `src/index.css` et exposées à Tailwind
dans `tailwind.config.js` (`bg-panel`, `text-cream`, `border-danger/25`…).

> ⚠️ Tailwind v3 ne génère que les paliers d'opacité valides (`/5`, `/10`, `/20`…).
> Pour les valeurs fines, utilisez la notation arbitraire : `border-white/[0.07]`.

---

## ⚡ Fonctionnalités Supabase utilisées

| Fonctionnalité | Usage |
|---|---|
| **Auth** | Connexion/inscription par email + JWT |
| **Database** | PostgreSQL avec Row Level Security |
| **Realtime** | Mises à jour instantanées entre membres |
| **Triggers** | Création automatique du profil à l'inscription |

---

## 🔒 Sécurité

- **Row Level Security (RLS)** activée sur toutes les tables
- Chaque règle vérifie que la ligne appartient à la famille de l'utilisateur connecté ;
  les visiteurs non connectés n'ont accès à aucune table
- L'appartenance à une famille ne se modifie que par des fonctions SQL contrôlées
- Les tokens JWT expirent et sont rafraîchis automatiquement
- Ne jamais exposer la `service_role` key côté frontend

---

## ✉️ Notifications Email (EmailJS)

1. Créer un compte sur [emailjs.com](https://emailjs.com) (gratuit)
2. Ajouter un service (Gmail, Outlook…)
3. Créer un template avec : `{{to_email}}` `{{subject}}` `{{message}}`
4. Saisir les identifiants dans l'onglet **✉ Email** de l'app

> La librairie EmailJS est chargée à la volée depuis un CDN (`@emailjs/browser@4`),
> rien à installer.

---

## 🛠️ Technologies

| Outil | Version | Rôle |
|---|---|---|
| React | 18 | Interface utilisateur |
| Vite | 8 | Bundler + dev server |
| Tailwind CSS | 3 | Styles utilitaires |
| Supabase | 2 | Auth + DB + Realtime |
| EmailJS | 4 | Notifications email |
