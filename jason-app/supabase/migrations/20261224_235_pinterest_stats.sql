-- Statistiques Pinterest (24/12/2026) : vues, enregistrements et clics de chaque
-- épingle du compte Guidhôte, relevés par l'API (lecture seule).
-- Aucune règle d'accès : service role seulement (page admin et tâche « stats »).
create table if not exists public.pinterest_pins (
  pin_id       text primary key,
  slug         text,
  titre        text,
  vues         integer not null default 0,
  enregistrements integer not null default 0,
  clics        integer not null default 0,
  clics_site   integer not null default 0,
  cree_le      timestamptz,
  releve_le    timestamptz not null default now()
);
alter table public.pinterest_pins enable row level security;
create index if not exists pinterest_pins_slug_idx on public.pinterest_pins (slug);
grant select, insert, update, delete on public.pinterest_pins to service_role;
