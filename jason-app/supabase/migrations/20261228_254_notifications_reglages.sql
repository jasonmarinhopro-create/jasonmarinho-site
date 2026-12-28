-- 28/12/2026 : notifications refaites (« À faire, puis le reste »). Rejouable.
--  1. Réglages : ce qui sonne sur le téléphone, et ce qui part tout seul
--     (éteint au départ).
--  2. Trace des relances envoyées depuis la cloche : une relance faite
--     disparaît de la liste quelques jours, une relance automatique ne part
--     qu'une fois.
create table if not exists public.notification_reglages (
  user_id uuid primary key references auth.users(id) on delete cascade,
  tel_actions boolean not null default true,
  tel_nouvelles boolean not null default true,
  tel_resume boolean not null default false,
  auto_arrivee boolean not null default false,
  auto_contrat boolean not null default false,
  auto_devis boolean not null default false,
  updated_at timestamptz not null default now()
);
alter table public.notification_reglages enable row level security;
drop policy if exists notification_reglages_own on public.notification_reglages;
create policy notification_reglages_own on public.notification_reglages for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
revoke all on table public.notification_reglages from anon;
grant select, insert, update on table public.notification_reglages to authenticated;
grant all on table public.notification_reglages to service_role;

create table if not exists public.notification_relances (
  user_id uuid not null references auth.users(id) on delete cascade,
  -- « contrat:<id> », « paiement:<id> », « auto-contrat:<id> », « auto-devis:<id> »
  cle text not null check (char_length(cle) <= 120),
  fait_at timestamptz not null default now(),
  primary key (user_id, cle)
);
alter table public.notification_relances enable row level security;
drop policy if exists notification_relances_own on public.notification_relances;
create policy notification_relances_own on public.notification_relances for select to authenticated
  using (user_id = (select auth.uid()));
revoke all on table public.notification_relances from anon, authenticated;
grant select on table public.notification_relances to authenticated;
grant all on table public.notification_relances to service_role;

notify pgrst, 'reload schema';
