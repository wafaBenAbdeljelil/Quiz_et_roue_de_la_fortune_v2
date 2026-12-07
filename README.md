# Quiz et roue de la fortune — CRAAQ

Application web du CRAAQ : un quiz, une roue de la fortune, puis une redirection
vers le formulaire d’inscription Mailchimp.

> **Version 2.0 — branche `developpement`.**
> La version 1.0 reste en ligne depuis la branche `main`
> (<https://wafabenabdeljelil.github.io/Quiz_et_roue_de_la_fortune/>) et n’est pas
> touchée par cette branche. Voir [`CHANGELOG.md`](CHANGELOG.md).

## Ce qui change par rapport à la version 1.0

| | Version 1.0 | Version 2.0 |
|---|---|---|
| Configuration | `localStorage`, par appareil | Base PostgreSQL distante (Supabase) |
| Stock des lots | décompté par navigateur | décompté globalement, de façon atomique |
| Prospects | formulaire interne + export CSV | **supprimés** — Mailchimp est l’unique référentiel |
| Administration | onglet de la même page, mot de passe dans le code | page séparée `/admin/`, Supabase Auth |
| Code | un fichier HTML de 2 678 lignes | modules ES séparés, sans build |
| Version affichée | en commentaire | champ `app_config.version`, affiché en pied de page |

## Structure du dépôt

```
index.html                  Interface cliente (accueil → quiz → roue → redirection)
admin/index.html            Interface d’administration (URL dédiée)
assets/                     Logos CRAAQ
src/
  config/                   Paramètres de connexion et constantes
  data/                     Accès aux données (Supabase) — seul endroit qui parle au réseau
  domaine/                  Règles métier pures (quiz, roue, validation)
  integrations/mailchimp.js Construction de l’URL de redirection et comptage
  ui/                       Feuilles de style, utilitaires DOM, rendu de la roue
  app/                      Orchestration : client.js et admin.js
supabase/migrations/        Schéma, politiques RLS, fonctions et données initiales
outils/                     Serveur de développement et doublures d’aperçu (jamais déployés)
docs/                       Architecture, modèle de données, intégrations, déploiement
```

Aucune dépendance npm, aucun bundler. Une seule bibliothèque externe, chargée
depuis un CDN à version épinglée : `@supabase/supabase-js@2.119.2`, justifiée par
la gestion des sessions d’authentification.

Les pages demandent aussi les polices **Inter** et **Inter Tight** à Google Fonts,
celles du site craaq.qc.ca. Le chargement est non bloquant (`display=swap`) et la
pile système prend le relais si elles n’arrivent pas : une borne sans réseau reste
lisible. Pour supprimer cet appel, retirer les trois balises `<link>` des deux
pages — le reste de l’habillage ne bouge pas.

## Installation

> **Déjà fait.** Le projet Supabase `craaq-quiz-roue` existe (région
> `ca-central-1`, forfait gratuit), les cinq migrations y sont exécutées, un
> compte d’administration existe, et `src/config/supabase.js` pointe dessus.

1. **Créer un projet Supabase** (<https://supabase.com>), région Canada de préférence.
2. Exécuter dans l’ordre, dans l’éditeur SQL du projet :
   - `supabase/migrations/0001_schema_initial.sql`
   - `supabase/migrations/0002_donnees_initiales.sql`
   - `supabase/migrations/0003_droits_minimaux.sql`
   - `supabase/migrations/0004_search_path_fonctions.sql`
   - `supabase/migrations/0005_safeupdate_delete.sql`
   - `supabase/migrations/0006_lot_rejouer.sql`
   - `supabase/migrations/0007_theme.sql`
3. Créer au moins un compte d’administration : **Authentication → Users → Add user**
   (courriel + mot de passe, « Auto Confirm User » activé). L’application n’offre
   aucune inscription : sans ce compte, `/admin/` reste inaccessible.
4. Renseigner `src/config/supabase.js` avec l’URL du projet et une clé publique
   (Project Settings → API). Cette clé est publique par conception ; la clé
   `service_role` ne doit jamais apparaître dans ce dépôt.

Détails : [`docs/configuration-supabase.md`](docs/configuration-supabase.md).

## Développement local

```bash
python3 outils/serveur-local.py 8123
```

- <http://127.0.0.1:8123/> — l’application réelle, reliée au projet Supabase configuré ;
- <http://127.0.0.1:8123/admin/> — l’administration ;
- <http://127.0.0.1:8123/apercu/> — **aperçu sans base de données** : le serveur de
  développement substitue des doublures aux services d’accès aux données, ce qui
  permet de parcourir tout le quiz hors ligne. Mot de passe d’administration de
  l’aperçu : `apercu`. Ajouter `?panne=1` pour vérifier l’écran d’indisponibilité.

Les doublures vivent dans `outils/apercu/` et ne sont jamais publiées.

## Déploiement

Voir [`docs/deploiement.md`](docs/deploiement.md). GitHub Pages ne servant qu’un
site par dépôt, la version 2.0 est publiée depuis **un dépôt distinct** de celui de
la production, `wafaBenAbdeljelil/Quiz_et_roue_de_la_fortune_v2`, à partir de la
branche `developpement` :

- interface cliente : <https://wafabenabdeljelil.github.io/Quiz_et_roue_de_la_fortune_v2/>
- administration : <https://wafabenabdeljelil.github.io/Quiz_et_roue_de_la_fortune_v2/admin/>

Le workflow [`.github/workflows/pages-v2.yml`](.github/workflows/pages-v2.yml) reste
en déclenchement manuel et refuse de s’exécuter dans le dépôt de production.

## Documentation

- [`CHANGELOG.md`](CHANGELOG.md) — changements de la version 2.0
- [`docs/architecture.md`](docs/architecture.md) — architecture et décisions
- [`docs/modele-de-donnees.md`](docs/modele-de-donnees.md) — tables, RLS, fonctions
- [`docs/configuration-supabase.md`](docs/configuration-supabase.md) — mise en place
- [`docs/integration-mailchimp.md`](docs/integration-mailchimp.md) — redirection et lot gagné
- [`docs/deploiement.md`](docs/deploiement.md) — publication GitHub Pages
- [`docs/limites.md`](docs/limites.md) — limites techniques connues
- [`guide-utilisation.md`](guide-utilisation.md) — guide pour l’équipe
- [`PRD.md`](PRD.md) — spécification fonctionnelle de la version 1.0 (référence historique)
