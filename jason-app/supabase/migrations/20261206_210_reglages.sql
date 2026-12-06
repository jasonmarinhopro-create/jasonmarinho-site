-- Réglages simples lus par le serveur (06/12/2026), par exemple la pause des
-- relances d'hôtes (« relances_hote_pause_jusqu_a ») : modifiables sans
-- redéploiement. Rejouable. Serveur seulement.
create table if not exists public.reglages (
  cle text primary key,
  valeur text,
  maj_at timestamptz not null default now()
);
alter table public.reglages enable row level security;
revoke all on public.reglages from anon, authenticated;
grant select, insert, update, delete on table public.reglages to service_role;
