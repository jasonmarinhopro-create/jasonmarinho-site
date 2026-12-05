-- Règles d'accès en double fusionnées (05/12/2026, alerte Supabase Advisors
-- « Multiple Permissive Policies ») : quand deux règles « permissives »
-- couvrent le même rôle et la même action, Postgres évalue les deux à
-- chaque ligne. Une seule règle par rôle et par action, avec exactement les
-- mêmes droits qu'avant (qui voit quoi, qui écrit quoi) :
--
-- actualites    lecture : publiées pour tous, tout pour l'admin ;
--               écriture : admin seulement.
-- blog_posts    lecture : publiés pour les comptes connectés, tout pour
--               l'admin ; écriture : admin seulement ; rien sans compte.
-- formation_reviews  lecture : avis publics, plus les siens ; écriture :
--               les siens seulement.
-- lesson_feedback    lecture : tout compte connecté ; écriture : les siens.
-- sos_feedback  lecture : les siens, tout pour l'admin ; ajout : les siens
--               (ou l'admin) ; modification et suppression : admin.
--
-- Le contrôle admin reste celui d'avant (profil au rôle admin), pas
-- is_admin(), que les visiteurs sans compte ne peuvent pas appeler
-- (migration 201). Rejouable : chaque règle est supprimée puis recréée. Le
-- workflow applique le fichier en une seule transaction (--single-transaction).


-- ── actualites ──
drop policy if exists "admin full access actualites" on public.actualites;
drop policy if exists "Public can read published actualites" on public.actualites;
drop policy if exists actualites_select_anon on public.actualites;
drop policy if exists actualites_select_auth on public.actualites;
drop policy if exists actualites_insert_admin on public.actualites;
drop policy if exists actualites_update_admin on public.actualites;
drop policy if exists actualites_delete_admin on public.actualites;
create policy actualites_select_anon on public.actualites for select to anon
  using (is_published = true);
create policy actualites_select_auth on public.actualites for select to authenticated
  using (is_published = true or exists (select 1 from public.profiles where profiles.id = (select auth.uid()) and profiles.role = 'admin'));
create policy actualites_insert_admin on public.actualites for insert to authenticated
  with check (exists (select 1 from public.profiles where profiles.id = (select auth.uid()) and profiles.role = 'admin'));
create policy actualites_update_admin on public.actualites for update to authenticated
  using (exists (select 1 from public.profiles where profiles.id = (select auth.uid()) and profiles.role = 'admin'))
  with check (exists (select 1 from public.profiles where profiles.id = (select auth.uid()) and profiles.role = 'admin'));
create policy actualites_delete_admin on public.actualites for delete to authenticated
  using (exists (select 1 from public.profiles where profiles.id = (select auth.uid()) and profiles.role = 'admin'));

-- ── blog_posts ──
drop policy if exists admin_all_blog on public.blog_posts;
drop policy if exists members_read_published_blog on public.blog_posts;
drop policy if exists blog_posts_select_auth on public.blog_posts;
drop policy if exists blog_posts_insert_admin on public.blog_posts;
drop policy if exists blog_posts_update_admin on public.blog_posts;
drop policy if exists blog_posts_delete_admin on public.blog_posts;
create policy blog_posts_select_auth on public.blog_posts for select to authenticated
  using (is_published = true or exists (select 1 from public.profiles where profiles.id = (select auth.uid()) and profiles.role = 'admin'));
create policy blog_posts_insert_admin on public.blog_posts for insert to authenticated
  with check (exists (select 1 from public.profiles where profiles.id = (select auth.uid()) and profiles.role = 'admin'));
create policy blog_posts_update_admin on public.blog_posts for update to authenticated
  using (exists (select 1 from public.profiles where profiles.id = (select auth.uid()) and profiles.role = 'admin'))
  with check (exists (select 1 from public.profiles where profiles.id = (select auth.uid()) and profiles.role = 'admin'));
create policy blog_posts_delete_admin on public.blog_posts for delete to authenticated
  using (exists (select 1 from public.profiles where profiles.id = (select auth.uid()) and profiles.role = 'admin'));

-- ── formation_reviews ──
drop policy if exists formation_reviews_owner_write on public.formation_reviews;
drop policy if exists formation_reviews_public_read on public.formation_reviews;
drop policy if exists formation_reviews_select on public.formation_reviews;
drop policy if exists formation_reviews_insert_own on public.formation_reviews;
drop policy if exists formation_reviews_update_own on public.formation_reviews;
drop policy if exists formation_reviews_delete_own on public.formation_reviews;
create policy formation_reviews_select on public.formation_reviews for select to public
  using (is_public = true or (select auth.uid()) = user_id);
create policy formation_reviews_insert_own on public.formation_reviews for insert to public
  with check ((select auth.uid()) = user_id);
create policy formation_reviews_update_own on public.formation_reviews for update to public
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy formation_reviews_delete_own on public.formation_reviews for delete to public
  using ((select auth.uid()) = user_id);

-- ── lesson_feedback ──
drop policy if exists lesson_feedback_owner_write on public.lesson_feedback;
drop policy if exists lesson_feedback_authenticated_read on public.lesson_feedback;
drop policy if exists lesson_feedback_select on public.lesson_feedback;
drop policy if exists lesson_feedback_insert_own on public.lesson_feedback;
drop policy if exists lesson_feedback_update_own on public.lesson_feedback;
drop policy if exists lesson_feedback_delete_own on public.lesson_feedback;
-- (lire les siens est inclus dans « tout compte connecté »)
create policy lesson_feedback_select on public.lesson_feedback for select to public
  using ((select auth.uid()) is not null);
create policy lesson_feedback_insert_own on public.lesson_feedback for insert to public
  with check ((select auth.uid()) = user_id);
create policy lesson_feedback_update_own on public.lesson_feedback for update to public
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy lesson_feedback_delete_own on public.lesson_feedback for delete to public
  using ((select auth.uid()) = user_id);

-- ── sos_feedback ──
drop policy if exists sos_feedback_admin_all on public.sos_feedback;
drop policy if exists sos_feedback_authenticated_insert on public.sos_feedback;
drop policy if exists sos_feedback_owner_read on public.sos_feedback;
drop policy if exists sos_feedback_select on public.sos_feedback;
drop policy if exists sos_feedback_insert on public.sos_feedback;
drop policy if exists sos_feedback_update_admin on public.sos_feedback;
drop policy if exists sos_feedback_delete_admin on public.sos_feedback;
create policy sos_feedback_select on public.sos_feedback for select to public
  using ((select auth.uid()) = user_id or exists (select 1 from public.profiles where profiles.id = (select auth.uid()) and profiles.role = 'admin'));
create policy sos_feedback_insert on public.sos_feedback for insert to public
  with check (((select auth.uid()) is not null and (select auth.uid()) = user_id) or exists (select 1 from public.profiles where profiles.id = (select auth.uid()) and profiles.role = 'admin'));
create policy sos_feedback_update_admin on public.sos_feedback for update to public
  using (exists (select 1 from public.profiles where profiles.id = (select auth.uid()) and profiles.role = 'admin'))
  with check (exists (select 1 from public.profiles where profiles.id = (select auth.uid()) and profiles.role = 'admin'));
create policy sos_feedback_delete_admin on public.sos_feedback for delete to public
  using (exists (select 1 from public.profiles where profiles.id = (select auth.uid()) and profiles.role = 'admin'));

