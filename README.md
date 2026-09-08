# CAL27 — Site web de l'association

Site web du club d'astronomie CAL27, association loi 1901.

## Stack

- **Frontend** : [Astro](https://astro.build/) (TypeScript), site statique généré au build.
- **CMS** : [Directus](https://directus.io/) auto-hébergé, API REST/GraphQL utilisée au build via la [Content Layer API](https://docs.astro.build/en/guides/content-collections/) d'Astro. ⚠️ Depuis quelques versions, Directus est sous licence [BSL 1.1](https://directus.com/docs/licensing/overview) (source-available, pas OSI open source) et pas GPLv3 — le self-hosting reste gratuit et sans limite pour les associations (programme "Open Innovation Grant"), voir [`docs/directus-schema.md`](docs/directus-schema.md) pour le détail et son impact sur le modèle de permissions.
- **Base de données** : PostgreSQL (utilisée par Directus).
- **Authentification des bénévoles sur Directus** : Google OAuth / OpenID Connect via le Google Workspace de l'association — aucun service tiers.
- **Hébergement** : un VPS, avec Directus + PostgreSQL en conteneurs Docker, et le site Astro déployé en fichiers statiques sur le même serveur.
- **CI/CD** : GitHub Actions.

Aucun service SaaS payant ou verrouillant n'est utilisé : tout tourne sur un
VPS avec Docker.

## Comment le contenu circule

```text
Bénévoles ──(interface Directus)──> PostgreSQL
                                        │
                          au build (CI ou local) :
                          Astro lit l'API Directus
                                        │
                                        ▼
                          Fichiers HTML statiques
                                        │
                                (rsync via SSH)
                                        ▼
                                   VPS (Nginx/Apache)
```

Les bénévoles n'ont jamais besoin de Git ni de toucher au code : ils créent
et modifient du contenu depuis l'interface d'administration Directus. Chaque
modification n'apparaît sur le site public qu'après un nouveau build+déploiement
(automatique au merge sur `main`, ou déclenché manuellement — voir plus bas).

## Prérequis

- [Node.js](https://nodejs.org/) 20 ou supérieur
- [Docker](https://www.docker.com/) et Docker Compose (v2, intégré à Docker Desktop / Docker Engine récent) — ou [Podman](https://podman.io/) / Podman Desktop, voir la section dédiée plus bas si vous n'avez que Podman et pas Node.js en local
- Un compte Google Cloud (gratuit) pour configurer l'authentification OAuth
- Un VPS avec Docker installé, pour la production

## Installation en local

### 1. Cloner et installer les dépendances Astro

```bash
git clone <url-du-depot> cal27-homesite
cd cal27-homesite
npm install
cp .env.example .env
```

### 2. Démarrer Directus (via Docker Compose)

```bash
cp directus/.env.example directus/.env
# éditez directus/.env : mots de passe, DIRECTUS_KEY/SECRET, etc.
npm run cms:up
```

Directus est alors disponible sur [http://localhost:8055](http://localhost:8055).
Connectez-vous avec `ADMIN_EMAIL` / `ADMIN_PASSWORD` définis dans
`directus/.env`.

Autres commandes utiles :

```bash
npm run cms:logs   # suivre les logs de Directus
npm run cms:down   # arrêter les conteneurs
```

### 3. Créer le modèle de données Directus

Deux façons de recréer les 6 collections, leurs champs et les rôles décrits
dans [`docs/directus-schema.md`](docs/directus-schema.md) :

- **Manuellement**, en suivant le document dans l'interface Directus.
- **Via le script de seed** (recommandé, idempotent) :
  ```bash
  npm run cms:seed
  ```
  Il lit `ADMIN_EMAIL`/`ADMIN_PASSWORD` depuis l'environnement (ex:
  `export $(grep -v '^#' directus/.env | xargs) && npm run cms:seed`) et crée
  aussi quelques items d'exemple (pages, un article, un événement) pour
  vérifier que le site affiche du contenu réel.

### 4. Lancer le site Astro en développement

Dans `.env` à la racine, `DIRECTUS_URL=http://localhost:8055` (déjà la
valeur par défaut) pointe vers l'instance locale.

```bash
npm run dev
```

Le site est disponible sur [http://localhost:4321](http://localhost:4321).

## Alternative : environnement de dev avec Podman uniquement (sans Node.js local)

Si votre machine n'a que [Podman Desktop](https://podman.io/) et pas
Node.js/Docker installés, tout peut tourner en conteneurs :

```bash
# 1. Directus + PostgreSQL, comme avec Docker Compose
podman compose -f directus/docker-compose.yml --env-file directus/.env up -d

# 2. Le script de seed, dans un conteneur Node éphémère sur le même réseau
podman run --rm --network directus_default --env-file directus/.env \
  -e DIRECTUS_URL=http://directus:8055 \
  -v "$(pwd)":/app:Z -w /app node:20-alpine \
  node scripts/seed-directus.mjs

# 3. Astro en dev, dans un conteneur Node qui joint Directus par son nom de
# service (adaptez .env à la racine : DIRECTUS_URL=http://directus:8055)
podman run -d --name cal27-astro-dev --network directus_default -p 4321:4321 \
  -v "$(pwd)":/app:Z -w /app node:20-alpine \
  sh -c "npm install && npm run dev -- --host 0.0.0.0"
```

`podman compose` s'appuie sur un binaire `docker-compose` externe comme
provider (installé avec Podman Desktop). `node_modules` est créé sur votre
machine hôte via le volume monté — excluez-le du dépôt (déjà fait, voir
`.gitignore`) et relancez `npm install` normalement si vous installez Node.js
plus tard. Pour arrêter : `podman rm -f cal27-astro-dev` et
`podman compose -f directus/docker-compose.yml --env-file directus/.env down`.

## Configurer Google OAuth dans Google Cloud Console

1. Créez (ou réutilisez) un projet dans [Google Cloud Console](https://console.cloud.google.com/), sous le compte Google Workspace de l'association.
2. Menu **API et services > Écran de consentement OAuth** : type "Interne" si votre Workspace le permet (limite la connexion aux comptes du domaine de l'association), sinon "Externe" avec la liste des utilisateurs autorisés restreinte via Directus (voir plus bas).
3. Menu **API et services > Identifiants > Créer des identifiants > ID client OAuth** :
   - Type d'application : **Application Web**
   - URI de redirection autorisée : `https://cms.<votre-domaine>/auth/login/google/callback` (remplacez par l'URL réelle de votre instance Directus en production ; ajoutez aussi la variante `http://localhost:8055/auth/login/google/callback` pour les tests en local)
4. Récupérez le **Client ID** et le **Client Secret** générés.
5. Reportez-les dans `directus/.env` :
   - `AUTH_PROVIDERS=google` (laissé vide par défaut tant qu'aucun identifiant n'est configuré, pour ne pas bloquer le démarrage en dev)
   - `AUTH_GOOGLE_CLIENT_ID`
   - `AUTH_GOOGLE_CLIENT_SECRET`
   - `AUTH_GOOGLE_ISSUER_URL=https://accounts.google.com`
6. Dans Directus (Paramètres > Rôles et permissions), créez le rôle
   **Rédacteur** (voir [`docs/directus-schema.md`](docs/directus-schema.md)),
   copiez son UUID et renseignez-le dans `AUTH_GOOGLE_DEFAULT_ROLE_ID`.
7. Redémarrez Directus (`npm run cms:down && npm run cms:up`). Le bouton
   "Se connecter avec Google" apparaît alors sur l'écran de connexion.
8. Invitez chaque bénévole depuis Paramètres > Utilisateurs, avec son
   adresse Google Workspace exacte : `AUTH_GOOGLE_ALLOW_PUBLIC_REGISTRATION`
   étant à `false`, seuls les comptes explicitement invités peuvent se
   connecter, même via Google.

## Comment un bénévole édite le contenu

1. Se rendre sur l'URL de l'administration Directus (ex: `https://cms.exemple-association.fr/admin`).
2. Cliquer sur "Se connecter avec Google" et utiliser son compte Google Workspace de l'association.
3. Créer ou modifier un article, un événement, une page, etc. depuis les collections listées dans le menu de gauche.
4. Enregistrer, puis passer soi-même le champ `status` sur "Publié" quand le contenu est prêt. **Tant qu'aucune clé de licence Directus n'est configurée** (voir [`docs/directus-schema.md`](docs/directus-schema.md) > "Limitation de licence Directus"), Rédacteur et Éditeur ont les mêmes droits techniques : c'est une question de confiance entre bénévoles, pas de restriction technique.
5. Le site public se met à jour au prochain déploiement (automatique chaque nuit/à chaque merge selon votre configuration, ou en déclenchant manuellement le workflow `Deploy` — voir ci-dessous).

Aucun accès à Git ni au code n'est nécessaire pour cette tâche.

## Déploiement en production

### VPS

1. Installez Docker sur le VPS, puis copiez `directus/docker-compose.yml` et un `directus/.env` rempli avec de vrais secrets (jamais commités).
2. Démarrez Directus : `docker compose -f directus/docker-compose.yml --env-file directus/.env up -d`.
3. Placez un reverse proxy (Nginx, Caddy...) devant Directus (port 8055) pour servir `https://cms.<votre-domaine>` avec TLS, et devant le dossier de fichiers statiques du site Astro pour servir `https://www.<votre-domaine>`.
4. Créez sur le VPS le dossier cible du déploiement (ex: `/var/www/cal27-homesite`), servi en statique par votre reverse proxy, et assurez-vous que l'utilisateur SSH de déploiement (voir secrets ci-dessous) peut y écrire.

### Secrets et variables GitHub Actions à configurer

Dans le dépôt GitHub : **Settings > Secrets and variables > Actions**.

**Secrets** (onglet _Secrets_) :

| Nom               | Description                                                                                                                                           | Où le trouver                                                                            |
| ----------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| `DIRECTUS_URL`    | URL publique de l'instance Directus de production                                                                                                     | ex: `https://cms.exemple-association.fr`                                                 |
| `DIRECTUS_TOKEN`  | Token statique optionnel — laissez-le **vide** si le rôle Public a un accès en lecture au contenu publié (recommandé, voir `docs/directus-schema.md`) | Directus > Paramètres > Utilisateurs (créer un compte de service) si vraiment nécessaire |
| `SSH_HOST`        | IP ou nom de domaine du VPS                                                                                                                           | votre hébergeur                                                                          |
| `SSH_USER`        | utilisateur SSH de déploiement                                                                                                                        | créé sur le VPS                                                                          |
| `SSH_PRIVATE_KEY` | clé privée SSH (format PEM) correspondant à une clé publique déjà présente dans `~/.ssh/authorized_keys` de `SSH_USER` sur le VPS                     | générée en local avec `ssh-keygen -t ed25519 -C "deploy-cal27"`                          |

**Variables** (onglet _Variables_, non sensibles) :

| Nom           | Description                                                       | Exemple                              |
| ------------- | ----------------------------------------------------------------- | ------------------------------------ |
| `SITE_URL`    | URL publique du site, utilisée pour le sitemap et les balises SEO | `https://www.exemple-association.fr` |
| `DEPLOY_PATH` | chemin absolu sur le VPS où déployer les fichiers statiques       | `/var/www/cal27-homesite`            |
| `SSH_PORT`    | port SSH si différent de 22 (optionnel)                           | `22`                                 |

### Workflows

- **`ci.yml`** : à chaque pull request vers `main` — installe les dépendances, lint (ESLint + Prettier), vérifie les types (`astro check`) et le build.
- **`deploy.yml`** : au merge sur `main` — build le site avec le contenu de production, puis déploie via `rsync` sur le VPS par SSH. Peut aussi être déclenché manuellement depuis l'onglet **Actions > Deploy > Run workflow** (`workflow_dispatch`), utile après une modification de contenu dans Directus si vous n'avez pas mis en place de webhook automatique.

## Maintenance

Tâches récurrentes à ne pas oublier :

- **Mises à jour Docker** : vérifiez régulièrement les nouvelles versions de
  `directus/directus` et `postgres` sur leurs pages de releases respectives,
  mettez à jour le tag dans `directus/docker-compose.yml` (jamais `latest`),
  puis `docker compose -f directus/docker-compose.yml --env-file directus/.env pull && docker compose -f directus/docker-compose.yml --env-file directus/.env up -d`.
- **Sauvegardes PostgreSQL** : planifiez un `pg_dump` régulier (cron sur le
  VPS), par exemple :

  ```bash
  docker compose -f directus/docker-compose.yml --env-file directus/.env exec -T database \
    pg_dump -U "$DB_USER" "$DB_DATABASE" | gzip > backup-$(date +%F).sql.gz
  ```

  Stockez ces sauvegardes hors du VPS (autre machine, stockage objet...) et
  testez périodiquement une restauration.

- **Sauvegarde des fichiers uploadés** : le volume Docker `uploads`
  (images, photos de galerie) doit aussi être sauvegardé, pas seulement la
  base — `docker run --rm -v cal27-homesite_uploads:/data -v $(pwd):/backup alpine tar czf /backup/uploads-$(date +%F).tar.gz -C /data .` (adaptez le nom du volume avec `docker volume ls`).
- **Dépendances npm** : `npm outdated` de temps en temps, et laissez la CI
  valider toute mise à jour avant de merger.
- **Renouvellement des secrets** : si un secret GitHub Actions ou une clé
  SSH est suspectée compromise, régénérez-la et mettez à jour le secret
  correspondant sans attendre.

## Convention de commit

Voir [`CONTRIBUTING.md`](CONTRIBUTING.md) — le dépôt suit
[Conventional Commits](https://www.conventionalcommits.org/fr/).
