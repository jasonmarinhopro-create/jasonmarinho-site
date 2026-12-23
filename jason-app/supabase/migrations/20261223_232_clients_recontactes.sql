-- Mes clients : date du dernier « Écrire » depuis « À recontacter »
-- (23/12/2026). La personne sort de la liste pendant quelque temps
-- (lib/pros/carnet.ts). Droits et RLS : ceux de la table. Rejouable.
alter table public.pro_clients add column if not exists recontacte_at timestamptz;
