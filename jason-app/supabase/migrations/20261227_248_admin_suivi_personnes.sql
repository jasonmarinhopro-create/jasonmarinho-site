-- 27/12/2026 : pages Hôtes, Pros et Investisseurs de l'admin. « C'est réglé »
-- retire une personne de « À voir en premier » pendant 14 jours. Rejouable.
create table if not exists public.admin_suivi_personnes (
  ref text primary key,
  regle_le timestamptz not null default now()
);
alter table public.admin_suivi_personnes enable row level security;
revoke all on table public.admin_suivi_personnes from anon, authenticated;
grant all on table public.admin_suivi_personnes to service_role;

notify pgrst, 'reload schema';
