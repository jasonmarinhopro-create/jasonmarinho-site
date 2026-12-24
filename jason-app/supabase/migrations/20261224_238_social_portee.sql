-- Portée des publications (24/12/2026, Jason : « se questionner pourquoi il n'y a
-- pas plus de clics ») : sans le nombre de personnes touchées, on ne sait pas si un
-- post n'est pas vu, ou vu sans plaire. Lu par les API Instagram, Threads et LinkedIn.
alter table public.social_post_targets add column if not exists reach_count integer;
alter table public.social_post_targets add column if not exists save_count integer;
alter table public.social_post_targets add column if not exists share_count integer;
