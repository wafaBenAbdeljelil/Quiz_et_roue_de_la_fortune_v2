-- =============================================================================
-- CRAAQ — Quiz et roue de la fortune — Version 2.0
-- Migration 0002 : données initiales, reprises à l'identique de la version 1.0.
-- Rejouable : chaque table est vidée avant d'être réalimentée.
-- =============================================================================

begin;

-- -----------------------------------------------------------------------------
-- Configuration générale
-- -----------------------------------------------------------------------------
insert into public.app_config (id, version, accueil_titre, accueil_texte, seuil_reussite,
                               mailchimp_url, mailchimp_param_lot)
values (
  'singleton',
  '2.0.0',
  $txt$Testez vos connaissances!$txt$,
  $txt$Répondez au quiz, puis tentez votre chance à la roue de la fortune. Obtenez {seuil} ou plus de bonnes réponses pour débloquer la roue!$txt$,
  50,
  $txt$https://mailchi.mp/578881cc5d7e/j37k0bm745$txt$,
  -- NULL tant que l'audience Mailchimp ne dispose pas d'un champ dédié au lot.
  -- Voir docs/integration-mailchimp.md pour la bascule.
  null
)
on conflict (id) do update set
  version             = excluded.version,
  accueil_titre       = excluded.accueil_titre,
  accueil_texte       = excluded.accueil_texte,
  seuil_reussite      = excluded.seuil_reussite,
  mailchimp_url       = excluded.mailchimp_url,
  mailchimp_param_lot = excluded.mailchimp_param_lot,
  maj_le              = now();

-- -----------------------------------------------------------------------------
-- Questions du quiz
-- -----------------------------------------------------------------------------
delete from public.questions;

insert into public.questions (ordre, enonce, options) values
(1,
 $txt$Depuis combien d'années le CRAAQ fait-il le pont entre la recherche et la pratique?$txt$,
 $json$[
   {"id":"o1","texte":"Environ 10 ans","detail":"Pas tout à fait. Le CRAAQ agit depuis plus de 25 ans.","correcte":false},
   {"id":"o2","texte":"Plus de 25 ans","detail":"Bonne réponse! Organisme à but non lucratif, le CRAAQ réunit et diffuse les savoirs du secteur depuis plus de 25 ans.","correcte":true},
   {"id":"o3","texte":"Depuis 2020","detail":"Non. Le CRAAQ existe depuis bien plus longtemps.","correcte":false}
 ]$json$::jsonb),
(2,
 $txt$Quel outil du CRAAQ aide à chiffrer un projet (budgets, coûts, rendements)?$txt$,
 $json$[
   {"id":"o1","texte":"La météo agricole","detail":"Non. Ce sont les références économiques qui servent à chiffrer un projet.","correcte":false},
   {"id":"o2","texte":"Le calendrier des foires","detail":"Non. Ce sont les références économiques qui servent à chiffrer un projet.","correcte":false},
   {"id":"o3","texte":"Les références économiques","detail":"Bonne réponse! Plus de 250 feuillets pour évaluer la rentabilité d'un projet.","correcte":true}
 ]$json$::jsonb),
(3,
 $txt$Combien d'outils numériques gratuits le CRAAQ met-il à disposition?$txt$,
 $json$[
   {"id":"o1","texte":"8 outils","detail":"Bonne réponse! Huit outils gratuits pour planifier, diagnostiquer et décider.","correcte":true},
   {"id":"o2","texte":"2 outils","detail":"Non, il y en a davantage : huit outils numériques gratuits.","correcte":false},
   {"id":"o3","texte":"Aucun","detail":"Non. Le CRAAQ offre huit outils numériques gratuits.","correcte":false}
 ]$json$::jsonb),
(4,
 $txt$Sur quelle plateforme trouve-t-on de l'information technique validée, gratuitement?$txt$,
 $json$[
   {"id":"o1","texte":"Un réseau social","detail":"Non. La plateforme de référence du milieu est Agri-Réseau.","correcte":false},
   {"id":"o2","texte":"Agri-Réseau","detail":"Bonne réponse! Agri-Réseau offre un accès gratuit à une information validée.","correcte":true},
   {"id":"o3","texte":"Nulle part","detail":"Non. Agri-Réseau donne accès gratuitement à une information validée.","correcte":false}
 ]$json$::jsonb),
(5,
 $txt$Combien d'activités le CRAAQ organise-t-il environ chaque année?$txt$,
 $json$[
   {"id":"o1","texte":"Environ 3","detail":"Non, bien davantage : plus de 20 activités par année.","correcte":false},
   {"id":"o2","texte":"Plus de 100","detail":"Non. Le CRAAQ organise plus de 20 activités par année.","correcte":false},
   {"id":"o3","texte":"Plus de 20","detail":"Bonne réponse! Colloques, webinaires et formations, en salle et en webdiffusion.","correcte":true}
 ]$json$::jsonb),
(6,
 $txt$Que peut-on faire dans la boutique du CRAAQ?$txt$,
 $json$[
   {"id":"o1","texte":"Réserver un tracteur","detail":"Non. La boutique regroupe les contenus et formations du CRAAQ.","correcte":false},
   {"id":"o2","texte":"Consulter et acheter publications, formations, vidéos et balados","detail":"Bonne réponse! De nouveaux contenus s'ajoutent chaque mois.","correcte":true},
   {"id":"o3","texte":"Vendre ses récoltes","detail":"Non. La boutique regroupe les contenus et formations du CRAAQ.","correcte":false}
 ]$json$::jsonb);

-- -----------------------------------------------------------------------------
-- Lots de la roue
-- -----------------------------------------------------------------------------
delete from public.lots;

insert into public.lots (ordre, libelle, illimite, quantite_initiale, quantite_restante) values
(1, $txt$15% de rabais$txt$,   false, 2,    2),
(2, $txt$25% de rabais$txt$,   false, 2,    2),
(3, $txt$5% de rabais$txt$,    false, 1,    1),
(4, $txt$Cadeau surprise$txt$, true,  null, null),
(5, $txt$Rejouez!$txt$,        true,  null, null);

-- -----------------------------------------------------------------------------
-- Compteurs
-- -----------------------------------------------------------------------------
insert into public.statistiques (cle, valeur)
values ('redirections_mailchimp', 0)
on conflict (cle) do nothing;

commit;
