# Se connecter à l'administration du site (`/admin`)

L'administration du site (https://www.astrolouviers.fr/admin/) utilise
[Sveltia CMS](https://sveltiacms.app/). Chaque modification enregistrée est un
commit sur le dépôt GitHub
[`dastrolouviers/cal27-homesite`](https://github.com/dastrolouviers/cal27-homesite),
qui déclenche la mise à jour du site en quelques minutes.

Pour écrire dans ce dépôt, il faut s'identifier auprès de GitHub. Deux méthodes
existent :

| Méthode                                            | Pour qui                                   | Mise en place                                          |
| -------------------------------------------------- | ------------------------------------------ | ------------------------------------------------------ |
| **A. Jeton d'accès** (méthode actuelle)            | Une ou deux personnes à l'aise avec GitHub | Rien à installer ; chacun crée et renouvelle son jeton |
| **B. Bouton « Sign in with GitHub »** (Cloudflare) | Plusieurs bénévoles, tous profils          | Une fois, environ 20 min ; ensuite un simple clic      |

Dans les deux cas, la personne doit avoir un compte GitHub (gratuit) et un
accès en écriture au dépôt (voir [Donner l'accès à un bénévole](#donner-laccès-à-un-bénévole)).

> **Pourquoi pas un simple bouton GitHub sans rien installer ?** La connexion
> « en un clic » avec GitHub exige un petit programme côté serveur qui garde un
> secret. Le site étant hébergé sur GitHub Pages (fichiers statiques
> uniquement), ce programme doit tourner ailleurs : c'est le rôle du Worker
> Cloudflare de la méthode B. Tant qu'il n'est pas installé, le bouton
> « Sign in with GitHub » de `/admin` affiche une fenêtre **« Not Found »** : il
> faut utiliser la connexion par jeton.

---

## Donner l'accès à un bénévole

À faire par l'administrateur du compte GitHub `dastrolouviers`, une fois par
personne :

1. Demander à la personne de créer un compte sur https://github.com/signup si
   elle n'en a pas, et de vous communiquer son **nom d'utilisateur GitHub**.
2. Sur le dépôt : **Settings > Collaborators > Add people**, saisir son nom
   d'utilisateur, valider.
3. La personne reçoit une invitation par e-mail (ou sur
   https://github.com/notifications) et doit l'**accepter**. Sans cette étape,
   elle ne pourra pas se connecter à `/admin`.

**Quand quelqu'un quitte l'association** : retirez-le de **Settings >
Collaborators**. Cela coupe immédiatement son accès, quelle que soit la méthode
de connexion.

---

## Méthode A — Connexion par jeton d'accès

Un jeton d'accès (_Personal Access Token_) est une sorte de mot de passe
spécifique, créé dans GitHub, que l'on colle dans `/admin`.

> **Limite GitHub à connaître** : `dastrolouviers` est un **compte personnel**
> (pas une organisation). Or les jetons « fine-grained » (les plus sûrs) ne
> peuvent cibler que les dépôts **appartenant** à leur propriétaire. D'où deux
> procédures différentes :
>
> - **A1** pour la personne connectée avec le compte `dastrolouviers` lui-même ;
> - **A2** pour un bénévole qui utilise son propre compte GitHub.

### A1. Avec le compte `dastrolouviers` (jeton « fine-grained »)

1. Se connecter à GitHub avec le compte `dastrolouviers`.
2. Ouvrir https://github.com/settings/personal-access-tokens/new
   (chemin manuel : photo de profil en haut à droite > **Settings** >
   **Developer settings** tout en bas du menu > **Personal access tokens** >
   **Fine-grained tokens** > **Generate new token**).
3. Remplir :
   - **Token name** : `cal27-admin` (ou un nom qui vous parle) ;
   - **Expiration** : par exemple 1 an (GitHub prévient par e-mail avant
     expiration) ;
   - **Resource owner** : `dastrolouviers` ;
   - **Repository access** : **Only select repositories** → `cal27-homesite` ;
   - **Permissions** : **Add permissions** → **Contents** → **Read and write**
     (_Metadata : Read-only_ s'ajoute automatiquement, c'est normal).
4. Cliquer sur **Generate token**, puis **copier le jeton immédiatement** : il
   ne sera plus jamais affiché.
5. Aller sur https://www.astrolouviers.fr/admin/, choisir la connexion **par
   jeton** (_Sign In Using Access Token_ ou libellé équivalent), coller le jeton.

Ce jeton ne donne accès qu'au dépôt du site, et uniquement à son contenu.

### A2. Avec le compte GitHub personnel d'un bénévole (jeton « classic »)

Prérequis : la personne a accepté l'invitation de collaborateur (voir
[Donner l'accès à un bénévole](#donner-laccès-à-un-bénévole)).

1. Le bénévole se connecte à GitHub avec **son** compte.
2. Il ouvre https://github.com/settings/tokens/new
   (chemin manuel : **Settings** > **Developer settings** > **Personal access
   tokens** > **Tokens (classic)** > **Generate new token (classic)**).
3. Il remplit :
   - **Note** : `cal27-admin` ;
   - **Expiration** : par exemple 1 an ;
   - **Scopes** : cocher **uniquement `public_repo`** (le dépôt du club est
     public, cela suffit ; ne pas cocher `repo`, qui donnerait aussi accès à ses
     dépôts privés).
4. **Generate token**, copier le jeton immédiatement.
5. Il le colle dans https://www.astrolouviers.fr/admin/ (connexion par jeton).

⚠️ Un jeton classic `public_repo` permet d'écrire dans **tous** les dépôts
publics auxquels ce bénévole a accès, pas seulement celui du club. C'est
acceptable pour une petite équipe de confiance ; sinon, préférez la méthode B.

### Bonnes pratiques pour les jetons

- Un jeton = un mot de passe : ne jamais l'envoyer par e-mail ou messagerie, le
  ranger dans un gestionnaire de mots de passe.
- Jeton perdu ou expiré : en créer un nouveau (même procédure) et supprimer
  l'ancien.
- Jeton compromis ou personne partie : le supprimer sur la page des jetons
  (bouton **Delete**) et retirer la personne des collaborateurs.

---

## Méthode B — Bouton « Sign in with GitHub » via Cloudflare Workers

Principe : on déploie gratuitement le petit programme officiel
[`sveltia-cms-auth`](https://github.com/sveltia/sveltia-cms-auth) sur
Cloudflare Workers, et on l'associe à une **GitHub App** installée uniquement
sur le dépôt du club. Ensuite, chaque collaborateur du dépôt se connecte à
`/admin` d'un simple clic, sans jeton à créer ni à renouveler.

**Ce qu'il faut** :

- un compte Cloudflare (gratuit) — idéalement créé avec une adresse du club
  (`astro27400@gmail.com`) pour ne pas dépendre d'une personne ;
- l'accès au compte GitHub `dastrolouviers` ;
- environ 20 minutes.

Le DNS du domaine reste chez OVH : le Worker a sa propre adresse en
`*.workers.dev`, rien à changer côté domaine.

### Étape 1 — Déployer le Worker sur Cloudflare

1. Créer un compte sur https://dash.cloudflare.com/sign-up (plan **Free**).
2. Ouvrir le lien de déploiement officiel :
   https://deploy.workers.cloudflare.com/?url=https://github.com/sveltia/sveltia-cms-auth
   et suivre l'assistant (il peut demander de connecter un compte GitHub pour
   y créer une copie du projet : accepter avec le compte `dastrolouviers`).
3. Une fois déployé, dans le tableau de bord Cloudflare : **Workers & Pages** >
   `sveltia-cms-auth`. Noter l'**URL du Worker**, de la forme :

   ```text
   https://sveltia-cms-auth.<votre-sous-domaine>.workers.dev
   ```

   Dans la suite, on l'appelle `URL_WORKER`.

### Étape 2 — Créer la GitHub App

1. Connecté à GitHub avec le compte `dastrolouviers`, ouvrir ce lien (il
   pré-remplit la plupart des champs) :
   https://github.com/settings/apps/new?name=CAL27+Sveltia+Auth&url=https://github.com/sveltia/sveltia-cms-auth&webhook_active=false&contents=write&pull_requests=write
2. Vérifier / compléter :
   - **GitHub App name** : `CAL27 Sveltia Auth` (doit être unique sur GitHub,
     34 caractères max ; ajoutez un suffixe si le nom est pris) ;
   - **Callback URL** / **Redirect URI** : `URL_WORKER/callback`
     (ex. `https://sveltia-cms-auth.xxxx.workers.dev/callback`) ;
   - **Expire user authorization tokens** : coché ;
   - **Request user authorization (OAuth) during installation** : décoché ;
   - **Enable Device Flow** : décoché ;
   - **Webhook > Active** : décoché ;
   - **Repository permissions** : _Contents_ → **Read and write**,
     _Pull requests_ → **Read and write**, _Metadata_ → **Read-only**
     (automatique), _Workflows_ → **No access** ;
   - **Where can this GitHub App be installed?** : **Any account**.
     ⚠️ Avec « Only on this account », l'app est privée : seul le compte
     `dastrolouviers` peut s'y connecter, et tout autre compte (même
     collaborateur) obtient une page **404** au moment d'autoriser l'app.
     Rendre l'app publique ne donne accès à rien : l'écriture reste réservée
     aux collaborateurs du dépôt, et le Worker n'accepte que
     `www.astrolouviers.fr`. Si l'app a été créée privée : **Advanced** >
     **Make public**.
3. Cliquer sur **Create GitHub App**.
4. Sur la page de l'app, copier le **Client ID** (dans un fichier texte
   temporaire).
5. Section **Client secrets** : **Generate a new client secret**, copier la
   valeur (elle ne sera plus affichée).
6. Menu de gauche **Install App** > **Install** à côté de `dastrolouviers` >
   **Only select repositories** > `cal27-homesite` > **Install**.

### Étape 3 — Configurer le Worker

Dans Cloudflare : **Workers & Pages** > `sveltia-cms-auth` > **Settings** >
**Variables and Secrets** (_Runtime variables and secrets_), ajouter :

| Nom                    | Valeur                    | Type                 |
| ---------------------- | ------------------------- | -------------------- |
| `GITHUB_CLIENT_ID`     | le Client ID de l'étape 2 | Texte                |
| `GITHUB_CLIENT_SECRET` | le secret de l'étape 2    | **Secret** (chiffré) |
| `ALLOWED_DOMAINS`      | `www.astrolouviers.fr`    | Texte                |

`ALLOWED_DOMAINS` est fortement recommandé : il empêche d'autres sites
d'utiliser votre Worker et d'obtenir un jeton par son intermédiaire.
Pour pouvoir aussi se connecter depuis un serveur de développement local,
utiliser : `www.astrolouviers.fr, localhost, cms.netlify.com`.

Enregistrer et redéployer (**Save and deploy**). Vous pouvez ensuite supprimer
le fichier texte temporaire contenant le secret.

### Étape 4 — Brancher `/admin` sur le Worker

Dans [`public/admin/config.yml`](../public/admin/config.yml), ajouter la ligne
`base_url` sous `backend` :

```yaml
backend:
  name: github
  repo: dastrolouviers/cal27-homesite
  branch: master
  base_url: https://sveltia-cms-auth.<votre-sous-domaine>.workers.dev
```

La modification peut se faire directement sur GitHub (ouvrir le fichier,
icône crayon, **Commit changes**) : le site se redéploie tout seul.

### Étape 5 — Tester

1. Ouvrir https://www.astrolouviers.fr/admin/ et cliquer sur **Sign In with
   GitHub**.
2. À la première connexion, GitHub demande d'**autoriser** l'app
   `CAL27 Sveltia Auth` : accepter.
3. L'interface d'administration s'ouvre.

Chaque collaborateur du dépôt peut ensuite faire de même : il lui suffit
d'avoir accepté l'invitation de collaborateur, rien à installer de son côté.

### Fonctionnement et sécurité

- L'app n'a accès **qu'au dépôt `cal27-homesite`**, et seulement à son
  contenu et à ses pull requests.
- La session dure 8 h et se renouvelle automatiquement ; il faut se
  reconnecter seulement après 6 mois sans utiliser `/admin`.
- Une personne peut révoquer sa propre autorisation dans GitHub : **Settings >
  Applications > Authorized GitHub Apps**.
- Couper l'accès à quelqu'un : le retirer des collaborateurs du dépôt.
- Le plan gratuit de Cloudflare Workers (100 000 requêtes par jour) est
  très largement suffisant.
- Si le Worker était indisponible, seule la connexion à `/admin` serait
  affectée ; le site public, servi par GitHub Pages, continue de fonctionner. La
  connexion par jeton (méthode A) reste possible en secours.

### Dépannage

| Symptôme                                                                | Cause probable / solution                                                                                              |
| ----------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| Fenêtre « Not Found » au clic sur le bouton GitHub                      | `base_url` absent de `config.yml`, ou site pas encore redéployé                                                        |
| Erreur de domaine non autorisé                                          | `ALLOWED_DOMAINS` ne contient pas `www.astrolouviers.fr` (sans `https://`, sans `/`)                                   |
| Erreur de redirection côté GitHub                                       | La _Callback URL_ de la GitHub App n'est pas exactement `URL_WORKER/callback`                                          |
| Connecté mais impossible d'enregistrer                                  | La personne n'est pas collaboratrice du dépôt, ou n'a pas accepté l'invitation                                         |
| Page 404 GitHub en autorisant l'app (autre compte que `dastrolouviers`) | L'app est privée : GitHub App > **Advanced** > **Make public**                                                         |
| `incorrect_client_credentials`                                          | `GITHUB_CLIENT_SECRET` du Worker incorrect : générer un nouveau secret dans la GitHub App et le recoller (sans espace) |
| L'app ne voit pas le dépôt                                              | L'app n'est pas installée sur `cal27-homesite` (GitHub App > **Install App** > configurer les dépôts)                  |

### Installation en place (décembre 2026)

| Élément           | Valeur                                                                          |
| ----------------- | ------------------------------------------------------------------------------- |
| Worker Cloudflare | `sveltia-cms-auth` (compte Cloudflare `d-lepenven`)                             |
| URL du Worker     | `https://sveltia-cms-auth.d-lepenven-e0c.workers.dev`                           |
| GitHub App        | `CAL27 Sveltia Auth`, sur le compte `dastrolouviers`                            |
| Variables         | `ALLOWED_DOMAINS` (texte), `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET` (secrets) |

Le code déployé est versionné dans
[`cloudflare/sveltia-cms-auth/`](../cloudflare/sveltia-cms-auth/) et déployé en
ligne de commande avec
[Wrangler](https://developers.cloudflare.com/workers/wrangler/). Il s'agit du
code officiel **avec une modification locale** : seuls les comptes ayant le
droit d'écriture sur `dastrolouviers/cal27-homesite` (variable
`REQUIRED_REPO`) peuvent se connecter ; les autres voient un message de refus.
Les autres comptes GitHub ne peuvent donc pas ouvrir l'interface, même en
lecture.

⚠️ Ne **pas** recoller le code officiel tel quel via **Edit code** dans
Cloudflare : la vérification serait perdue. Procédure de mise à jour et de
redéploiement : [`cloudflare/sveltia-cms-auth/README.md`](../cloudflare/sveltia-cms-auth/README.md).

⚠️ Si vous saisissez une valeur avec `wrangler secret put` depuis Windows
PowerShell 5.1 par un tube (`'valeur' | npx wrangler …`), PowerShell ajoute un
caractère invisible (BOM) en tête de la valeur, ce qui casse la connexion.
Saisissez la valeur de manière interactive, ou dans le tableau de bord.

### Pour aller plus loin

Sveltia propose aussi [Sveltia CMS Additions](https://sveltiacms.app/en/docs/additions),
également gratuit sur Cloudflare Workers, avec un assistant qui crée la
GitHub App automatiquement, des rôles utilisateurs et une connexion possible
sans compte GitHub. Plus complet, mais plus de choses à administrer : la
méthode B ci-dessus suffit pour le club.
