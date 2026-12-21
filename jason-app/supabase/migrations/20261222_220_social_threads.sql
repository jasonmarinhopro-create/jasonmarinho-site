-- Threads (22/12/2026) : le compte Threads de Guidhôte publie une version
-- courte des posts Instagram ; ses réponses sont relevées et répondues comme
-- les commentaires des autres réseaux.
alter table public.social_accounts drop constraint if exists social_accounts_platform_check;
alter table public.social_accounts add constraint social_accounts_platform_check
  check (platform in ('facebook', 'instagram', 'linkedin', 'threads', 'pinterest', 'x', 'tiktok'));
alter table public.social_comments drop constraint if exists social_comments_platform_check;
alter table public.social_comments add constraint social_comments_platform_check
  check (platform in ('facebook', 'instagram', 'linkedin', 'threads'));
