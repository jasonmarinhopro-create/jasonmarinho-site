-- 27/12/2026 : partie comptabilité de la page Ventes (Jason : « je dépose mes
-- factures, un peu comme Pennylane »). Factures d'achat et versements reçus
-- hors Stripe, réservés à l'admin. Rejouable.
create table if not exists public.admin_pieces (
  id uuid primary key default gen_random_uuid(),
  sens text not null default 'depense' check (sens in ('depense', 'recette')),
  libelle text not null default '',
  jour date,
  -- En euros, TVA comprise. null = à compléter
  montant numeric(10,2),
  cout_id uuid references public.admin_couts(id) on delete set null,
  -- Fichier dans le compartiment privé « admin-factures »
  chemin text,
  created_at timestamptz not null default now()
);
create index if not exists admin_pieces_jour_idx on public.admin_pieces (jour desc);
create index if not exists admin_pieces_cout_idx on public.admin_pieces (cout_id);
alter table public.admin_pieces enable row level security;
revoke all on table public.admin_pieces from anon, authenticated;
grant all on table public.admin_pieces to service_role;

-- Une facture tous les combien de mois (36 pour des noms de domaine pris pour
-- 3 ans), et ce qu'un conseil fait gagner par an
alter table public.admin_couts
  add column if not exists facture_mois int,
  add column if not exists gain_an numeric(10,2);

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('admin-factures', 'admin-factures', false, 6291456, array['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'application/pdf'])
on conflict (id) do update set
  public = false,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

notify pgrst, 'reload schema';
