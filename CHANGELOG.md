# Journal des modifications

Format inspiré de [Keep a Changelog](https://keepachangelog.com/fr/1.1.0/).
Versionnement sémantique : `MAJEUR.MINEUR.CORRECTIF`.

---

## 2.0.0 — en développement (branche `developpement`)

Évolution majeure. La version 1.0.0 reste en production sur `main` et n’est pas modifiée.

### Ajouté
- **Case « Tour supplémentaire (« rejouer ») »** sur chaque choix de la roue
  (colonne `lots.rejouer`, migration 0006). Tomber sur un choix coché relance un
  tour sans rien attribuer, et **retire un exemplaire du stock** dès l’arrêt de
  la roue : « Restant actuellement : 2 » devient 1. Le choix quitte la roue une
  fois épuisé. Coché avec **Lot illimité**, il n’est jamais décompté et peut
  ressortir indéfiniment. Cocher la case **impose le libellé « Rejouez! »** et
  grise le champ ; décocher restitue le texte précédent.
- **Rubrique « Thème » dans l'administration** (colonne `app_config.theme`,
  migration 0007). Deux thèmes au choix, appliqués au quiz, à la roue et à
  l'administration, pour tous les appareils : **Clair**, l'identité du site
  craaq.qc.ca, et **Sombre**, la palette d'origine de l'application. Cliquer
  une carte applique le thème aussitôt, à titre d'aperçu ; « Revenir au thème
  enregistré » annule. Le thème fait partie de l'export et de l'import JSON.
  Techniquement : `src/ui/theme.css` ne porte plus aucune couleur en dur dans
  ses règles, seulement des jetons que `[data-theme="sombre"]` redéfinit ; les
  noms de thème sont une règle de domaine (`src/domaine/theme.js`), les
  couleurs une affaire d'interface (`src/ui/theme.js`), y compris la palette
  de la roue, qui est peinte sur un canvas hors de portée du CSS.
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
- **Refonte visuelle alignée sur `craaq.qc.ca`** : fond blanc à la place du
  dégradé vert sombre, en-tête claire avec le logo à gauche, pied de page noir
  à liens verts, surfaces blanches cernées d'un filet de 1 px sans ombre
  portée, boutons en pilule, panneaux vert pâle sur l'accueil, le résultat et
  le lot gagné, polices Inter et Inter Tight. Palette et typographie relevées
  sur le site officiel (PRD §7.6). Le texte des boutons verts reste en encre
  `#212529`, comme sur le site : c'est le seul choix qui tient le niveau AA.
- **Roue** : secteurs repeints dans la nouvelle palette — vert CRAAQ et neutres
  sombres en alternance —, halo vert pâle à la place de l'ombre portée,
  aiguille en encre.
- **Boutons destructifs** de l'administration : contour rouge plutôt qu'aplat,
  rempli au survol. Alignés les uns sous les autres dans l'éditeur, les aplats
  écrasaient le contenu.
- **Logos** : extraits du HTML (base64) vers `assets/`, mis en cache par le
  navigateur. L'en-tête porte le carré couleur en thème clair et l'horizontal
  blanc en thème sombre — chacun est invisible sur le fond de l'autre. Le carré
  couleur sert aussi de favicon.
- **Compteur de bonnes réponses** : mis à jour dès la réponse, et non à la question suivante.
- **Libellés de la roue** : ceux de la moitié gauche s’affichaient à l’envers ;
  ils pivotent désormais d’un demi-tour pour rester lisibles sur tout le pourtour.
- **Modale de résultat de la roue** : l’émoji (🎉 / 🔄) est retiré. La modale
  s’ouvre sur l’étiquette, puis le lot.

### Corrigé
- **Bouton de la modale désactivé à tort** : après une attribution de lot qui
  n’aboutissait pas (lot épuisé ailleurs, réseau indisponible), le bouton restait
  désactivé. Le tour suivant le reprenait tel quel — « Tourner à nouveau » et
  « Continuer » apparaissaient alors grisés et ne répondaient plus, même avec du
  stock en base. Le bouton est désormais réactivé à chaque ouverture de la modale.
- **Faux avertissement « Le nouvel onglet a été bloqué »** : l’ouverture du
  formulaire Mailchimp utilisait `window.open(url, '_blank', 'noopener,noreferrer')`.
  La spécification HTML impose à `window.open` de renvoyer `null` dès que
  `noopener` est demandé — l’application croyait donc à un blocage à chaque
  participant, même quand l’onglet s’ouvrait. L’ouverture se fait désormais sans
  option et le lien avec la page d’origine est coupé juste après
  (`fenetre.opener = null`) : même protection, et l’avertissement n’apparaît
  plus que lors d’un blocage réel.

### Supprimé
- **Détection du tour supplémentaire par le libellé.** Tout lot contenant
  « rejou » relançait un tour, sans décompte et sans que l’administration le
  montre : renommer « Rejouez! » changeait silencieusement son comportement, et
  un « Rejouez! » limité à 2 exemplaires pouvait sortir indéfiniment. La case à
  cocher remplace cette règle. La migration 0006 coche les lots existants dont
  le libellé contient « rejou », pour que rien ne change sans intervention.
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
