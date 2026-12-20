# Description fonctionnelle du site

Ce document décrit **ce que fait le site** : à qui il s'adresse, quelles pages
il contient, d'où vient chaque information et quelles règles s'appliquent à
l'affichage. Pour savoir **comment** modifier le contenu, voir le
[guide de rédaction](guide-redaction.md) ; pour le fonctionnement interne, voir
l'[architecture technique](architecture.md).

## Objectifs

Le site <https://www.astrolouviers.fr> est la vitrine du Club d'Astronomie de Louviers
(CAL27), association loi 1901 créée en 2003. Il doit :

1. **Présenter le club** à un public curieux : activités, lieu de réunion, site
   d'observation, fonctionnement, statuts.
2. **Donner envie d'adhérer** et renvoyer vers la plateforme d'adhésion
   (Yapla), sans gérer soi-même de paiement ni de données personnelles.
3. **Annoncer les rendez-vous** (réunions, soirées d'observation, Nuits des
   étoiles…) à partir de l'agenda que le bureau tient déjà dans Google Agenda.
4. **Publier des actualités** et des articles de vulgarisation (blog).
5. **Servir d'outil aux membres** avant une sortie : phase de la Lune, seeing,
   activité solaire et géomagnétique.
6. **Proposer un espace jeunesse** (AstroKidz) au ton et à l'habillage adaptés.

Contraintes qui ont guidé les choix : **zéro coût récurrent** (hors nom de
domaine), **zéro serveur à maintenir**, **pas de double saisie**, et une
administration utilisable par des bénévoles non techniciens.

## Publics et rôles

| Rôle                    | Qui                                    | Ce qu'il fait sur le site                                                                       |
| ----------------------- | -------------------------------------- | ----------------------------------------------------------------------------------------------- |
| **Visiteur**            | Grand public, futurs adhérents         | Consulte les pages, l'agenda, le blog ; adhère via Yapla ; écrit au club par e-mail             |
| **Membre**              | Adhérents du club                      | Consulte l'agenda et les widgets « ciel en direct » ; peut ajouter l'agenda à son propre agenda |
| **Rédacteur**           | Bénévoles invités sur le dépôt GitHub  | Crée et modifie articles, matériel, liens, pages via `/admin`                                   |
| **Gestionnaire agenda** | Membres du bureau ayant accès à Google | Crée / modifie / annule les événements dans Google Agenda « Agenda club »                       |
| **Mainteneur**          | Responsable technique                  | Gère les accès, les dépendances, le domaine, la CI/CD, les évolutions du code                   |

Il n'y a **pas de comptes sur le site lui-même** : aucun visiteur ne se
connecte, aucun formulaire ne collecte de données. Les droits d'édition sont
ceux du dépôt GitHub (voir [admin-connexion.md](admin-connexion.md)).

## Plan du site

```text
/                                  Accueil
├── /vie-du-club/                  Vie du club (sommaire + composition du bureau)
│   ├── /vie-du-club/statuts/      Statuts de l'association
│   ├── /vie-du-club/calendrier/   Calendrier (à venir + 12 derniers passés)
│   │   └── /vie-du-club/calendrier/<date>-<titre>/   Fiche d'un événement
│   ├── /vie-du-club/materiel/     Instruments du club
│   └── /vie-du-club/adhesion/     Modalités et lien d'adhésion
├── /liens/                        Liens utiles (par catégorie)
├── /blog/                         Liste des articles
│   └── /blog/<slug>/              Article
├── /astrokidz/                    Espace jeunesse (habillage spécifique)
├── /contact/                      Contact
├── /galerie/                      Galerie photo (non reliée au menu, voir plus bas)
├── /mentions-legales/
├── /politique-de-confidentialite/
├── /admin/                        Interface d'administration (non indexée)
├── /sitemap-index.xml             Plan du site pour les moteurs de recherche
└── /robots.txt
```

**Menu principal** : Accueil · Vie du club (sous-menu : Statuts, Calendrier,
Matériel, Adhésion, Liens utiles) · Blog · AstroKidz · Contact. Sur mobile,
le menu se replie derrière un bouton ☰ ; un premier toucher sur « Vie du
club » ouvre le sous-menu, un second suit le lien.

**Pied de page** (toutes les pages) : bloc « Nous trouver » avec l'adresse
des réunions et du site d'observation, carte interactive OpenStreetMap à deux
repères, copyright, e-mail du club, liens Contact / Adhérer / Statuts / Liens
utiles / Mentions légales / Confidentialité / Facebook.

## Description des pages

### Accueil (`/`)

Sections, dans l'ordre :

| Section                | Contenu                                                                                     | Source                                                         |
| ---------------------- | ------------------------------------------------------------------------------------------- | -------------------------------------------------------------- |
| Bandeau (hero)         | Accroche, boutons « Devenir membre » (Yapla) et « Voir les actualités », logo, crédit photo | Code (`src/pages/index.astro`)                                 |
| Qui sommes-nous ?      | Texte de présentation + 4 chiffres clés (2003, ~20 membres, rythme, entraide)               | Page statique `qui-sommes-nous` ; chiffres en dur dans le code |
| Adhésion / AstroKidz   | Deux encarts d'appel à l'action                                                             | Code                                                           |
| Actualités             | Les **3 derniers articles publiés** (tri par date de publication décroissante)              | Collection `articles`                                          |
| Prochains rendez-vous  | Agenda Google intégré (vue mois) + les **3 prochains événements** sous forme de cartes      | Google Agenda (iframe + flux iCal lu au build)                 |
| Le ciel en direct      | 4 widgets : phase de la Lune, seeing à Louviers, Soleil du jour, indice Kp                  | Services externes (voir ci-dessous)                            |
| Bandeau d'informations | Rejoindre le club, lieu des réunions, site d'observation                                    | Code                                                           |

Si la page statique `qui-sommes-nous` n'est pas publiée, un texte de secours
codé en dur s'affiche à la place.

### Vie du club (`/vie-du-club/`)

Cartes vers les sous-pages, puis **composition du bureau** : membres publiés
de la collection `membres_bureau`, triés par « ordre d'affichage » (photo,
prénom, nom, fonction, biographie). Tant qu'aucun membre n'est publié, le
message « Composition du bureau à venir. » s'affiche.

### Calendrier (`/vie-du-club/calendrier/`)

- Agenda Google intégré (vue mois interactive, avec les phases de la Lune en
  surimpression).
- **À venir** : tous les événements dont le début est postérieur au moment du
  build, du plus proche au plus lointain.
- **Événements passés** : les 12 plus récents.
- Lien « ajouter ce calendrier à votre agenda » (abonnement Google Agenda).

Chaque carte affiche un **badge de statut** (Prévu / Confirmé / Annulé), le
titre, la date (en heure de Paris, sans l'heure pour une journée entière) et
le lieu.

### Fiche événement (`/vie-du-club/calendrier/<date>-<titre>/`)

Badge de statut, titre, date de début et de fin (« 20:30 → 23:00 » si même
jour, date complète sinon), lieu avec lien « voir sur la carte »
(recherche OpenStreetMap), description texte, lien d'abonnement à l'agenda.

Règles de gestion :

- L'adresse de la fiche est construite à partir de la **date de début et du
  titre** (`2026-05-22-formation-goto`). Changer le titre ou la date dans
  Google Agenda **change l'adresse** de la fiche ; l'ancienne disparaît au
  build suivant.
- Le bloc d'invitation **Google Meet** (lien, numéro, code PIN) que Google
  ajoute aux descriptions est **automatiquement retiré** : il ne doit pas être
  public.
- Le statut vient du champ iCal `STATUS` fourni par Google : `CONFIRMED` →
  Confirmé, `TENTATIVE` → Prévu, `CANCELLED` → Annulé. En pratique, un
  événement créé normalement dans Google Agenda est « Confirmé ». Un
  événement **supprimé** de l'agenda disparaît simplement du site.
- Les **événements récurrents** ne sont affichés qu'une fois (première
  occurrence). Créer des événements individuels.

### Matériel (`/vie-du-club/materiel/`)

Texte d'introduction (entraide, conseils aux nouveaux adhérents) puis une
carte par instrument publié, **triés par nom** : photo, badge
**Disponible** / **Emprunté** (selon la case « Disponible »), nom, catégorie,
description.

### Adhésion, Statuts, Contact, AstroKidz, Mentions légales, Confidentialité

Pages à contenu libre, chacune alimentée par une entrée de la collection
`pages_statiques` (slug fixe). Si l'entrée est absente ou en brouillon, la
page affiche un texte de secours minimal plutôt qu'une erreur.

- **Adhésion** : tarif (30 €, 15 € famille, 5 € moins de 18 ans) et lien vers l'espace membres
  Yapla. Le site ne traite aucun paiement.
- **AstroKidz** : même mécanisme, avec le **thème visuel « kidz »** (violet /
  orange, police Poppins).

### Blog (`/blog/` et `/blog/<slug>/`)

- Liste de tous les articles publiés, du plus récent au plus ancien. Chaque
  carte : image de couverture, étiquette de catégorie (« Actualité » par
  défaut), titre, date, résumé.
- Page article : titre, date, image de couverture, contenu Markdown.
- Catégories proposées : _Vie du club_, _News astro_, _AstroKidz_, _Livres_,
  _Actualité_. Il n'y a pas (encore) de filtre par catégorie.
- Un article sans date de publication est classé en dernier.

### Liens utiles (`/liens/`)

Liens publiés regroupés par catégorie (_Revendeurs_, _Ressources_,
_Institutions_, _Autres_), triés par « ordre » puis alphabétiquement. Chaque
lien affiche son nom, son domaine et une courte description ; il s'ouvre dans
un nouvel onglet.

### Galerie (`/galerie/`)

Albums publiés, chacun avec sa grille de photos et leurs légendes. **La page
existe mais n'est pas dans le menu** et aucun album n'est publié à ce jour :
c'est une fonctionnalité prête à activer (ajouter un lien dans
`src/components/Nav.astro` une fois les premiers albums créés).

## Widgets « Le ciel en direct »

| Widget                 | Fournisseur                      | Fraîcheur                               | Comportement en cas de panne      |
| ---------------------- | -------------------------------- | --------------------------------------- | --------------------------------- |
| Phase de la Lune       | calendrier-lunaire.net           | Image régénérée à chaque affichage      | Image cassée                      |
| Seeing à Louviers      | meteoblue (widget « seeing »)    | Prévisions horaires sur plusieurs jours | Cadre vide                        |
| Le Soleil aujourd'hui  | NASA SDO (HMI Intensitygram)     | Quasi temps réel                        | Image cassée                      |
| Activité géomagnétique | NOAA SWPC (indice Kp planétaire) | Lu par le navigateur à chaque visite    | Message « Données indisponibles » |

L'indice Kp est accompagné d'un libellé (Calme → Orage sévère), d'un
historique des 24 dernières heures en barres et d'un rappel : une aurore
devient visible depuis la Normandie à partir de Kp 7 environ.

Un cinquième widget (prévision d'aurores NOAA) existe dans le code
(`AuroraWidget.astro`) mais n'est pas affiché.

## D'où vient chaque information

| Information                                            | Où on la modifie                                         | Délai d'apparition sur le site                                              |
| ------------------------------------------------------ | -------------------------------------------------------- | --------------------------------------------------------------------------- |
| Articles, matériel, liens, bureau, galerie             | `/admin` (ou Git)                                        | 2 à 5 min après l'enregistrement                                            |
| Pages Adhésion, Statuts, Contact, AstroKidz…           | `/admin` > Pages statiques                               | 2 à 5 min                                                                   |
| Événements (cartes et fiches)                          | Google Agenda « Agenda club »                            | Rebuild nocturne (4 h 05 UTC, soit 5 h 05 l'hiver / 6 h 05 l'été) ou manuel |
| Agenda intégré (vue mois)                              | Google Agenda « Agenda club »                            | Immédiat (affiché en direct)                                                |
| Widgets Lune, seeing, Soleil, Kp                       | Rien à faire (services externes)                         | Temps réel                                                                  |
| Textes de l'accueil, chiffres clés, pied de page, menu | Code source (mainteneur)                                 | Après commit sur `master`                                                   |
| Tarif et lien d'adhésion                               | Page statique `adhesion` + lien Yapla dans `index.astro` | 2 à 5 min                                                                   |

## Règles de visibilité

- Chaque contenu édité dans `/admin` porte un **Statut** : _draft_
  (brouillon, invisible) ou _published_ (publié). Un nouveau contenu est en
  brouillon par défaut.
- Un brouillon reste **visible dans le dépôt GitHub public** : ne jamais y
  mettre d'information confidentielle.
- Le site étant généré à l'avance, la distinction « à venir / passé » des
  événements est calculée **au moment du build** : un événement passé dans la
  journée reste dans « À venir » jusqu'au rebuild nocturne suivant.

## Données personnelles et conformité

- Aucun formulaire, aucun compte, aucun cookie déposé par le club, aucune
  mesure d'audience. Détail dans la
  [politique de confidentialité](../src/content/pages_statiques/politique-de-confidentialite.md).
- Les services tiers chargés par le navigateur (Google Fonts, Google Agenda,
  OpenStreetMap, unpkg, meteoblue, calendrier-lunaire.net, NASA, NOAA) sont
  listés dans la politique de confidentialité. **Tout nouveau service tiers
  doit y être ajouté.**
- L'adhésion (identité, paiement) est entièrement gérée par Yapla.
- Les membres du bureau affichés sur le site doivent avoir donné leur accord
  (photo, nom, e-mail facultatif).

## Accessibilité

Ce qui est en place : lien d'évitement « Aller au contenu principal », menu
navigable au clavier avec `aria-expanded` / `aria-current`, textes
alternatifs sur les images, titres d'iframes, respect de
`prefers-reduced-motion`, langue `fr` déclarée. Les rédacteurs doivent
renseigner des légendes et textes alternatifs pertinents pour les images
qu'ils ajoutent.

## Évolutions envisagées

Pistes identifiées, non engagées :

- Activer la galerie (premiers albums + entrée de menu).
- Filtre par catégorie sur le blog.
- Développement des événements récurrents (bibliothèque iCal complète).
- Connexion « Sign in with GitHub » pour les bénévoles (procédure prête dans
  [admin-connexion.md](admin-connexion.md), méthode B).
- Afficher le widget aurores boréales.
- Héberger localement les polices et Leaflet pour réduire les appels à des
  tiers.
