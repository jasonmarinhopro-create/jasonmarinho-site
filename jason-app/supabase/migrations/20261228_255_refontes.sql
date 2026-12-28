-- 28/12/2026 : refonte d'annonce Airbnb vendue une seule fois (docs/claude/refonte-annonce.md).
-- Rejouable. Aucune lecture ni écriture depuis le navigateur : tout passe par le serveur.
create sequence if not exists public.refontes_facture_seq;

create table if not exists public.refontes (
  id uuid primary key default gen_random_uuid(),
  numero bigint generated always as identity,
  jeton text not null unique,
  statut text not null default 'attente_paiement'
    check (statut in ('attente_paiement','attend_client','a_preparer','a_relire','livree','remboursee')),
  -- « lancement » ou « normal » : seules les commandes de lancement payées comptent dans les 10 places
  tarif text not null check (tarif in ('lancement','normal')),
  prix_cents integer not null check (prix_cents > 0),
  lien text not null,
  source text,
  accord_at timestamptz not null default now(),
  stripe_session_id text,
  stripe_payment_intent text,
  facture_num bigint unique,
  paye_at timestamptz,
  relance_at timestamptz,
  reponses jsonb,
  -- [{chemin, l, h}] dans l'ordre actuel de l'annonce
  photos jsonb not null default '[]',
  recu_at timestamptz,
  -- Préparé par l'IA (forme : lib/refonte/regles.ts, lireBrouillon), jamais montré avant l'envoi par Jason
  brouillon jsonb,
  coches jsonb not null default '{}',
  mot text,
  livre_at timestamptz,
  -- Mise en ligne par Jason, invité comme co-hôte : accord du client, puis fait
  feu_vert_at timestamptz,
  en_ligne_at timestamptz,
  point text,
  point_at timestamptz,
  retractation_at timestamptz,
  rembourse_at timestamptz,
  photos_supprimees_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists refontes_statut_idx on public.refontes (statut);

-- Prénom et e-mail à part : ce que Claude lit (public.refontes) n'en contient pas
create table if not exists public.refontes_clients (
  refonte_id uuid primary key references public.refontes(id) on delete cascade,
  prenom text not null,
  nom_facture text,
  email text not null
);

create table if not exists public.refontes_reglages (
  id boolean primary key default true check (id),
  ouvert boolean not null default false,
  updated_at timestamptz not null default now()
);
insert into public.refontes_reglages (id) values (true) on conflict do nothing;

alter table public.refontes enable row level security;
alter table public.refontes_clients enable row level security;
alter table public.refontes_reglages enable row level security;
revoke all on table public.refontes, public.refontes_clients, public.refontes_reglages from anon, authenticated;
grant all on table public.refontes to service_role;
grant all on table public.refontes_clients to service_role;
grant all on table public.refontes_reglages to service_role;

-- Paiement confirmé : vrai une seule fois (webhook et retour du client arrivent ensemble)
create or replace function public.refonte_payee(p_id uuid, p_session text, p_intent text, p_nom text)
returns boolean language plpgsql security definer set search_path = '' as $$
begin
  update public.refontes set statut = 'attend_client', paye_at = now(), stripe_session_id = p_session,
    stripe_payment_intent = p_intent, facture_num = nextval('public.refontes_facture_seq')
  where id = p_id and statut = 'attente_paiement';
  if not found then return false; end if;
  update public.refontes_clients set nom_facture = nullif(left(p_nom, 120), '') where refonte_id = p_id;
  return true;
end $$;
revoke all on function public.refonte_payee(uuid, text, text, text) from public, anon, authenticated;
grant execute on function public.refonte_payee(uuid, text, text, text) to service_role;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('refonte-photos', 'refonte-photos', false, 6291456, array['image/jpeg','image/png','image/webp'])
on conflict (id) do update set public = false, file_size_limit = 6291456, allowed_mime_types = array['image/jpeg','image/png','image/webp'];

notify pgrst, 'reload schema';
