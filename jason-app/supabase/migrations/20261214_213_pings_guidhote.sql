-- Bascule Guidhôte (13/12/2026) : les appels de pg_cron vers l'app visent
-- directement app.guidhote.fr (app.jasonmarinho.com ne fait plus que rediriger).
-- Corps identiques aux versions précédentes, seule l'adresse change.

create or replace function public.social_dispatch_ping()
 returns void
 language plpgsql
 security definer
 set search_path to 'public', 'extensions'
as $function$
declare
  s text;
begin
  -- Même condition que dispatchDuePosts (lib/social/dispatch.ts)
  if not exists (
    select 1 from public.social_posts
     where scheduled_at <= now()
       and (status = 'scheduled' or (status = 'publishing' and updated_at < now() - interval '15 minutes'))
  ) then
    return;
  end if;
  select value into s from public.social_settings where key = 'cron_secret';
  if s is null or s = '' then
    return;
  end if;
  perform net.http_get(
    url := 'https://app.guidhote.fr/api/cron/social-dispatch?pg=1',
    headers := jsonb_build_object('Authorization', 'Bearer ' || s),
    timeout_milliseconds := 60000
  );
end;
$function$;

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
    url := 'https://app.guidhote.fr/api/cron/jobs?pg=1' || flags,
    headers := jsonb_build_object('Authorization', 'Bearer ' || s),
    timeout_milliseconds := 60000
  );
end;
$function$;
