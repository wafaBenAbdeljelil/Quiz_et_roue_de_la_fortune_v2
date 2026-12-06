# Architecture — version 2.0

## Vue d’ensemble

```
Navigateur (page statique servie par GitHub Pages)
│
├── index.html        ── src/app/client.js   ── parcours visiteur
└── admin/index.html  ── src/app/admin.js    ── administration
                             │
                             ├── src/domaine/      règles pures, sans réseau ni DOM
                             ├── src/ui/           DOM, styles, rendu de la roue
                             ├── src/integrations/ Mailchimp
                             └── src/data/         seul point de contact réseau
                                      │
                                      ▼
                            Supabase (PostgreSQL + PostgREST + Auth)
                                      │
                                      ├── lecture publique  : anon, via RLS
                                      ├── écriture          : authenticated, via RLS
                                      └── 2 fonctions SECURITY DEFINER pour anon
```

## Règles de dépendance

Les flèches ne vont que dans un sens :

- `app/` connaît tout le reste ; rien ne connaît `app/`.
- `domaine/` ne dépend de rien : fonctions pures, testables isolément.
- `ui/` ne connaît que `domaine/` (pour les couleurs de la roue) et le DOM.
- `data/` est le **seul** dossier qui importe le client Supabase. Changer de
  fournisseur de base de données ne toucherait que ce dossier.
- `integrations/mailchimp.js` est le **seul** endroit qui connaît l’existence de
  Mailchimp, de la forme de son URL et de ses paramètres.

## Décisions et motifs

### Pourquoi Supabase

Critères retenus et comparaison :

| Critère | Supabase | Firebase | Cloudflare D1 + Workers |
|---|---|---|---|
| Hébergement 100 % statique | ✅ appel direct depuis le navigateur | ✅ | ❌ exige un second déploiement |
| Sécurité déclarative | ✅ RLS en SQL standard | ⚠️ langage de règles propriétaire | ⚠️ à écrire à la main |
| Authentification incluse | ✅ | ✅ | ❌ |
| Écriture atomique concurrente | ✅ SQL `UPDATE … WHERE` | ⚠️ transactions plus verbeuses | ✅ |
| Administration des données | ✅ éditeur SQL et tableur | ⚠️ console orientée document | ⚠️ ligne de commande |
| Coût pour cet usage | gratuit, ou ~25 $US/mois sans mise en pause | gratuit généreux | gratuit |

Supabase l’emporte sur la combinaison « compatible GitHub Pages + sécurité
déclarative en SQL + authentification incluse », qui correspond exactement aux
besoins du projet. Le point faible connu est la mise en pause des projets
gratuits après sept jours d’inactivité : voir [`limites.md`](limites.md).

### Pourquoi pas de bundler

La version 1.0 n’avait aucune dépendance et c’était une qualité : rien à
installer, rien à reconstruire, rien à maintenir. Les modules ES natifs
permettent de séparer les responsabilités sans rien perdre de cela. GitHub Pages
sert les fichiers tels quels ; le navigateur résout les imports.

La seule bibliothèque externe est `@supabase/supabase-js`, chargée depuis
jsDelivr à version épinglée (`2.119.2`). Elle est justifiée par la gestion des
jetons d’authentification (rafraîchissement, expiration), qu’il serait
imprudent de réécrire.

### Pourquoi deux pages HTML plutôt qu’un routeur

GitHub Pages ne sait pas réécrire les URL : une application à page unique
renvoie une erreur 404 lorsqu’on ouvre `/admin` directement ou qu’on rafraîchit.
Deux fichiers réels — `index.html` et `admin/index.html` — résolvent le problème
sans artifice, et garantissent au passage qu’aucun code d’administration n’est
même téléchargé par un visiteur.

### Pourquoi les options de question en `jsonb`

Une option n’existe pas hors de sa question, est toujours lue et réécrite en
bloc par l’administration, et son rang est porté par la position dans le
tableau. Une table séparée n’apporterait qu’une jointure et une écriture non
atomique. Les contraintes importantes (au moins deux options, exactement une
bonne réponse, aucun texte vide) sont vérifiées par des `CHECK` sur le `jsonb`.

### Gestion des erreurs

Toutes les requêtes passent par `executer()` dans `src/data/client.js`, qui
transforme l’erreur technique en message français utilisable tel quel dans
l’interface, via une classe `ErreurDonnees`. Deux comportements distincts :

- **Lecture de la configuration** : un échec bloque le quiz et affiche l’écran
  « Quiz momentanément indisponible » avec un bouton « Réessayer ».
- **Compteur de redirections** : un échec est journalisé en console et ignoré.
  La statistique ne doit jamais priver un participant du formulaire Mailchimp.

### Concurrence sur le stock

`consommer_lot(uuid)` effectue un `UPDATE … WHERE quantite_restante > 0` et
retourne la ligne modifiée. PostgreSQL sérialise les écritures sur une même
ligne : deux bornes qui tirent le dernier exemplaire au même instant ne peuvent
pas le gagner toutes les deux. La seconde reçoit zéro ligne, et le client relance
alors un tirage sur les lots restants au lieu d’annoncer un lot inexistant.

La règle « au moins un lot illimité » (imposée par un déclencheur en base et par
la validation côté interface) garantit que ce nouveau tirage aboutit toujours.
