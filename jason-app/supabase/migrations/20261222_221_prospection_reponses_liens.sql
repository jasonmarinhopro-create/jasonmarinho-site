-- Prospection (22/12/2026, Jason) :
-- 1. Texte des réponses des pros : extrait de la dernière réponse lue dans la
--    boîte (IMAP) et son objet, pour savoir quoi répondre (Contacts, Réponses à traiter).
-- 2. Prospection de liens (backlinks) : sites qui pourraient faire un lien vers
--    guidhote.fr, suivis à part des pros. Aucun envoi automatique : Jason écrit
--    lui-même depuis sa boîte (brouillon proposé).
-- Service role seulement (RLS activée sans politique), comme les autres tables de prospection.

alter table public.outreach_contacts add column if not exists reply_excerpt text;
alter table public.outreach_contacts add column if not exists reply_subject text;

create table if not exists public.backlink_cibles (
  id uuid primary key default gen_random_uuid(),
  nom text not null,
  domaine text not null,
  url text,
  categorie text not null default 'autre',
  angle text,
  email text,
  contact_url text,
  dr integer,
  statut text not null default 'a_contacter'
    check (statut in ('a_contacter', 'contacte', 'a_repondu', 'lien_obtenu', 'refuse', 'ecarte')),
  lien_url text,
  notes text,
  contacte_le date,
  relance_le date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index if not exists backlink_cibles_domaine_key on public.backlink_cibles (lower(domaine));
alter table public.backlink_cibles enable row level security;
grant select, insert, update, delete on public.backlink_cibles to service_role;

-- Première liste (22/12/2026) : 40 sites repérés par recherche web, autorité
-- Ahrefs relevée avec l'outil gratuit. Sans e-mail ici (dépôt public) : page de
-- contact seulement. Rejouable : un domaine déjà présent n'est pas réinséré.
insert into public.backlink_cibles (nom, domaine, url, categorie, angle, contact_url, dr) values
  ('Eldorado Immobilier', 'eldorado-immobilier.com', 'https://eldorado-immobilier.com/taxe-de-sejour-location-saisonniere', 'blog_lcd', 'Leur article taxe de séjour renvoie vers des sources générales : proposer mes tarifs officiels commune par commune (60 villes) comme source à citer, ou un article invité « taxe de séjour 2027 : ce qui change »', 'https://eldorado-immobilier.com/politique-de-confidentialite-et-mentions-legales', 49),
  ('Investissement-Locatif.com', 'investissement-locatif.com', 'https://www.investissement-locatif.com/location-saisonniere-courte-duree.html', 'media', 'Citer mes guides de ville et calculateurs (rentabilité LCD, taxe de séjour) dans leur dossier location saisonnière', 'https://www.investissement-locatif.com/contactez-moi.html', 68),
  ('Mediaterranee (guides)', 'mediaterranee.com', 'https://www.mediaterranee.com/index.php/guides/loi-le-meur-ce-qui-change-pour-les-meubles-de-tourisme-et-les-loueurs-airbnb', 'media', 'Leur guide loi Le Meur : proposer mes pages de ville (règles locales, taxe de séjour Nice, Marseille, Montpellier) en lien complémentaire', null, 43),
  ('Touch Stay (blog FR)', 'touchstay.com', 'https://touchstay.com/fr/blog/regles-reglementations-location-courte-duree', 'logiciel', 'Leur guide des règles LCD : ajouter mes guides de ville France comme ressource locale ; article invité sur la réglementation française 2027', 'https://touchstay.com/fr/blog', 73),
  ('PriceLabs (blog FR)', 'pricelabs.co', 'https://hello.pricelabs.co/fr/blog/leaders-location-courte-duree-en-france/', 'logiciel', 'Publient des listes d''acteurs et de ressources LCD en France (leaders, podcasts) : demander l''ajout de Guidhôte comme ressource gratuite (guides de ville, taxe de séjour, formations)', 'https://hello.pricelabs.co/fr/blog/', 74),
  ('Minut (blog FR)', 'minut.com', 'https://www.minut.com/fr/blog/formation-conciergerie-airbnb-plusieurs-solutions-existent', 'logiciel', 'Leur article sur les formations LCD : ajouter mes formations gratuites pour hôtes à la liste', 'https://www.minut.com/fr/blog', 67),
  ('Guesty (blog FR)', 'guesty.com', 'https://www.guesty.com/fr/blog/meilleures-formations-conciergerie/', 'logiciel', 'Leur comparatif des formations conciergerie en France : proposer d''y ajouter mes formations gratuites', 'https://www.guesty.com/fr/blog/', 78),
  ('Smoobu (guides FR)', 'smoobu.com', 'https://www.smoobu.com/fr/guides/airbnb/', 'logiciel', 'Guides Airbnb pour propriétaires : citer mon taxe de séjour officielle par ville et mes guides de ville ; article invité réglementation française', 'https://www.smoobu.com/fr/guides/airbnb/', 85),
  ('Hostaway (guide taxe de séjour France)', 'hostaway.com', 'https://www.hostaway.com/fr/vacation-rental-guide/tourist-tax/france/', 'logiciel', 'Leur page taxe de séjour France renvoie au simulateur général : proposer mes tarifs officiels par commune comme source détaillée', 'https://www.hostaway.com/fr/vacation-rental-guide/tourist-tax/france/', 75),
  ('Holidu Magazine (hôtes)', 'holidu.fr', 'https://www.holidu.fr/magazine/taxe-de-sejour-comment-affecte-les-loueurs', 'logiciel', 'Article taxe de séjour (contexte 2024-2025) : proposer mon page à jour 2027 par ville comme lien de mise à jour', 'https://www.holidu.fr/magazine/c/hotes', 59),
  ('Hostfully (blog FR)', 'hostfully.com', 'https://www.hostfully.com/fr/ressources/blog/', 'logiciel', 'Article invité « louer en courte durée en France : les règles ville par ville » avec lien vers mes guides', 'https://www.hostfully.com/fr/ressources/blog/', 78),
  ('Your.Rentals (blog LCD)', 'your.rentals', 'https://your.rentals/fr/blog/', 'logiciel', 'Article invité sur la taxe de séjour ou la loi Le Meur avec mes chiffres par ville', 'https://your.rentals/fr/blog/', 63),
  ('Welkeys (blog)', 'welkeys.com', 'https://www.welkeys.com/blog/conciergerie-airbnb-taxe-de-sejour', 'conciergerie', 'Leur article taxe de séjour invite à vérifier auprès de la commune : proposer mes tarifs officiels par ville comme lien pratique', 'https://www.welkeys.com/blog', 51),
  ('GuestReady (blog FR)', 'guestready.com', 'https://www.guestready.com/fr/blog/taxe-de-sejour-airbnb/', 'conciergerie', 'Article taxe de séjour : citer mes tarifs officiels par commune ; présents dans plusieurs de mes villes, citer mes guides de ville dans leurs pages locales', 'https://www.guestready.com/fr/blog/', 63),
  ('Houst (blog FR)', 'houst.com', 'https://www.houst.com/blog/guide-fonctionnement-airbnb-pour-proprietaire', 'conciergerie', 'Guide propriétaire Airbnb : ajouter mes calculateurs et guides de ville en ressources', 'https://www.houst.com/blog/guide-fonctionnement-airbnb-pour-proprietaire', 61),
  ('YourHostHelper (réseau de conciergeries)', 'yourhosthelper.com', 'https://yourhosthelper.com/en/blog-conciergerie-gestion-locative/', 'conciergerie', 'Réseau national avec des articles par ville (Bordeaux, Villeurbanne, Caen…) : lier mes guides de ville correspondants ; badge si leurs agences rejoignent l''annuaire des conciergeries', 'https://yourhosthelper.com/en/blog-conciergerie-gestion-locative/', 32),
  ('Rental Scale-Up (FR)', 'rentalscaleup.com', 'https://www.rentalscaleup.com/fr/', 'media', 'Média LCD pro : proposer mes chiffres publics (/chiffres, taxe de séjour par ville) pour un article sur le marché français, ou une interview', 'https://www.rentalscaleup.com/fr/', 65),
  ('Hospitality ON (rubrique location meublée)', 'hospitality-on.com', 'https://hospitality-on.com/fr/location-meublee/2eme-rendez-vous-des-pros-de-la-location-saisonniere-pour-marquer-levolution-du', 'media', 'Rubrique location meublée : proposer mes chiffres par ville (annonces, taxe de séjour) pour un article ; attention, communiqués réservés aux hôteliers', 'https://hospitality-on.com/fr/tendances/1-contacts', 65),
  ('Tendance Hôtellerie', 'tendancehotellerie.fr', 'https://www.tendancehotellerie.fr/soumettez-vos-articles/2119-article/soumettre-gratuitement-un-article-educatif', 'media', 'Rubrique « soumettre gratuitement un article éducatif » : article sur la taxe de séjour 2027 des meublés (les communiqués, eux, sont payants)', 'https://www.tendancehotellerie.fr/soumettez-vos-articles/formulaires/205-article/moi-contacter', 72),
  ('TourMaG', 'tourmag.com', 'https://www.tourmag.com/Location-de-vacances-l-UNPLV-veut-creer-des-passerelles-avec-les-autres-acteurs-du-tourisme_a57346.html', 'media', 'Couvre la location de vacances : proposer mes chiffres (taxe de séjour par ville, nombre de pros) pour une brève', 'https://www.tourmag.com/pages/Qui-sommes-nous_ap7758.html', 74),
  ('L''Echo touristique', 'lechotouristique.com', 'https://www.lechotouristique.com/article/meubles-touristiques-le-splm-lance-deux-recours-contre-paris', 'media', 'Suit l''actualité des meublés touristiques : proposer mes données par ville pour un article', 'https://www.lechotouristique.com/article/contacter-l-echo-touristique,45667', 72),
  ('Finance Héros', 'finance-heros.fr', 'https://finance-heros.fr/hostnfly-avis/', 'media', 'Publie des guides LCD et conciergeries : citer mes calculateurs et la taxe de séjour officielle dans leurs dossiers LCD', null, 73),
  ('Propulse by CA (Crédit Agricole)', 'propulsebyca.fr', 'https://propulsebyca.fr/idees-business/chambre-hotes/marche-chambre-hote-gite', 'media', 'Études de marché chambre d''hôtes / conciergerie : citer mes chiffres et mes guides pour se lancer comme source', 'https://propulsebyca.fr/idees-business/conciergerie/devenir-concierge-airbnb', 71),
  ('PAP.fr (espace bailleur)', 'pap.fr', 'https://www.pap.fr/bailleur/choisir-investissement/immobilier-comment-reussir-l-ouverture-d-un-gite-de-francer/a17449', 'media', 'Espace bailleur : citer mon taxe de séjour par ville ou mes formations obligatoires dans leurs articles location saisonnière', null, 75),
  ('Mysweetimmo', 'mysweetimmo.com', 'https://www.mysweetimmo.com/2025/07/18/rendez-vous-a-saint-malo-les-18-et-19-septembre-pour-les-22ᵉ-rencontres-de-limmobilier-de-loisirs/', 'media', 'Média immobilier qui couvre la location de vacances : proposer mes chiffres LCD par ville', null, 72),
  ('Nopillo (blog LMNP)', 'nopillo.com', 'https://nopillo.com/blog', 'logiciel', 'Blog LMNP : article invité ou lien vers mes calculateurs (micro-BIC, rentabilité) et guides fiscaux', 'https://nopillo.com/blog', 42),
  ('Qlower (blog)', 'qlower.com', 'https://www.qlower.com/blog/fiscalite-airbnb-revenus-courte-duree', 'logiciel', 'Article fiscalité Airbnb : ajouter mes calculateurs et la taxe de séjour par ville en ressources', 'https://www.qlower.com/blog/fiscalite-airbnb-revenus-courte-duree', 44),
  ('Perlib', 'perlib.fr', 'https://perlib.fr/articles/declaration-revenus-airbnb-petit-guide-pour-hotes-astucieux', 'media', 'Guide déclaration des revenus Airbnb : lien vers mes calculateurs fiscaux', null, 56),
  ('Le Triplex (podcast LCD)', 'podcast.ausha.co', 'https://podcast.ausha.co/le-triplex', 'podcast', 'Épisode invité (Jason : guides de ville, taxe de séjour, annuaire des pros) ; lien dans la description. Note : la note 87 est celle d''Ausha, un lien de page d''épisode transmet peu', 'https://podcast.ausha.co/le-triplex', 87),
  ('Investir Simple (podcast)', 'investirsimple.com', 'https://podcast.ausha.co/investir-simple/103-tripler-ses-revenus-locatifs-grace-a-la-lcd-avec-mathieu-de-superhote', 'podcast', 'A déjà reçu des invités LCD : proposer un épisode sur les règles locales et la taxe de séjour, lien vers Guidhôte', null, 25),
  ('Gîtes de France', 'gites-de-france.com', 'https://www.gites-de-france.com/fr/espace-presse', 'association', 'Réseau de propriétaires : proposer mes guides gratuits (taxe de séjour, formations obligatoires) dans leurs ressources ou relais départementaux', 'https://www.gites-de-france.com/fr/espace-presse', 82),
  ('Clévacances', 'clevacances.com', 'https://www.clevacances.com/en/actualites/246-how-to-choose-your-holiday-accommodation-our-advice-experts', 'association', 'Label avec base documentaire fiscale et réglementaire pour adhérents : proposer mes pages taxe de séjour et calculateurs comme ressource', null, 76),
  ('SPLM (Syndicat des Professionnels de la Location Meublée)', 'splm-france.fr', 'https://www.splm-france.fr', 'association', 'Syndicat des pros de la location meublée : proposer mes chiffres publics et l''annuaire gratuit des pros à leurs membres', null, 40),
  ('ADN Tourisme', 'adn-tourisme.fr', 'https://www.adn-tourisme.fr', 'association', 'Fédération des offices de tourisme : présenter les pages taxe de séjour officielles par ville comme outil à relayer aux offices', null, 73),
  ('Office de Tourisme Métropolitain Nice Côte d''Azur (espace partenaires)', 'explorenicecotedazur.com', 'https://www.explorenicecotedazur.com/espaces-professionnels/espace-partenaires/', 'office_tourisme', 'Espace pour propriétaires de meublés : ajouter mon guide de ville Nice et mon page taxe de séjour Nice à leurs liens utiles', 'https://www.explorenicecotedazur.com/espaces-professionnels/espace-partenaires/', 74),
  ('Saint-Tropez Tourisme (espace pros)', 'sainttropeztourisme.com', 'https://www.sainttropeztourisme.com/fr/espace-pro/classement-meuble-tourisme-saint-tropez/', 'office_tourisme', 'Page classement des meublés : proposer mes ressources gratuites (formations obligatoires, calculateurs) en liens utiles', null, 67),
  ('Saint-Malo Tourisme (espace pro hébergeurs)', 'saint-malo-tourisme.com', 'https://www.saint-malo-tourisme.co.uk/pro-press/espace-pro/accommodation-info', 'office_tourisme', 'Espace pro hébergeurs : ajouter mon guide de ville / taxe de séjour Saint-Malo (si la ville est couverte) aux liens utiles', null, 71),
  ('MPM Tourisme (OTI Méditerranée Porte des Maures)', 'mpmtourisme.com', 'https://www.mpmtourisme.com/sites/mpmtourisme.com/files/page/6542/20260209guideduloueurv3.pdf', 'office_tourisme', 'Espace loueurs et guide du loueur 2026 : proposer mes ressources gratuites pour loueurs particuliers en liens utiles', null, 54),
  ('Office de Tourisme de Gujan-Mestras (espace pro)', 'gujanmestras.com', 'https://www.gujanmestras.com/espace-pro/', 'office_tourisme', 'Espace pros loueurs avec taxe de séjour : proposer mes guides gratuits (formations obligatoires, calculateurs) en liens utiles', 'https://www.gujanmestras.com/espace-pro/', 51),
  ('Hosting Academy', 'hosting-academy.fr', 'https://hosting-academy.fr', 'formation', 'École en ligne (titre RNCP gestionnaire de meublés de tourisme) : proposer mes guides de ville et taxe de séjour comme ressources pour leurs élèves', null, 25)
on conflict do nothing;
