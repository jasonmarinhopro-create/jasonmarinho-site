-- Trouver des voyageurs (25/12/2026, maquette validée par Jason) : ce que
-- l'hôte a publié ou envoyé lui-même, ses réglages, et comment un voyageur
-- venu en direct l'a trouvé. Rejouable.

create table if not exists public.visibilite_actions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  logement_id uuid references public.logements(id) on delete set null,
  -- 'groupe' : publié dans un groupe Facebook ; 'voyageur' : message à un ancien voyageur
  type text not null check (type in ('groupe', 'voyageur')),
  group_id uuid references public.community_groups(id) on delete cascade,
  voyageur_id uuid references public.voyageurs(id) on delete cascade,
  -- Nuits proposées : jour d'arrivée et jour de départ
  du date,
  au date,
  created_at timestamptz not null default now()
);
create index if not exists visibilite_actions_user_idx on public.visibilite_actions (user_id, created_at desc);
create index if not exists visibilite_actions_logement_idx on public.visibilite_actions (logement_id);
create index if not exists visibilite_actions_group_idx on public.visibilite_actions (group_id);
create index if not exists visibilite_actions_voyageur_idx on public.visibilite_actions (voyageur_id);
alter table public.visibilite_actions enable row level security;
drop policy if exists "visibilite_actions_own" on public.visibilite_actions;
create policy "visibilite_actions_own" on public.visibilite_actions
  for all to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
revoke all on table public.visibilite_actions from anon;
grant select, insert, update, delete on table public.visibilite_actions to authenticated;
grant all on table public.visibilite_actions to service_role;

-- Une ligne par hôte (lib/voyageurs-direct/google.ts) : réservation par
-- message, particulier ou professionnel, dernière vérification de la fiche Google
create table if not exists public.visibilite_reglages (
  user_id uuid primary key references auth.users(id) on delete cascade,
  reglages jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);
alter table public.visibilite_reglages enable row level security;
drop policy if exists "visibilite_reglages_own" on public.visibilite_reglages;
create policy "visibilite_reglages_own" on public.visibilite_reglages
  for all to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
revoke all on table public.visibilite_reglages from anon;
grant select, insert, update, delete on table public.visibilite_reglages to authenticated;
grant all on table public.visibilite_reglages to service_role;

-- « Comment t'a-t-il trouvé ? » : groupe, bouche, google, ancien, inconnu
alter table public.sejours add column if not exists trouve_par text;

notify pgrst, 'reload schema';
