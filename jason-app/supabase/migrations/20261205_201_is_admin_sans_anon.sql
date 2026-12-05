-- is_admin() n'est plus appelable sans session (05/12/2026, alerte Advisors
-- 0028 « Public Can Execute SECURITY DEFINER Function »).
--
-- La fonction était ouverte à PUBLIC (donc à anon). Dix règles d'accès
-- l'appellent pour le rôle « public » (visiteurs sans session compris) : si on
-- retirait seulement le droit, une lecture anonyme de ces tables renverrait une
-- erreur au lieu d'un résultat vide. Ces règles visent donc d'abord les comptes
-- connectés. Pour un visiteur sans session, rien ne change : elles ne lui
-- donnaient déjà aucune ligne (auth.uid() vide, is_admin() faux).
--
-- Ne modifie aucune ligne. Rejouable.
do $$
declare r record;
begin
  for r in
    select tablename, policyname from pg_policies
    where schemaname = 'public'
      and (tablename, policyname) in (
        ('profiles', 'Admin delete profile'),
        ('profiles', 'Insert own profile'),
        ('profiles', 'Select own or admin'),
        ('profiles', 'Update own or admin'),
        ('reported_guests', 'Admin delete reports'),
        ('reported_guests', 'Admin update reports'),
        ('reported_guests', 'Read validated or admin reads all'),
        ('suggestions', 'Admin delete suggestions'),
        ('suggestions', 'Read own or admin reads all'),
        ('voyageurs', 'Users manage own voyageurs'))
  loop
    execute format('alter policy %I on public.%I to authenticated', r.policyname, r.tablename);
  end loop;
end $$;

revoke execute on function public.is_admin() from public, anon;
grant execute on function public.is_admin() to authenticated, service_role;
