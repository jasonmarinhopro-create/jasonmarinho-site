-- 29/12/2026 : annonces Airbnb, suivi du client (compte, annonce, co-hôte, demandes, notes)
-- et lien de parrainage privé de Jason. Rejouable.
-- Le suivi est rangé avec le prénom et l'e-mail : jamais dans public.refontes, que Claude lit.
alter table public.refontes_clients add column if not exists suivi jsonb not null default '{}';
alter table public.refontes_reglages add column if not exists lien_parrainage text;
notify pgrst, 'reload schema';
