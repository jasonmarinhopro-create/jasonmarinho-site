-- 26/12/2026 : QG simplifié (une seule page, chaque demande avec son chemin),
-- relances du jour 5, classement tout seul au jour 14, et coûts de la page
-- Ventes. Rejouable.
alter table public.demandes_hotes
  add column if not exists relance_hote2_at timestamptz,
  add column if not exists relance_pro_at timestamptz,
  add column if not exists pro_reponse text,
  add column if not exists pro_reponse_at timestamptz,
  add column if not exists classee_at timestamptz,
  add column if not exists admin_attente_at timestamptz,
  add column if not exists rouverte_at timestamptz;

-- Ce que coûte Guidhôte (page Ventes de l'admin). Montants saisis dans la
-- page, jamais dans le code : le dépôt est public.
create table if not exists public.admin_couts (
  id uuid primary key default gen_random_uuid(),
  nom text not null,
  montant numeric(10,2),
  periode text not null default 'mois' check (periode in ('mois', 'an')),
  detail text,
  conseil text,
  ordre int not null default 100,
  updated_at timestamptz not null default now()
);
alter table public.admin_couts enable row level security;
revoke all on table public.admin_couts from anon, authenticated;
grant all on table public.admin_couts to service_role;

notify pgrst, 'reload schema';
