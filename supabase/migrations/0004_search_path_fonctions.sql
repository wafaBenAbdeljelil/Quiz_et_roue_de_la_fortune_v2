-- =============================================================================
-- CRAAQ — Quiz et roue de la fortune — Version 2.0
-- Migration 0004 : épingle le search_path des fonctions.
--
-- POURQUOI
-- Une fonction sans search_path explicite résout ses noms de table selon le
-- search_path de l'appelant. Épingler le chemin supprime cette dépendance et
-- lève l'avertissement « Function Search Path Mutable » du linter Supabase.
-- Les deux fonctions « security definer » le faisaient déjà dès 0001.
--
-- Rejouable sans effet de bord.
-- =============================================================================

alter function public.verifier_question()                 set search_path = public;
alter function public.verifier_lot_illimite_present()     set search_path = public;
alter function public.reinitialiser_quantites()           set search_path = public;
alter function public.remplacer_questions(jsonb)          set search_path = public;
alter function public.remplacer_lots(jsonb)               set search_path = public;
