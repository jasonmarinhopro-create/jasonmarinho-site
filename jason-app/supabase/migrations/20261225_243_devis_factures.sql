-- Page Facturation des pros (25/12/2026) : le pro note qu'un devis accepté est
-- facturé dans son outil. Même droits que le reste du devis (RLS inchangée).
alter table public.pro_documents add column if not exists facture_at timestamptz;
