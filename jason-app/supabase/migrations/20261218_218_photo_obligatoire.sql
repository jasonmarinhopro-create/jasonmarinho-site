-- Fiche complète : au moins UNE PHOTO de son travail, le logo seul ne suffit plus
-- (18/12/2026, Jason : « il a pu publier alors qu'il n'a pas de photo, c'était obligatoire non ? »).
-- Décision du 09/12/2026 (photo obligatoire à l'inscription), que la colonne calculée de la
-- migration 205 n'appliquait pas : « photo OU logo » laissait passer une fiche avec un logo seul
-- (photos de l'inscription jamais arrivées). Fondateurs dispensés d'avant le 06/12 : inchangés.
-- PostgreSQL 17 : expression modifiée sur place, les vues publiques restent. Rejouable.
do $$
declare t text;
begin
  foreach t in array array['photographers', 'cleaners', 'depannage_pros'] loop
    execute format($f$
      alter table public.%I alter column fiche_complete set expression as (
        dispense_fiche_complete or (
          coalesce(array_length(portfolio_photos, 1), 0) > 0
          and length(trim(coalesce(bio, ''))) >= 20
          and nullif(trim(ville), '') is not null
          and nullif(trim(prenom), '') is not null
          and nullif(trim(nom), '') is not null
          and telephone_e164 is not null
          and siret_verifie_at is not null
        )
      )$f$, t);
  end loop;
end $$;
