-- Relance « fiche incomplète » (09/12/2026, Jason) : date du dernier e-mail envoyé
-- depuis l'admin Pros à un pro dont la fiche n'apparaît pas (photo, présentation…).
-- Sert à afficher « relancé il y a … » et à éviter deux relances le même jour.
alter table public.photographers add column if not exists relance_fiche_at timestamptz;
alter table public.cleaners add column if not exists relance_fiche_at timestamptz;
alter table public.depannage_pros add column if not exists relance_fiche_at timestamptz;
