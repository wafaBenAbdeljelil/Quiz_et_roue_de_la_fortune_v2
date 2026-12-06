-- =============================================================================
-- CRAAQ — Quiz et roue de la fortune — Version 2.1
-- Migration 0006 : le « tour supplémentaire » devient une propriété du lot.
--
-- POURQUOI
-- En version 1, un lot relançait un tour si son libellé contenait « rejou ».
-- La règle était invisible dans l'administration : renommer « Rejouez! » en
-- « Tentez votre chance » transformait sans prévenir un tour supplémentaire en
-- lot à remettre. Et comme aucun décompte n'était fait, un lot « Rejouez! »
-- limité à 2 exemplaires pouvait sortir indéfiniment.
--
-- CE QUE FAIT CETTE MIGRATION
--   • Ajoute la colonne « rejouer », cochée explicitement dans l'administration.
--   • Reprend les lots existants dont le libellé contient « rejou », pour que
--     le comportement actuel de la roue soit conservé sans intervention.
--   • Enseigne la colonne à remplacer_lots(jsonb).
--
-- Le décompte, lui, n'a rien de particulier : un lot « rejouer » limité passe
-- par consommer_lot(uuid) comme n'importe quel autre lot, et disparaît de la
-- roue une fois à zéro. Aucune modification de cette fonction n'est nécessaire.
--
-- Rejouable sans effet de bord.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. La colonne, et la reprise des données existantes
--
-- Les deux vont ensemble : la reprise ne doit avoir lieu qu'à la création de la
-- colonne. Si la migration est rejouée plus tard, un administrateur ayant
-- décoché « Rejouez! » ne doit pas le voir recoché dans son dos.
-- -----------------------------------------------------------------------------
do $$
begin
  if not exists (
    select 1
      from information_schema.columns
     where table_schema = 'public'
       and table_name   = 'lots'
       and column_name  = 'rejouer'
  ) then
    alter table public.lots
      add column rejouer boolean not null default false;

    update public.lots
       set rejouer = true
     where libelle ~* 'rejou';
  end if;
end;
$$;

comment on column public.lots.rejouer is
  'Tomber sur ce choix donne un tour supplémentaire au lieu d''un lot à '
  'remettre. Le stock est décompté comme pour tout autre lot, dès l''arrêt de '
  'la roue : le choix quitte la roue une fois épuisé. Coché avec « illimite », '
  'il n''est jamais décompté et peut ressortir indéfiniment.';

-- -----------------------------------------------------------------------------
-- 2. remplacer_lots : la colonne suit l'enregistrement de la roue
--
-- Identique à la version 0005, « rejouer » en plus. Voir l'en-tête de cette
-- migration-là pour la raison du « where true ».
-- -----------------------------------------------------------------------------
create or replace function public.remplacer_lots(p_lots jsonb)
returns setof public.lots
language plpgsql
security invoker
set search_path = public
as $$
declare
  restants jsonb;
begin
  if jsonb_typeof(p_lots) <> 'array' or jsonb_array_length(p_lots) < 2 then
    raise exception 'La roue doit comporter au moins 2 choix.'
      using errcode = 'check_violation';
  end if;

  select coalesce(jsonb_object_agg(id::text, quantite_restante), '{}'::jsonb)
    into restants
    from public.lots
   where not illimite and quantite_restante is not null;

  delete from public.lots where true;

  return query
  insert into public.lots (id, ordre, libelle, illimite, rejouer, quantite_initiale, quantite_restante)
  select
    coalesce(nullif(element->>'id', '')::uuid, gen_random_uuid()),
    rang::smallint,
    element->>'libelle',
    coalesce((element->>'illimite')::boolean, false),
    coalesce((element->>'rejouer')::boolean, false),
    case when coalesce((element->>'illimite')::boolean, false) then null
         else (element->>'quantiteInitiale')::integer end,
    case when coalesce((element->>'illimite')::boolean, false) then null
         else least(
           (element->>'quantiteInitiale')::integer,
           coalesce((restants ->> (element->>'id'))::integer,
                    (element->>'quantiteInitiale')::integer)
         ) end
  from jsonb_array_elements(p_lots) with ordinality as t(element, rang)
  returning *;
end;
$$;

-- « create or replace » conserve les droits existants ; on les réaffirme pour
-- que la migration reste correcte si elle est rejouée sur un projet neuf.
revoke all on function public.remplacer_lots(jsonb) from public, anon;
grant execute on function public.remplacer_lots(jsonb) to authenticated;
