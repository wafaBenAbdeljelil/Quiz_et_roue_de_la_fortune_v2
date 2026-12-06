# Déploiement

## Contrainte principale

**GitHub Pages ne sert qu’un seul site par dépôt.** Le dépôt
`wafaBenAbdeljelil/Quiz_et_roue_de_la_fortune` publie déjà la version 1.0 en
production depuis `main`. Y publier la version 2.0, depuis quelque branche que
ce soit, remplacerait le site en ligne.

La version 2.0 vit donc dans **un dépôt distinct**, créé le 6 décembre 2026 :

| | |
|---|---|
| Dépôt | `wafaBenAbdeljelil/Quiz_et_roue_de_la_fortune_v2`, public |
| Branche publiée | `developpement`, qui en est la branche par défaut |
| Interface cliente | `https://wafabenabdeljelil.github.io/Quiz_et_roue_de_la_fortune_v2/` |
| Administration | `https://wafabenabdeljelil.github.io/Quiz_et_roue_de_la_fortune_v2/admin/` |

Le dépôt de production garde son site intact : les deux versions sont en ligne
côte à côte, à deux adresses différentes.

## Publier une mise à jour

```bash
git push v2 developpement
gh workflow run pages-v2.yml --repo wafaBenAbdeljelil/Quiz_et_roue_de_la_fortune_v2 --ref developpement
```

Le déclenchement reste **manuel**, et le garde-fou du workflow reste en place :
il ne vise nommément que le dépôt de production, donc il laisse passer ici.

Les variables `SUPABASE_URL` et `SUPABASE_ANON_KEY` ne sont pas renseignées dans
le dépôt v2 : les valeurs de [`../src/config/supabase.js`](../src/config/supabase.js)
s’appliquent, et le workflow se contente d’un avertissement. Les renseigner
(**Settings → Secrets and variables → Actions → Variables**) ne devient utile que
pour viser un autre projet Supabase sans toucher au code.

## Mise en place, pour mémoire

Ce qui a été fait une fois, et n’est à refaire que pour un nouveau dépôt :

```bash
gh repo create Quiz_et_roue_de_la_fortune_v2 --public
git remote add v2 https://github.com/wafaBenAbdeljelil/Quiz_et_roue_de_la_fortune_v2.git
git push v2 developpement
gh api -X PATCH repos/wafaBenAbdeljelil/Quiz_et_roue_de_la_fortune_v2 \
  -f default_branch=developpement
gh api -X POST repos/wafaBenAbdeljelil/Quiz_et_roue_de_la_fortune_v2/pages \
  -f build_type=workflow
```

Attention à l’ordre : GitHub n’enregistre les workflows qu’au premier `push`
**sur la branche par défaut**. Si la branche par défaut est changée après le
push initial, aucun workflow n’apparaît dans Actions tant qu’un nouveau commit
n’a pas été poussé sur elle, et `workflow run` répond « not found ».

## Ce que le workflow publie

```
_site/
  index.html
  admin/index.html
  assets/
  src/
  .nojekyll
```

`outils/` — serveur de développement et doublures d’aperçu — est explicitement
exclu. Le fichier `.nojekyll` empêche Jekyll de filtrer les dossiers.

## Pourquoi `/admin/` fonctionne au rafraîchissement

Il ne s’agit pas d’une route d’application à page unique mais d’un fichier réel,
`admin/index.html`. GitHub Pages le sert directement pour l’URL `/Quiz_et_roue_de_la_fortune_v2/admin/`,
y compris après un rafraîchissement ou en ouvrant le lien de zéro. Aucune
réécriture d’URL n’est nécessaire — ce qui tombe bien, Pages n’en offre aucune.

## Ne jamais faire

- Fusionner `developpement` dans `main` de ce dépôt-ci.
- Activer un déclencheur automatique sur ce dépôt-ci.
- Modifier [`../.github/workflows/pages.yml`](../.github/workflows/pages.yml),
  qui publie la production.
