# 🎲 DnD Calendar Manager — La Porte du Dragon

Application web mobile-first pour organiser vos parties de **Donjons & Dragons**.  
Backend : **Appwrite Cloud** (gratuit, sans pause hebdomadaire).  
Emails : **EmailJS** (gratuit, sans backend).

## ✨ Fonctionnalités

- 🔐 Inscription / Connexion (Email + Mot de passe)
- 📅 Le MJ propose des dates de session via un calendrier
- ✅ Les joueurs indiquent leurs disponibilités (grille visuelle)
- 🎯 Détection automatique du quorum (assez de joueurs dispo)
- 📧 Notification par email (EmailJS) quand une session est annoncée/validée
- 👤 Profil aventurier avec avatar personnalisé
- 📜 Historique des parties passées et à venir

## 🚀 Installation

### 1. Configurer Appwrite Cloud

1. Crée un compte sur [cloud.appwrite.io](https://cloud.appwrite.io)
2. Crée un projet avec l'ID `DndCalendarManage`
3. Va dans **Settings → API Keys** et crée une clé avec tous les scopes
4. Active **Auth → Email/Password** dans la console

### 2. Lancer le script de setup automatique

```bash
cd setup
npm install
```

Ouvre `init-appwrite.mjs` et colle ta clé API à la ligne `APPWRITE_API_KEY`, puis :

```bash
node init-appwrite.mjs
```

Ce script crée automatiquement la base de données, les 3 collections (campaigns, profiles, availabilities) et les 2 buckets de stockage (avatars, campaign_images).

### 3. Configurer EmailJS (optionnel, pour les notifications)

1. Crée un compte gratuit sur [emailjs.com](https://www.emailjs.com/)
2. Connecte un service email (Gmail, Outlook…)
3. Crée un template d'email avec ces variables :
   - `{{to_email}}` — destinataire
   - `{{subject}}` — sujet
   - `{{campaign_name}}` — nom de la campagne
   - `{{dates}}` — dates proposées
   - `{{custom_note}}` — note supplémentaire
4. Récupère tes identifiants (Public Key, Service ID, Template ID)
5. Mets-les à jour dans `js/appwrite.js` :
   ```js
   const EMAILJS_PUBLIC_KEY = 'ta_cle_publique';
   const EMAILJS_SERVICE_ID = 'ton_service_id';
   const EMAILJS_TEMPLATE_ID = 'ton_template_id';
   ```

### 4. Lancer l'application

Ouvre `index.html` dans un navigateur, ou déploie sur GitHub Pages / Vercel / Netlify.

## 📁 Structure du projet

```
DndCalendarManager/
├── index.html                 # Point d'entrée
├── css/styles.css             # Styles (dark theme D&D)
├── js/
│   ├── appwrite.js            # Client SDK Appwrite + config
│   ├── auth.js                # Authentification
│   ├── app.js                 # Router hash
│   └── pages/
│       ├── login.js           # Page de connexion
│       ├── dashboard.js       # Tableau de bord
│       ├── disponibilites.js  # Grille de disponibilités
│       ├── campaign-config.js # Configuration MJ
│       ├── session-validation.js # Suivi des dispos
│       ├── historique.js      # Historique
│       ├── session-recap.js   # Récapitulatif
│       └── profile.js         # Profil joueur
├── assets/images/             # Images (bannières)
├── setup/
│   ├── package.json
│   └── init-appwrite.mjs      # Script de création auto
└── .gitignore
```

## 🛠 Stack technique

| Composant | Technologie |
|---|---|
| Frontend | HTML + JS Vanilla + Tailwind CDN |
| Backend | Appwrite Cloud (Free tier, pas de pause !) |
| Auth | Appwrite Email/Password |
| Database | Appwrite Databases |
| Storage | Appwrite Storage |
| Emails | EmailJS (Free tier) |
| Design | Dark theme, Be Vietnam Pro, Material Symbols |

## 📝 Migration depuis Supabase

Ce projet est une V2 de [DnD_Organizer](https://github.com/rudypaolozzi-netizen/DnD_Organizer), migré de Supabase vers Appwrite Cloud pour éviter la mise en pause hebdomadaire du tier gratuit Supabase.
