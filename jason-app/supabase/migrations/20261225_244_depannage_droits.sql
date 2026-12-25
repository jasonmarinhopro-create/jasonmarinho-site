-- Dépannage : droits oubliés (25/12/2026). La migration 20261031_171 a ouvert
-- les tables partagées au métier « depannage », mais pas leurs droits (RLS) : un
-- dépanneur ne pouvait enregistrer ni devis, ni client, ni voir ses vues et ses
-- clics. Même règle que les autres métiers : seulement ses propres lignes.
-- Politiques ajoutées à part : celles des photographes et du ménage ne bougent pas.

drop policy if exists "Depannage manage own pro_clients" on public.pro_clients;
create policy "Depannage manage own pro_clients" on public.pro_clients
  for all to authenticated
  using (owner_kind = 'depannage' and owner_id in (select id from public.depannage_pros where user_id = (select auth.uid())))
  with check (owner_kind = 'depannage' and owner_id in (select id from public.depannage_pros where user_id = (select auth.uid())));

drop policy if exists "Depannage manage own pro_documents" on public.pro_documents;
create policy "Depannage manage own pro_documents" on public.pro_documents
  for all to authenticated
  using (owner_kind = 'depannage' and owner_id in (select id from public.depannage_pros where user_id = (select auth.uid())))
  with check (owner_kind = 'depannage' and owner_id in (select id from public.depannage_pros where user_id = (select auth.uid())));

drop policy if exists "Depannage manage own pro_billing_profiles" on public.pro_billing_profiles;
create policy "Depannage manage own pro_billing_profiles" on public.pro_billing_profiles
  for all to authenticated
  using (owner_kind = 'depannage' and owner_id in (select id from public.depannage_pros where user_id = (select auth.uid())))
  with check (owner_kind = 'depannage' and owner_id in (select id from public.depannage_pros where user_id = (select auth.uid())));

drop policy if exists "Depannage read own pro_fiche_views_daily" on public.pro_fiche_views_daily;
create policy "Depannage read own pro_fiche_views_daily" on public.pro_fiche_views_daily
  for select to authenticated
  using (kind = 'depannage' and pro_id in (select id from public.depannage_pros where user_id = (select auth.uid())));

drop policy if exists "Depannage read own pro_fiche_clicks_daily" on public.pro_fiche_clicks_daily;
create policy "Depannage read own pro_fiche_clicks_daily" on public.pro_fiche_clicks_daily
  for select to authenticated
  using (kind = 'depannage' and pro_id in (select id from public.depannage_pros where user_id = (select auth.uid())));
