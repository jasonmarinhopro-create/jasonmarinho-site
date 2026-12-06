-- Offre des pros (06/12/2026) : droits du serveur sur les 2 tables de la migration 205.
-- Le projet ne donne plus d'office les droits aux nouvelles tables (voir
-- lib/admin/migration-grants.test.ts) : service_role n'avait que REFERENCES,
-- TRIGGER, TRUNCATE, donc ni lecture ni écriture. Aucun droit pour anon ni
-- authenticated : ces tables ne se lisent que par le serveur (coordonnées des
-- hôtes, registre SIRET et téléphone). Rejouable.
grant select, insert, update, delete on table public.pro_identifiants to service_role;
grant select, insert, update, delete on table public.contacts_coordonnees to service_role;
revoke all on table public.pro_identifiants from anon, authenticated;
revoke all on table public.contacts_coordonnees from anon, authenticated;
