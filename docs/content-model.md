# Modèle de contenu

Le contenu du site vit dans `src/content/` sous forme de fichiers Markdown
(frontmatter YAML + corps Markdown), lus directement par les Content
Collections d'Astro (`src/content.config.ts`). Il n'y a ni base de données
ni CMS serveur : éditer le contenu, c'est modifier ces fichiers — à la main,
ou via l'interface d'administration [Sveltia CMS](https://sveltiacms.app/)
accessible sur `/admin`, qui committe directement sur GitHub.

## Comment ça marche

```text
Bénévole ──(interface /admin)──> commit sur GitHub (branche master)
                                        │
                          déclenche automatiquement
                          le workflow "Deploy" (.github/workflows/deploy.yml)
                                        │
                          Astro build (lit src/content/ en local, aucun
                          appel réseau nécessaire)
                                        │
                                        ▼
                          Fichiers HTML statiques → GitHub Pages
```

Chaque sauvegarde dans `/admin` est un commit Git normal : historique complet,
retour arrière facile (`git revert`), aucune synchronisation à gérer.

## Collections

Chaque collection = un dossier `src/content/<nom>/`, un fichier `.md` par
item. Le champ `status` (`draft` / `published`) contrôle la visibilité
publique : seuls les items `published` sont pris en compte par les pages du
site (le filtre est appliqué dans chaque page Astro, pas au niveau du
chargement — voir `src/content.config.ts`).

### `articles` (blog)

| Champ                           | Type                   | Notes                                                                                                       |
| ------------------------------- | ---------------------- | ----------------------------------------------------------------------------------------------------------- |
| `status`                        | `draft` \| `published` |                                                                                                             |
| `title`                         | string                 |                                                                                                             |
| `excerpt`                       | text                   | optionnel, résumé affiché en liste                                                                          |
| `cover_image`                   | image                  | optionnel                                                                                                   |
| `author`                        | string                 | optionnel, simple nom (pas de relation)                                                                     |
| `published_at`                  | datetime               | optionnel, sert au tri (récent d'abord)                                                                     |
| `categorie`                     | select                 | optionnel : `Vie du club`, `News astro`, `AstroKidz`, `Livres`, `Actualité` (affiché « Actualité » si vide) |
| `seo_title` / `seo_description` | string / text          | optionnels                                                                                                  |
| corps du fichier                | Markdown               | contenu de l'article                                                                                        |

URL : `/blog/[nom-du-fichier]/` — le nom du fichier (sans `.md`) sert de slug.
Il est dérivé du titre à la création dans `/admin` et ne change plus ensuite.

Exemple (`src/content/articles/nuit-des-etoiles-2026.md`) :

```markdown
---
status: published
title: 'Nuit des étoiles 2026 à Surville'
excerpt: 'Les 8 et 9 août 2026, le club vous accueille à Surville…'
cover_image:
author:
published_at: 2026-06-01
categorie: 'News astro'
seo_title:
seo_description:
---

À l'occasion des **Nuits des Étoiles 2026**, …
```

Les champs vides (`cover_image:`) valent `null` : c'est ce qu'écrit Sveltia
CMS, et le schéma l'accepte.

### `evenements` (calendrier) — source : Google Agenda

**Cette collection n'est pas éditable sur le site et n'apparaît pas dans
`/admin`.** Les événements viennent du calendrier Google « Agenda club »,
géré par le bureau, lu au build via son flux iCal public (aucune clé API :
il suffit que le calendrier reste public). Voir `src/lib/calendar.ts` pour
les identifiants et `src/lib/ical-loader.ts` pour le parseur.

Pour ajouter/modifier une soirée : **on le fait dans Google Agenda**, nulle
part ailleurs.

| Champ                     | Origine iCal        | Notes                                                                                     |
| ------------------------- | ------------------- | ----------------------------------------------------------------------------------------- |
| `title`                   | `SUMMARY`           |                                                                                           |
| `date_debut` / `date_fin` | `DTSTART` / `DTEND` | affichés en heure de Paris                                                                |
| `lieu`                    | `LOCATION`          | lien vers OpenStreetMap généré automatiquement                                            |
| `description`             | `DESCRIPTION`       | texte brut ; le bloc Google Meet (lien, téléphone, code PIN) est retiré avant publication |
| `statut_evenement`        | `STATUS`            | `CONFIRMED`→confirmé, `TENTATIVE`→prévu, `CANCELLED`→annulé                               |
| `journee_entiere`         | `VALUE=DATE`        | masque l'heure quand l'événement dure toute la journée                                    |
| `uid`                     | `UID`               | identifiant Google                                                                        |

URL : `/vie-du-club/calendrier/[date-titre]/` (ex.
`/vie-du-club/calendrier/2026-05-22-formation-goto/`).

Limites à connaître :

- **Événements récurrents** : le parseur ne développe pas les `RRULE`. Si le
  bureau crée un événement récurrent, seule la première occurrence
  s'affichera — un avertissement apparaît alors dans les logs de build.
  Créez plutôt des événements individuels.
- **Fraîcheur** : le site étant statique, une modification de l'agenda
  n'apparaît qu'au build suivant. Un rebuild automatique tourne chaque nuit
  (voir `.github/workflows/deploy.yml`) ; pour une mise à jour immédiate,
  lancez le workflow _Deploy_ à la main depuis l'onglet Actions.
- **Annulations** : le badge « Annulé » n'apparaît que si Google publie
  `STATUS:CANCELLED`, ce qui n'est pas le cas d'un événement simple créé
  normalement. Pour annuler, supprimez l'événement (il disparaît du site) ou
  préfixez son titre par « ANNULÉ — » si le public doit en être informé (le
  badge reste alors « Confirmé »).
- **Identifiant** : l'URL dépend de la date et du titre. Deux événements de
  même titre le même jour entrent en collision (un seul est conservé), et
  modifier le titre change l'URL.

### `membres_bureau`

| Champ                         | Type                   | Notes                              |
| ----------------------------- | ---------------------- | ---------------------------------- |
| `status`                      | `draft` \| `published` | permet de masquer un ancien membre |
| `nom` / `prenom` / `fonction` | string                 |                                    |
| `photo`                       | image                  | optionnel                          |
| `email`                       | string                 | optionnel                          |
| `ordre_affichage`             | number                 | tri manuel                         |
| corps du fichier              | Markdown               | biographie, optionnel              |

### `materiel`

| Champ            | Type                   | Notes                  |
| ---------------- | ---------------------- | ---------------------- |
| `status`         | `draft` \| `published` |                        |
| `nom`            | string                 |                        |
| `categorie`      | string                 | optionnel              |
| `photo`          | image                  | optionnel              |
| `disponible`     | boolean                |                        |
| `quantite`       | number                 | optionnel              |
| corps du fichier | Markdown               | description, optionnel |

### `galerie`

Un item = un album (pas de collection séparée pour les photos : elles sont
imbriquées directement dans l'album, plus simple qu'une relation).

| Champ         | Type                          | Notes                  |
| ------------- | ----------------------------- | ---------------------- |
| `status`      | `draft` \| `published`        |                        |
| `titre`       | string                        |                        |
| `date`        | datetime                      | optionnel              |
| `evenement`   | string                        | optionnel, texte libre |
| `cover_image` | image                         | optionnel              |
| `photos`      | liste de `{ image, legende }` |                        |

### `liens`

Les liens affichés sur la page `/liens/`, regroupés par catégorie.

| Champ            | Type                                                       | Notes                                                      |
| ---------------- | ---------------------------------------------------------- | ---------------------------------------------------------- |
| `status`         | `draft` \| `published`                                     |                                                            |
| `nom`            | string                                                     | nom du site                                                |
| `url`            | string                                                     | doit être une URL complète (`https://…`), validée au build |
| `categorie`      | `Revendeurs` \| `Ressources` \| `Institutions` \| `Autres` | sert de titre de section                                   |
| `ordre`          | number                                                     | tri au sein de la catégorie (croissant), puis alphabétique |
| corps du fichier | Markdown                                                   | courte description, optionnelle                            |

### `pages_statiques`

Pages à slug fixe, correspondant chacune à une route précise du site.
**Création désactivée** dans `/admin` (`create: false`) : ce sont des
emplacements fixes, pas une collection libre. Slugs utilisés par le site :

| Slug                           | Route                               | Remarque                                   |
| ------------------------------ | ----------------------------------- | ------------------------------------------ |
| `qui-sommes-nous`              | `/` (section « Qui sommes-nous ? ») | texte de secours codé en dur si non publié |
| `statuts`                      | `/vie-du-club/statuts/`             |                                            |
| `adhesion`                     | `/vie-du-club/adhesion/`            | tarif + lien Yapla                         |
| `contact`                      | `/contact/`                         |                                            |
| `astrokidz`                    | `/astrokidz/`                       | thème visuel « kidz »                      |
| `mentions-legales`             | `/mentions-legales/`                |                                            |
| `politique-de-confidentialite` | `/politique-de-confidentialite/`    | liste des services tiers à tenir à jour    |

Si une entrée est absente ou en brouillon, la page affiche un contenu de
secours minimal (jamais d'erreur 404).

| Champ                           | Type                   | Notes              |
| ------------------------------- | ---------------------- | ------------------ |
| `status`                        | `draft` \| `published` |                    |
| `title`                         | string                 |                    |
| `seo_title` / `seo_description` | string / text          | optionnels         |
| corps du fichier                | Markdown               | contenu de la page |

## Images

Les images uploadées depuis `/admin` sont enregistrées dans
`public/images/uploads/` et **committées dans le dépôt Git** (pas de
stockage externe). Avantage : zéro service supplémentaire à gérer.
Inconvénient à surveiller dans la durée : le dépôt grossit avec chaque
image ajoutée — compressez les photos avant upload si possible.

## Permissions

Il n'y a pas de rôles fins (Rédacteur/Éditeur) comme un CMS classique
aurait pu en offrir : toute personne collaboratrice du dépôt GitHub peut
modifier tout le dépôt, code compris. La connexion à `/admin` se fait par
**jeton d'accès personnel GitHub** ou par **bouton GitHub** via un Worker
Cloudflare et une GitHub App limitée au seul dépôt du club. Procédures
détaillées : [`admin-connexion.md`](admin-connexion.md).

C'est un compromis assumé pour rester simple : convient à une petite
équipe de confiance (bureau de l'association). Si le nombre de bénévoles
éditeurs grandit significativement, envisager
[Sveltia CMS Additions](https://sveltiacms.app/en/docs/additions) (rôles
utilisateurs) ou le passage du dépôt dans une organisation GitHub.
