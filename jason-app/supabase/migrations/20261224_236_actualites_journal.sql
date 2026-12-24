-- Journal de l'hôte (page Actualités, 24/12/2026) : ce que l'hôte fait, ville,
-- feuilleton, fiche du Guide et date à retenir de chaque actualité.
-- `summary` reste le texte complet (lettre, espaces des pros). Rejouable.
alter table public.actualites
  add column if not exists fait text,
  add column if not exists action text,
  add column if not exists ville text,
  add column if not exists sujet text,
  add column if not exists fiche text,
  add column if not exists deadline_texte text,
  add column if not exists deadline_note text;

-- Actualités récentes complétées d'après leur texte publié (rien d'écrasé si déjà rempli)
update public.actualites a set
  fait = coalesce(a.fait, v.fait), action = coalesce(a.action, v.action), ville = coalesce(a.ville, v.ville),
  sujet = coalesce(a.sujet, v.sujet), fiche = coalesce(a.fiche, v.fiche),
  deadline_date = coalesce(a.deadline_date, v.deadline_date::date),
  deadline_texte = coalesce(a.deadline_texte, v.deadline_texte), deadline_note = coalesce(a.deadline_note, v.deadline_note)
from (values
  ('abefa2fc-090f-4546-9769-9a0181a65632'::uuid, 'Le budget 2027 a été adopté le 18 décembre par l''Assemblée, par le 49.3. Selon les premières analyses, il plafonne l''amortissement des meublés en LMNP au réel dès 2027, et le report de l''amortissement non déduit disparaît. Les sources ne disent pas encore toutes la même chose pour les logements déjà loués, et le Conseil constitutionnel doit se prononcer.'::text, 'Attends le texte définitif avant de changer de régime ou de vendre, puis refais ta simulation avec ton comptable. Au micro-BIC, tu n''es pas concerné.'::text, null::text, 'budget-2027-amortissement-lmnp'::text, 'gites-fiscalite'::text, null::text, null::text, null::text),
  ('b944fc6f-4f7b-4ca3-be09-774acbdd7a8f'::uuid, 'Le Conseil de Paris a voté des règles plus strictes pour transformer un logement en meublé de tourisme. Dans certains secteurs, 1 m² transformé devra être compensé par 4 m² de logement, surtout dans Paris Centre et les 8e, 9e, 10e et 18e arrondissements. La limite de 90 nuits par an pour une résidence principale ne change pas.'::text, 'Si tu as un projet à Paris, vérifie ton secteur sur paris.fr avant de t''engager.'::text, 'Paris'::text, null::text, 'gites-permis'::text, null::text, null::text, null::text),
  ('719e25af-9dda-480b-ac06-539208294319'::uuid, 'Le conseil municipal de Nice a voté le 17 décembre un encadrement plus strict : les autorisations dans les secteurs à quotas passeraient de 691 à 365 en 2027. Ce n''est pas définitif : la Métropole doit encore se prononcer, pour une entrée en vigueur prévue au 1er mars 2027. Un syndicat de loueurs annonce des recours.'::text, 'Si tu loues à Nice, regarde si ton autorisation est temporaire, et quand elle expire.'::text, 'Nice'::text, null::text, 'gites-permis'::text, '2027-03-01'::text, 'Nice : nouveaux quotas prévus'::text, 'Pas encore définitif'::text),
  ('9873ed98-0e21-44b0-a124-a0c1924858e7'::uuid, 'Vrbo, la maison mère d''Abritel, change ses règles d''annonce à partir de février 2027. L''arrivée devra être possible au plus tard à 16 h, et le départ à 10 h ou plus tard. Les tâches demandées aux voyageurs seront encadrées, comme chez Airbnb. Recouvrir un jacuzzi, par exemple, reste permis.'::text, 'Si tu es sur Abritel, relis tes horaires et ta liste de tâches de départ. Vérifie dans ton espace partenaire si ton annonce en France est concernée.'::text, null::text, null::text, 'commun-avis'::text, '2027-02-01'::text, 'Relis tes horaires Abritel'::text, 'Arrivée à 16 h au plus tard, départ dès 10 h'::text),
  ('fb4f97d7-2d08-4d58-b637-f71f67676a4f'::uuid, 'Selon les données Airbnb de décembre 2026, la Vendée est la région française la plus demandée pour les séjours d''hiver, devant les massifs alpins.'::text, 'Relis ton annonce avant les vacances de février. Si tu loues en montagne, vérifie tes tarifs et ta visibilité.'::text, null::text, null::text, 'commun-pricing'::text, null::text, null::text, null::text),
  ('4ffbc421-c1bf-4a12-aefd-da4e658018d0'::uuid, null::text, null::text, null::text, null::text, 'commun-taxe-sejour'::text, null::text, null::text, null::text),
  ('2e2c550b-0bb8-42ff-9fa1-f28f10fd7fad'::uuid, 'Au régime réel, ton exercice comptable se clôture le 31 décembre. Ta liasse fiscale sera à déposer au printemps 2027.'::text, 'Réunis tes factures 2026 : travaux, mobilier, charges de copropriété, intérêts d''emprunt.'::text, null::text, null::text, 'gites-fiscalite'::text, '2026-12-31'::text, 'Réunis tes factures 2026'::text, 'Si tu es au régime réel'::text),
  ('22800637-987c-4c94-ab7f-5a71ddd5865f'::uuid, null::text, null::text, 'Nantes'::text, null::text, 'gites-permis'::text, '2027-01-01'::text, 'Nantes : 90 nuits par an'::text, 'Pour ta résidence principale'::text),
  ('5e85b464-8c92-4c40-a8a1-306080c2ddc5'::uuid, 'Depuis le 1er décembre 2026, Booking.com inclut la taxe de séjour dans les paiements en ligne traités par son service de paiement. Les voyageurs la règlent donc en réservant. Tu peux vérifier ou désactiver cette option dans ton extranet.'::text, 'Si tu utilises les paiements Booking.com, ne demande plus la taxe à l''arrivée pour ces réservations, et préviens la personne qui accueille à ta place.'::text, null::text, null::text, 'commun-taxe-sejour'::text, null::text, null::text, null::text),
  ('77b45aba-b3af-4b3f-ab2b-f192123b7618'::uuid, null::text, null::text, 'Nice'::text, null::text, 'gites-permis'::text, null::text, null::text, null::text),
  ('a9080d5a-f02d-42e6-8be9-2b6de9320657'::uuid, 'Ton classement meublé de tourisme est valable 5 ans. Classé en janvier 2022 ou avant, il arrive à échéance en janvier 2027 ou avant. Sans renouvellement, tu perds le label et l''abattement de 50 % qui va avec, jusqu''à 83 600 € de recettes.'::text, 'Contacte un organisme agréé pour la visite de contrôle : le délai peut être de plusieurs semaines.'::text, null::text, null::text, 'gites-fiscalite'::text, '2027-01-01'::text, 'Vérifie la date de ton classement'::text, 'Si tu as été classé début 2022'::text),
  ('7143d31e-e99c-4b60-958d-ee3d821e1280'::uuid, 'En 2026, si tes recettes de courte durée dépassent 23 000 €, tu dois des cotisations Urssaf en plus des prélèvements sociaux, même en LMNP. Ne pas t''affilier expose à une régularisation sur les années concernées.'::text, 'Regarde ton total de l''année. Si tu passes ce seuil pour la première fois, rapproche-toi de l''Urssaf.'::text, null::text, null::text, 'gites-fiscalite'::text, null::text, null::text, null::text),
  ('397728b0-40f7-4df5-ad3f-241e1ac82a5f'::uuid, 'Une annonce Airbnb qui impose des tâches de ménage, ou des règles ajoutées après la réservation, peut être signalée. Tu as au moins 20 jours pour corriger ou faire appel, avec un seul recours par règle. Les contrôles se poursuivent jusqu''en mars 2027.'::text, 'Relis les règles de ta maison et retire les tâches de ménage imposées.'::text, null::text, 'airbnb-taches-de-depart'::text, 'commun-avis'::text, null::text, null::text, null::text),
  ('73b0ec4d-9539-436b-bd95-a2b90d5f4a41'::uuid, null::text, null::text, null::text, 'airbnb-taches-de-depart'::text, null::text, null::text, null::text, null::text),
  ('834e48dd-6f16-4bd0-8d75-2c65816d985e'::uuid, null::text, null::text, null::text, 'airbnb-taches-de-depart'::text, null::text, null::text, null::text, null::text),
  ('8de65f10-7f8a-42e6-a6d5-2be40a3f2325'::uuid, 'Declaloc, le téléservice national attendu au 4e trimestre 2026, doit remplacer la déclaration en mairie. À son ouverture, chaque meublé de tourisme devra y obtenir un numéro d''enregistrement national. Si ta mairie t''a donné un numéro depuis mai 2026, tu auras quelques mois pour le renouveler.'::text, 'Suis l''ouverture du service sur entreprises.gouv.fr.'::text, null::text, null::text, 'gites-obligations'::text, null::text, null::text, null::text),
  ('f7892dbe-7486-45b7-8bdd-24d06d22eb1b'::uuid, 'Au troisième trimestre 2026, les nuitées réservées sur Airbnb progressent de 16 % sur un an. L''option « Réserver maintenant, payer plus tard » contribue à cette hausse, mais s''accompagne d''un risque d''annulations tardives.'::text, 'Si tu proposes cette option, vérifie ta politique d''annulation : un créneau libéré l''hiver est difficile à relouer.'::text, null::text, null::text, 'commun-pricing'::text, null::text, null::text, null::text),
  ('9ea4a30b-1e55-40a2-a386-0c1ca7828020'::uuid, 'Pour tes réservations en direct, tu collectes toi-même la taxe de séjour et tu la reverses à ta commune. Certaines demandent un versement par trimestre, d''autres un par an.'::text, 'Vérifie le calendrier de ta commune sur son portail ou auprès de ta mairie.'::text, null::text, null::text, 'commun-taxe-sejour'::text, null::text, null::text, null::text),
  ('3cd38b4a-3abc-4809-932d-ffac5bf5534b'::uuid, 'Une assurance habitation classique peut ne pas couvrir un séjour de location saisonnière. En cas de sinistre, ton assureur peut refuser de payer si tu n''as pas déclaré ton activité. Les protections des plateformes ne remplacent pas ta propre assurance.'::text, 'Demande à ton assureur si tes locations de courte durée sont bien couvertes.'::text, null::text, null::text, 'direct-assurance'::text, null::text, null::text, null::text),
  ('ec914a62-6ace-432c-8a91-72872cce9111'::uuid, 'Les communes peuvent limiter la location de ta résidence principale à 90 nuits par an, contre 120 en règle générale. Un dépassement t''expose à des sanctions.'::text, 'Compte tes nuits louées en 2026 avant le 31 décembre, et vérifie la règle de ta commune.'::text, null::text, null::text, 'gites-permis'::text, '2026-12-31'::text, 'Compte tes nuits louées en 2026'::text, 'Si tu loues ta résidence principale'::text)
) as v(id, fait, action, ville, sujet, fiche, deadline_date, deadline_texte, deadline_note)
where a.id = v.id;

-- Feuilleton du budget 2027
update public.actualites set sujet = 'budget-2027-amortissement-lmnp'
where sujet is null and id in (
  'e911bafd-ea9c-41ae-9b69-4f1df12df0c4',
  '1a1f6991-a926-4db0-849a-fe9dfa173e17',
  '008ac1d4-692f-4917-962e-54987ab4359f',
  'efbcdfd9-f8cb-47c7-b905-3b45905010bd',
  'bf4f55c9-6717-4e4e-8b4b-f123727b06ef',
  '3c5730ab-6f22-4eda-b75d-b0b2e72d8ed7',
  '9253dcfb-b863-4b1c-8e32-25a0adec35a4',
  '1a100bd0-bf68-4b9a-9286-2507fdee0c03',
  '93745abf-8c48-4ac2-bdf2-1edf917af0d3',
  '0b809a6d-12c0-46da-8878-751e218541a4'
);

notify pgrst, 'reload schema';
