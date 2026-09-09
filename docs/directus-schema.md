# Schéma de contenu Directus

Ce document décrit les collections à créer manuellement dans l'interface
d'administration Directus (Paramètres > Modèle de données), ainsi que les
rôles et permissions à configurer. Rien ici n'est appliqué automatiquement :
c'est la référence à suivre pour recréer le schéma dans Directus.

Sur chaque collection de contenu, activez les champs système standards de
Directus : `status` (Draft/Published/Archived — libellés recommandés :
`draft` / `published` / `archived`), `date_created`, `date_updated`,
`user_created`. Utilisez des clés primaires **UUID** (comportement par
défaut de Directus) pour rester cohérent d'une collection à l'autre.

## Collections

### `articles` (actualités)

| Champ             | Type Directus                             | Notes                                           |
| ----------------- | ----------------------------------------- | ----------------------------------------------- |
| `status`          | Statut                                    | draft / published / archived                    |
| `title`           | String                                    |                                                 |
| `slug`            | String, unique                            | utilisé dans l'URL `/blog/[slug]`               |
| `excerpt`         | Text                                      | résumé, utilisé en liste et en meta description |
| `content`         | WYSIWYG (Rich Text HTML)                  | corps de l'article                              |
| `cover_image`     | File (relation M2O vers `directus_files`) |                                                 |
| `author`          | User (relation M2O vers `directus_users`) |                                                 |
| `published_at`    | DateTime                                  | date affichée publiquement                      |
| `seo_title`       | String                                    | optionnel, sinon fallback sur `title`           |
| `seo_description` | Text                                      | optionnel, sinon fallback sur `excerpt`         |

### `evenements` (soirées d'observation)

| Champ                 | Type Directus     | Notes                                                                                          |
| --------------------- | ----------------- | ---------------------------------------------------------------------------------------------- |
| `status`              | Statut            | draft / published / archived (publication du contenu)                                          |
| `title`               | String            |                                                                                                |
| `slug`                | String, unique    | URL `/vie-du-club/calendrier/[slug]`                                                           |
| `date_debut`          | DateTime          |                                                                                                |
| `date_fin`            | DateTime          | optionnel                                                                                      |
| `lieu`                | String            | libellé du lieu (ex: "Observatoire de...")                                                     |
| `lieu_latitude`       | Float             | optionnel, pour une future carte                                                               |
| `lieu_longitude`      | Float             | optionnel                                                                                      |
| `description`         | WYSIWYG           |                                                                                                |
| `meteo_prevue`        | Text              | note libre saisie par l'organisateur (pas d'intégration météo automatique, pour rester simple) |
| `statut_evenement`    | Dropdown (String) | valeurs : `prevu`, `confirme`, `annule`, `complet` — distinct du statut de publication         |
| `places_max`          | Integer           | optionnel                                                                                      |
| `inscription_requise` | Boolean           |                                                                                                |
| `image`               | File              |                                                                                                |

### `membres_bureau`

| Champ             | Type Directus | Notes                                                |
| ----------------- | ------------- | ---------------------------------------------------- |
| `status`          | Statut        | permet de masquer un ancien membre sans le supprimer |
| `nom`             | String        |                                                      |
| `prenom`          | String        |                                                      |
| `fonction`        | String        | ex: Président, Trésorier, Secrétaire                 |
| `photo`           | File          |                                                      |
| `bio`             | Text          | optionnel                                            |
| `email`           | String        | optionnel, contact public                            |
| `ordre_affichage` | Integer       | tri manuel dans la page "Le bureau"                  |

### `pages_statiques`

| Champ             | Type Directus  | Notes                                                                                                                            |
| ----------------- | -------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| `status`          | Statut         |                                                                                                                                  |
| `slug`            | String, unique | valeurs attendues par le site : `qui-sommes-nous`, `statuts`, `adhesion`, `contact`, `astrokidz`, `politique-de-confidentialite` |
| `title`           | String         |                                                                                                                                  |
| `content`         | WYSIWYG        |                                                                                                                                  |
| `seo_title`       | String         | optionnel                                                                                                                        |
| `seo_description` | Text           | optionnel                                                                                                                        |

### `galerie_albums`

| Champ         | Type Directus         | Notes                                        |
| ------------- | --------------------- | -------------------------------------------- |
| `status`      | Statut                |                                              |
| `titre`       | String                |                                              |
| `date`        | DateTime              | optionnel                                    |
| `evenement`   | M2O vers `evenements` | optionnel, pour relier un album à une soirée |
| `cover_image` | File                  | optionnel                                    |

### `galerie_photos`

| Champ     | Type Directus             | Notes                   |
| --------- | ------------------------- | ----------------------- |
| `album`   | M2O vers `galerie_albums` | obligatoire             |
| `image`   | File                      | obligatoire             |
| `legende` | String                    | optionnel               |
| `ordre`   | Integer                   | tri manuel dans l'album |

### `materiel`

| Champ         | Type Directus | Notes                                                |
| ------------- | ------------- | ---------------------------------------------------- |
| `status`      | Statut        |                                                      |
| `nom`         | String        | ex: "Dobson 200mm"                                   |
| `description` | Text          | optionnel                                            |
| `categorie`   | String        | optionnel, ex: "Télescope", "Jumelles", "Accessoire" |
| `photo`       | File          | optionnel                                            |
| `disponible`  | Boolean       | disponible au prêt ou actuellement emprunté          |
| `quantite`    | Integer       | optionnel                                            |

`galerie_photos` n'a pas besoin de son propre champ `status` : sa visibilité
suit celle de son album (un album non publié masque toutes ses photos côté
site, puisque le loader Astro ne charge que les items dont l'album référencé
est publié — voir `src/pages/galerie/index.astro`).

## Rôles & permissions

Trois rôles applicatifs (Paramètres > Rôles et permissions), tous avec
`app_access: true` et `admin_access: false`, sauf l'administrateur.

| Rôle               | Portée                                                                                                              |
| ------------------ | ------------------------------------------------------------------------------------------------------------------- |
| **Administrateur** | `admin_access: true`. Vous uniquement. Gère les utilisateurs, rôles, webhooks, sauvegardes et le modèle de données. |
| **Rédacteur**      | Bénévoles. Create/Read/Update/Delete sur les 6 collections de contenu. Aucun accès à Settings, Users, Roles.        |
| **Éditeur**        | Bénévoles de confiance. Mêmes droits que Rédacteur pour l'instant (voir limitation de licence ci-dessous).          |

### ⚠️ Limitation de licence Directus (important)

Depuis quelques versions, **Directus n'est plus GPLv3 mais sous Business
Source License 1.1** (source-available, se convertit en licence libre après
4 ans par version). Le self-hosting reste **gratuit et sans limite de
fonctionnalités** pour les organisations de moins de 5M$ de revenus annuels
et moins de 50 salariés (programme "Open Innovation Grant"), une association
loi 1901 comme CAL27 est éligible — mais il faut créer un compte sur
[directus.com](https://directus.com) et demander une clé de licence gratuite
pour l'activer.

**Sans clé de licence appliquée**, l'API Directus rejette toute permission
_restreinte_ (liste de champs partielle, filtre par item comme
`status = published`) avec l'erreur `custom_permission_rules_enabled is a
restricted resource`. Seules les permissions _non restreintes_
(`fields: ['*']`, sans filtre) fonctionnent. Concrètement, cela bloque :

- Empêcher un Rédacteur de modifier le champ `status` (donc de publier
  lui-même) — nécessiterait une permission restreinte au niveau champ.
- Limiter le rôle Public à ne lire que les items `status = published` —
  nécessiterait un filtre par item.

**Configuration actuellement en place** (voir `scripts/seed-directus.mjs`,
qui l'applique automatiquement) tant qu'aucune clé de licence n'est
renseignée :

- **Rédacteur et Éditeur ont les mêmes droits techniques** (CRUD complet
  sur les 6 collections) — on compte sur la confiance entre bénévoles plutôt
  que sur une restriction technique pour la publication.
- **Le rôle Public a un accès en lecture complète** (tous champs, toutes
  collections, sans filtre) — y compris les items en brouillon si quelqu'un
  interroge l'API Directus directement avec le bon nom de collection. Le
  site public, lui, ne montre que le contenu publié grâce au filtre
  `status: { _eq: 'published' }` appliqué côté Astro dans
  `src/content.config.ts` (voir `src/lib/directus-loader.ts`). C'est un
  filtrage applicatif, pas une restriction d'accès à l'API : à documenter
  auprès du bureau, le risque est faible (contenu associatif, pas de
  données sensibles) mais réel.

### Si vous obtenez une clé de licence gratuite

1. Demandez la clé sur [directus.com](https://directus.com) (Open Innovation
   Grant).
2. Renseignez-la dans `directus/.env` : `LICENSE_KEY=...`, puis redémarrez
   Directus.
3. Recréez les permissions de `Rédacteur` avec des règles restreintes :
   - Update : décochez le champ `status` (reste en lecture seule pour ce
     rôle → les items créés restent en `draft` jusqu'à ce qu'un Éditeur ou
     l'Administrateur les publie), ou ajoutez une validation
     `status != published`.
   - Retirez le Delete si vous voulez que seul l'Éditeur puisse supprimer.
4. Restreignez la permission "Read" du rôle Public avec un filtre d'item
   `status _eq published` sur chaque collection concernée.
5. Adaptez `scripts/seed-directus.mjs` en conséquence si vous voulez pouvoir
   le rejouer (ou faites ces changements manuellement dans l'interface).

### Connexion Google OAuth des bénévoles

`AUTH_GOOGLE_DEFAULT_ROLE_ID` (dans `directus/.env`) doit contenir l'UUID du
rôle **Rédacteur** : un bénévole qui se connecte pour la première fois via
Google se voit donc attribuer les droits les plus restreints par défaut.
Vous (Administrateur) faites ensuite passer manuellement en **Éditeur**,
depuis Paramètres > Utilisateurs, les personnes qui doivent pouvoir publier.

`AUTH_GOOGLE_ALLOW_PUBLIC_REGISTRATION` reste à `false` : seuls les comptes
que vous avez explicitement invités (Paramètres > Utilisateurs > Inviter un
utilisateur, avec l'adresse Google Workspace de la personne) peuvent se
connecter, même via Google.
