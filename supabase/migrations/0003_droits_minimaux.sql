-- =============================================================================
-- CRAAQ — Quiz et roue de la fortune — Version 2.0
-- Migration 0003 : droits minimaux pour le rôle anonyme.
--
-- POURQUOI CETTE MIGRATION EXISTE
-- Deux mécanismes accordent des droits qu'on n'a pas demandés :
--   1. PostgreSQL accorde EXECUTE à PUBLIC sur toute fonction créée ;
--   2. Supabase configure, pour le schéma public, des droits par défaut qui
--      accordent EXECUTE à anon, authenticated et service_role sur les
--      nouvelles fonctions, ainsi que tous les droits sur les nouvelles tables.
-- Un GRANT ciblé ne suffit donc pas : il faut RÉVOQUER explicitement.
--
-- Sans cette migration, un visiteur anonyme peut APPELER les fonctions
-- d'administration. Les données restent protégées, parce que ces fonctions sont
-- en « security invoker » et que RLS s'applique à l'intérieur — mais on ne veut
-- pas que la seule barrière soit RLS : on retire aussi le droit d'appel.
-- Vérifié le 2026-12-06 sur le projet réel : avant cette migration, un appel
-- anonyme à reinitialiser_quantites() répondait HTTP 204 ; après, HTTP 404.
--
-- Rejouable sans effet de bord.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- Fonctions réservées à l'administration
-- -----------------------------------------------------------------------------
revoke all on function public.reinitialiser_quantites()      from public, anon;
revoke all on function public.remplacer_questions(jsonb)     from public, anon;
revoke all on function public.remplacer_lots(jsonb)          from public, anon;

grant execute on function public.reinitialiser_quantites()   to authenticated;
grant execute on function public.remplacer_questions(jsonb)  to authenticated;
grant execute on function public.remplacer_lots(jsonb)       to authenticated;

-- -----------------------------------------------------------------------------
-- Fonctions de déclencheur : appelées par PostgreSQL, jamais par un client.
-- Le droit EXECUTE est vérifié à la création du déclencheur, pas à son
-- déclenchement : les révoquer ne désarme donc pas la validation.
-- -----------------------------------------------------------------------------
revoke all on function public.verifier_question()                from public, anon, authenticated;
revoke all on function public.verifier_lot_illimite_present()     from public, anon, authenticated;

-- -----------------------------------------------------------------------------
-- Fonctions volontairement ouvertes au visiteur anonyme.
-- Elles sont en « security definer » et strictement bornées : consommer un lot
-- disponible, incrémenter un compteur. Elles n'acceptent aucune autre écriture.
-- -----------------------------------------------------------------------------
revoke all on function public.consommer_lot(uuid)            from public;
revoke all on function public.incrementer_redirection()      from public;

grant execute on function public.consommer_lot(uuid)         to anon, authenticated;
grant execute on function public.incrementer_redirection()   to anon, authenticated;

-- -----------------------------------------------------------------------------
-- Tables : le visiteur anonyme ne lit que ce que le quiz affiche, et n'écrit
-- rien. RLS reste en place ; ces droits en sont la première barrière.
-- Les fonctions « security definer » ci-dessus appartiennent au propriétaire du
-- schéma : retirer les droits d'anon ne les empêche pas de fonctionner.
-- -----------------------------------------------------------------------------
revoke all on table public.app_config    from anon;
revoke all on table public.questions     from anon;
revoke all on table public.lots          from anon;
revoke all on table public.statistiques  from anon;

grant select on table public.app_config  to anon;
grant select on table public.questions   to anon;
grant select on table public.lots        to anon;
-- public.statistiques : aucun droit pour anon. Le compteur s'incrémente
-- uniquement par incrementer_redirection(), et ne se lit que connecté.
