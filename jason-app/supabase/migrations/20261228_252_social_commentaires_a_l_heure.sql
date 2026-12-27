-- Commentaires des réseaux sociaux à l'heure (28/12/2026). Un commentaire Threads
-- est resté sans réponse : les passages planifiés de GitHub partaient avec 6 à 7
-- heures de retard, donc après le passage du community manager (11 h 37, Paris).
-- pg_cron, à l'heure, prend le relais : relevé avant ce passage, et réponses
-- écrites envoyées dans le quart d'heure (rien n'est appelé s'il n'y en a pas).
create or replace function public.social_ops_ping(taches text)
returns void
language plpgsql
security definer
set search_path to 'public', 'extensions'
as $$
declare
  s text;
begin
  if taches = 'replies' and not exists (
    select 1 from public.social_comments
     where reply_status = 'a_envoyer' and created_at > now() - interval '7 days'
  ) then
    return;
  end if;
  select value into s from public.social_settings where key = 'cron_secret';
  if s is null or s = '' then
    return;
  end if;
  perform net.http_get(
    url := 'https://app.guidhote.fr/api/cron/social-ops?do=' || taches,
    headers := jsonb_build_object('Authorization', 'Bearer ' || s),
    timeout_milliseconds := 60000
  );
end;
$$;
revoke all on function public.social_ops_ping(text) from public, anon, authenticated;
grant execute on function public.social_ops_ping(text) to service_role;

-- 9 h 10 UTC : 10 h 10 à Paris en hiver, 11 h 10 en été
select cron.schedule('social-releve', '10 9 * * *', $$select public.social_ops_ping('releve')$$);
select cron.schedule('social-reponses', '5,20,35,50 6-21 * * *', $$select public.social_ops_ping('replies')$$);
