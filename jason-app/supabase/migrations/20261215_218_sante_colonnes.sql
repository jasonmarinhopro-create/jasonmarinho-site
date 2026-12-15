-- État de santé (15/12/2026) : vérifier les migrations surveillées en UNE
-- lecture au lieu d'une par sonde (58 lectures quand le cache d'une heure
-- expirait, jusqu'à 100 appels pour la page). Reçoit [{"t":"table","c":"colonne"}]
-- et renvoie les couples absents (table, vue ou colonne inexistante).
-- Appelée par le serveur (clé service) seulement.
create or replace function public.sante_colonnes_absentes(p jsonb)
returns text[]
language sql
stable
set search_path = public, pg_catalog
as $$
  select coalesce(array_agg(x.t || '.' || x.c), '{}')
  from jsonb_to_recordset(p) as x(t text, c text)
  where not exists (
    select 1 from pg_attribute a
    where a.attrelid = to_regclass('public.' || quote_ident(x.t))
      and a.attname = x.c and a.attnum > 0 and not a.attisdropped
  )
$$;

revoke execute on function public.sante_colonnes_absentes(jsonb) from public, anon, authenticated;
grant execute on function public.sante_colonnes_absentes(jsonb) to service_role;
