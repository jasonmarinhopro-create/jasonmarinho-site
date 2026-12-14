-- Droits des fonctions SECURITY DEFINER remis en place (14/12/2026, alertes
-- Advisors 0028 / 0029 signalées par Jason).
--
-- Le déménagement de la base à Paris (07/12/2026) a recréé toutes les fonctions
-- avec les droits par défaut de Supabase (EXECUTE pour anon et authenticated) :
-- les retraits des migrations 064, 120, 200 et 201 étaient perdus. N'importe
-- qui pouvait donc appeler /rest/v1/rpc/<fonction> avec la clé publique.
--
-- Qui appelle quoi (vérifié dans le code le 14/12/2026) :
--   - is_admin()            : règles d'accès des membres connectés -> authenticated
--   - increment_copy_count  : bouton Copier des modèles (client du membre) -> authenticated
--   - toutes les autres     : serveur de l'app ou fonctions du site avec la clé
--     service_role, pg_cron (postgres), ou déclencheurs (le droit n'est pas
--     vérifié au déclenchement) -> service_role seulement.
-- Ne modifie aucune ligne. Rejouable.

do $$
declare
  f record;
  membres text[] := array['is_admin', 'increment_copy_count'];
begin
  for f in
    select p.oid::regprocedure as sig, p.proname
      from pg_proc p join pg_namespace n on n.oid = p.pronamespace
     where n.nspname = 'public' and p.prosecdef
  loop
    execute format('revoke execute on function %s from public, anon, authenticated', f.sig);
    execute format('grant execute on function %s to service_role', f.sig);
    if f.proname = any (membres) then
      execute format('grant execute on function %s to authenticated', f.sig);
    end if;
  end loop;
end $$;

-- Les fonctions créées plus tard ne seront plus ouvertes d'office aux visiteurs
-- sans session (une fonction pour les membres connectés se déclare avec un
-- grant explicite à authenticated).
alter default privileges for role postgres in schema public revoke execute on functions from public, anon;

-- Advisors 0003 (performance) : auth.uid() évalué une fois par requête et non
-- pour chaque ligne. Même règle qu'avant.
alter policy message_sends_own on public.message_sends
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
alter policy message_moments_own on public.message_moments
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
