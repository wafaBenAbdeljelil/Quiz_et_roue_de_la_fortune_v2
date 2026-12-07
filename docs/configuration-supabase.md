# Mise en place du projet Supabase

> **État au 6 décembre 2026.** Le projet existe déjà : `craaq-quiz-roue`,
> région `ca-central-1`, forfait gratuit (0 $/mois). Les cinq migrations y ont
> été exécutées et vérifiées, et [`../src/config/supabase.js`](../src/config/supabase.js)
> pointe dessus. Un compte d’administration existe.
>
> Les sections ci-dessous servent à refaire la mise en place depuis zéro — sur
> un second projet, ou après une perte du premier.

## 1. Créer le projet

<https://supabase.com> → **New project**. Choisir une région proche
(`ca-central-1` si disponible) et noter le mot de passe de la base, qui ne sert
pas à l’application mais à l’administration directe de PostgreSQL.

## 2. Exécuter les migrations

**SQL Editor → New query**, puis exécuter dans l’ordre, chacune en entier :

1. [`../supabase/migrations/0001_schema_initial.sql`](../supabase/migrations/0001_schema_initial.sql)
   — tables, contraintes, politiques RLS, fonctions.
2. [`../supabase/migrations/0002_donnees_initiales.sql`](../supabase/migrations/0002_donnees_initiales.sql)
   — réglages, six questions et cinq lots repris de la version 1.0.
3. [`../supabase/migrations/0003_droits_minimaux.sql`](../supabase/migrations/0003_droits_minimaux.sql)
   — retire au rôle anonyme les droits que PostgreSQL et Supabase accordent
   d’office. **Ne pas la sauter** : sans elle, un visiteur peut appeler les
   fonctions d’administration (voir l’encadré ci-dessous).
4. [`../supabase/migrations/0004_search_path_fonctions.sql`](../supabase/migrations/0004_search_path_fonctions.sql)
   — épingle le `search_path` des fonctions.
5. [`../supabase/migrations/0005_safeupdate_delete.sql`](../supabase/migrations/0005_safeupdate_delete.sql)
   — rend les deux fonctions de remplacement compatibles avec le garde-fou
   `safeupdate`. **Ne pas la sauter** : sans elle, tout enregistrement depuis
   l’administration échoue sur « DELETE requires a WHERE clause ».
6. [`../supabase/migrations/0006_lot_rejouer.sql`](../supabase/migrations/0006_lot_rejouer.sql)
   — ajoute la colonne `lots.rejouer` (tour supplémentaire).
7. [`../supabase/migrations/0007_theme.sql`](../supabase/migrations/0007_theme.sql)
   — ajoute la colonne `app_config.theme`. Sans elle, la rubrique **Thème** de
   l’administration échoue sur « Could not find the 'theme' column of
   'app_config' in the schema cache ».

La migration 0002 est rejouable : elle vide puis réalimente les questions et
les lots. **Elle écrase donc les modifications faites depuis l’administration** ;
ne la relancer qu’en connaissance de cause. Les migrations 0003 et 0004 sont
rejouables sans effet de bord, tout comme les migrations 0005 à 0007.

> **Pourquoi 0003 existe.** Deux mécanismes donnent des droits qu’on n’a pas
> demandés : PostgreSQL accorde `EXECUTE` à `PUBLIC` sur toute fonction créée,
> et Supabase configure pour le schéma `public` des droits par défaut qui
> accordent `EXECUTE` à `anon` sur les nouvelles fonctions et tous les droits
> sur les nouvelles tables. Un `GRANT` ciblé ne suffit donc pas : il faut
> **révoquer** explicitement. Constaté sur le projet réel le 6 décembre 2026 :
> avant 0003, un appel anonyme à `reinitialiser_quantites()` répondait
> `HTTP 204` ; après, `HTTP 401 permission denied`.

## 3. Créer les comptes d’administration

**Authentication → Users → Add user → Create new user**

- adresse courriel professionnelle ;
- mot de passe d’au moins 8 caractères ;
- cocher **Auto Confirm User** (aucun courriel de confirmation n’est envoyé).

L’application n’offre aucune inscription : tout compte doit être créé ici.
Chaque personne authentifiée dispose des mêmes droits d’écriture.

Recommandé : **Authentication → Providers → Email**, désactiver
« Enable sign-ups » pour qu’aucun compte ne puisse être créé depuis l’extérieur.

## 4. Relier l’application

**Project Settings → API**, relever :

- **Project URL** → `SUPABASE_URL`
- une clé publique → `SUPABASE_CLE_ANON` : soit la **publishable key**
  (`sb_publishable_…`, recommandée, révocable indépendamment), soit la clé
  **anon** héritée. Les deux sont acceptées par le client officiel et
  correspondent au même rôle PostgreSQL `anon`.

Deux façons de les fournir :

- en les écrivant dans [`../src/config/supabase.js`](../src/config/supabase.js) ;
- ou en définissant les variables de dépôt `SUPABASE_URL` et `SUPABASE_ANON_KEY`
  (Settings → Secrets and variables → Actions → **Variables**), que le workflow
  de déploiement injecte au moment de la publication.

> **La clé `service_role` ne doit jamais être utilisée ici.** Elle contourne RLS
> et donnerait à n’importe quel visiteur un accès total en écriture. La clé
> `anon`, elle, est publique par conception : la sécurité repose entièrement sur
> les politiques RLS de la migration 0001.

## 5. Vérifier

1. Ouvrir l’application : l’accueil doit afficher le titre et le seuil issus de
   la base, et le pied de page « Version 2.0.0 ».
2. Ouvrir `/admin/`, se connecter, modifier le titre d’accueil, enregistrer,
   puis recharger l’interface cliente **sur un autre appareil** : la modification
   doit y apparaître.
3. Vérifier qu’un visiteur anonyme ne peut rien écrire. Le faire **par l’API
   REST** et non dans l’éditeur SQL : c’est le chemin qu’emprunte réellement le
   navigateur, et c’est lui qui doit refuser. Remplacer l’URL et la clé, puis :

```bash
curl -s -o /dev/null -w '%{http_code}\n' -X POST \
  "$SUPABASE_URL/rest/v1/rpc/reinitialiser_quantites" \
  -H "apikey: $SUPABASE_CLE_ANON" -H "Authorization: Bearer $SUPABASE_CLE_ANON" \
  -H 'Content-Type: application/json' -d '{}'
```

   Le résultat attendu est **401**. Un **204** signifie que la migration 0003
   n’a pas été exécutée.

4. Dans **Advisors → Security**, il ne doit rester que les deux avertissements
   portant sur `consommer_lot` et `incrementer_redirection` : ils sont assumés,
   et expliqués dans [`limites.md`](limites.md).
