-- 29/12/2026 : vitesse réelle du site vitrine. Temps avant que le contenu
-- principal soit visible (LCP, en millisecondes), envoyé par nav.js avec le
-- temps passé. Un nombre, rien qui identifie une personne. Rejouable.
alter table public.site_visits add column if not exists lcp_ms integer;
