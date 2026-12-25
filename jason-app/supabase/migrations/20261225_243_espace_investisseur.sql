-- Espace investisseur, premier lot (25/12/2026) : la situation de la personne
-- et les biens qu'elle étudie. Rejouable.
-- Données financières : une ligne par compte, lisible par son seul titulaire,
-- aucun accès admin prévu, effacée après 12 mois sans visite.

create table if not exists public.investor_situation (
  user_id    uuid primary key references auth.users(id) on delete cascade,
  statut     text not null default 'salarie',
  a_deux     boolean not null default false,
  revenus    integer not null default 0,   -- nets par mois
  credits    integer not null default 0,   -- mensualités en cours
  loyer      integer not null default 0,   -- loyer payé chaque mois
  epargne    integer not null default 0,
  a_garder   integer not null default 0,   -- épargne à ne pas toucher
  duree      smallint not null default 25,
  taux       numeric(4,2),                 -- null = taux d'exemple de l'app
  vu_le      timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.investor_situation enable row level security;
drop policy if exists "investor_situation_own" on public.investor_situation;
create policy "investor_situation_own" on public.investor_situation
  for all to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
revoke all on table public.investor_situation from anon;
grant select, insert, update, delete on table public.investor_situation to authenticated;
grant all on table public.investor_situation to service_role;

-- Un projet enregistré devient un bien étudié
alter table public.investor_projects
  add column if not exists code_insee text,
  add column if not exists surface_m2 integer,
  add column if not exists dpe text,
  add column if not exists travaux integer,
  add column if not exists charges_mois integer,
  add column if not exists prix_nuit integer,
  add column if not exists nuits_an smallint,
  add column if not exists loyer_lld integer,
  add column if not exists points jsonb not null default '{}'::jsonb,
  add column if not exists vise boolean not null default false,
  add column if not exists logement_id uuid references public.logements(id) on delete set null;

create or replace function public.jm_purge_investisseur()
returns void language sql security definer set search_path to 'public'
as $$ delete from public.investor_situation where vu_le < now() - interval '12 months' $$;
revoke all on function public.jm_purge_investisseur() from public, anon, authenticated;
select cron.schedule('purge-investisseur', '41 2 * * *', 'select public.jm_purge_investisseur()');

notify pgrst, 'reload schema';
