-- Vues des Shorts YouTube (22/12/2026) : lues avec une clé d'API publique
-- (videos.list, statistics), sans connexion OAuth ni audit de Google.
alter table public.social_post_targets add column if not exists view_count integer;
