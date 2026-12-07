# CAL27 — Site web de l'association

Site web du club d'astronomie CAL27, association loi 1901.

## Stack

- **Frontend** : [Astro](https://astro.build/) (TypeScript), site statique généré au build.
- **Contenu** : fichiers Markdown dans `src/content/` (voir [`docs/content-model.md`](docs/content-model.md)), lus nativement par les Content Collections d'Astro — **pas de base de données, pas de CMS serveur**.
- **Agenda** : les événements viennent du calendrier Google du club, lu au build via son flux iCal public (pas de clé API, pas de double saisie : le bureau gère l'agenda dans Google Agenda).
- **Administration du contenu** : [Sveltia CMS](https://sveltiacms.app/) (open source, MIT), une simple page statique servie sur `/admin` qui committe directement sur le dépôt GitHub. Authentification par jeton d'accès personnel GitHub (pas de serveur OAuth à héberger).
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
bénévole se connecte avec son propre compte GitHub, via un **jeton d'accès
personnel** (Personal Access Token).

1. Invitez la personne comme collaborateur du dépôt GitHub (**Settings >
   Collaborators and teams** sur le dépôt `dastrolouviers/cal27-homesite`) —
   sans ça, elle ne pourra pas y écrire même avec un jeton valide.
2. La personne se rend sur [github.com/settings/tokens](https://github.com/settings/tokens?type=beta)
   et crée un **Fine-grained personal access token** :
   - **Repository access** : "Only select repositories" → `cal27-homesite`
   - **Permissions** : Contents → **Read and write**
   - Une expiration raisonnable (ex: 1 an), à renouveler ensuite
3. Elle se rend sur `https://www.astrolouviers.fr/admin/` (ou l'URL de
   votre site), clique sur "Sign in with GitHub token" (ou équivalent) et
   colle le jeton généré.

⚠️ Ce jeton donne un accès en écriture **à tout le dépôt** (code compris),
pas seulement au contenu — voir [`docs/content-model.md`](docs/content-model.md)
pour les limites de ce modèle et les options plus fines si l'équipe grandit.
Ne partagez jamais votre jeton, et révoquez-le immédiatement si une personne
quitte l'association ou si vous le suspectez compromis (même page GitHub,
bouton "Delete").

## Comment un bénévole édite le contenu

1. Se rendre sur `/admin` du site.
2. Se connecter avec son jeton GitHub personnel (voir ci-dessus).
3. Choisir une collection (Articles, Le bureau, Matériel, Galerie, Pages
   statiques), créer ou modifier un item.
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

Tâches récurrentes à ne pas oublier :

- **Sauvegarde** : le contenu vit dans Git — l'historique du dépôt GitHub
  **est** la sauvegarde. Pensez tout de même à ne pas dépendre d'un seul
  clone : gardez le dépôt sur GitHub (déjà le cas) et éventuellement un
  clone local à jour.
- **Taille du dépôt** : les images uploadées via `/admin` sont committées
  dans `public/images/uploads/`. Compressez les photos avant upload
  (l'admin ne redimensionne pas automatiquement) pour éviter que le dépôt
  ne grossisse trop avec le temps.
- **Dépendances npm** : `npm outdated` de temps en temps, et laissez la CI
  valider toute mise à jour avant de merger.
- **Calendrier public** : le flux iCal ne fonctionne que si le calendrier
  Google reste public (Google Agenda > Paramètres du calendrier >
  Autorisations d'accès). S'il repasse en privé, le build échouera avec un
  message explicite.
- **Jetons GitHub** : les jetons d'accès personnels expirent (voir la durée
  choisie à leur création) — prévenez les bénévoles pour qu'ils en
  régénèrent un à temps. Révoquez immédiatement le jeton d'une personne qui
  quitte l'association.
- **Rebuild nocturne** : GitHub désactive les workflows planifiés (`schedule`)
  après 60 jours sans activité sur le dépôt. Si l'agenda ne se met plus à
  jour, réactivez le workflow _Deploy_ depuis l'onglet **Actions**.
- **Domaine** : pensez à renouveler le nom de domaine chez le registrar ; s'il
  expire, le site devient inaccessible.

## Convention de commit

Voir [`CONTRIBUTING.md`](CONTRIBUTING.md) — le dépôt suit
[Conventional Commits](https://www.conventionalcommits.org/fr/).
