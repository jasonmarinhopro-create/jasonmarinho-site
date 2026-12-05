-- Reconstructions du site : une par heure au plus (05/12/2026, Jason :
-- « une nouvelle fiche pro, ou une fiche modifiée, apparaît sur le site via
-- une reconstruction regroupée, au plus une par heure, et seulement s'il y a
-- eu un changement »). Avant : 4 minutes d'écart au moins. Même règle dans
-- lib/pros/site-rebuild-rules.ts (REBUILD_GAP_MS). Seul l'écart change :
-- la fonction reste identique pour le reste (rappels de formation, réseaux
-- sociaux, calendriers). Aucune ligne modifiée.
create or replace function public.app_jobs_ping()
returns void
language plpgsql
security definer
set search_path to 'public', 'extensions'
as $function$
declare
  s text;
  flags text := '';
begin
  begin
    perform public.jm_formation_reminders();
  exception when others then
    null; -- un rappel en échec ne bloque jamais les autres travaux
  end;

  perform public.social_dispatch_ping();

  if exists (
    select 1 from public.site_rebuild_state
     where requested_at is not null
       and (triggered_at is null or triggered_at < now() - interval '60 minutes')
  ) then
    flags := flags || '&site=1';
  end if;

  if exists (
    select 1 from public.ical_feeds
     where coalesce(url, '') <> ''
       and (last_synced is null or last_synced < now() - interval '60 minutes')
       and (coalesce(consecutive_failures, 0) < 3 or last_sync_error_at is null or last_sync_error_at < now() - interval '6 hours')
  ) then
    flags := flags || '&ical=1';
  end if;

  if flags = '' then
    return;
  end if;
  select value into s from public.social_settings where key = 'cron_secret';
  if s is null or s = '' then
    return;
  end if;
  perform net.http_get(
    url := 'https://app.jasonmarinho.com/api/cron/jobs?pg=1' || flags,
    headers := jsonb_build_object('Authorization', 'Bearer ' || s),
    timeout_milliseconds := 60000
  );
end;
$function$;
