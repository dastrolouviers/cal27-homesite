# CAL27 — Site web de l'association

Site web du Club d'Astronomie de Louviers (CAL27), association loi 1901 —
<https://www.astrolouviers.fr>.

## Documentation

| Document                                         | Pour qui              | Contenu                                                                 |
| ------------------------------------------------ | --------------------- | ----------------------------------------------------------------------- |
| [Guide de rédaction](docs/guide-redaction.md)    | Bénévoles rédacteurs  | Publier un article, gérer les événements, images, mise en forme, FAQ    |
| [Connexion à `/admin`](docs/admin-connexion.md)  | Bénévoles, mainteneur | Jetons GitHub, bouton « Sign in with GitHub » (Cloudflare)              |
| [Description fonctionnelle](docs/fonctionnel.md) | Bureau, mainteneur    | Objectifs, rôles, plan du site, règles d'affichage, sources des données |
| [Modèle de contenu](docs/content-model.md)       | Mainteneur            | Collections, champs, slugs, images, permissions                         |
| [Architecture technique](docs/architecture.md)   | Développeur           | Stack, arborescence, loader iCal, routage, composants, CI/CD, dette     |
| [Exploitation](docs/exploitation.md)             | Mainteneur            | Déploiement, retour arrière, incidents, tâches périodiques, comptes     |
| [Contribuer](CONTRIBUTING.md)                    | Développeur           | Convention de commit, workflow PR                                       |

## Stack

- **Frontend** : [Astro](https://astro.build/) (TypeScript), site statique généré au build.
- **Contenu** : fichiers Markdown dans `src/content/` (voir [`docs/content-model.md`](docs/content-model.md)), lus nativement par les Content Collections d'Astro — **pas de base de données, pas de CMS serveur**.
- **Agenda** : les événements viennent du calendrier Google du club, lu au build via son flux iCal public (pas de clé API, pas de double saisie : le bureau gère l'agenda dans Google Agenda).
- **Administration du contenu** : [Sveltia CMS](https://sveltiacms.app/) (open source, MIT), une simple page statique servie sur `/admin` qui committe directement sur le dépôt GitHub. Authentification par jeton d'accès personnel GitHub, ou par bouton GitHub via un Worker Cloudflare gratuit (voir [`docs/admin-connexion.md`](docs/admin-connexion.md)).
- **Hébergement** : [GitHub Pages](https://pages.github.com/) (gratuit, HTTPS inclus), sur un domaine personnalisé — aucun serveur à maintenir.
- **CI/CD** : GitHub Actions.

Aucun service SaaS payant, aucune base de données à sauvegarder, aucun
conteneur à faire tourner en production : le site est 100% statique, le
contenu est du texte versionné dans Git.

## Comment le contenu circule

```text
Bénévole ──(interface /admin, Sveltia CMS)──> commit Git sur GitHub
                                                    │
                                      déclenche automatiquement
                                      .github/workflows/deploy.yml
                                                    │
                                 Astro build (lit src/content/ en local,
                                 aucun appel réseau nécessaire)
                                                    │
                                                    ▼
                                 Fichiers HTML statiques → GitHub Pages
```

Les bénévoles n'ont pas besoin de savoir utiliser Git en ligne de commande :
l'interface `/admin` fait le commit pour eux. Chaque sauvegarde déclenche
automatiquement un nouveau build + déploiement — pas de bouton "publier"
séparé à chercher.

## Prérequis

- [Node.js](https://nodejs.org/) 22.23 ou supérieur (24 LTS recommandé)
- Un compte [GitHub](https://github.com/) (gratuit) pour chaque personne qui éditera du contenu
- Un nom de domaine (`www.astrolouviers.fr`) pointant vers GitHub Pages pour la production

## Installation en local

```bash
git clone https://github.com/dastrolouviers/cal27-homesite.git
cd cal27-homesite
npm install
cp .env.example .env
npm run dev
```

Le site est disponible sur [http://localhost:4321](http://localhost:4321).

Pour tester l'admin en local, ouvrez [http://localhost:4321/admin](http://localhost:4321/admin)
— Sveltia CMS vous proposera de vous connecter avec un jeton GitHub (voir
ci-dessous) et écrira directement dans votre copie locale du dépôt.

## Configurer l'accès à l'administration (`/admin`)

Pas de compte à créer, pas de mot de passe à gérer côté site : chaque
bénévole se connecte avec son propre compte GitHub, après avoir été invité
comme collaborateur du dépôt (**Settings > Collaborators**).

Deux méthodes de connexion, détaillées pas à pas dans
[`docs/admin-connexion.md`](docs/admin-connexion.md) :

- **Jeton d'accès personnel** (méthode actuelle) : chacun crée un jeton dans
  GitHub et le colle dans `/admin`. La procédure diffère entre le compte
  `dastrolouviers` lui-même (jeton _fine-grained_) et un bénévole avec son
  propre compte (jeton _classic_ `public_repo`).
- **Bouton « Sign in with GitHub »** : nécessite de déployer une fois un petit
  Worker Cloudflare gratuit (`sveltia-cms-auth`) et une GitHub App. Tant que ce
  n'est pas fait, ce bouton affiche « Not Found » : utilisez le jeton.

Quand une personne quitte l'association, retirez-la des collaborateurs du
dépôt et faites-lui supprimer son jeton.

## Comment un bénévole édite le contenu

1. Se rendre sur `/admin` du site.
2. Se connecter (jeton GitHub ou bouton GitHub, voir ci-dessus).
3. Choisir une collection (Articles, Le bureau, Matériel, Galerie, Liens
   utiles, Pages statiques), créer ou modifier un item. Pas à pas détaillé :
   [`docs/guide-redaction.md`](docs/guide-redaction.md).
4. Laisser le champ **Statut** sur "Brouillon" tant que le contenu n'est
   pas prêt, le passer sur "Publié" quand il doit apparaître sur le site.
5. Enregistrer. Sveltia CMS crée un commit sur le dépôt, ce qui déclenche
   automatiquement le build + déploiement (quelques minutes).

**Les événements du calendrier font exception** : ils ne se gèrent pas dans
`/admin` mais directement dans **Google Agenda** (calendrier « Agenda club »).
Le site les récupère à chaque build. Comme le site est statique, un ajout
dans l'agenda apparaît au rebuild suivant : automatique chaque nuit, ou
immédiat en lançant le workflow _Deploy_ depuis l'onglet Actions.

Aucune connaissance de Git n'est nécessaire pour cette tâche — l'interface
ressemble à n'importe quel formulaire web.

## Déploiement en production

### GitHub Pages

À faire une seule fois, dans le dépôt GitHub :

Adresse canonique : `https://www.astrolouviers.fr` (GitHub redirige
automatiquement `astrolouviers.fr` vers `www.astrolouviers.fr`).

1. **Settings > Pages > Build and deployment** : _Source_ → **GitHub Actions**.
2. Dans la zone DNS de `astrolouviers.fr` (supprimer d'abord les anciens
   enregistrements `A`/`AAAA`/`CNAME` de l'apex et de `www`) :

   | Nom   | Type    | Valeur                      |
   | ----- | ------- | --------------------------- |
   | `@`   | `A`     | `185.199.108.153`           |
   | `@`   | `A`     | `185.199.109.153`           |
   | `@`   | `A`     | `185.199.110.153`           |
   | `@`   | `A`     | `185.199.111.153`           |
   | `@`   | `AAAA`  | `2606:50c0:8000::153`       |
   | `@`   | `AAAA`  | `2606:50c0:8001::153`       |
   | `@`   | `AAAA`  | `2606:50c0:8002::153`       |
   | `@`   | `AAAA`  | `2606:50c0:8003::153`       |
   | `www` | `CNAME` | `dastrolouviers.github.io.` |

   Les enregistrements `MX` (mails) ne sont pas concernés.

3. **Settings > Pages > Custom domain** : saisir `www.astrolouviers.fr`,
   attendre que la vérification DNS passe au vert, puis cocher **Enforce
   HTTPS** une fois le certificat émis (quelques minutes à quelques heures).
4. (Recommandé) Vérifier le domaine `astrolouviers.fr` dans les paramètres
   **Pages** du compte/de l'organisation `dastrolouviers` (enregistrement
   `TXT` fourni par GitHub) pour empêcher qu'un tiers ne s'en empare.

Pour changer de domaine : modifier le DNS, le _Custom domain_ dans les
paramètres Pages et la variable `SITE_URL`, puis relancer le workflow _Deploy_.

⚠️ Le site doit être servi **à la racine d'un domaine** : tous les liens
internes et chemins d'images sont absolus (`/blog/`, `/images/...`). Une
adresse du type `dastrolouviers.github.io/cal27-homesite/` casserait les liens.

Pas de fichier `CNAME` à committer : avec un déploiement via GitHub Actions,
le domaine personnalisé se configure uniquement dans les paramètres.

### Variables GitHub Actions à configurer

Dans le dépôt GitHub : **Settings > Secrets and variables > Actions**, onglet
_Variables_ (aucun secret n'est nécessaire) :

| Nom        | Description                                                       | Exemple                        |
| ---------- | ----------------------------------------------------------------- | ------------------------------ |
| `SITE_URL` | URL publique du site, utilisée pour le sitemap et les balises SEO | `https://www.astrolouviers.fr` |

### Workflows

- **`ci.yml`** : à chaque pull request vers `master` — installe les dépendances, lint (ESLint + Prettier), vérifie les types (`astro check`) et le build.
- **`deploy.yml`** : à chaque push sur `master` (y compris les commits de `/admin`), **plus une fois par nuit** (pour récupérer les changements du calendrier Google) — build le site et le publie sur GitHub Pages. Peut aussi être déclenché manuellement depuis l'onglet **Actions > Deploy > Run workflow**.

## Maintenance

Points d'attention principaux (détail, incidents et calendrier des tâches
dans [`docs/exploitation.md`](docs/exploitation.md)) :

- **Sauvegarde** : le contenu vit dans Git — l'historique du dépôt GitHub
  **est** la sauvegarde. Gardez en plus un clone local à jour.
- **Taille du dépôt** : les images uploadées via `/admin` sont committées
  dans `public/images/uploads/`. Compressez les photos avant upload.
- **Dépendances npm** : `npm outdated` de temps en temps, mises à jour par PR
  pour que la CI les valide.
- **Calendrier public** : si le calendrier Google repasse en privé, le build
  échoue avec un message explicite.
- **Jetons GitHub** : ils expirent ; révoquez celui d'une personne qui quitte
  l'association.
- **Rebuild nocturne** : GitHub désactive les workflows planifiés après 60
  jours sans activité ; réactivez _Deploy_ dans l'onglet **Actions** si
  l'agenda ne se met plus à jour.
- **Domaine** : à renouveler chaque année chez OVH.

## Convention de commit

Voir [`CONTRIBUTING.md`](CONTRIBUTING.md) — le dépôt suit
[Conventional Commits](https://www.conventionalcommits.org/fr/).
