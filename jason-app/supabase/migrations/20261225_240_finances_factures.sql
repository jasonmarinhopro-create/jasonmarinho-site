-- Mes finances (25/12/2026, maquette validée par Jason) : photo des factures,
-- capital du crédit et réglages de l'hôte. Rejouable.

-- Capital remboursé, EN PLUS de `montant` (qui reste la part d'intérêts,
-- la seule déductible au réel). null = pas renseigné.
alter table public.revenus_charges add column if not exists capital numeric;
-- Chemin du fichier dans le compartiment privé « factures »
alter table public.revenus_charges add column if not exists facture_chemin text;

-- Réglages d'une seule ligne par hôte (lib/finances/reglages.ts) : taux des
-- plateformes, coût du ménage, prix d'achat, taxe de séjour, alertes fermées
create table if not exists public.finances_reglages (
  user_id uuid primary key references auth.users(id) on delete cascade,
  reglages jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);
alter table public.finances_reglages enable row level security;
drop policy if exists "finances_reglages_own" on public.finances_reglages;
create policy "finances_reglages_own" on public.finances_reglages
  for all to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
revoke all on table public.finances_reglages from anon;
grant select, insert, update, delete on table public.finances_reglages to authenticated;
grant all on table public.finances_reglages to service_role;

-- Factures : compartiment PRIVÉ, sans règle d'accès pour les comptes. Le
-- serveur vérifie l'hôte puis donne un lien qui expire (comme menage-photos).
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('factures', 'factures', false, 6291456, array['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'application/pdf'])
on conflict (id) do update set
  public = false,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

notify pgrst, 'reload schema';
