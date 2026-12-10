# Commandes CLI

Toutes les commandes se lancent avec `node ace <commande>`.

---

## `user:seed`

Crée les utilisateurs d'un fichier JSON qui n'existent pas encore. Les utilisateurs existants (même email) sont ignorés et listés.

```bash
node ace user:seed --file users.json
```

Avec `--reset-passwords`, les utilisateurs existants sont aussi mis à jour, et leur mot de passe est écrasé par celui du batch.

```bash
node ace user:seed --file users.json --reset-passwords
```

Avec `--dry-run`, la commande affiche les comptes à créer, ignorer ou mettre à jour, sans rien écrire.

Pour créer des comptes sur Scalingo, voir [deploiement.md](deploiement.md).

Le fichier contient un tableau JSON, validé avant toute écriture :

```json
[{ "email": "foo@bar.com", "fullName": "Foo Bar", "password": "secret" }]
```

---

## `user:territoires`

Consulte et modifie les territoires d'un ou plusieurs utilisateurs. Les territoires sont désignés par leur code AAC (SANDRE) ou leur UUID, séparés par des virgules.

Sans option, la commande affiche les territoires des utilisateurs, sans rien modifier :

```bash
node ace user:territoires foo@bar.com
```

`--add` rattache des territoires et `--remove` en détache, en une seule fois. Plusieurs emails peuvent être donnés pour appliquer les mêmes changements à chacun :

```bash
node ace user:territoires foo@bar.com bar@baz.com --add 6034,6035 --remove 570
```

`--sync` remplace toute la liste, comme la méthode `sync()` de Lucid : les territoires absents de la liste sont détachés.

```bash
node ace user:territoires foo@bar.com --sync 1915,5521
```

Avec `--file`, les territoires sont lus dans un batch JSON (champs `territoireCodes` et/ou `territoireIds`), au même format que pour `user:seed`. Par défaut, ils sont seulement rattachés. Avec `--sync`, sans valeur, le fichier fait foi : chaque utilisateur du batch se retrouve avec exactement les territoires du fichier, et un utilisateur sans territoire dans le fichier perd tous les siens.

```bash
node ace user:territoires --file users.json
node ace user:territoires --file users.json --sync
```

```json
[{ "email": "foo@bar.com", "territoireCodes": ["6034"], "territoireIds": ["uuid-..."] }]
```

Chaque utilisateur affiche les territoires rattachés (`+`) et détachés (`-`) avec leur nom, et le nombre de territoires qu'il garde. Avec `--dry-run`, rien n'est écrit.

- Un code ou un UUID introuvable est signalé et ignoré pour `--add` et `--remove`. Avec `--sync`, la commande s'arrête sans rien écrire, pour ne pas détacher des territoires à partir d'une liste incomplète.
- Un email introuvable est signalé, et la commande se termine avec le code de sortie 1.
- Tous les changements sont écrits dans une seule transaction.

---

## `territoire:create`

Crée un nouveau territoire avec le nom donné.

```bash
node ace territoire:create "Nom du territoire"
```

---

## `user:reset-password`

Réinitialise le mot de passe d'un utilisateur et affiche le nouveau mot de passe généré.

```bash
node ace user:reset-password <email>
```

Le nouveau mot de passe est affiché directement dans la sortie standard afin de ne jamais apparaître dans les logs applicatifs.

---

## `user:disable` et `user:enable`

`user:disable` désactive un ou plusieurs comptes, désignés par leur email :

```bash
node ace user:disable foo@bar.com bar@baz.com
```

Un compte désactivé ne peut plus se connecter : la page de connexion affiche « Compte désactivé », et seulement si le mot de passe saisi est le bon, pour ne pas révéler l'état du compte à un tiers.
Une session déjà ouverte est fermée à la requête suivante, et les jetons « Se souvenir de moi » du compte sont supprimés.

Les données et les territoires du compte sont conservés : `user:enable` le réactive tel qu'il était.

```bash
node ace user:enable foo@bar.com
```

Avec `--dry-run`, les deux commandes affichent les comptes concernés sans rien écrire. Un compte déjà dans l'état demandé est signalé et ignoré. Un email introuvable est signalé, et la commande se termine avec le code de sortie 1.

Seul `user:enable` réactive un compte : `user:seed` (même avec `--reset-passwords`) et `user:reset-password` le laissent désactivé, et le signalent. `user:territoires` affiche `(disabled)` à côté de ces comptes.

---

## `parcelles:rpg-id`

Remplace l'identifiant RPG des parcelles enregistrées (celui du RPG public) par l'identifiant stable des tuiles du projet rpg. L'ancien est gardé dans `legacy_rpg_id`. À lancer une fois par millésime présent en base, au déploiement qui bascule sur ces tuiles.

```bash
# À blanc : affiche ce qui serait fait
node ace parcelles:rpg-id 2024 s3://vizeau-data/rpg/parquet-2026-11-20/2024/parcelles.parquet
node ace parcelles:rpg-id 2024 s3://vizeau-data/rpg/parquet-2026-11-20/2024/parcelles.parquet --apply
```

Le second argument est le `parcelles.parquet` du millésime, pris dans la livraison dont les tuiles sont dans `RPG_PMTILES_URL` (`rpg/parquet-<date>/<millésime>/` du bucket `vizeau-data`). Ce fichier est privé : la commande le lit avec la clé `AAC_FILES_S3_*`, qui doit y avoir accès. Sinon, on le télécharge et on donne son chemin local.

Sur Scalingo, la commande demande un conteneur L (1 Go) : elle est tuée dans un conteneur M.

```bash
scalingo --app <application> run --size L "cd build && node ace parcelles:rpg-id 2024 s3://…/parcelles.parquet"
```

- Les parcelles introuvables sont listées : il faut les rattacher à la main. Les autres sont migrées quand même, et la commande se termine avec le code 1.
- En cas de conflit (parcelle modifiée pendant le calcul, ou identifiant déjà pris la même année), rien n'est écrit : il faut relancer la commande.
- La commande peut être relancée : les parcelles déjà migrées sont ignorées.

---

## `parcelles:reprise`

Reprend dans un millésime les parcelles qu'avaient les exploitations dans un autre, au mieux : par exemple, à l'ouverture de 2025, leurs parcelles de 2024. Seules les exploitations qui n'ont encore aucune parcelle dans le second millésime sont concernées : une exploitation déjà renseignée est laissée telle quelle.

```bash
# À blanc : affiche ce qui serait fait
node ace parcelles:reprise 2024 2025
node ace parcelles:reprise 2024 2025 --apply
```

D'un millésime à l'autre, l'identifiant des parcelles change, et elles peuvent être redessinées, découpées, regroupées ou déclarées par un autre PACAGE. Pour chaque exploitation, la commande prend les PACAGE de ses parcelles du premier millésime. Elle garde, dans le second, les parcelles de ces PACAGE qui recouvrent ses anciennes parcelles : au moins pour moitié sur elles, ou contenant au moins la moitié de l'une d'elles (parcelle agrandie ou regroupée). La culture n'entre pas en compte : elle change avec la rotation.

La commande lit les `parcelles.parquet` des deux millésimes dans `RPG_PARQUET_URL`, avec la clé `AAC_FILES_S3_*`. Les deux millésimes doivent faire partie de `RPG_MILLESIMES`. Pour lire une copie locale des Parquet :

```bash
RPG_PARQUET_URL=/chemin/des/parquet node ace parcelles:reprise 2024 2025
```

Comme `parcelles:rpg-id`, elle demande un conteneur L sur Scalingo :

```bash
scalingo --app <application> run --size L "cd build && node ace parcelles:reprise 2024 2025"
```

- Pour chaque exploitation qui ne retrouve pas toutes ses parcelles, la commande liste celles qui ne sont pas reprises : déclarées par un autre PACAGE (la terre a sans doute changé de mains), ou sans parcelle correspondante. C'est à vérifier avec l'animateur.
- Les anciennes parcelles introuvables dans le RPG du premier millésime (identifiant que `parcelles:rpg-id` n'a pas migré, par exemple) sont listées : il faut les reprendre à la main.
- Une parcelle retrouvée pour plusieurs exploitations n'est rattachée à aucune.
- Une parcelle déjà enregistrée dans le second millésime sans exploitation (choisie dans un projet, par exemple) est rattachée. Une parcelle rattachée entre-temps à une autre exploitation, ou une exploitation qui a reçu des parcelles pendant le calcul, est laissée de côté, et la commande se termine avec le code 1.
- Les commentaires des parcelles et leurs projets restent sur celles du premier millésime.
- Un code culture absent de la table des cultures est signalé, et la parcelle est enregistrée sans culture.
- La commande peut être relancée : les exploitations déjà renseignées sont ignorées.
