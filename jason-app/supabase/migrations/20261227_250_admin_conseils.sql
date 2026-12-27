-- 27/12/2026 : conseils de Trafic & SEO. Chaque conseil calculé est gardé avec
-- ses chiffres ; « C'est fait » le retire (regle_le, regle_semaine). Rejouable.
create table if not exists public.admin_conseils (
  ref text primary key,
  semaine date not null,
  donnees jsonb not null default '{}'::jsonb,
  vu_le timestamptz not null default now(),
  regle_le timestamptz,
  regle_semaine date
);
alter table public.admin_conseils enable row level security;
revoke all on table public.admin_conseils from anon, authenticated;
grant all on table public.admin_conseils to service_role;

notify pgrst, 'reload schema';
