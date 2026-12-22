-- Réglages d'une publication par réseau (22/12/2026, audit des réseaux) :
-- { "first_comment": "…" } : le lien publié en premier commentaire (Facebook,
-- LinkedIn) au lieu de la légende ; { "topic_tag": "…", "poll": ["A", "B"] } :
-- sujet et sondage natifs de Threads.
alter table public.social_post_targets add column if not exists options jsonb;
