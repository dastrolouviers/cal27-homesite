# Contribuer

Ce dépôt n'a qu'un seul mainteneur technique, mais cette convention garde
l'historique Git lisible dans la durée.

## Convention de commit

On suit [Conventional Commits](https://www.conventionalcommits.org/fr/) :

```
<type>(<portée optionnelle>): <description>
```

Types utilisés :

- `feat` — nouvelle fonctionnalité (ex: `feat(evenements): ajoute le filtre par lieu`)
- `fix` — correction de bug
- `docs` — documentation uniquement (README, docs/)
- `style` — formatage, sans changement de comportement
- `refactor` — changement de code sans nouvelle fonctionnalité ni correctif
- `test` — ajout ou modification de tests
- `chore` — maintenance (dépendances, config CI, Docker...)

Exemples :

```
feat(galerie): affiche les albums triés par date
fix(calendrier): corrige le tri des événements passés
chore(deps): met à jour astro vers 5.2.0
docs(readme): documente la sauvegarde du dépôt
```

## Workflow

1. Créez une branche depuis `master`.
2. Committez avec la convention ci-dessus.
3. Ouvrez une pull request : le workflow `CI` (lint, vérification des types,
   build) doit passer avant de merger.
4. Au merge sur `master`, le workflow `Deploy` build et déploie
   automatiquement le site en production — que le commit vienne de vous ou
   d'un bénévole ayant modifié du contenu via `/admin`.
