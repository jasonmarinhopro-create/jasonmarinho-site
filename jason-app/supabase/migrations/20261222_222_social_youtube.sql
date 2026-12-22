-- YouTube (22/12/2026) : la chaîne Guidhôte publie les Reels en Shorts.
alter table public.social_accounts drop constraint if exists social_accounts_platform_check;
alter table public.social_accounts add constraint social_accounts_platform_check
  check (platform in ('facebook', 'instagram', 'linkedin', 'threads', 'youtube', 'pinterest', 'x', 'tiktok'));
