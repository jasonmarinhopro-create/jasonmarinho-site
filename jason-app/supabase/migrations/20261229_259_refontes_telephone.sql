-- 29/12/2026 : annonces Airbnb, téléphone facultatif du client pour l'appeler s'il bloque. Rejouable.
alter table public.refontes_clients add column if not exists telephone text;
notify pgrst, 'reload schema';
