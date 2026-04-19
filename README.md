# MiWaste

Plateforme engagée qui favorise la reutilisation des biens et la reduction du gaspillage.

MiWaste connecte les citoyens autour du don, de l'echange et de la vente solidaire, avec un suivi d'impact ecologique (CO2, eau, energie), de la gamification et des notifications en temps reel.

## Fonctionnalites cles

- Publication et gestion d'annonces (don, vente, echange)
- Transactions et suivi des interactions entre utilisateurs
- Tableau de bord d'impact environnemental
- Gamification (points, badges, classement)
- Notifications et messagerie temps reel
- Authentification Firebase

## Stack technique

- Frontend: Angular 21
- Backend: NestJS 11 (GraphQL + REST + WebSocket)
- Base de donnees: PostgreSQL via Prisma ORM
- Auth: Firebase Admin / Firebase Client

## Lancer le projet en local

### 1) Prerequis

- Node.js 20+
- npm 10+
- PostgreSQL

### 2) Configuration

Creer un fichier `.env` (dans `backend/` ou a la racine du repo) avec au minimum:

````env
DATABASE_URL="postgresql://USER:PASSWORD@localhost:5432/minwaste"
PORT=4000

# Fichier de service account Firebase
FIREBASE_SERVICE_ACCOUNT_PATH="backend/secrets/firebase.json"


### 3) Installer les dependances

```bash
cd backend && npm install
cd ../frontend && npm install
````

### 4) Initialiser la base de donnees

Depuis `backend/`:

```bash
npm run prisma:db-setup
```

Optionnel (seed badges):

```bash
npx prisma db seed
```

### 5) Demarrer l'application

Terminal 1 (backend):

```bash
cd backend
npm run start:dev
```

Terminal 2 (frontend):

```bash
cd frontend
npm start
```

Acces local:

- Frontend: http://localhost:4200
- Backend GraphQL: http://localhost:4000/graphql

## Architecture et organisation du code

```text
MinWaste/
  backend/
    src/
      auth/            # Firebase auth, guards
      item/            # annonces, categorie, moderation/fraude
      transactions/    # cycle de transaction
      ecology/         # calculs d'impact environnemental
      gamification/    # points, badges, leaderboard
      chat/            # REST + WebSocket
      notifications/   # notifications utilisateur
      dashboard/       # indicateurs et exports
      admin/           # endpoints/resolvers d'administration
      prisma/          # acces base de donnees
    prisma/
      schema.prisma    # modele de donnees
      migrations/      # migrations SQL/Prisma
      seed.ts          # donnees initiales
  frontend/
    src/app/
      core/            # config globale, GraphQL, auth
      pages/           # vues principales
      components/      # composants UI
      services/        # appels API/GraphQL
```

## Vision

MiWaste vise a rendre la consommation plus responsable au quotidien, en transformant chaque objet reutilise en impact environnemental mesurable.
