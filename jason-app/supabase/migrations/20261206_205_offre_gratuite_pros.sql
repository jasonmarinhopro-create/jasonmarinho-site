-- Offre des pros (06/12/2026, validée par Jason) : formule Gratuite à côté de
-- Fondateur et Standard, demande offerte, identité vérifiée (SIRET via l'API
-- Sirene, téléphone normalisé), fiche complète exigée des nouveaux comptes.
-- Les 9 fondateurs existants sont dispensés de la règle « fiche complète ».
-- Rejouable. Docs : docs/claude/pros-annuaire.md, « Offre gratuite ».

-- 1. Colonnes des 3 tables de pros ---------------------------------------
do $$
declare t text;
begin
  foreach t in array array['photographers', 'cleaners', 'depannage_pros'] loop
    -- Palier : fondateur, standard, et maintenant gratuit
    execute format('alter table public.%I drop constraint if exists %I', t, t || '_tier_check');
    execute format($f$alter table public.%I add constraint %I check (tier in ('fondateur', 'standard', 'gratuit'))$f$, t, t || '_tier_check');

    execute format('alter table public.%I add column if not exists siret text', t);
    execute format('alter table public.%I add column if not exists prenom text', t);
    execute format('alter table public.%I add column if not exists nom text', t);
    -- SIRET contrôlé auprès de l'INSEE (date) et ce qu'il a renvoyé (dénomination, activité, diffusion partielle)
    execute format('alter table public.%I add column if not exists siret_verifie_at timestamptz', t);
    execute format('alter table public.%I add column if not exists siret_infos jsonb', t);
    -- Téléphone au format international (+33612345678), écrit par le serveur
    execute format('alter table public.%I add column if not exists telephone_e164 text', t);
    -- Compte gratuit : date à laquelle la demande offerte a été utilisée (vide = encore disponible)
    execute format('alter table public.%I add column if not exists demande_offerte_at timestamptz', t);
    -- Fondateurs inscrits avant le 06/12/2026 : pas de règle « fiche complète »
    execute format('alter table public.%I add column if not exists dispense_fiche_complete boolean not null default false', t);

    -- Fiche complète, calculée par la base (une seule définition pour l'app et le site) :
    -- photo, description, zone, prénom, nom, téléphone, SIRET vérifié
    execute format($f$
      alter table public.%I add column if not exists fiche_complete boolean generated always as (
        dispense_fiche_complete or (
          (nullif(trim(logo_url), '') is not null or coalesce(array_length(portfolio_photos, 1), 0) > 0)
          and length(trim(coalesce(bio, ''))) >= 20
          and nullif(trim(ville), '') is not null
          and nullif(trim(prenom), '') is not null
          and nullif(trim(nom), '') is not null
          and telephone_e164 is not null
          and siret_verifie_at is not null
        )
      ) stored$f$, t);

    -- Un SIRET et un téléphone par fiche dans chaque métier (le registre ci-dessous couvre les 3 métiers)
    execute format('create unique index if not exists %I on public.%I (siret) where siret is not null', t || '_siret_unique', t);
    execute format('create unique index if not exists %I on public.%I (telephone_e164) where telephone_e164 is not null', t || '_tel_unique', t);
  end loop;
end $$;

-- 2. Dispense des fondateurs existants (les 9 payants + inscriptions en cours + fiches d'exemple)
update public.photographers  set dispense_fiche_complete = true where tier = 'fondateur' and not dispense_fiche_complete;
update public.cleaners       set dispense_fiche_complete = true where tier = 'fondateur' and not dispense_fiche_complete;
update public.depannage_pros set dispense_fiche_complete = true where tier = 'fondateur' and not dispense_fiche_complete;

-- 3. Téléphones existants normalisés (numéros français seulement ; les autres restent vides)
create or replace function public.jm_tel_fr_e164(raw text)
returns text language sql immutable set search_path = public, pg_catalog as $$
  select case
    when d ~ '^0[1-9][0-9]{8}$'        then '+33' || substr(d, 2)
    when d ~ '^33[1-9][0-9]{8}$'       then '+' || d
    when d ~ '^0033[1-9][0-9]{8}$'     then '+' || substr(d, 3)
    else null end
  from (select regexp_replace(coalesce(raw, ''), '[^0-9]', '', 'g') as d) x
$$;
update public.photographers  set telephone_e164 = public.jm_tel_fr_e164(telephone) where telephone_e164 is null and public.jm_tel_fr_e164(telephone) is not null;
update public.cleaners       set telephone_e164 = public.jm_tel_fr_e164(telephone) where telephone_e164 is null and public.jm_tel_fr_e164(telephone) is not null;
update public.depannage_pros set telephone_e164 = public.jm_tel_fr_e164(telephone) where telephone_e164 is null and public.jm_tel_fr_e164(telephone) is not null;

-- 4. Registre « un SIRET = un compte, un téléphone = un compte », tous métiers confondus.
-- Un même compte peut avoir une fiche dans 2 métiers avec le même SIRET.
-- Compte supprimé : la ligne reste (user_id vide) avec la demande offerte déjà utilisée,
-- pour qu'un nouveau compte au même SIRET ne reçoive pas une 2e demande offerte.
create table if not exists public.pro_identifiants (
  type text not null check (type in ('siret', 'telephone')),
  valeur text not null,
  user_id uuid references auth.users(id) on delete set null,
  offre_utilisee_at timestamptz,
  created_at timestamptz not null default now(),
  primary key (type, valeur)
);
alter table public.pro_identifiants enable row level security;
revoke all on public.pro_identifiants from anon, authenticated;

insert into public.pro_identifiants (type, valeur, user_id)
select 'telephone', telephone_e164, user_id from (
  select telephone_e164, user_id from public.photographers  where telephone_e164 is not null and user_id is not null
  union select telephone_e164, user_id from public.cleaners       where telephone_e164 is not null and user_id is not null
  union select telephone_e164, user_id from public.depannage_pros where telephone_e164 is not null and user_id is not null
) x
on conflict (type, valeur) do nothing;
-- Les SIRET existants ne sont pas vérifiés : ils entreront au registre à leur vérification.

-- 5. Colonnes protégées : un pro ne peut pas les changer lui-même (le serveur, si)
drop trigger if exists jm_guard_photographers_update on public.photographers;
create trigger jm_guard_photographers_update before update on public.photographers for each row execute function public.jm_guard_columns(
  'user_id', 'status', 'is_public', 'tier', 'slug', 'validated_at', 'validated_by', 'stripe_customer_id', 'stripe_subscription_id',
  'stripe_subscription_status', 'views_count', 'contacts_count', 'instagram_clicks_count', 'portfolio_clicks_count', 'created_at',
  'siret', 'prenom', 'nom', 'siret_verifie_at', 'siret_infos', 'telephone_e164', 'demande_offerte_at', 'dispense_fiche_complete');
drop trigger if exists jm_guard_cleaners_update on public.cleaners;
create trigger jm_guard_cleaners_update before update on public.cleaners for each row execute function public.jm_guard_columns(
  'user_id', 'status', 'is_public', 'tier', 'slug', 'validated_at', 'validated_by', 'stripe_customer_id', 'stripe_subscription_id',
  'stripe_subscription_status', 'views_count', 'contacts_count', 'instagram_clicks_count', 'site_clicks_count', 'created_at',
  'siret', 'prenom', 'nom', 'siret_verifie_at', 'siret_infos', 'telephone_e164', 'demande_offerte_at', 'dispense_fiche_complete');
drop trigger if exists jm_guard_depannage_update on public.depannage_pros;
create trigger jm_guard_depannage_update before update on public.depannage_pros for each row execute function public.jm_guard_columns(
  'user_id', 'status', 'is_public', 'tier', 'slug', 'validated_at', 'validated_by', 'stripe_customer_id', 'stripe_subscription_id',
  'stripe_subscription_status', 'views_count', 'contacts_count', 'instagram_clicks_count', 'site_clicks_count', 'created_at',
  'siret', 'prenom', 'nom', 'siret_verifie_at', 'siret_infos', 'telephone_e164', 'demande_offerte_at', 'dispense_fiche_complete');
