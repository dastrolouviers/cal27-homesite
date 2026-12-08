# Architecture technique

Document de référence pour toute personne qui reprend le code. Vue
fonctionnelle : [fonctionnel.md](fonctionnel.md). Exploitation au quotidien :
[exploitation.md](exploitation.md).

## Vue d'ensemble

Site **100 % statique** généré par [Astro](https://astro.build/) au build. Il
n'y a ni serveur applicatif, ni base de données, ni API propre : tout le HTML
est produit à l'avance et servi par GitHub Pages.

```text
                         ┌──────────────────────────────┐
  Bénévole ── /admin ──► │  Sveltia CMS (JS dans le     │ ── API GitHub ──┐
  (navigateur)           │  navigateur du bénévole)     │                 │
                         └──────────────────────────────┘                 ▼
                                                               ┌─────────────────────┐
  Mainteneur ── git push ─────────────────────────────────────►│ GitHub              │
                                                               │ dastrolouviers/     │
                                                               │ cal27-homesite      │
                                                               │ (branche master)    │
                                                               └──────────┬──────────┘
                                                     push / cron nocturne / manuel
                                                                          ▼
  Google Agenda ── flux iCal public (fetch au build) ──────►  GitHub Actions « Deploy »
                                                              npm ci → astro build
                                                                          │ dist/
                                                                          ▼
                                                                    GitHub Pages
                                                                 www.astrolouviers.fr
                                                                          │
  Navigateur du visiteur ◄── HTML/CSS/JS statiques ───────────────────────┘
        │
        └── appels directs à des tiers : Google Fonts, Google Agenda (iframe),
            OpenStreetMap + unpkg (Leaflet), meteoblue, calendrier-lunaire.net,
            NASA SDO, NOAA SWPC (Kp)
```

Trois sources de données, trois moments de lecture :

| Source                      | Lue par                | Quand                                             |
| --------------------------- | ---------------------- | ------------------------------------------------- |
| Fichiers Markdown du dépôt  | Astro (`glob` loader)  | Au build                                          |
| Flux iCal Google Agenda     | `icalLoader` maison    | Au build (donc au plus une fois/jour sans action) |
| Widgets (Kp, Lune, Soleil…) | Navigateur du visiteur | À chaque affichage                                |

## Stack et versions

| Brique                                         | Version               | Rôle                              |
| ---------------------------------------------- | --------------------- | --------------------------------- |
| Node.js                                        | ≥ 22.23.4 (CI : 24)   | Build uniquement                  |
| Astro                                          | ^7.4                  | Générateur de site, Content Layer |
| TypeScript                                     | ~6.0                  | Typage (`astro check`)            |
| @astrojs/sitemap                               | ^3.7                  | `sitemap-index.xml`               |
| ESLint + plugin astro, Prettier + plugin astro | ESLint 10, Prettier 3 | Qualité / formatage               |
| Sveltia CMS                                    | 0.273.1 (CDN unpkg)   | Interface d'édition `/admin`      |
| Leaflet                                        | 1.9.4 (CDN unpkg)     | Carte du pied de page             |

Aucune dépendance d'exécution côté navigateur n'est installée via npm : les
seuls scripts tiers (Sveltia, Leaflet) sont chargés depuis unpkg avec une
**version épinglée**.

## Arborescence

```text
.
├── .github/workflows/
│   ├── ci.yml                 # PR → lint, format, astro check, build
│   └── deploy.yml             # push master / cron / manuel → build + Pages
├── docs/                      # cette documentation
├── public/                    # copié tel quel dans dist/
│   ├── admin/config.yml       # configuration Sveltia CMS (collections, champs)
│   ├── images/                # blog/, hero/, materiel/, uploads/ (admin)
│   └── favicon.svg
├── src/
│   ├── content.config.ts      # déclaration des collections + schémas Zod
│   ├── content/<collection>/  # contenu Markdown (un fichier = une entrée)
│   ├── lib/
│   │   ├── calendar.ts        # identifiants / URLs du calendrier Google
│   │   ├── ical-loader.ts     # loader Astro : flux iCal → collection evenements
│   │   └── format-date.ts     # formatage des dates en Europe/Paris
│   ├── layouts/BaseLayout.astro
│   ├── components/            # Header, Nav, Footer, SeoHead, cartes, widgets
│   ├── pages/                 # routage par fichiers (voir table des routes)
│   └── styles/global.css      # unique feuille de style (tokens + composants)
├── astro.config.mjs           # site (SITE_URL) + intégration sitemap
├── eslint.config.js, .prettierrc, tsconfig.json
└── .env.example               # SITE_URL
```

## Contenu : Content Layer d'Astro

Déclaré dans [`src/content.config.ts`](../src/content.config.ts). Chaque
collection a un **loader** et un **schéma Zod** qui valide le frontmatter au
build : une valeur invalide (URL mal formée, date illisible, statut inconnu)
**fait échouer le build** avec un message pointant le fichier fautif — c'est
le filet de sécurité contre les erreurs de saisie.

| Collection        | Loader                | Dossier / source               |
| ----------------- | --------------------- | ------------------------------ |
| `articles`        | `glob('*.md')`        | `src/content/articles/`        |
| `membres_bureau`  | `glob('*.md')`        | `src/content/membres_bureau/`  |
| `materiel`        | `glob('*.md')`        | `src/content/materiel/`        |
| `galerie`         | `glob('*.md')`        | `src/content/galerie/`         |
| `liens`           | `glob('*.md')`        | `src/content/liens/`           |
| `pages_statiques` | `glob('*.md')`        | `src/content/pages_statiques/` |
| `evenements`      | `icalLoader({ url })` | Flux iCal Google (réseau)      |

Champs détaillés : [content-model.md](content-model.md).

**Conventions** :

- L'`id` d'une entrée `glob` est le nom du fichier sans `.md` ; il sert de
  slug d'URL (`/blog/<id>/`) et de clé pour `getEntry()`.
- Les champs facultatifs sont `.nullable().optional()` : Sveltia écrit
  `champ:` (null) quand un champ est vide, il faut donc accepter `null`.
- Le filtrage `status === 'published'` est fait **dans chaque page**, pas dans
  le loader. Toute nouvelle page qui lit une collection éditable **doit**
  appliquer ce filtre, sinon les brouillons seront publiés.
- `membres_bureau/` et `galerie/` n'ont pas encore de fichier : le dossier est
  créé par Sveltia au premier enregistrement.

### Le loader iCal (`src/lib/ical-loader.ts`)

Loader Astro écrit à la main (pas de dépendance), environ 240 lignes :

1. `fetch` du flux `basic.ics` public. Réponse non-200 → **le build échoue**
   avec un message invitant à vérifier que le calendrier est public.
2. **Dépliage** des lignes (RFC 5545 : une ligne commençant par un espace
   prolonge la précédente) et **décodage** des échappements (`\n`, `\,`,
   `\;`, `\\`).
3. Extraction des `VEVENT` : `UID`, `SUMMARY`, `DESCRIPTION`, `LOCATION`,
   `STATUS`, `DTSTART`, `DTEND`. Les paramètres de propriété (`;TZID=…`,
   `;VALUE=DATE`) sont ignorés.
4. **Dates** :
   - `YYYYMMDD` → journée entière (minuit UTC) ;
   - `YYYYMMDDTHHMMSSZ` → UTC ;
   - `YYYYMMDDTHHMMSS` sans `Z` → interprété comme **Europe/Paris**, décalage
     calculé via `Intl.DateTimeFormat` (gère l'heure d'été). Hypothèse : le
     calendrier est en Europe/Paris. Un `TZID` différent serait mal
     interprété.
5. `RRULE` détecté → **avertissement** dans les logs, seule l'occurrence
   `DTSTART` est conservée (`EXDATE`, `RECURRENCE-ID` ignorés).
6. Nettoyage de la description : coupe tout ce qui suit le premier marqueur
   Google Meet (« Participer via Google Meet », « Join with Google Meet »,
   « Ou composez le », `-::~:~::~:~`), en normalisant les espaces insécables.
7. `id` = `YYYY-MM-DD-<slug du titre, 60 car. max>` (date UTC du début).
   Deux événements de même titre le même jour **entrent en collision** (le
   second écrase le premier).
8. `store.clear()` puis `store.set()` de chaque entrée, validée par le schéma
   Zod de la collection.

Pour gérer les récurrences proprement, remplacer `parseEvents` par
[`ical.js`](https://github.com/kewisch/ical.js) (ou `node-ical`) et développer
les occurrences sur une fenêtre glissante (ex. −12 mois / +12 mois).

### Dates et fuseau

Le build tourne en **UTC** (runner GitHub). Tout affichage d'heure d'événement
passe par [`src/lib/format-date.ts`](../src/lib/format-date.ts), qui force
`timeZone: 'Europe/Paris'` ; sans cela une soirée à 20 h 30 s'afficherait à
19 h 30 l'hiver. Les dates d'articles (`ArticleCard`, `blog/[slug]`) sont des
dates sans heure et utilisent `toLocaleDateString('fr-FR')` sans fuseau
explicite.

## Routage

Routage par fichiers sous `src/pages/`. Toutes les routes sont générées au
build (`output: 'static'` par défaut).

| Route                                                                              | Fichier                                       | Données                                             |
| ---------------------------------------------------------------------------------- | --------------------------------------------- | --------------------------------------------------- |
| `/`                                                                                | `index.astro`                                 | `qui-sommes-nous`, 3 articles, 3 événements à venir |
| `/blog/`                                                                           | `blog/index.astro`                            | `articles` publiés                                  |
| `/blog/[slug]/`                                                                    | `blog/[slug].astro` (`getStaticPaths`)        | un article                                          |
| `/vie-du-club/`                                                                    | `vie-du-club/index.astro`                     | `membres_bureau` publiés                            |
| `/vie-du-club/calendrier/`                                                         | `vie-du-club/calendrier/index.astro`          | `evenements`                                        |
| `/vie-du-club/calendrier/[slug]/`                                                  | `vie-du-club/calendrier/[slug].astro`         | un événement                                        |
| `/vie-du-club/materiel/`                                                           | `vie-du-club/materiel/index.astro`            | `materiel` publiés                                  |
| `/vie-du-club/adhesion/`, `/statuts/`                                              | `vie-du-club/adhesion.astro`, `statuts.astro` | `pages_statiques`                                   |
| `/astrokidz/`, `/contact/`, `/mentions-legales/`, `/politique-de-confidentialite/` | fichiers homonymes                            | `pages_statiques`                                   |
| `/liens/`                                                                          | `liens.astro`                                 | `liens` publiés                                     |
| `/galerie/`                                                                        | `galerie/index.astro`                         | `galerie` publiés                                   |
| `/admin/`                                                                          | `admin/index.html`                            | charge Sveltia CMS (`noindex`)                      |
| `/robots.txt`                                                                      | `robots.txt.ts` (endpoint)                    | pointe vers le sitemap                              |
| `/sitemap-index.xml`                                                               | généré par `@astrojs/sitemap`                 | toutes les routes                                   |

**Pattern « page statique »** : `getEntry('pages_statiques', '<slug>')`, test
du statut, `render()`, et contenu de secours si l'entrée est absente ou en
brouillon. La page ne casse donc jamais si quelqu'un dépublie l'entrée.

## Composants

| Composant         | Rôle                                                                                     | Rendu      |
| ----------------- | ---------------------------------------------------------------------------------------- | ---------- |
| `BaseLayout`      | Squelette HTML, polices Google, `SeoHead`, Header/Footer, lien d'évitement, prop `theme` | Build      |
| `SeoHead`         | `<title>`, description, canonical, Open Graph, Twitter Card                              | Build      |
| `Header` / `Nav`  | En-tête, menu avec sous-menu « Vie du club », bascule mobile (script ~20 lignes)         | Build + JS |
| `Footer`          | Adresse, `ClubMap`, liens de pied de page                                                | Build      |
| `ClubMap`         | Carte Leaflet / tuiles OSM, 2 marqueurs (coordonnées en dur)                             | Client     |
| `ArticleCard`     | Carte d'article (couverture, catégorie, date, résumé)                                    | Build      |
| `EvenementCard`   | Carte d'événement (badge statut, date Paris, lieu)                                       | Build      |
| `CalendarWidget`  | Iframe Google Agenda (agenda club + phases de la Lune)                                   | Iframe     |
| `MoonPhaseWidget` | Image calendrier-lunaire.net                                                             | Image      |
| `SeeingWidget`    | Iframe meteoblue (sandboxée), attribution obligatoire                                    | Iframe     |
| `SunWidget`       | Image NASA SDO `latest_1024_HMIIC.jpg`                                                   | Image      |
| `KpWidget`        | `fetch` JSON NOAA côté client (CORS ouvert), 8 dernières valeurs                         | Client     |
| `AuroraWidget`    | Image NOAA OVATION — **non utilisé**                                                     | Image      |

Choix « build vs client » : ce qui change plus vite qu'une fois par jour (Kp,
images satellites) est chargé par le navigateur ; le reste est figé au build.

## Styles et thèmes

Une seule feuille, [`src/styles/global.css`](../src/styles/global.css),
importée par `BaseLayout`. Pas de framework CSS.

- **Tokens** en variables CSS sur `:root` (`--ink`, `--paper`, `--blue`,
  `--color-primary`, `--radius`, `--container-width: 72rem`…).
- **Thème AstroKidz** : `BaseLayout` pose `data-theme="kidz"` sur `<html>` ;
  le bloc `[data-theme='kidz']` redéfinit les tokens (violet `#7f77dd`, accent
  orange `#ef9f27`, police Poppins). Pour un nouveau thème : ajouter une
  valeur à la prop `theme` et un bloc de tokens.
- Points de rupture principaux : ~34, 42, 43 et 47 rem. Respect de
  `prefers-reduced-motion`.
- Polices : IBM Plex Sans / Plex Mono / Poppins depuis Google Fonts.

## SEO

- `site` vient de `SITE_URL` (variable de build, `astro.config.mjs`) : sert
  au canonical, à Open Graph et au sitemap. Valeur de repli
  `https://www.exemple-association.fr` si la variable manque — **à vérifier
  si le sitemap contient ce domaine**.
- Titre : `<titre> · Club d'astronomie CAL27`.
- Pages éditables : `seo_title` / `seo_description` prioritaires sur
  `title` / `excerpt`.
- `/admin` porte `noindex`.

## Administration (Sveltia CMS)

- `src/pages/admin/index.html` charge `@sveltia/cms@0.273.1` depuis unpkg ;
  la config est lue dans `public/admin/config.yml` (servi à `/admin/config.yml`).
- Backend `github` sur `dastrolouviers/cal27-homesite`, branche `master` :
  **chaque Save = un commit direct sur `master`** (pas de workflow éditorial
  par PR), ce qui déclenche `deploy.yml`.
- Médias : `media_folder: public/images/uploads`, servis à `/images/uploads`.
- La config Sveltia et le schéma Zod sont **deux sources à garder
  synchronisées** : ajouter un champ dans l'un sans l'autre donne soit un
  champ ignoré, soit un build en échec.
- Authentification : jeton GitHub ou Worker Cloudflare `sveltia-cms-auth`
  (`base_url`) — voir [admin-connexion.md](admin-connexion.md).

## CI/CD

| Workflow     | Déclencheur                             | Étapes                                                                          |
| ------------ | --------------------------------------- | ------------------------------------------------------------------------------- |
| `ci.yml`     | Pull request vers `master`              | `npm ci` → `lint` → `format:check` → `check` → `build`                          |
| `deploy.yml` | Push `master`, cron `5 4 * * *`, manuel | `npm ci` → `build` (avec `SITE_URL`) → `upload-pages-artifact` → `deploy-pages` |

- `deploy.yml` : permissions minimales (`contents: read`, `pages: write`,
  `id-token: write`), `concurrency: pages` sans annulation (les déploiements
  s'enchaînent).
- La CI ne tourne pas sur les commits directs de `/admin` (pas de PR) : c'est
  le **build de déploiement** qui valide le contenu. Si un contenu invalide est
  enregistré, le déploiement échoue et **le site reste sur la version
  précédente** (pas de site cassé en ligne).
- Aucun secret n'est requis ; seule la variable `SITE_URL` est configurée.

## Développement local

```bash
npm install
cp .env.example .env
npm run dev          # http://localhost:4321 (le flux iCal est lu au démarrage)
npm run build        # génère dist/
npm run preview      # sert dist/
npm run lint         # ESLint
npm run format       # Prettier (écriture)
npm run check        # astro check (types + diagnostics .astro)
```

Le build a besoin d'un **accès réseau** à `calendar.google.com` : hors ligne,
il échoue sur le loader iCal.

## Recettes de développement

### Ajouter un champ à une collection

1. Schéma Zod dans `src/content.config.ts` (`.nullable().optional()` si
   facultatif).
2. Champ correspondant dans `public/admin/config.yml` (même `name`).
3. Utilisation dans la ou les pages / composants.
4. Mise à jour de [content-model.md](content-model.md).

### Ajouter une page statique

1. Créer `src/content/pages_statiques/<slug>.md` (frontmatter `status`,
   `title`).
2. Créer `src/pages/<route>.astro` en copiant `contact.astro` et en changeant
   le slug passé à `getEntry`.
3. Ajouter le lien dans `Nav.astro` et/ou `Footer.astro`.
4. Compléter la liste des slugs dans [content-model.md](content-model.md).

### Ajouter une collection éditable

1. `defineCollection` + export dans `src/content.config.ts`.
2. Bloc `collections:` dans `public/admin/config.yml`.
3. Page(s) dans `src/pages/` **avec le filtre `status === 'published'`**.
4. Documentation : content-model, fonctionnel, guide de rédaction.

### Ajouter un widget externe

1. Composant dans `src/components/` sur le modèle de `SunWidget` (image) ou
   `KpWidget` (données JSON côté client, l'API doit autoriser le CORS).
2. L'insérer dans la `widget-grid` de `index.astro`.
3. **Ajouter le service à la politique de confidentialité** (tableau
   « Contenus fournis par des services tiers »).
4. Respecter les conditions d'utilisation (attribution, clé liée au compte
   du club).

## Limites connues et dette technique

| Sujet                                        | Détail                                                                                                            | Piste                                                  |
| -------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------ |
| Récurrences iCal                             | `RRULE` non développées                                                                                           | Passer à `ical.js`                                     |
| Collision d'ID d'événement                   | Même titre + même jour → un seul événement conservé                                                               | Suffixer l'ID avec un fragment de l'`UID`              |
| URLs du calendrier dupliquées                | `CalendarWidget.astro` recopie les URLs au lieu d'utiliser `CLUB_CALENDAR_EMBED_URL` / `CLUB_CALENDAR_PUBLIC_URL` | Importer depuis `lib/calendar.ts`                      |
| Lien Yapla dupliqué                          | En dur dans `index.astro` et dans la page statique `adhesion`                                                     | Constante partagée                                     |
| `og:image` relatif                           | `SeoHead` publie `/images/...` tel quel ; Open Graph attend une URL absolue                                       | `new URL(image, Astro.site)`                           |
| Images non optimisées                        | Images servies depuis `public/` sans redimensionnement ni WebP                                                    | `astro:assets` ou compression à l'upload               |
| Croissance du dépôt                          | Les uploads sont committés                                                                                        | Discipline de compression ; à terme, stockage externe  |
| Fraîcheur des événements                     | « À venir / passé » figé au build                                                                                 | Filtrage côté client, ou rebuild plus fréquent         |
| Dépendances CDN                              | Sveltia, Leaflet, Google Fonts chargés depuis des tiers                                                           | Auto-hébergement (meilleur pour le RGPD)               |
| Galerie / widget aurores                     | Code présent, non exposé                                                                                          | Activer ou supprimer                                   |
| Pas de tests automatisés                     | Seuls lint, types et build sont vérifiés                                                                          | Tests unitaires du parseur iCal (vitest)               |
| Commits directs sur `master` depuis `/admin` | Pas de relecture avant publication                                                                                | `publish_mode: editorial_workflow` si l'équipe grandit |
