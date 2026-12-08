# Worker Cloudflare `sveltia-cms-auth` (connexion GitHub à `/admin`)

Copie du projet officiel [sveltia/sveltia-cms-auth](https://github.com/sveltia/sveltia-cms-auth)
(licence MIT), déployée sur `https://sveltia-cms-auth.d-lepenven-e0c.workers.dev`.
Ce dossier ne fait pas partie du site : il sert uniquement à garder une trace
du code réellement déployé. Mise en place et dépannage :
[`docs/admin-connexion.md`](../../docs/admin-connexion.md).

## Modification locale (CAL27)

Le code d'origine laisse n'importe quel compte GitHub se connecter au CMS (la
GitHub App étant publique) ; un compte sans droits n'est bloqué qu'au moment
d'enregistrer. Version modifiée, repérable par les commentaires `[CAL27]` dans
`src/index.js` :

- après l'autorisation GitHub, le Worker vérifie via l'API GitHub que le compte
  a le droit d'écriture (`push`) sur le dépôt `REQUIRED_REPO` ; sinon il ne
  transmet aucun jeton et affiche un message de refus ;
- même vérification à chaque renouvellement de session (toutes les 8 h) : une
  personne retirée des collaborateurs est déconnectée au plus tard 8 h après.

## Configuration

| Nom                    | Où                             | Valeur                          |
| ---------------------- | ------------------------------ | ------------------------------- |
| `ALLOWED_DOMAINS`      | `wrangler.toml` (`[vars]`)     | `www.astrolouviers.fr`          |
| `REQUIRED_REPO`        | `wrangler.toml` (`[vars]`)     | `dastrolouviers/cal27-homesite` |
| `GITHUB_CLIENT_ID`     | Secret Cloudflare (jamais ici) | Client ID de la GitHub App      |
| `GITHUB_CLIENT_SECRET` | Secret Cloudflare (jamais ici) | Client secret de la GitHub App  |

## Redéployer

```powershell
cd cloudflare/sveltia-cms-auth
npx wrangler@4 login     # une fois par poste
npx wrangler@4 deploy
```

Les secrets sont conservés d'un déploiement à l'autre.

## Mettre à jour depuis la version officielle

1. Récupérer le nouveau `src/index.js` sur
   https://github.com/sveltia/sveltia-cms-auth/blob/main/src/index.js
2. Y reporter les trois blocs marqués `[CAL27]` (messages d'erreur +
   fonction `hasWriteAccess`, vérification dans `handleCallback`, vérification
   dans `handleRefresh`).
3. Redéployer, puis tester la connexion avec un compte collaborateur **et** un
   compte non collaborateur.
