-- Commentaires LinkedIn (21/12/2026) : la page entreprise Guidhôte publie sur
-- LinkedIn ; ses commentaires sont relevés et répondus comme ceux de Meta.
alter table public.social_comments drop constraint if exists social_comments_platform_check;
alter table public.social_comments add constraint social_comments_platform_check
  check (platform in ('facebook', 'instagram', 'linkedin'));
