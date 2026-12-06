# Guide d’utilisation — Quiz et roue de la fortune (version 2.0)

Guide destiné à l’équipe du CRAAQ. Aucune compétence technique n’est requise.

> **Ce qui change par rapport à la version précédente**
> - La configuration est désormais **partagée entre tous les appareils** : vous la
>   modifiez une fois, toutes les bornes en profitent.
> - Les quantités de lots sont **comptées globalement**, et non plus par tablette.
> - L’application **ne collecte plus les coordonnées** des participants :
>   ils s’inscrivent directement dans Mailchimp. Il n’y a plus de liste de
>   prospects ni d’export CSV à récupérer.
> - **Une connexion Internet est nécessaire** pendant tout l’événement.

## 1. Les deux adresses

| | Adresse |
|---|---|
| Le quiz, pour les participants | la page principale de l’application |
| L’administration, pour l’équipe | la même adresse suivie de **`/admin/`** |

Aucun bouton ne mène de l’une à l’autre : notez l’adresse de l’administration,
ou mettez-la en favori. Pour une borne, appuyez sur **F11** (Windows) ou
**Ctrl + Cmd + F** (Mac) pour passer le quiz en plein écran.

## 2. Se connecter à l’administration

Ouvrez l’adresse `/admin/` et entrez votre **adresse courriel** et votre **mot de
passe**. Ces comptes sont créés par la personne responsable technique ; si vous
n’en avez pas, demandez-le-lui — il n’y a pas de création de compte en ligne.

La section **Mot de passe** vous permet de changer le vôtre.

## 3. Avant l’événement : la configuration

| Section | Ce que vous pouvez faire |
|---|---|
| Statistiques | Voir le nombre de redirections vers Mailchimp |
| Accueil et seuil | Modifier le titre, le texte, le pourcentage requis, le numéro de version |
| Questions | Ajouter, modifier, réordonner ou supprimer des questions |
| Roue de la fortune | Définir les lots, leur quantité, remettre les compteurs à zéro |
| Mailchimp | Choisir le formulaire d’inscription et la transmission du lot |
| Mot de passe | Changer le mot de passe de votre compte |
| Sauvegarde | Exporter ou importer l’ensemble de la configuration |

### Le jeton `{seuil}`

Dans le texte d’accueil, écrivez **`{seuil}`** à l’endroit où le pourcentage doit
apparaître. Il se met à jour tout seul quand vous changez le seuil : vous n’avez
jamais à retoucher le texte pour corriger un pourcentage.

### Les questions

Pour chaque question : saisissez l’énoncé, puis les options. **Cochez « Bonne »
en face de la bonne réponse.** Chaque option a son propre texte d’explication,
affiché au participant après son choix : profitez-en pour expliquer aussi
pourquoi une réponse est fausse.

N’oubliez pas **Enregistrer les questions** : tant que vous n’avez pas cliqué,
rien n’est envoyé.

### La roue

Pour chaque lot, indiquez une **quantité totale** ou cochez **Lot illimité**.

> **Règle importante :** au moins un lot doit rester **illimité**. Sans cela,
> l’enregistrement est refusé, car la roue pourrait se retrouver sans aucun lot.

Un lot épuisé disparaît automatiquement de la roue. **Les quantités sont
maintenant partagées entre tous les appareils** : « 2 exemplaires » veut dire
2 au total, et non 2 par tablette.

Le bouton **Réinitialiser les quantités** remet tous les compteurs à leur valeur
de départ — à faire avant chaque nouvel événement.

### Un choix « Tour supplémentaire »

Cochez **Tour supplémentaire (« rejouer »)** sur un choix pour qu’il relance la
roue au lieu d’attribuer un prix. Pratique pour aérer la roue sans distribuer
davantage.

Le libellé devient alors **« Rejouez! »** et le champ se grise : un secteur qui
fait rejouer l’annonce toujours avec les mêmes mots. Décochez la case pour
retrouver le texte que vous aviez saisi avant.

L’inverse n’est pas vrai : un choix **nommé** « Rejouez! » mais non coché est un
lot comme un autre, à remettre au participant.

Ce choix se décompte comme un lot. Avec une quantité totale de 2, deux
participants au plus pourront rejouer, puis le secteur disparaît de la roue. La
mention **Restant actuellement** suit ce décompte, qui a lieu dès que la roue
s’arrête sur le secteur.

Si vous cochez aussi **Lot illimité**, le tour supplémentaire n’est jamais
décompté et peut ressortir autant de fois que le hasard le veut.

## 4. Pendant l’événement

Le participant répond au quiz, découvre son résultat, tourne la roue s’il
atteint le seuil, voit son lot, puis clique sur **Recevoir mon prix**. Le
formulaire Mailchimp s’ouvre dans un nouvel onglet ; il y saisit lui-même ses
coordonnées.

L’appareil peut rester ouvert : le bouton **Terminer** ramène à l’accueil et
rafraîchit les quantités de lots pour le participant suivant.

## 5. Après l’événement

1. Les inscriptions sont **dans Mailchimp**, dans l’audience du CRAAQ. C’est la
   seule source : l’application n’en conserve aucune copie.
2. La section **Statistiques** vous indique combien de personnes ont cliqué sur
   le bouton de redirection. Ce chiffre n’est **pas** le nombre d’inscriptions :
   certaines personnes cliquent sans aller au bout.
3. Si le lot gagné doit figurer dans Mailchimp, vérifiez avec la personne
   responsable technique que la section **Mailchimp** est bien configurée pour
   cela (voir `docs/integration-mailchimp.md`).

## 6. Points de vigilance

- **Connexion Internet obligatoire.** Sans réseau, le quiz affiche un message
  d’indisponibilité. Sur un site incertain, prévoyez un partage de connexion
  mobile.
- **Vérifiez le quiz la veille de l’événement**, en l’ouvrant une fois de bout
  en bout. Cela confirme que tout répond et réveille la base de données si elle
  s’était mise en veille.
- **Plusieurs tablettes, une seule configuration** : il n’y a plus rien à
  recopier d’un appareil à l’autre, et plus de risque de distribuer deux fois le
  même lot limité.
- **Exportez la configuration** depuis la section Sauvegarde après une grosse
  séance de modifications : c’est votre filet de sécurité.
- L’administration est protégée par un vrai compte, mais **ne laissez pas une
  session ouverte sur une tablette laissée sans surveillance** : utilisez
  « Se déconnecter ».
