-- =============================================================================
-- CRAAQ — Quiz et roue de la fortune — Version 2.0
-- Migration 0005 : rend compatibles avec « safeupdate » les deux fonctions qui
--                  vident une table avant de la réalimenter.
--
-- LE PROBLÈME
-- Supabase précharge la bibliothèque « safeupdate » pour le rôle
-- « authenticator », celui qu'emprunte PostgREST. Elle refuse tout DELETE ou
-- UPDATE dépourvu de clause WHERE, afin d'éviter l'effacement accidentel d'une
-- table entière depuis l'API. Le refus remonte sous la forme :
--
--     21000 — DELETE requires a WHERE clause
--
-- Le garde-fou s'applique à TOUTE requête passant par l'API, y compris à
-- l'intérieur d'une fonction. Constaté sur le projet réel le 6 décembre 2026,
-- en enregistrant une modification du quiz depuis l'administration.
--
-- CE QUI NE MARCHE PAS
--   • Passer la fonction en « security definer » : testé, refus identique.
--     Le garde-fou tient à la session, pas au rôle effectif.
--   • « set local safeupdate.enabled = false » : testé, « permission denied to
--     set parameter ». Le réglage n'est pas accessible aux rôles de l'API.
--
-- CE QUI MARCHE
-- Ajouter une clause WHERE. « where true » suffit : le garde-fou examine
-- l'arbre d'analyse, où la clause subsiste même si le planificateur la réduit
-- ensuite. Testé sur ce projet (PostgreSQL 17.12) avant d'écrire ce correctif.
-- On garde « where true » plutôt qu'un prédicat portant sur une colonne, pour
-- que l'intention reste « vider la table » sans rien supposer des valeurs.
--
-- Rejouable sans effet de bord.
-- =============================================================================

create or replace function public.remplacer_questions(p_questions jsonb)
returns setof public.questions
language plpgsql
security invoker
set search_path = public
as $$
begin
  if jsonb_typeof(p_questions) <> 'array' or jsonb_array_length(p_questions) = 0 then
    raise exception 'Le quiz doit comporter au moins une question.'
      using errcode = 'check_violation';
  end if;

  -- « where true » : voir l'en-tête de cette migration.
  delete from public.questions where true;

  return query
  insert into public.questions (id, ordre, enonce, options, maj_le)
  select
    coalesce(nullif(element->>'id', '')::uuid, gen_random_uuid()),
    rang::smallint,
    element->>'enonce',
    element->'options',
    now()
  from jsonb_array_elements(p_questions) with ordinality as t(element, rang)
  returning *;
end;
$$;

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

  -- « where true » : voir l'en-tête de cette migration.
  delete from public.lots where true;

  return query
  insert into public.lots (id, ordre, libelle, illimite, quantite_initiale, quantite_restante)
  select
    coalesce(nullif(element->>'id', '')::uuid, gen_random_uuid()),
    rang::smallint,
    element->>'libelle',
    coalesce((element->>'illimite')::boolean, false),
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
revoke all on function public.remplacer_questions(jsonb) from public, anon;
revoke all on function public.remplacer_lots(jsonb)      from public, anon;
grant execute on function public.remplacer_questions(jsonb) to authenticated;
grant execute on function public.remplacer_lots(jsonb)      to authenticated;
