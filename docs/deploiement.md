# Déploiement

## Contrainte principale

**GitHub Pages ne sert qu’un seul site par dépôt.** Le dépôt
`wafaBenAbdeljelil/Quiz_et_roue_de_la_fortune` publie déjà la version 1.0 en
production depuis `main`. Y publier la version 2.0, depuis quelque branche que
ce soit, remplacerait le site en ligne.

La version 2.0 doit donc vivre dans **un dépôt distinct**. L’adresse visée,
`https://wba-quiz.github.io/craaq`, correspond à un dépôt `craaq` appartenant à
un compte ou une organisation GitHub nommée `wba-quiz` — qui n’existait pas au
moment de la rédaction (`GET /users/wba-quiz` → 404).

## Mise en place, une seule fois

1. **Créer le compte ou l’organisation GitHub `wba-quiz`.** Cette étape ne peut
   pas être automatisée : elle demande une adresse courriel et une vérification.
2. Y créer un dépôt **public** nommé `craaq`.
3. Depuis cette copie de travail :

```bash
git remote add v2 https://github.com/wba-quiz/craaq.git
git push v2 developpement:main
```

4. Dans le nouveau dépôt : **Settings → Pages → Source : GitHub Actions**.
5. **Settings → Secrets and variables → Actions → Variables** :
   - `SUPABASE_URL` = `https://<projet>.supabase.co`
   - `SUPABASE_ANON_KEY` = la clé `anon`
6. Dans [`../.github/workflows/pages-v2.yml`](../.github/workflows/pages-v2.yml),
   retirer l’étape « Vérifier que ce n’est pas le dépôt de production », devenue
   inutile, et remplacer le déclencheur par un déclenchement automatique :

```yaml
on:
  push:
    branches: [main]
  workflow_dispatch:
```

7. Lancer le workflow. Le site est en ligne au bout d’une à deux minutes :
   - interface cliente : `https://wba-quiz.github.io/craaq/`
   - administration : `https://wba-quiz.github.io/craaq/admin/`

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
`admin/index.html`. GitHub Pages le sert directement pour l’URL `/craaq/admin/`,
y compris après un rafraîchissement ou en ouvrant le lien de zéro. Aucune
réécriture d’URL n’est nécessaire — ce qui tombe bien, Pages n’en offre aucune.

## Si le dépôt dédié n’est pas créé

Repli possible sans créer de compte : un dépôt `craaq` sous le compte existant,
publié à `https://wafabenabdeljelil.github.io/craaq/`. La production reste
intacte, seule l’adresse diffère de celle prévue.

## Ne jamais faire

- Fusionner `developpement` dans `main` de ce dépôt-ci.
- Activer un déclencheur automatique sur ce dépôt-ci.
- Modifier [`../.github/workflows/pages.yml`](../.github/workflows/pages.yml),
  qui publie la production.
