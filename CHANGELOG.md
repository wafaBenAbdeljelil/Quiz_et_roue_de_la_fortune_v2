# Journal des modifications

Format inspiré de [Keep a Changelog](https://keepachangelog.com/fr/1.1.0/).
Versionnement sémantique : `MAJEUR.MINEUR.CORRECTIF`.

---

## 2.0.0 — en développement (branche `developpement`)

Évolution majeure. La version 1.0.0 reste en production sur `main` et n’est pas modifiée.

### Ajouté
- **Base de données distante (Supabase / PostgreSQL)** : la configuration, les
  questions, les lots, la version et les statistiques y sont centralisés.
  Une modification faite dans l’administration est visible sur tous les appareils.
- **Page d’administration dédiée** à `/admin/`, accessible directement et après
  rafraîchissement, sans aucun lien depuis l’interface cliente.
- **Authentification Supabase Auth** (courriel + mot de passe) pour l’administration,
  avec politiques Row Level Security : lecture publique, écriture authentifiée.
- **Compteur « Nombre de redirections vers Mailchimp »**, incrémenté par une
  fonction PostgreSQL atomique et affiché dans l’administration.
- **Stock des lots global**, décompté en base par la fonction `consommer_lot`.
  Un lot limité à 2 exemplaires ne peut plus être gagné qu’au total 2 fois,
  tous appareils confondus.
- **Champ de version** (`app_config.version`, valeur initiale `2.0.0`) affiché
  discrètement en pied de page de l’interface cliente.
- **Lien cliquable vers `craaq.qc.ca`** dans le pied de page, ouvert dans un
  nouvel onglet, sans interrompre la participation.
- **Écrans d’état** : chargement, indisponibilité de la base avec bouton
  « Réessayer », messages d’erreur explicites.
- **Aperçu local sans base de données** (`/apercu/`) pour parcourir l’application
  hors ligne pendant le développement.
- **Sauvegarde de la configuration** : export et import JSON depuis l’administration.


### Modifié
- **Architecture** : le fichier unique de 2 678 lignes est éclaté en modules ES
  séparés par responsabilité (`config`, `data`, `domaine`, `integrations`, `ui`, `app`).
  Toujours aucun bundler, aucune dépendance npm.
- **Parcours visiteur** : le formulaire interne est remplacé par un écran de
  redirection. Le participant voit son lot, puis clique pour rejoindre Mailchimp.
- **Interface** : refonte responsive complète. Coque pleine hauteur (`dvh`),
  typographie et espacements fluides (`clamp`), roue dimensionnée sur la plus
  petite des contraintes de largeur et de hauteur. Aucun défilement horizontal ;
  aucun défilement vertical sur les écrans courants.
- **Logos** : extraits du HTML (base64) vers `assets/`, mis en cache par le navigateur.
- **Compteur de bonnes réponses** : mis à jour dès la réponse, et non à la question suivante.
- **Libellés de la roue** : ceux de la moitié gauche s’affichaient à l’envers ;
  ils pivotent désormais d’un demi-tour pour rester lisibles sur tout le pourtour.

### Supprimé
- **Formulaire interne de collecte des coordonnées**, sous ses deux variantes
  (quiz réussi / quiz échoué), ainsi que son moteur de champs dynamiques.
- **Section « Prospects » de l’administration** : listes, compteurs, export CSV,
  recherche par courriel, contrôle d’unicité, purge des réponses par champ.
- **Toute persistance de données personnelles.** L’application ne lit, n’écrit et
  ne journalise plus aucune coordonnée de participant.
- **`localStorage`** pour la configuration et les prospects. Seule subsiste la
  session d’administration, gérée par Supabase Auth.
- **Mots de passe en clair dans le code source** (`craaq2026`,
  `suppressiondefinitive`) et l’empreinte SHA-256 maison qui les accompagnait.
- **Bouton « Admin »** du pied de page de l’interface cliente.
- **Écran de confirmation** après le formulaire, devenu sans objet.

### Sécurité
- Aucun secret dans le frontend : seule la clé publique y figure, protégée par RLS.
- Les deux seules écritures permises à un visiteur anonyme passent par des
  fonctions `SECURITY DEFINER` à portée strictement limitée.
- **Droits minimaux pour le rôle anonyme** (migration `0003`). PostgreSQL accorde
  `EXECUTE` à `PUBLIC` sur toute fonction créée, et Supabase accorde d’office à
  `anon` l’exécution des nouvelles fonctions et tous les droits sur les nouvelles
  tables : les `GRANT` ciblés de la migration `0001` ne suffisaient donc pas.
  Constaté en vérifiant le projet réel — avant correctif, un appel anonyme à
  `reinitialiser_quantites()` répondait `HTTP 204` ; après, `HTTP 401`. Aucune
  donnée n’était exposée pour autant : RLS bloquait déjà les écritures.
- **`search_path` épinglé** sur les cinq fonctions qui en manquaient (migration
  `0004`), ce qui lève l’avertissement « Function Search Path Mutable ».
- **Compatibilité avec le garde-fou `safeupdate`** (migration `0005`). Supabase
  précharge cette bibliothèque pour le rôle qu’emprunte PostgREST ; elle refuse
  tout `DELETE` sans clause `WHERE`, y compris à l’intérieur d’une fonction.
  `remplacer_questions` et `remplacer_lots` vidaient leur table sans clause, ce
  qui faisait échouer tout enregistrement depuis l’administration avec
  « DELETE requires a WHERE clause ». Ni `security definer` ni
  `set local safeupdate.enabled = false` ne contournent ce garde-fou — les deux
  ont été testés ; la clause `where true` suffit.
- Les contraintes métier (une seule bonne réponse, au moins un lot illimité,
  quantités cohérentes, seuil entre 0 et 100) sont vérifiées à la fois dans
  l’interface et dans PostgreSQL.

### Limites connues
Voir [`docs/limites.md`](docs/limites.md) : dépendance au réseau, mise en pause
des projets Supabase gratuits, préremplissage du lot possible uniquement sur le
formulaire Mailchimp en mode `legacy_form=1`.

---

## 1.0.0 — 2026-08-11

Première version : fichier HTML autonome, configuration et prospects en
`localStorage`, administration intégrée au parcours, export CSV des prospects.
