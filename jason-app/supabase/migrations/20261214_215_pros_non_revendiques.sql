-- Fiches non revendiquées (14/12/2026, accord de Jason : « commence par 2 ou 3 villes, en lignes simples »).
-- Pros pas encore inscrits, affichés en simple ligne sur la page de leur ville avec leurs seules
-- informations publiques d'entreprise : nom commercial, métier, ville, site. Le SIRET (publié par le pro
-- sur son site, vérifié actif et en diffusion complète auprès de l'INSEE) sert seulement à la
-- revendication et n'est jamais affiché. Service role uniquement (aucune politique RLS).
-- Cadre : docs/claude/fiches-non-revendiquees.md.

create table if not exists public.pros_non_revendiques (
  id uuid primary key default gen_random_uuid(),
  metier text not null check (metier in ('photographer', 'cleaner', 'depannage')),
  nom text not null,
  ville text not null,
  ville_slug text not null,
  siret text not null,
  site_web text,
  outreach_contact_id uuid references public.outreach_contacts(id) on delete set null,
  source text not null default 'site_sirene',
  source_detail text,
  collecte_at timestamptz not null default now(),
  statut text not null default 'visible' check (statut in ('visible', 'retire', 'revendique')),
  -- Identifiant court affiché dans la page (lien « C'est vous ? »)
  public_id text not null unique default substr(replace(gen_random_uuid()::text, '-', ''), 1, 12),
  -- Lien reçu par e-mail : preuve que le pro reçoit les messages de l'adresse publiée sur son site
  claim_token uuid not null unique default gen_random_uuid(),
  fiche_id uuid,
  revendique_at timestamptz,
  retire_at timestamptz,
  retrait_origine text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists pros_non_revendiques_metier_siret on public.pros_non_revendiques (metier, siret);
create index if not exists pros_non_revendiques_ville on public.pros_non_revendiques (ville_slug, metier) where statut = 'visible';
create index if not exists pros_non_revendiques_contact on public.pros_non_revendiques (outreach_contact_id);

-- Oppositions : un SIREN retiré n'est jamais réimporté, même si la ligne est supprimée
create table if not exists public.pros_non_revendiques_retraits (
  siren text primary key,
  retire_at timestamptz not null default now()
);

alter table public.pros_non_revendiques enable row level security;
alter table public.pros_non_revendiques_retraits enable row level security;
revoke all on public.pros_non_revendiques from anon, authenticated;
revoke all on public.pros_non_revendiques_retraits from anon, authenticated;
grant select, insert, update, delete on public.pros_non_revendiques to service_role;
grant select, insert, update, delete on public.pros_non_revendiques_retraits to service_role;
