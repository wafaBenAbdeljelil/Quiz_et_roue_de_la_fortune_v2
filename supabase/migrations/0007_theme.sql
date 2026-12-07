-- =============================================================================
-- CRAAQ — Quiz et roue de la fortune — Version 2.0
-- Migration 0007 : thème de l'interface, choisi depuis l'administration.
--
-- Deux valeurs seulement, décrites côté code dans src/ui/theme.js :
--   'clair'  — identité du site craaq.qc.ca (valeur par défaut) ;
--   'sombre' — palette d'origine de l'application.
--
-- Le thème vit dans app_config parce qu'il vaut pour tous les appareils : une
-- borne, un téléphone et la page d'administration affichent le même. La
-- contrainte interdit toute autre valeur ; le code s'en remet de toute façon
-- au thème par défaut s'il lit quelque chose d'inattendu.
--
-- Rejouable sans effet de bord.
-- =============================================================================

begin;

alter table public.app_config
  add column if not exists theme text not null default 'clair';

-- On recrée la contrainte plutôt que de la supposer absente : la migration
-- reste rejouable, et une valeur de thème ajoutée plus tard se fera ici.
alter table public.app_config
  drop constraint if exists app_config_theme_connu;

alter table public.app_config
  add constraint app_config_theme_connu check (theme in ('clair', 'sombre'));

comment on column public.app_config.theme is
  'Thème de l''interface : « clair » (identité craaq.qc.ca) ou « sombre » (palette d''origine).';

commit;
