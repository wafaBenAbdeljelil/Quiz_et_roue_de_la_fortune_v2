-- =============================================================================
-- CRAAQ — Quiz et roue de la fortune — Version 2.0
-- Migration 0001 : schéma initial, politiques RLS et fonctions d'écriture.
--
-- À exécuter dans l'éditeur SQL du projet Supabase, une seule fois.
--
-- Principe de sécurité : la clé « anon » est publique par conception et vit dans
-- le code frontend. Toute la protection repose donc sur RLS :
--   * anonyme        -> lecture seule de la configuration, du quiz et des lots ;
--   * authentifié    -> écriture complète (interface d'administration) ;
--   * les deux seules écritures permises à un visiteur anonyme passent par des
--     fonctions SECURITY DEFINER qui ne font qu'une chose, de façon atomique.
-- Aucune donnée personnelle n'est stockée ici : Mailchimp est l'unique
-- référentiel des participants.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. Configuration générale (ligne unique)
-- -----------------------------------------------------------------------------
create table if not exists public.app_config (
  id                  text primary key default 'singleton',
  version             text        not null default '2.0.0',
  accueil_titre       text        not null,
  accueil_texte       text        not null,
  seuil_reussite      smallint    not null,
  -- Intégration Mailchimp : modifiable depuis l'administration, sans redéploiement.
  mailchimp_url       text        not null,
  -- Nom du paramètre d'URL recevant le lot gagné (ex. « LNAME » ou « LOT »).
  -- NULL  =>  le lot n'est pas transmis ; la redirection reste simple.
  mailchimp_param_lot text,
  maj_le              timestamptz not null default now(),

  constraint app_config_ligne_unique   check (id = 'singleton'),
  constraint app_config_seuil_valide   check (seuil_reussite between 0 and 100),
  constraint app_config_version_semver check (version ~ '^[0-9]+\.[0-9]+\.[0-9]+$'),
  constraint app_config_url_https      check (mailchimp_url ~ '^https://'),
  constraint app_config_param_simple   check (mailchimp_param_lot is null
                                              or mailchimp_param_lot ~ '^[A-Za-z][A-Za-z0-9_]{0,29}$')
);

comment on table  public.app_config is
  'Configuration générale de l''application. Toujours exactement une ligne.';
comment on column public.app_config.version is
  'Version sémantique MAJOR.MINOR.PATCH affichée dans l''interface cliente.';
comment on column public.app_config.mailchimp_param_lot is
  'Paramètre d''URL préremplissant le lot gagné. NULL tant que le champ dédié n''existe pas côté Mailchimp.';

-- -----------------------------------------------------------------------------
-- 2. Questions du quiz
--
-- Les options restent en jsonb : elles n'ont aucune existence hors de leur
-- question, sont toujours lues et réécrites en bloc par l'administration, et
-- leur ordre est porté par le tableau. Une table séparée n'apporterait qu'une
-- jointure et une écriture non atomique.
-- Forme attendue : [{ "id": text, "texte": text, "detail": text, "correcte": bool }, ...]
-- -----------------------------------------------------------------------------
create table if not exists public.questions (
  id      uuid        primary key default gen_random_uuid(),
  ordre   smallint    not null,
  enonce  text        not null,
  options jsonb       not null,
  maj_le  timestamptz not null default now(),

  constraint questions_enonce_non_vide check (btrim(enonce) <> ''),
  -- R1.2 : au moins deux options.
  constraint questions_deux_options    check (jsonb_typeof(options) = 'array'
                                              and jsonb_array_length(options) >= 2),
  -- R1.3 : exactement une bonne réponse, et aucun libellé vide.
  constraint questions_une_bonne       check (
    (select count(*) from jsonb_array_elements(options) o
      where (o->>'correcte')::boolean is true) = 1
  ),
  constraint questions_textes_remplis  check (
    not exists (select 1 from jsonb_array_elements(options) o
                 where coalesce(btrim(o->>'texte'), '') = '')
  )
);

create unique index if not exists questions_ordre_unique on public.questions (ordre);

-- -----------------------------------------------------------------------------
-- 3. Lots de la roue
--
-- Le stock devient global : « 2 exemplaires » signifie 2 au total, tous
-- appareils confondus, et non plus 2 par navigateur comme en version 1.
-- -----------------------------------------------------------------------------
create table if not exists public.lots (
  id                uuid     primary key default gen_random_uuid(),
  ordre             smallint not null,
  libelle           text     not null,
  illimite          boolean  not null default false,
  quantite_initiale integer,
  quantite_restante integer,

  constraint lots_libelle_non_vide check (btrim(libelle) <> ''),
  -- R4.2 : un lot limité porte une quantité entière d'au moins 1 ;
  --        un lot illimité ne porte aucune quantité.
  constraint lots_quantites_coherentes check (
    case when illimite
         then quantite_initiale is null and quantite_restante is null
         else quantite_initiale >= 1
              and quantite_restante between 0 and quantite_initiale
    end
  )
);

create unique index if not exists lots_ordre_unique on public.lots (ordre);

-- R4.3 : au moins un lot illimité, sans quoi la roue pourrait se vider
-- complètement et bloquer le visiteur. Vérifié à chaque écriture.
create or replace function public.verifier_lot_illimite_present()
returns trigger
language plpgsql
as $$
begin
  if not exists (select 1 from public.lots where illimite) then
    raise exception
      'Au moins un lot doit être illimité, sans quoi la roue pourrait n''avoir aucun lot disponible.'
      using errcode = 'check_violation';
  end if;
  return null;
end;
$$;

drop trigger if exists lots_illimite_present on public.lots;
create constraint trigger lots_illimite_present
  after insert or update or delete on public.lots
  deferrable initially deferred
  for each row execute function public.verifier_lot_illimite_present();

-- -----------------------------------------------------------------------------
-- 4. Statistiques (aucune donnée personnelle, aucun horodatage individuel)
-- -----------------------------------------------------------------------------
create table if not exists public.statistiques (
  cle    text        primary key,
  valeur bigint      not null default 0,
  maj_le timestamptz not null default now(),

  constraint statistiques_valeur_positive check (valeur >= 0)
);

comment on table public.statistiques is
  'Compteurs agrégés. « redirections_mailchimp » compte les clics sur le bouton de redirection, ce qui n''équivaut ni au nombre de participants uniques ni au nombre d''inscriptions.';

-- =============================================================================
-- 5. Row Level Security
-- =============================================================================
alter table public.app_config    enable row level security;
alter table public.questions     enable row level security;
alter table public.lots          enable row level security;
alter table public.statistiques  enable row level security;

-- Lecture publique : ce dont l'application cliente a besoin pour s'afficher.
drop policy if exists app_config_lecture_publique on public.app_config;
create policy app_config_lecture_publique on public.app_config
  for select to anon, authenticated using (true);

drop policy if exists questions_lecture_publique on public.questions;
create policy questions_lecture_publique on public.questions
  for select to anon, authenticated using (true);

drop policy if exists lots_lecture_publique on public.lots;
create policy lots_lecture_publique on public.lots
  for select to anon, authenticated using (true);

-- Écriture réservée aux comptes authentifiés (administration).
drop policy if exists app_config_ecriture_admin on public.app_config;
create policy app_config_ecriture_admin on public.app_config
  for all to authenticated using (true) with check (true);

drop policy if exists questions_ecriture_admin on public.questions;
create policy questions_ecriture_admin on public.questions
  for all to authenticated using (true) with check (true);

drop policy if exists lots_ecriture_admin on public.lots;
create policy lots_ecriture_admin on public.lots
  for all to authenticated using (true) with check (true);

-- Statistiques : lisibles par l'administration seulement. Aucune politique
-- d'écriture : le seul chemin d'écriture est la fonction ci-dessous.
drop policy if exists statistiques_lecture_admin on public.statistiques;
create policy statistiques_lecture_admin on public.statistiques
  for select to authenticated using (true);

-- =============================================================================
-- 6. Fonctions d'écriture accessibles au visiteur anonyme
--    SECURITY DEFINER : elles contournent RLS, mais ne savent faire qu'une
--    seule chose chacune, de façon atomique et bornée.
-- =============================================================================

-- Consomme un exemplaire d'un lot. Retourne 0 ligne si le lot est épuisé ou
-- inconnu : l'appelant doit alors retirer ce lot et relancer un tirage.
-- L'UPDATE est atomique, donc deux bornes simultanées ne peuvent pas descendre
-- le stock sous zéro.
create or replace function public.consommer_lot(p_lot_id uuid)
returns table (id uuid, libelle text, quantite_restante integer)
language sql
security definer
set search_path = public
as $$
  update public.lots l
     set quantite_restante = case when l.illimite then null
                                  else l.quantite_restante - 1 end
   where l.id = p_lot_id
     and (l.illimite or l.quantite_restante > 0)
  returning l.id, l.libelle, l.quantite_restante;
$$;

-- Incrémente le compteur de redirections vers Mailchimp.
-- Supporte les accès simultanés (UPSERT atomique) et n'enregistre
-- aucune information permettant d'identifier le participant.
create or replace function public.incrementer_redirection()
returns bigint
language sql
security definer
set search_path = public
as $$
  insert into public.statistiques as s (cle, valeur)
       values ('redirections_mailchimp', 1)
  on conflict (cle)
    do update set valeur = s.valeur + 1, maj_le = now()
  returning s.valeur;
$$;

revoke all on function public.consommer_lot(uuid)      from public;
revoke all on function public.incrementer_redirection() from public;
grant execute on function public.consommer_lot(uuid)      to anon, authenticated;
grant execute on function public.incrementer_redirection() to anon, authenticated;

-- Remise à zéro des quantités (administration).
create or replace function public.reinitialiser_quantites()
returns void
language sql
security invoker
as $$
  update public.lots set quantite_restante = quantite_initiale where not illimite;
$$;

grant execute on function public.reinitialiser_quantites() to authenticated;
