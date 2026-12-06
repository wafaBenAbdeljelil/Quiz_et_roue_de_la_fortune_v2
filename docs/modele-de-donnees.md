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
| `quantite_initiale` | `integer` | ≥ 1 pour un lot limité, `NULL` sinon |
| `quantite_restante` | `integer` | Entre 0 et `quantite_initiale`, `NULL` si illimité |

Un déclencheur différé refuse tout état où plus aucun lot n’est illimité.

Un libellé contenant « rejou » (par exemple « Rejouez! ») relance un tour au lieu
d’attribuer un lot : cette règle vit côté interface (`src/domaine/roue.js`).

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

## Fonctions

| Fonction | Droits | Rôle |
|---|---|---|
| `consommer_lot(uuid)` | `anon`, `authenticated` | Retire un exemplaire si le stock le permet. Retourne 0 ligne si le lot est épuisé |
| `incrementer_redirection()` | `anon`, `authenticated` | Incrémente `redirections_mailchimp` (UPSERT atomique) |
| `reinitialiser_quantites()` | `authenticated` | Remet chaque `quantite_restante` à `quantite_initiale` |

Les deux premières sont `SECURITY DEFINER` : elles contournent RLS, mais ne
savent faire qu’une seule chose chacune et ne lisent aucune entrée arbitraire.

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
