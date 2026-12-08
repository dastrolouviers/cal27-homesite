# Guide de rédaction (bénévoles)

Ce guide explique, tâche par tâche, comment mettre à jour le site sans
connaissance technique. Pour se connecter à l'administration la première
fois, voir d'abord [admin-connexion.md](admin-connexion.md).

## L'essentiel en 6 points

1. Tout se passe sur **<https://www.astrolouviers.fr/admin/>**, sauf les
   événements, qui se gèrent dans **Google Agenda**.
2. Chaque contenu a un **Statut** : _draft_ (brouillon, invisible) ou
   _published_ (visible). Un nouveau contenu est en brouillon par défaut.
3. **Enregistrer = publier** (si le statut est _published_) : le site se met à
   jour tout seul en **2 à 5 minutes**. Pas d'autre bouton à chercher.
4. Le dépôt est **public** : même un brouillon peut être lu par quelqu'un qui
   fouille sur GitHub. N'y mettez rien de confidentiel (numéros personnels,
   adresses privées, informations sur les membres sans leur accord).
5. **Compressez les photos** avant de les envoyer (voir [Images](#images)).
6. Une erreur ? Pas de panique : chaque enregistrement est conservé dans
   l'historique, on peut toujours revenir en arrière (demandez au mainteneur).

## Se repérer dans `/admin`

Après connexion, la colonne de gauche liste les **collections** :

| Collection      | Sert à                                                                                    | Page du site             |
| --------------- | ----------------------------------------------------------------------------------------- | ------------------------ |
| Articles (Blog) | Actualités, comptes rendus, articles de vulgarisation                                     | `/blog/` + accueil       |
| Le bureau       | Membres du bureau (photo, fonction, petite bio)                                           | `/vie-du-club/`          |
| Matériel        | Instruments du club et leur disponibilité                                                 | `/vie-du-club/materiel/` |
| Galerie         | Albums photo (page pas encore dans le menu)                                               | `/galerie/`              |
| Liens utiles    | Revendeurs, ressources, institutions                                                      | `/liens/`                |
| Pages statiques | Adhésion, Statuts, Contact, AstroKidz, Qui sommes-nous, mentions légales, confidentialité | Pages correspondantes    |

Dans une collection : **New …** pour créer, clic sur un élément pour le
modifier. L'écran d'édition affiche les champs à gauche et un **aperçu** à
droite. Le bouton **Save** enregistre (et donc publie si le statut est
_published_).

## Publier un article

1. **Articles (Blog)** > **New Articles (Blog)**.
2. Remplir :
   - **Titre** : court et explicite (« Nuit des étoiles 2026 à Surville »).
     Il sert aussi à fabriquer l'adresse de l'article — choisissez-le bien
     avant le premier enregistrement (voir l'encadré plus bas).
   - **Résumé** : 1 à 2 phrases, affichées sur les cartes de l'accueil et du
     blog.
   - **Image de couverture** (facultatif) : format paysage de préférence.
   - **Date de publication** : sert à trier les articles (les plus récents
     d'abord). **Pensez à la renseigner**, sinon l'article part en bas de
     liste.
   - **Catégorie** : _Vie du club_, _News astro_, _AstroKidz_, _Livres_ ou
     _Actualité_ (par défaut si vide).
   - **Titre SEO / Description SEO** (facultatif) : ce qu'affichent Google et
     les réseaux sociaux. Si vide, on utilise le titre et le résumé.
   - **Contenu** : le texte (voir [Mise en forme](#mise-en-forme-du-texte)).
3. Laisser le statut sur _draft_, enregistrer, relire l'aperçu.
4. Quand c'est prêt : statut → _published_, **Save**. L'article apparaît sur
   le blog et, s'il fait partie des 3 plus récents, sur l'accueil.

> **Adresse de l'article** : elle est tirée du titre au moment de la
> **création** (`/blog/nuit-des-etoiles-2026-a-surville/`). Modifier le titre
> ensuite ne change pas l'adresse — c'est voulu, les liens déjà partagés
> continuent de fonctionner.

**Dépublier** un article : repasser le statut à _draft_ et enregistrer.
**Supprimer** : bouton **Delete** dans l'écran d'édition (récupérable par le
mainteneur via l'historique Git).

## Ajouter, modifier ou annuler un événement

Les événements **ne se gèrent pas dans `/admin`**. Ils viennent du calendrier
Google **« Agenda club »**, que le site relit automatiquement chaque nuit.

**Créer** : dans Google Agenda, choisir le calendrier « Agenda club », puis
renseigner :

| Champ Google Agenda | Affiché sur le site comme…        | Conseil                                                       |
| ------------------- | --------------------------------- | ------------------------------------------------------------- |
| Titre               | Titre de la carte et de la fiche  | Court et parlant : « Soirée d'observation », « Réunion »      |
| Date et heure       | Date (heure de Paris)             | Cocher « Toute la journée » pour masquer l'heure              |
| Lieu                | Lieu + lien « voir sur la carte » | Une adresse que OpenStreetMap sait trouver                    |
| Description         | Texte de la fiche                 | Texte simple ; le lien Google Meet est retiré automatiquement |

**À éviter** :

- **Événements récurrents** (« Toutes les 2 semaines ») : seule la première
  date s'afficherait sur les pages du site. Créez une copie par date
  (Google Agenda : ouvrir l'événement > ⋮ > _Dupliquer_).
- Mettre des informations privées dans la description : elle est publique.

**Modifier** : changez directement dans Google Agenda. Attention, changer le
titre ou la date change l'adresse de la fiche sur le site.

**Annuler** : supprimez l'événement dans Google Agenda (il disparaît du site
au prochain rebuild). Si vous préférez prévenir le public, gardez-le et
ajoutez « ANNULÉ — » au début du titre avec une explication dans la
description (le badge restera « Confirmé », mais le titre est explicite).

**Quand est-ce visible ?**

- L'**agenda intégré** (vue mois) : immédiatement.
- Les **cartes « Prochains rendez-vous »** et les **fiches** : au rebuild
  automatique de la nuit (vers 5 h–6 h du matin). Pour une mise à jour
  immédiate, une personne ayant accès au dépôt GitHub peut aller dans l'onglet
  **Actions** > **Deploy** > **Run workflow** > **Run workflow**.

## Mettre à jour une page fixe (adhésion, statuts, contact…)

**Pages statiques** > choisir la page > modifier le **Contenu** > **Save**.
On ne peut pas créer de nouvelle page statique depuis `/admin` : chaque page
correspond à une adresse précise du site (en créer une nouvelle demande une
intervention du mainteneur).

| Entrée                         | Page                                    | À mettre à jour quand…                             |
| ------------------------------ | --------------------------------------- | -------------------------------------------------- |
| `qui-sommes-nous`              | Bloc « Qui sommes-nous ? » de l'accueil | Le fonctionnement du club change                   |
| `adhesion`                     | `/vie-du-club/adhesion/`                | Le tarif de la cotisation change (vote en AG)      |
| `statuts`                      | `/vie-du-club/statuts/`                 | Les statuts sont modifiés en AG                    |
| `contact`                      | `/contact/`                             | Changement d'adresse e-mail ou de téléphone        |
| `astrokidz`                    | `/astrokidz/`                           | Nouvelle saison, nouvelles séances                 |
| `mentions-legales`             | `/mentions-legales/`                    | Changement de président(e), d'adresse, d'hébergeur |
| `politique-de-confidentialite` | `/politique-de-confidentialite/`        | Nouveau service tiers, changement de contact       |

⚠️ Le **chiffre « ~20 membres »**, l'année de création et les textes du
bandeau d'accueil sont dans le code, pas dans `/admin` : demandez au
mainteneur pour les modifier.

## Matériel du club

**Matériel** > **New Matériel** (ou cliquer sur un instrument existant) :

- **Nom** : « Dobson 250 mm ». Les instruments sont triés par ordre
  alphabétique.
- **Catégorie** : texte libre (Dobson, Lunette, Schmidt-Cassegrain,
  Solaire…). Gardez les mêmes libellés d'un instrument à l'autre.
- **Photo**, **Quantité** (facultatives), **Description** (diamètre, focale,
  monture, conseils…).
- **Disponible** : décocher quand l'instrument est prêté à un membre — le
  badge passe à « Emprunté ». Recocher au retour.

## Membres du bureau

**Le bureau** > **New Le bureau** : nom, prénom, fonction (Président(e),
Trésorier(e)…), photo, e-mail (facultatif), **ordre d'affichage** (1 pour le
président, 2, 3…), courte biographie.

Après une élection : passer les anciens membres en _draft_ (on garde la
fiche, elle disparaît du site), créer ou republier les nouveaux.

**Recueillez l'accord** de chaque personne avant de publier sa photo, son
nom ou son e-mail.

## Liens utiles

**Liens utiles** > **New** : nom du site, adresse complète (commençant par
`https://`), catégorie, ordre (facultatif : plus petit = plus haut) et une
courte description. Une adresse mal formée est refusée à l'enregistrement.

## Galerie photo

Un élément = un album : titre, date, événement lié, image de couverture, puis
une liste de photos avec légende (bouton **Add** pour chaque photo). La page
`/galerie/` n'est pas encore dans le menu : prévenez le mainteneur quand les
premiers albums sont prêts.

## Images

Les images envoyées via `/admin` sont stockées **dans le dépôt** : chaque
photo lourde l'alourdit pour toujours. Avant d'envoyer :

| Usage                | Taille conseillée       | Poids visé |
| -------------------- | ----------------------- | ---------- |
| Couverture d'article | 1200 px de large        | < 300 Ko   |
| Photo de galerie     | 1600 px max (côté long) | < 400 Ko   |
| Instrument, membre   | 800 px de large         | < 200 Ko   |

Outils gratuits : [Squoosh](https://squoosh.app/) (dans le navigateur, choisir
« MozJPEG » ou « WebP », qualité ~75) ou l'outil de redimensionnement de votre
téléphone / ordinateur.

Nommez le fichier simplement, sans espaces ni accents
(`nuit-etoiles-2026-telescope.jpg` plutôt que `IMG_20260808_223512.jpg`).

**Droits** : ne publiez que des photos que vous avez prises ou dont l'auteur
a donné son accord, et créditez-le dans la légende. Pour les photos où des
personnes sont reconnaissables (surtout des enfants à AstroKidz), il faut
leur accord ou celui des parents.

## Mise en forme du texte

Le champ **Contenu** propose une barre d'outils (gras, titres, listes,
liens, images). Elle produit du **Markdown**, que l'on peut aussi taper
directement :

| Pour obtenir…        | Tapez                                                  |
| -------------------- | ------------------------------------------------------ |
| Un intertitre        | `## Au programme` (`###` pour un sous-titre)           |
| **Gras**             | `**texte**`                                            |
| _Italique_           | `_texte_`                                              |
| Une liste à puces    | `- élément` (un par ligne)                             |
| Une liste numérotée  | `1. élément`                                           |
| Un lien              | `[texte du lien](https://exemple.fr)`                  |
| Un lien vers le site | `[nous contacter](/contact/)`                          |
| Une image            | `![description de l'image](/images/uploads/photo.jpg)` |
| Un e-mail cliquable  | `[astro27400@gmail.com](mailto:astro27400@gmail.com)`  |

Conseils :

- Commencez les intertitres à `##` : le titre principal (`#`) est déjà
  affiché par la page.
- Laissez une ligne vide entre deux paragraphes.
- Pour un lien vers une autre page du site, utilisez l'adresse courte
  (`/vie-du-club/adhesion/`) plutôt que l'adresse complète.

## Problèmes fréquents

| Symptôme                                                    | Explication / solution                                                                                             |
| ----------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| J'ai enregistré mais rien n'a changé                        | Attendre 5 min et recharger (Ctrl+F5). Vérifier que le statut est _published_.                                     |
| Mon article n'est pas sur l'accueil                         | L'accueil n'affiche que les 3 plus récents (selon la **date de publication**).                                     |
| Mon événement n'apparaît pas dans « Prochains rendez-vous » | Normal jusqu'au rebuild de la nuit. Il est déjà visible dans l'agenda intégré.                                     |
| Un événement récurrent n'apparaît qu'une fois               | Limite connue : créer un événement par date.                                                                       |
| Le site affiche toujours un événement supprimé              | Il disparaîtra au prochain rebuild (nuit ou manuel).                                                               |
| « Not Found » en cliquant sur _Sign in with GitHub_         | La connexion par bouton n'est pas encore installée : utiliser un jeton ([admin-connexion.md](admin-connexion.md)). |
| Impossible d'enregistrer, erreur d'autorisation             | Jeton expiré, ou invitation de collaborateur non acceptée.                                                         |
| Le widget Kp affiche « Données indisponibles »              | Le service NOAA ne répond pas : rien à faire, il revient tout seul.                                                |
| J'ai supprimé ou cassé quelque chose                        | Prévenir le mainteneur : tout est récupérable depuis l'historique.                                                 |
