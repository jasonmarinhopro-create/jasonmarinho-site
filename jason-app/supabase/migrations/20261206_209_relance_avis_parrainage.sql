-- Relance de l'hôte, avis vérifiés, parrainage entre pros (06/12/2026).
-- Rejouable. Docs : docs/claude/pros-annuaire.md, « Relance, avis, parrainage ».

-- ── 1. Relance de l'hôte 48 h après sa demande ─────────────────────────
alter table public.demandes_hotes add column if not exists relance_hote_at timestamptz;
alter table public.demandes_hotes add column if not exists hote_reponse text;
alter table public.demandes_hotes add column if not exists hote_reponse_at timestamptz;
do $$ begin
  alter table public.demandes_hotes add constraint demandes_hotes_hote_reponse_check
    check (hote_reponse is null or hote_reponse in ('trouve', 'pas_encore', 'plus_besoin'));
exception when duplicate_object then null; end $$;
create index if not exists demandes_hotes_relance_idx on public.demandes_hotes (created_at) where relance_hote_at is null;

-- Toutes les fiches pros, tous métiers (serveur seulement : RLS des tables appliquée)
create or replace view public.pros_fiches with (security_invoker = true) as
select 'photographer'::text as kind, id, user_id, email, siret, telephone_e164, tier, status, fiche_complete, is_public,
  stripe_subscription_id, stripe_subscription_status, stripe_customer_id, full_name, pseudo, prenom, nom, slug, ville
from public.photographers
union all
select 'cleaner', id, user_id, email, siret, telephone_e164, tier, status, fiche_complete, is_public,
  stripe_subscription_id, stripe_subscription_status, stripe_customer_id, full_name, pseudo, prenom, nom, slug, ville
from public.cleaners
union all
select 'depannage', id, user_id, email, siret, telephone_e164, tier, status, fiche_complete, is_public,
  stripe_subscription_id, stripe_subscription_status, stripe_customer_id, full_name, pseudo, prenom, nom, slug, ville
from public.depannage_pros;
revoke all on public.pros_fiches from anon, authenticated;

-- Mise en relation confirmée par l'hôte (« Oui, avec… ») : une par demande.
-- demande_id passe à null quand la demande est purgée (12 mois) : l'avis reste.
create table if not exists public.mises_en_relation (
  id uuid primary key default gen_random_uuid(),
  demande_id uuid unique references public.demandes_hotes(id) on delete set null,
  pro_kind text not null check (pro_kind in ('photographer', 'cleaner', 'depannage')),
  pro_id uuid not null,
  metier text not null,
  ville text not null,
  hote_nom text,
  hote_email text,
  confirmed_at timestamptz not null default now(),
  date_mission date,
  avis_demande_at timestamptz,
  avis_relance_at timestamptz
);
create index if not exists mises_en_relation_pro_idx on public.mises_en_relation (pro_kind, pro_id);
alter table public.mises_en_relation enable row level security;
revoke all on public.mises_en_relation from anon, authenticated;

-- ── 2. Avis vérifiés ───────────────────────────────────────────────────
create table if not exists public.avis_pros (
  id uuid primary key default gen_random_uuid(),
  mise_en_relation_id uuid not null unique references public.mises_en_relation(id) on delete restrict,
  pro_kind text not null check (pro_kind in ('photographer', 'cleaner', 'depannage')),
  pro_id uuid not null,
  note smallint not null check (note between 1 and 5),
  commentaire text check (commentaire is null or char_length(commentaire) <= 1500),
  auteur text not null check (char_length(auteur) between 1 and 60),
  ville text,
  created_at timestamptz not null default now(),
  reponse text check (reponse is null or char_length(reponse) between 1 and 1000),
  reponse_at timestamptz,
  statut text not null default 'publie' check (statut in ('publie', 'signale', 'retire')),
  signale_at timestamptz,
  signale_par text check (signale_par is null or signale_par in ('pro', 'public')),
  signalement_motif text check (signalement_motif is null or char_length(signalement_motif) <= 1000),
  modere_at timestamptz
);
create index if not exists avis_pros_pro_idx on public.avis_pros (pro_kind, pro_id, created_at desc);
alter table public.avis_pros enable row level security;
revoke all on public.avis_pros from anon, authenticated;

-- Le prestataire noté est toujours celui de la mise en relation (jamais celui qu'envoie l'appelant)
create or replace function public.avis_pros_avant_insert() returns trigger
language plpgsql security definer set search_path = public, pg_catalog as $$
declare m record;
begin
  select pro_kind, pro_id, ville into m from public.mises_en_relation where id = new.mise_en_relation_id;
  if not found then raise exception 'mise en relation inconnue'; end if;
  new.pro_kind := m.pro_kind; new.pro_id := m.pro_id; new.ville := m.ville;
  new.statut := 'publie'; new.reponse := null; new.reponse_at := null;
  new.signale_at := null; new.signale_par := null; new.signalement_motif := null; new.modere_at := null;
  new.created_at := now();
  return new;
end $$;
drop trigger if exists avis_pros_avant_insert on public.avis_pros;
create trigger avis_pros_avant_insert before insert on public.avis_pros
  for each row execute function public.avis_pros_avant_insert();

-- Un avis ne se modifie pas ; la réponse du prestataire s'écrit une seule fois
create or replace function public.avis_pros_avant_update() returns trigger
language plpgsql set search_path = public, pg_catalog as $$
begin
  if new.note is distinct from old.note or new.commentaire is distinct from old.commentaire
     or new.auteur is distinct from old.auteur or new.pro_id is distinct from old.pro_id
     or new.pro_kind is distinct from old.pro_kind or new.mise_en_relation_id is distinct from old.mise_en_relation_id
     or new.created_at is distinct from old.created_at then
    raise exception 'un avis ne peut pas être modifié';
  end if;
  if old.reponse is not null and (new.reponse is distinct from old.reponse or new.reponse_at is distinct from old.reponse_at) then
    raise exception 'la réponse du prestataire est déjà publiée';
  end if;
  return new;
end $$;
drop trigger if exists avis_pros_avant_update on public.avis_pros;
create trigger avis_pros_avant_update before update on public.avis_pros
  for each row execute function public.avis_pros_avant_update();

-- Avis affichés sur le site (reconstruction horaire) : jamais retirés, sans motif de signalement
create or replace view public.public_avis_view with (security_invoker = true) as
select id, pro_kind, pro_id, note, commentaire, auteur, ville, created_at, reponse, reponse_at
from public.avis_pros
where statut <> 'retire';
revoke all on public.public_avis_view from anon, authenticated;

-- ── 3. Parrainage entre pros ───────────────────────────────────────────
create table if not exists public.parrainage_codes (
  code text primary key check (code ~ '^[a-z0-9]{6,12}$'),
  fiche_kind text not null check (fiche_kind in ('photographer', 'cleaner', 'depannage')),
  fiche_id uuid not null,
  user_id uuid,
  created_at timestamptz not null default now(),
  unique (fiche_kind, fiche_id)
);
alter table public.parrainage_codes enable row level security;
revoke all on public.parrainage_codes from anon, authenticated;

create table if not exists public.parrainages (
  id uuid primary key default gen_random_uuid(),
  code text not null,
  parrain_kind text not null,
  parrain_fiche_id uuid not null,
  parrain_user_id uuid,
  filleul_kind text not null check (filleul_kind in ('photographer', 'cleaner', 'depannage')),
  filleul_fiche_id uuid not null,
  filleul_user_id uuid,
  statut text not null default 'inscrit' check (statut in ('inscrit', 'refuse')),
  refus_motif text,
  created_at timestamptz not null default now(),
  paye_at timestamptz,
  montant_paye integer,
  recompense text check (recompense is null or recompense in ('accordee', 'plafond', 'refusee')),
  recompense_motif text,
  recompense_at timestamptz,
  recompense_pct integer,
  periode_fin timestamptz,
  unique (filleul_kind, filleul_fiche_id)
);
create index if not exists parrainages_parrain_idx on public.parrainages (parrain_kind, parrain_fiche_id);
alter table public.parrainages enable row level security;
revoke all on public.parrainages from anon, authenticated;

-- Inscription d'un filleul : refus si c'est le parrain lui-même (même compte,
-- e-mail, SIREN ou téléphone) ou si le parrain n'est pas payant. Le moyen de
-- paiement est comparé au moment du paiement (Stripe, côté serveur).
create or replace function public.enregistrer_filleul(p_code text, p_kind text, p_fiche uuid) returns text
language plpgsql security definer set search_path = public, pg_catalog as $$
declare c record; pa record; fi record; motif text;
begin
  select * into c from public.parrainage_codes where code = lower(trim(p_code));
  if not found then return 'code_inconnu'; end if;
  select * into fi from public.pros_fiches where kind = p_kind and id = p_fiche;
  if not found then return 'fiche_inconnue'; end if;
  select * into pa from public.pros_fiches where kind = c.fiche_kind and id = c.fiche_id;
  if not found then return 'parrain_inconnu'; end if;
  if pa.kind = fi.kind and pa.id = fi.id then motif := 'meme_fiche';
  elsif pa.user_id is not null and pa.user_id = fi.user_id then motif := 'meme_compte';
  elsif lower(coalesce(pa.email, '')) <> '' and lower(pa.email) = lower(coalesce(fi.email, '')) then motif := 'meme_email';
  elsif coalesce(pa.siret, '') <> '' and left(pa.siret, 9) = left(coalesce(fi.siret, ''), 9) then motif := 'meme_siret';
  elsif coalesce(pa.telephone_e164, '') <> '' and pa.telephone_e164 = fi.telephone_e164 then motif := 'meme_telephone';
  elsif pa.tier = 'gratuit' then motif := 'parrain_gratuit';
  end if;
  insert into public.parrainages (code, parrain_kind, parrain_fiche_id, parrain_user_id, filleul_kind, filleul_fiche_id, filleul_user_id, statut, refus_motif)
  values (c.code, c.fiche_kind, c.fiche_id, c.user_id, p_kind, p_fiche, fi.user_id, case when motif is null then 'inscrit' else 'refuse' end, motif)
  on conflict (filleul_kind, filleul_fiche_id) do nothing;
  return coalesce(motif, 'inscrit');
end $$;
revoke all on function public.enregistrer_filleul(text, text, uuid) from public, anon, authenticated;
grant execute on function public.enregistrer_filleul(text, text, uuid) to service_role;

-- ── 4. Droits du serveur (client service) ─────────────────────────────
-- Le projet ne donne plus d'office les droits aux nouvelles tables (31/10/2026) :
-- le serveur de l'app et les builds du site lisent avec service_role.
grant select on table public.pros_fiches to service_role;
grant select on table public.public_avis_view to service_role;
grant select, insert, update, delete on table public.mises_en_relation to service_role;
grant select, insert, update, delete on table public.avis_pros to service_role;
grant select, insert, update, delete on table public.parrainage_codes to service_role;
grant select, insert, update, delete on table public.parrainages to service_role;
