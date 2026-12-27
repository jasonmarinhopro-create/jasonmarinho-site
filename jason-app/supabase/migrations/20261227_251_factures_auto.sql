-- 27/12/2026 : factures relevées toutes seules dans Gmail et converties en
-- euros (page Ventes). Rejouable.
alter table public.admin_pieces
  add column if not exists devise text,
  -- Montant écrit sur la facture quand elle n'est pas en euros
  add column if not exists montant_devise numeric(10,2),
  add column if not exists origine text;

-- E-mails déjà relevés : une facture supprimée par Jason ne revient pas
create table if not exists public.admin_factures_mails (
  message_id text primary key,
  vu_le timestamptz not null default now()
);
alter table public.admin_factures_mails enable row level security;
revoke all on table public.admin_factures_mails from anon, authenticated;
grant all on table public.admin_factures_mails to service_role;

alter table public.admin_mail_etat
  add column if not exists factures_ok_at timestamptz,
  add column if not exists factures_erreur text;

notify pgrst, 'reload schema';
