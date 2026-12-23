-- Mes ménages : ménages notés à la main par l'équipe (23/12/2026), pour ses
-- clients qui n'ont pas de compte Guidhôte. Une ligne par ménage, ou par série
-- quand il revient chaque semaine : les jours sont calculés dans l'app
-- (lib/menage/manuels.ts), `faits` garde les jours terminés, `exclus` les jours
-- retirés d'une série, `fin` son dernier jour possible. Rejouable.
create table if not exists public.menage_manuels (
  id               uuid primary key default gen_random_uuid(),
  cleaner_user_id  uuid not null references auth.users(id) on delete cascade,
  date             date not null,
  heure            text not null check (heure ~ '^[0-2][0-9]:[0-5][0-9]$'),
  logement         text not null check (char_length(logement) between 1 and 120),
  client           text check (char_length(client) <= 120),
  adresse          text check (char_length(adresse) <= 200),
  hebdo            boolean not null default false,
  fin              date,
  faits            date[] not null default '{}',
  exclus           date[] not null default '{}',
  created_at       timestamptz not null default now()
);
create index if not exists menage_manuels_cleaner_idx on public.menage_manuels (cleaner_user_id, date);
alter table public.menage_manuels enable row level security;
drop policy if exists "menage_manuels_own" on public.menage_manuels;
create policy "menage_manuels_own" on public.menage_manuels
  for all to authenticated
  using ((select auth.uid()) = cleaner_user_id)
  with check ((select auth.uid()) = cleaner_user_id);
grant select, insert, update, delete on public.menage_manuels to authenticated, service_role;
revoke all on public.menage_manuels from anon;
