# Intégration Mailchimp

Mailchimp est l’**unique référentiel** des participants. L’application ne
collecte, ne stocke et ne journalise aucune donnée personnelle : ni dans la base
distante, ni dans le navigateur, ni dans les journaux techniques.

Tout le code concerné tient dans un seul fichier :
[`../src/integrations/mailchimp.js`](../src/integrations/mailchimp.js).

## Le formulaire du CRAAQ

Audience : `u=e179f8bb33664166b1c9d789b`, `id=ab7d47d774`, centre de données `us20`.
Champs du formulaire : `FNAME` (Prénom), `LNAME` (Nom), `EMAIL` (Adresse courriel),
`MMERGE5` (Fonction professionnelle), `MMERGE6` (Ordre professionnel), et un
groupe d’intérêts `group[178159][…]`.

Les trois surfaces ci-dessous alimentent la **même** audience.

## Préremplissage du lot gagné — ce qui fonctionne réellement

Vérifié en inspectant le DOM des trois pages.

| Adresse | Préremplissage par paramètre d’URL |
|---|---|
| `https://mailchi.mp/578881cc5d7e/j37k0bm745` (page d’atterrissage) | ❌ Non. Les champs sont rendus côté client et ignorent `?FNAME=`, `?LNAME=`, `?MERGE1=`, `?MERGE2=` |
| `https://craaq.us20.list-manage.com/subscribe?u=…&id=ab7d47d774` (formulaire « Intuit » moderne) | ❌ Non. Champs rendus dans un Shadow DOM |
| La même adresse **+ `&legacy_form=1`** | ✅ **Oui.** `FNAME` → `MERGE1`, `LNAME` → `MERGE2`, `EMAIL` → `MERGE0`. Aucune soumission automatique. Page aux couleurs du CRAAQ |

**Conséquence : seule la variante `legacy_form=1` permet de transmettre le lot.**
Ajouter un champ de fusion dédié dans l’audience ne change rien à ce constat :
c’est le mode de rendu de la page, et non la liste des champs, qui bloque le
préremplissage sur les deux autres adresses.

## Comment configurer

Deux réglages, dans **Administration → Mailchimp**, stockés en base
(`app_config.mailchimp_url` et `app_config.mailchimp_param_lot`) : aucun
redéploiement n’est nécessaire pour les changer.

### État actuel — lot non transmis

```
Adresse   : https://mailchi.mp/578881cc5d7e/j37k0bm745
Paramètre : (vide)
```

Le participant est redirigé vers la page habituelle. Le lot gagné lui est affiché
à l’écran avant la redirection, mais n’accompagne pas son inscription.

### Solution temporaire — lot dans le champ « Nom »

```
Adresse   : https://craaq.us20.list-manage.com/subscribe?u=e179f8bb33664166b1c9d789b&id=ab7d47d774&legacy_form=1
Paramètre : LNAME
```

Fonctionne immédiatement. **Contrepartie à peser** : le champ « Nom » arrive
prérempli avec le libellé du lot, et le participant qui ne le corrige pas est
enregistré dans Mailchimp avec « Carte-cadeau » comme nom de famille. Le vrai
nom est perdu pour cet abonné.

### Cible — champ de fusion dédié

1. Dans Mailchimp : **Audience → Settings → Audience fields and |MERGE| tags →
   Add a field**, type Texte, étiquette « Lot gagné », balise `LOT`.
2. Dans l’administration de l’application : paramètre `LOT`, adresse conservée
   en mode `legacy_form=1`.
3. Vérifier avec le bouton « Tester dans un onglet ».

Le champ « Nom » retrouve alors son usage normal.

## Valeur transmise

Le libellé exact du lot, tel qu’il est configuré dans la roue : « 15% de
rabais », « Cadeau surprise »… Lorsque le participant n’a gagné aucun lot (quiz
échoué), la constante `LIBELLE_AUCUN_LOT` — « Aucun lot » — est transmise, à
condition qu’un paramètre soit configuré.

## Comptage des redirections

À chaque clic sur le bouton de redirection :

1. `window.open()` est appelé **de façon synchrone** dans le gestionnaire de clic,
   sinon le bloqueur de fenêtres du navigateur l’intercepte ;
2. `incrementer_redirection()` est appelée sans être attendue ;
3. si la fenêtre a malgré tout été bloquée, un lien cliquable est affiché.

Un échec du comptage n’empêche jamais l’accès au formulaire. Le chiffre affiché
dans l’administration compte les **clics**, et non les participants uniques ni
les inscriptions réellement soumises — seul Mailchimp connaît ces dernières.
