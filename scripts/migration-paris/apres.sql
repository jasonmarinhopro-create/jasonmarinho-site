-- Migration Londres -> Paris : ce que la copie CLI ne reprend pas (schémas auth et storage).
drop trigger if exists on_auth_user_created on auth.users;
CREATE TRIGGER on_auth_user_created AFTER INSERT ON auth.users FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();
drop policy if exists chez_nous_images_delete_own on storage.objects;
drop policy if exists chez_nous_images_insert_own on storage.objects;
drop policy if exists social_post_media_delete_own on storage.objects;
drop policy if exists social_post_media_insert_own on storage.objects;
create policy chez_nous_images_delete_own on storage.objects as PERMISSIVE for DELETE to public using (((bucket_id = 'chez-nous-images'::text) AND ((auth.uid())::text = (storage.foldername(name))[1])));
create policy chez_nous_images_insert_own on storage.objects as PERMISSIVE for INSERT to public with check (((bucket_id = 'chez-nous-images'::text) AND ((auth.uid())::text = (storage.foldername(name))[1])));
create policy social_post_media_delete_own on storage.objects as PERMISSIVE for DELETE to public using (((bucket_id = 'social-post-media'::text) AND ((auth.uid())::text = (storage.foldername(name))[1])));
create policy social_post_media_insert_own on storage.objects as PERMISSIVE for INSERT to public with check (((bucket_id = 'social-post-media'::text) AND ((auth.uid())::text = (storage.foldername(name))[1])));
-- Adresses des fichiers : ancien projet -> nouveau
update public.social_posts set media_urls = array(select replace(u, 'xwucstjxoehyjnlrzrky.supabase.co', 'fitgkkbnsveneofcungz.supabase.co') from unnest(media_urls) u) where array_to_string(media_urls, ' ') like '%xwucstjxoehyjnlrzrky%';
update public.social_post_targets set media_override = array(select replace(u, 'xwucstjxoehyjnlrzrky.supabase.co', 'fitgkkbnsveneofcungz.supabase.co') from unnest(media_override) u) where array_to_string(media_override, ' ') like '%xwucstjxoehyjnlrzrky%';
update public.photographers set logo_url = replace(logo_url, 'xwucstjxoehyjnlrzrky.supabase.co', 'fitgkkbnsveneofcungz.supabase.co') where logo_url like '%xwucstjxoehyjnlrzrky%';
update public.cleaners set logo_url = replace(logo_url, 'xwucstjxoehyjnlrzrky.supabase.co', 'fitgkkbnsveneofcungz.supabase.co') where logo_url like '%xwucstjxoehyjnlrzrky%';
select pg_notify('pgrst', 'reload schema');
