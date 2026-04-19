# Deploiement MinWaste avec Railway + Docker + GitHub

Ce guide deploye ton monorepo en 2 services Railway:

- backend NestJS + Prisma + PostgreSQL
- frontend Angular servi par Nginx

## 1. Prerequis

- Un repo GitHub avec ce projet pousse
- Un compte Railway connecte a GitHub
- Docker Desktop (pour tester localement avant push)

## 2. Variables d'environnement backend (Railway)

Dans le service backend Railway, configure:

- DATABASE_URL: URL PostgreSQL Railway (ajoute le plugin PostgreSQL)
- PORT: 4000
- FRONTEND_URL: URL publique du service frontend Railway (ex: https://minwaste-web.up.railway.app)
- FIREBASE_PROJECT_ID
- FIREBASE_CLIENT_EMAIL
- FIREBASE_PRIVATE_KEY

Optionnel:

- FIREBASE_SERVICE_ACCOUNT_PATH si tu montes un fichier secret (pas obligatoire ici)

Important pour FIREBASE_PRIVATE_KEY:

- colle la cle complete en une ligne avec \n pour les retours de ligne

## 3. Variables d'environnement frontend (Railway)

Dans le service frontend Railway, configure:

- API_URL: URL publique du backend + /api
  exemple: https://minwaste-api.up.railway.app/api

Le Docker entrypoint injecte cette valeur dans runtime-config.js au demarrage du conteneur.

## 4. Creer les 2 services Railway depuis GitHub

### Backend

- New Project -> Deploy from GitHub repo
- Choisir le meme repo
- Root Directory: backend
- Builder: Dockerfile (auto)
- Deploy

### Frontend

- New Service -> GitHub Repo (meme repo)
- Root Directory: frontend
- Builder: Dockerfile (auto)
- Deploy

## 5. Base de donnees PostgreSQL

- Dans Railway, ajouter un service PostgreSQL
- Recuperer sa variable DATABASE_URL
- Lier cette valeur au service backend

Le conteneur backend execute automatiquement:

- prisma migrate deploy
- puis demarre Nest

## 6. Domaine et CORS

- Publier le frontend (Generate Domain)
- Copier l'URL frontend dans FRONTEND_URL du backend
- Redeployer backend apres mise a jour des variables

## 7. Verification rapide

- Frontend: ouvrir l'URL publique Railway
- Backend GraphQL: https://<backend-domain>/graphql
- Endpoint config Firebase web: https://<backend-domain>/api/conf/firebase-web

## 8. Test local Docker (optionnel)

Depuis la racine du projet:

- Build backend
  docker build -t minwaste-backend ./backend

- Build frontend
  docker build -t minwaste-frontend ./frontend

- Run backend (exemple)
  docker run --rm -p 4000:4000 --env-file backend/.env minwaste-backend

- Run frontend (pointe vers backend local)
  docker run --rm -p 4200:80 -e API_URL=http://host.docker.internal:4000/api minwaste-frontend

## 9. Flux GitHub recommande

- Branche principale: main
- Chaque push sur main declenche un redeploiement Railway (auto)
- Pour plus de securite: proteger main avec Pull Request

## 10. Depannage express

- Erreur CORS: verifier FRONTEND_URL cote backend
- Firebase Admin KO: verifier FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL, FIREBASE_PRIVATE_KEY
- GraphQL inaccessible: verifier que le backend a bien une variable PORT et a demarre sans erreur migration
- Front appelle localhost: verifier API_URL dans le service frontend Railway
