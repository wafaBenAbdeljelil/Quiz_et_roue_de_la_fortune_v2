# Limites techniques connues — version 2.0

## 1. L’application exige une connexion réseau

Aucune donnée n’est conservée dans le navigateur : la configuration, les
questions et les lots sont lus à chaque chargement. En cas de coupure réseau,
l’application affiche « Quiz momentanément indisponible » avec un bouton
« Réessayer », et ne peut pas fonctionner.

C’est un changement de comportement par rapport à la version 1.0, qui tournait
entièrement hors ligne. Ce choix a été retenu explicitement, pour garantir
qu’aucune configuration périmée ne subsiste sur une borne.

**Sur un site d’événement au réseau incertain, prévoir un partage de connexion
mobile.** Si cette contrainte devient gênante, un cache de lecture est possible
sans remettre en cause le reste de l’architecture : seul
`src/data/configuration.js` serait concerné.

## 2. Mise en pause des projets Supabase gratuits

Un projet du forfait gratuit est mis en pause après **sept jours sans aucune
requête**. Il faut alors le relancer à la main depuis le tableau de bord, ce qui
prend quelques minutes — temps pendant lequel le quiz est indisponible.

Trois façons de s’en prémunir :

- ouvrir l’application une fois par semaine, ce qui suffit à maintenir l’activité ;
- vérifier systématiquement le quiz la veille d’un événement ;
- passer au forfait Pro (~25 $US par mois), qui supprime la mise en pause.

## 3. Préremplissage du lot gagné

Le lot ne peut être transmis à Mailchimp que par le formulaire hébergé en mode
`legacy_form=1`. La page d’atterrissage `mailchi.mp` et le formulaire moderne
ignorent les paramètres d’URL. Détails et marche à suivre :
[`integration-mailchimp.md`](integration-mailchimp.md).

Tant qu’aucun champ de fusion dédié n’existe dans l’audience, transmettre le lot
implique d’écraser le champ « Nom » du participant.

## 4. La statistique compte des clics, pas des inscriptions

« Nombre de redirections vers Mailchimp » mesure les clics sur le bouton. Elle
ne distingue pas les participants uniques, ne sait pas si l’inscription a été
soumise, et peut compter plusieurs fois la même personne si elle revient sur
l’écran de redirection. Un suivi des participants uniques exigerait des règles
de comptabilisation à définir, et probablement un identifiant de session — ce
qui ouvrirait une question de vie privée aujourd’hui évitée.

## 5. Tous les comptes d’administration ont les mêmes droits

Les politiques RLS accordent l’écriture au rôle `authenticated` dans son
ensemble. Il n’y a pas de rôle « lecture seule » ni de journal des
modifications. Ajouter des rôles distincts demanderait une table de profils et
des politiques plus fines.

## 6. Deux fonctions sont appelables sans être connecté

Le linter de sécurité Supabase signale `consommer_lot` et
`incrementer_redirection` comme exécutables par le rôle `anon`. **C’est
volontaire** : ce sont les deux seules écritures dont un visiteur a besoin, et
les seules qu’il peut déclencher. Elles sont en `security definer` précisément
pour qu’il n’ait aucun droit d’écriture sur les tables elles-mêmes.

Leur surface est bornée par construction : `consommer_lot` décrémente d’une
unité un lot encore disponible et ne peut rien faire d’autre ;
`incrementer_redirection` ajoute 1 à un compteur. Ni l’une ni l’autre n’accepte
de valeur arbitraire. Un visiteur peut donc gonfler le compteur de redirections
ou épuiser un stock en appelant la fonction en boucle — un abus sans gravité,
que seule une limitation de débit ou un jeton de session préviendrait.

## 7. `DELETE` sans `WHERE` impossible depuis l’API

Supabase précharge la bibliothèque `safeupdate` pour le rôle `authenticator`,
celui qu’emprunte PostgREST. Toute requête passant par l’API — **y compris à
l’intérieur d’une fonction, et quelle que soit sa clause `security`** — se voit
refuser un `DELETE` ou un `UPDATE` dépourvu de clause `WHERE`, avec l’erreur
`21000 — DELETE requires a WHERE clause`.

Le réglage `safeupdate.enabled` n’est pas modifiable par les rôles de l’API.
Toute nouvelle fonction qui vide une table doit donc écrire `where true`, comme
le font `remplacer_questions` et `remplacer_lots` depuis la migration 0005.

## 8. Dépendance à un CDN

`@supabase/supabase-js` est chargé depuis jsDelivr. Une indisponibilité du CDN
rendrait l’application inopérante. Le risque est faible et le gain — aucun
build, aucune dépendance installée — a été jugé supérieur. Pour l’éliminer, il
suffirait de déposer le fichier dans `assets/` et d’ajuster l’import de
`src/data/client.js`.
