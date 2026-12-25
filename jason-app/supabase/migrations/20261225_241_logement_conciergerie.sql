-- Logement géré en conciergerie : c'est l'hôte qui le dit (25/12/2026, Jason).
-- null = pas de réponse : le logement compte comme le sien.
alter table public.logements add column if not exists gere_conciergerie boolean;
comment on column public.logements.gere_conciergerie is 'true = géré pour un propriétaire (honoraires seulement dans Mes finances), false = à l''hôte ou à sa famille, null = pas de réponse, compté comme à l''hôte';
