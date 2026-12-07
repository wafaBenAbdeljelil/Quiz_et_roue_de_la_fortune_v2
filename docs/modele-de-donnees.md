# Modèle de données

Quatre tables, deux fonctions accessibles au visiteur anonyme, une fonction
réservée à l’administration. Définition complète :
[`../supabase/migrations/0001_schema_initial.sql`](../supabase/migrations/0001_schema_initial.sql).

## `app_config` — configuration générale (ligne unique)

| Colonne | Type | Rôle |
|---|---|---|
| `id` | `text` | Toujours `'singleton'` ; contrainte garantissant une ligne unique |
| `version` | `text` | Version sémantique affichée au visiteur. Valeur initiale `2.0.0` |
| `accueil_titre` | `text` | Titre de l’écran d’accueil |
| `accueil_texte` | `text` | Texte d’accueil ; `{seuil}` est remplacé à l’affichage |
| `seuil_reussite` | `smallint` | Pourcentage requis pour débloquer la roue (0 à 100) |
| `theme` | `text` | Thème de l’interface : `clair` (défaut) ou `sombre`. Migration 0007 |
| `mailchimp_url` | `text` | Adresse du formulaire d’inscription (doit commencer par `https://`) |
| `mailchimp_param_lot` | `text` | Paramètre d’URL recevant le lot gagné. `NULL` = lot non transmis |
| `maj_le` | `timestamptz` | Horodatage de la dernière modification |

## `questions`

| Colonne | Type | Rôle |
|---|---|---|
| `id` | `uuid` | Clé primaire |
| `ordre` | `smallint` | Rang d’affichage ; index unique |
| `enonce` | `text` | Question posée |
| `options` | `jsonb` | `[{ id, texte, detail, correcte }, …]` |

Contraintes : au moins deux options, exactement une marquée `correcte`, aucun
`texte` vide, énoncé non vide.

## `lots`

| Colonne | Type | Rôle |
|---|---|---|
| `id` | `uuid` | Clé primaire |
| `ordre` | `smallint` | Rang sur la roue ; index unique |
| `libelle` | `text` | Texte affiché dans le secteur |
| `illimite` | `boolean` | Si vrai, aucune quantité n’est décomptée |
| `rejouer` | `boolean` | Si vrai, ce choix relance un tour au lieu d’attribuer un lot |
| `quantite_initiale` | `integer` | ≥ 1 pour un lot limité, `NULL` sinon |
| `quantite_restante` | `integer` | Entre 0 et `quantite_initiale`, `NULL` si illimité |

Un déclencheur différé refuse tout état où plus aucun lot n’est illimité.

`rejouer` est coché dans l’administration, qui impose alors le libellé
`Rejouez!` (`LIBELLE_TOUR_SUPPLEMENTAIRE`, dans `src/domaine/roue.js`) et grise
le champ. La lecture inverse n’existe plus : depuis la migration 0006, le
libellé n’a aucune influence sur le comportement. Un choix « rejouer » limité se
décompte par `consommer_lot` comme n’importe quel lot, dès l’arrêt de la roue, et
quitte la roue une fois à zéro. Coché avec `illimite`, il peut ressortir
indéfiniment.

## `statistiques`

| Colonne | Type | Rôle |
|---|---|---|
| `cle` | `text` | Clé primaire. Seule clé utilisée : `redirections_mailchimp` |
| `valeur` | `bigint` | Compteur, jamais négatif |
| `maj_le` | `timestamptz` | Dernière incrémentation |

Aucune donnée personnelle, aucun identifiant de visiteur, aucun horodatage
individuel : seul un entier est incrémenté.

## Politiques Row Level Security

| Table | `anon` | `authenticated` |
|---|---|---|
| `app_config` | `SELECT` | tout |
| `questions` | `SELECT` | tout |
| `lots` | `SELECT` | tout |
| `statistiques` | *aucun accès* | `SELECT` |

Aucune politique d’écriture n’existe pour `anon`. Les deux écritures légitimes
d’un visiteur passent par des fonctions.

Ce tableau décrit **deux barrières superposées** : les droits PostgreSQL
(`GRANT`) et les politiques RLS. La migration 0003 pose la première en
révoquant ce que PostgreSQL et Supabase accordent d’office ; sans elle, seule
RLS protégeait les données. Un refus se voit donc à la réponse : `401
permission denied` quand le droit manque, une réponse vide quand RLS filtre.

## Fonctions

| Fonction | Sécurité | Droits | Rôle |
|---|---|---|---|
| `consommer_lot(uuid)` | definer | `anon`, `authenticated` | Retire un exemplaire si le stock le permet. Retourne 0 ligne si le lot est épuisé |
| `incrementer_redirection()` | definer | `anon`, `authenticated` | Incrémente `redirections_mailchimp` (UPSERT atomique) |
| `reinitialiser_quantites()` | invoker | `authenticated` | Remet chaque `quantite_restante` à `quantite_initiale` |
| `remplacer_questions(jsonb)` | invoker | `authenticated` | Remplace tout le quiz en une transaction |
| `remplacer_lots(jsonb)` | invoker | `authenticated` | Remplace toute la roue en une transaction, en conservant le stock déjà consommé |

Les deux premières sont `SECURITY DEFINER` : elles contournent RLS, mais ne
savent faire qu’une seule chose chacune et ne lisent aucune entrée arbitraire.
C’est ce qui permet de ne donner au visiteur **aucun** droit d’écriture sur les
tables.

Les trois dernières sont `SECURITY INVOKER` : RLS s’applique à l’intérieur, et
leur droit d’exécution est réservé à `authenticated`. Les deux sécurités sont
nécessaires — c’est ce que la vérification du 6 décembre 2026 a montré, en
trouvant ces fonctions appelables par `anon` alors que RLS, elle, tenait bon.

Toutes les fonctions ont un `search_path` épinglé (migration 0004).

## Correspondance avec la version 1.0

| Version 1.0 (`localStorage`) | Version 2.0 |
|---|---|
| `craaq_qr_config_v1.accueil.*` | `app_config.accueil_titre`, `accueil_texte` |
| `craaq_qr_config_v1.quiz.seuilReussite` | `app_config.seuil_reussite` |
| `craaq_qr_config_v1.quiz.questions[]` | table `questions` |
| `craaq_qr_config_v1.roue.lots[]` | table `lots` |
| `craaq_qr_config_v1.formulaire.*` | **supprimé** (Mailchimp) |
| `craaq_qr_config_v1.admin.motDePasse*` | **supprimé** (Supabase Auth) |
| `craaq_qr_prospects_v1` | **supprimé** (Mailchimp) |
