-- 29/12/2026 : refonte ou création d'annonce, date du dernier message « crée ton compte
-- et invite-moi comme co-hôte » envoyé depuis l'admin. Rejouable.
alter table public.refontes add column if not exists invitation_at timestamptz;
notify pgrst, 'reload schema';
