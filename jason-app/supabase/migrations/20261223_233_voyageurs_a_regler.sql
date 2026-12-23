-- Mes voyageurs : ce que l'hôte a passé dans « À régler » (23/12/2026,
-- demande de Jason : « c'est fait » ou « je ne peux pas vérifier »).
-- Ex. {"contact":"impossible","nationalite":"inconnue","signale":"vu:degradation"}
-- Droits et RLS : ceux de la table. Rejouable.
alter table public.voyageurs add column if not exists a_regler jsonb not null default '{}'::jsonb;
