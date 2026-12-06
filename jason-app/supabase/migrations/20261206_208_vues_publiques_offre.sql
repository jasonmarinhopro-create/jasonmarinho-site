-- Offre des pros (06/12/2026) : les vues publiques de l'annuaire (lues par le
-- site au build) appliquent les règles de l'offre.
--  - une fiche incomplète n'est pas publiée (fiche_complete, calculée par la base ;
--    les 9 fondateurs inscrits avant le 06/12 en sont dispensés) ;
--  - une fiche gratuite n'affiche ni téléphone, ni site, ni portfolio ;
--  - colonne payant (Fondateur ou Standard) en fin de liste, pour le tri.
-- Mêmes colonnes et même ordre qu'avant (create or replace view), rejouable.

create or replace view public.public_cleaners_view with (security_invoker = true) as
select id, slug, full_name, pseudo, ville, zone_couverte, bio,
  tarif_forfait_min, tarif_forfait_max, tarif_heure, prestations, equipe_type,
  logements_geres, delai_reservation, langues, assurance_rc_pro, siret,
  case when tier <> 'gratuit' then site_url end as site_url,
  instagram_handle,
  case when telephone_public and tier <> 'gratuit' then telephone end as telephone,
  tier, views_count, contacts_count, created_at, logo_url, reseaux,
  portfolio_photos, formules, villes_couvertes, deroule, clienteles,
  (tier <> 'gratuit') as payant
from public.cleaners
where status = 'active' and is_public = true and slug is not null and fiche_complete;

create or replace view public.public_photographers_view with (security_invoker = true) as
select id, slug, full_name, pseudo, ville, zone_couverte, bio, specialite,
  tarif_min, tarif_max,
  case when tier <> 'gratuit' then portfolio_url end as portfolio_url,
  instagram_handle,
  case when telephone_public and tier <> 'gratuit' then telephone end as telephone,
  tier, views_count, contacts_count, created_at, logo_url, reseaux,
  portfolio_photos, formules, villes_couvertes, deroule, metier, options,
  video_url, clienteles,
  (tier <> 'gratuit') as payant
from public.photographers
where status = 'active' and is_public = true and slug is not null and fiche_complete;

create or replace view public.public_depannage_view with (security_invoker = true) as
select id, slug, full_name, pseudo, ville, zone_couverte, bio, tarif_heure,
  specialites, disponibilites, delai_intervention, deplacement_prix, langues, siret,
  case when tier <> 'gratuit' then site_url end as site_url,
  instagram_handle,
  case when telephone_public and tier <> 'gratuit' then telephone end as telephone,
  tier, views_count, contacts_count, created_at, logo_url, reseaux,
  portfolio_photos, formules, villes_couvertes, deroule, clienteles,
  (tier <> 'gratuit') as payant
from public.depannage_pros
where status = 'active' and is_public = true and slug is not null and fiche_complete;
