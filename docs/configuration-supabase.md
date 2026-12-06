# Mise en place du projet Supabase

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

La seconde migration est rejouable : elle vide puis réalimente les questions et
les lots. **Elle écrase donc les modifications faites depuis l’administration** ;
ne la relancer qu’en connaissance de cause.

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
- **anon / public key** → `SUPABASE_CLE_ANON`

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
3. Dans l’éditeur SQL, vérifier qu’un visiteur anonyme ne peut rien écrire :

```sql
set role anon;
update public.app_config set accueil_titre = 'test' where id = 'singleton';
-- doit échouer ou affecter 0 ligne
reset role;
```
