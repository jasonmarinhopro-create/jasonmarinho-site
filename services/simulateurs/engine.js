// Engine partagé pour les calculateurs publics LCD.
// Données alignées sur jason-app/lib/lcd/market-benchmarks.ts (sources publiques :
// DGE Mémento Tourisme 2024, INSEE, CRT régionaux pour FR ; INE + Turismo de
// Portugal 2024 pour PT). Synchroniser lors d'une mise à jour annuelle.

(function (root) {
  'use strict'

  // ─── Benchmarks marché : 25 villes FR + 12 villes PT ─────────────────────
  var CITY_BENCHMARKS = [
    // France
    { ville: 'Paris',           pays: 'FR', occ: 70, adr: 198, revpar: 43500, ouvert: 314, saisonHaute: [5,6,7,8,9],     source: 'AirDNA, octobre 2026', part: [6.4, 6.0, 7.3, 9.3, 9.4, 10.7, 9.3, 7.9, 9.1, 9.6, 7.2, 7.8] },
    { ville: 'Marseille',       pays: 'FR', occ: 66, adr: 102, revpar: 20800, ouvert: 308, saisonHaute: [6,7,8,9],       source: 'AirDNA, septembre 2026', part: [3.4, 4.6, 4.5, 6.9, 8.9, 11.1, 17.0, 19.9, 9.9, 6.3, 3.1, 4.4] },
    { ville: 'Lyon',            pays: 'FR', occ: 63, adr: 94, revpar: 19800, ouvert: 333, saisonHaute: [4,5,6,9,10,11], source: 'AirDNA, août 2026' },
    { ville: 'Bordeaux',        pays: 'FR', occ: 64, adr: 106, revpar: 21900, ouvert: 324, saisonHaute: [5,6,7,8,9],     source: 'AirDNA, août 2026' },
    { ville: 'Nice',            pays: 'FR', occ: 69, adr: 143, revpar: 28600, ouvert: 290, saisonHaute: [5,6,7,8,9],     source: 'AirDNA, août 2026', part: [3.4, 4.6, 4.5, 6.9, 8.9, 11.1, 17.0, 19.9, 9.9, 6.3, 3.1, 4.4] },
    { ville: 'Toulouse',        pays: 'FR', occ: 67, adr: 68,  revpar: 15500, ouvert: 340, saisonHaute: [5,6,9,10],      source: 'AirDNA, septembre 2026' },
    { ville: 'Strasbourg',      pays: 'FR', occ: 58, adr: 117, revpar: 13500, ouvert: 199, saisonHaute: [6,7,8,11,12],   source: 'AirDNA, juin 2026', part: [4.0, 4.3, 4.7, 8.0, 8.7, 8.8, 10.6, 11.8, 8.3, 8.6, 6.9, 15.2] },
    { ville: 'Nantes',          pays: 'FR', occ: 62, adr: 67, revpar: 13800, ouvert: 332, saisonHaute: [5,6,7,8,9],     source: 'AirDNA, octobre 2026' },
    { ville: 'Montpellier',     pays: 'FR', occ: 67, adr: 71, revpar: 15500, ouvert: 326, saisonHaute: [5,6,7,8,9],     source: 'AirDNA, octobre 2026' },
    { ville: 'Lille',           pays: 'FR', occ: 54, adr: 75,  revpar: 14800, saisonHaute: [4,5,6,9,10,11], source: 'CRT Hauts-de-France 2024' },
    { ville: 'Rennes',          pays: 'FR', occ: 60, adr: 68, revpar: 7300, ouvert: 179, saisonHaute: [5,6,7,8,9],     source: 'AirDNA, décembre 2026' },
    { ville: 'Annecy',          pays: 'FR', occ: 66, adr: 147, revpar: 30400, ouvert: 314, saisonHaute: [6,7,8,12,1,2],  source: 'AirDNA, septembre 2026' },
    { ville: 'La Rochelle',     pays: 'FR', occ: 61, adr: 98, revpar: 17500, ouvert: 293, saisonHaute: [5,6,7,8,9],     source: 'AirDNA, octobre 2026', part: [3.1, 3.9, 4.3, 7.8, 8.7, 8.9, 17.6, 22.8, 8.2, 6.1, 4.0, 4.6] },
    { ville: 'Cannes',          pays: 'FR', occ: 50, adr: 217, revpar: 29100, ouvert: 268, saisonHaute: [5,6,7,8,9],     source: 'AirDNA, 2026', part: [3.4, 4.6, 4.5, 6.9, 8.9, 11.1, 17.0, 19.9, 9.9, 6.3, 3.1, 4.4] },
    { ville: 'Biarritz',        pays: 'FR', occ: 66, adr: 160, revpar: 28300, ouvert: 268, saisonHaute: [6,7,8,9],       source: 'AirDNA, août 2026', part: [2.9, 3.5, 3.9, 6.8, 8.1, 9.1, 18.3, 24.0, 8.9, 6.1, 3.7, 4.5] },
    { ville: 'Aix-en-Provence', pays: 'FR', occ: 64, adr: 112, revpar: 22500, ouvert: 315, saisonHaute: [5,6,7,8,9],     source: 'AirDNA, septembre 2026', part: [3.4, 4.6, 4.5, 6.9, 8.9, 11.1, 17.0, 19.9, 9.9, 6.3, 3.1, 4.4] },
    { ville: 'Avignon',         pays: 'FR', occ: 56, adr: 103,  revpar: 7600, ouvert: 132, saisonHaute: [6,7,8],         source: 'AirDNA, mai 2026', part: [3.4, 4.6, 4.5, 6.9, 8.9, 11.1, 17.0, 19.9, 9.9, 6.3, 3.1, 4.4] },
    { ville: 'Dijon',           pays: 'FR', occ: 50, adr: 75,  revpar: 13700, saisonHaute: [5,6,9,10,11],   source: 'CRT Bourgogne-Franche-Comté 2024' },
    { ville: 'Reims',           pays: 'FR', occ: 54, adr: 80,  revpar: 15800, saisonHaute: [5,6,7,8,9,12],  source: 'CRT Grand Est 2024' },
    { ville: 'Tours',           pays: 'FR', occ: 52, adr: 72,  revpar: 13700, saisonHaute: [5,6,7,8,9],     source: 'CRT Centre-Val de Loire 2024' },
    { ville: 'Saint-Malo',      pays: 'FR', occ: 62, adr: 115, revpar: 21500, ouvert: 301, saisonHaute: [6,7,8,9],       source: 'AirDNA, août 2026', part: [2.9, 3.6, 3.9, 7.5, 8.9, 9.7, 17.3, 22.2, 9.1, 6.3, 3.7, 4.8] },
    { ville: 'Honfleur',        pays: 'FR', occ: 50, adr: 125, revpar: 19600, ouvert: 314, saisonHaute: [4,5,6,7,8,9],   source: 'AirDNA, septembre 2026', part: [2.7, 3.8, 3.8, 8.4, 10.0, 10.0, 16.9, 20.2, 8.4, 6.7, 4.0, 5.1] },
    { ville: 'Deauville',       pays: 'FR', occ: 46, adr: 160, revpar: 22400, ouvert: 304, saisonHaute: [4,5,6,7,8,9],   source: 'AirDNA, août 2026', part: [2.7, 3.8, 3.8, 8.4, 10.0, 10.0, 16.9, 20.2, 8.4, 6.7, 4.0, 5.1] },
    { ville: 'Saint-Tropez',    pays: 'FR', occ: 51, adr: 472, revpar: 25200, ouvert: 105, saisonHaute: [6,7,8,9],       source: 'AirDNA, mai 2026', part: [3.4, 4.6, 4.5, 6.9, 8.9, 11.1, 17.0, 19.9, 9.9, 6.3, 3.1, 4.4] },
    { ville: 'Chamonix',        pays: 'FR', occ: 59, adr: 248, revpar: 42000, ouvert: 287, saisonHaute: [12,1,2,3,7,8],  source: 'AirDNA, août 2026', part: [8.8, 11.5, 8.8, 6.4, 6.0, 7.5, 11.5, 13.7, 6.7, 5.7, 4.5, 9.0] },
    { ville: 'Antibes',         pays: 'FR', occ: 60, adr: 115, revpar: 25100, saisonHaute: [5,6,7,8,9],     source: "CRT Côte d'Azur 2024" },
    // 10/11/2026 : villes qui avaient une étude de revenus mais pas de place
    // ici (l'estimateur leur donnait la moyenne nationale). Chiffres et sources
    // repris de leur page (scripts/generate-city-revenue-articles.mjs).
    { ville: 'Cassis',          pays: 'FR', occ: 61, adr: 209, revpar: 36200, ouvert: 284, saisonHaute: [4,5,6,7,8,9,10],  source: 'AirDNA, septembre 2026', part: [3.4, 4.6, 4.5, 6.9, 8.9, 11.1, 17.0, 19.9, 9.9, 6.3, 3.1, 4.4] },
    { ville: 'Carcassonne',     pays: 'FR', occ: 49, adr: 103,  revpar: 9900, ouvert: 196, saisonHaute: [5,6,7,8,9],       source: 'AirDNA, 2026', part: [3.3, 4.0, 3.9, 6.7, 7.8, 9.1, 17.9, 24.0, 8.4, 6.0, 3.7, 5.2] },
    { ville: 'La Baule',        pays: 'FR', occ: 35, adr: 158, revpar: 12200, ouvert: 220, saisonHaute: [6,7,8,9],         source: 'AirROI, octobre 2026', part: [3.8, 4.3, 4.6, 7.6, 9.0, 9.9, 15.7, 19.8, 8.1, 7.1, 4.8, 5.3] },
    { ville: 'Le Touquet',      pays: 'FR', occ: 44, adr: 170, revpar: 23200, ouvert: 310, saisonHaute: [4,5,6,7,8,9,10],  source: 'AirDNA, 2026', part: [4.7, 5.6, 6.0, 8.9, 9.3, 9.0, 12.6, 13.7, 8.5, 8.1, 6.1, 7.3] },
    { ville: 'Megève',          pays: 'FR', occ: 46, adr: 368, revpar: 40300, ouvert: 238, saisonHaute: [12,1,2,3,7,8],    source: 'AirDNA, septembre 2026' },
    // Stations (29/12/2026) : « ouvert » = nuits réellement proposées par an, déduites du revenu annuel moyen par logement
    // relevé par AirDNA (revenu / prix / occupation). Sans lui, 365 nuits, le prix de la saison gonflerait tout.
    { ville: 'Courchevel',      pays: 'FR', occ: 57, adr: 730, revpar: 72800, ouvert: 175, saisonHaute: [12,1,2,3,4], source: 'AirDNA, 2026' },
    { ville: "Val d'Isère",     pays: 'FR', occ: 60, adr: 520, revpar: 25000, ouvert: 80, saisonHaute: [12,1,2,3,4,7,8], source: 'AirDNA, juin 2026' },
    // Portugal
    { ville: 'Lisboa',          pays: 'PT', occ: 70, adr: 124, revpar: 29200, ouvert: 337, saisonHaute: [4,5,6,7,8,9,10],    source: 'AirDNA, octobre 2026', part: [4.9, 5.5, 7.1, 9.1, 9.8, 9.5, 11.2, 11.9, 9.8, 9.8, 5.8, 5.7] },
    { ville: 'Porto',           pays: 'PT', occ: 68, adr: 106,  revpar: 24300, ouvert: 337, saisonHaute: [4,5,6,7,8,9,10],    source: 'AirDNA, septembre 2026' },
    { ville: 'Faro',            pays: 'PT', occ: 65, adr: 90,  revpar: 21400, saisonHaute: [5,6,7,8,9],         source: 'Turismo Algarve 2024' },
    { ville: 'Coimbra',         pays: 'PT', occ: 55, adr: 65,  revpar: 13100, saisonHaute: [5,6,7,8,9],         source: 'Turismo Centro 2024' },
    { ville: 'Braga',           pays: 'PT', occ: 50, adr: 60,  revpar: 11000, saisonHaute: [5,6,7,8,9],         source: 'Turismo Norte 2024' },
    { ville: 'Funchal',         pays: 'PT', occ: 57, adr: 244, revpar: 45500, ouvert: 327, saisonHaute: [3,4,5,6,7,8,9,10],  source: 'AirROI, octobre 2026', part: [4.7, 5.6, 6.9, 9.4, 9.2, 9.2, 11.8, 11.4, 9.9, 9.7, 6.1, 6.3] },
    { ville: 'Évora',           pays: 'PT', occ: 52, adr: 70,  revpar: 13300, saisonHaute: [4,5,6,9,10],        source: 'Turismo Alentejo 2024' },
    { ville: 'Cascais',         pays: 'PT', occ: 68, adr: 130, revpar: 32300, saisonHaute: [5,6,7,8,9],         source: 'Turismo Lisboa Cascais 2024' },
    { ville: 'Ericeira',        pays: 'PT', occ: 65, adr: 95,  revpar: 22500, saisonHaute: [5,6,7,8,9],         source: 'Turismo Oeste 2024' },
    { ville: 'Aveiro',          pays: 'PT', occ: 58, adr: 75,  revpar: 15900, saisonHaute: [5,6,7,8,9],         source: 'Turismo Centro 2024' },
    { ville: 'Albufeira',       pays: 'PT', occ: 68, adr: 105, revpar: 26100, saisonHaute: [5,6,7,8,9],         source: 'Turismo Algarve 2024' },
    { ville: 'Lagos',           pays: 'PT', occ: 65, adr: 100, revpar: 23700, saisonHaute: [5,6,7,8,9],         source: 'Turismo Algarve 2024' },
    // Espagne
    { ville: 'Madrid',          pays: 'ES', occ: 71, adr: 138, revpar: 33100, ouvert: 338, saisonHaute: [3,4,5,9,10,11],     source: 'AirDNA, 2026', part: [7.2, 6.8, 7.9, 9.4, 9.4, 8.7, 8.5, 7.9, 8.5, 9.5, 8.0, 8.3] },
    { ville: 'Barcelona',       pays: 'ES', occ: 74, adr: 170, revpar: 42600, ouvert: 338, saisonHaute: [4,5,6,7,8,9,10],    source: 'AirDNA, décembre 2026' },
    { ville: 'Sevilla',         pays: 'ES', occ: 67, adr: 146,  revpar: 33200, ouvert: 339, saisonHaute: [3,4,5,10,11,12],    source: 'AirDNA, octobre 2026' },
    { ville: 'Valencia',        pays: 'ES', occ: 71, adr: 119,  revpar: 28400, ouvert: 336, saisonHaute: [3,4,5,6,7,8,9],     source: 'AirDNA, septembre 2026' },
    { ville: 'Málaga',          pays: 'ES', occ: 65, adr: 95,  revpar: 22500, saisonHaute: [4,5,6,7,8,9,10],    source: 'Turismo Costa del Sol 2024' },
    { ville: 'Bilbao',          pays: 'ES', occ: 58, adr: 85,  revpar: 18000, saisonHaute: [5,6,7,8,9],          source: 'Turismo Bizkaia 2024' },
    { ville: 'Granada',         pays: 'ES', occ: 58, adr: 75,  revpar: 15900, saisonHaute: [3,4,5,10,11],        source: 'Turismo Andalucía 2024' },
    { ville: 'Palma',           pays: 'ES', occ: 70, adr: 130, revpar: 33200, saisonHaute: [4,5,6,7,8,9,10],    source: 'AETIB Turismo Illes Balears 2024' },
    { ville: 'Ibiza',           pays: 'ES', occ: 62, adr: 210, revpar: 47500, saisonHaute: [5,6,7,8,9],          source: 'AETIB Turismo Illes Balears 2024' },
    { ville: 'San Sebastián',   pays: 'ES', occ: 64, adr: 125, revpar: 29200, saisonHaute: [6,7,8,9],             source: 'Turismo Euskadi 2024' },
    // Italie
    { ville: 'Roma',            pays: 'IT', occ: 69, adr: 170, revpar: 39000, ouvert: 332, saisonHaute: [3,4,5,6,9,10,11],    source: 'AirDNA, septembre 2026', part: [4.3, 5.4, 6.9, 9.5, 10.2, 10.0, 10.0, 9.0, 9.9, 11.7, 6.4, 6.7] },
    { ville: 'Milano',          pays: 'IT', occ: 68, adr: 135, revpar: 33500, saisonHaute: [3,4,5,6,9,10,11],    source: 'ENIT + Comune Milano 2024' },
    { ville: 'Firenze',         pays: 'IT', occ: 65, adr: 167, revpar: 35300, ouvert: 325, saisonHaute: [4,5,6,9,10],          source: 'AirDNA, octobre 2026' },
    { ville: 'Venezia',         pays: 'IT', occ: 75, adr: 170, revpar: 46500, saisonHaute: [3,4,5,6,7,9,10],      source: 'Regione Veneto Turismo + APT Venezia 2024' },
    { ville: 'Napoli',          pays: 'IT', occ: 62, adr: 80,  revpar: 18100, saisonHaute: [4,5,6,9,10],          source: 'Regione Campania Turismo 2024' },
    { ville: 'Torino',          pays: 'IT', occ: 58, adr: 85,  revpar: 18000, saisonHaute: [4,5,9,10,11,12,1],    source: 'Turismo Torino 2024' },
    { ville: 'Bologna',         pays: 'IT', occ: 64, adr: 95,  revpar: 22200, saisonHaute: [3,4,5,9,10,11],       source: 'APT Servizi Emilia-Romagna 2024' },
    { ville: 'Verona',          pays: 'IT', occ: 62, adr: 100, revpar: 22600, saisonHaute: [4,5,6,7,9,10],        source: 'Verona Garda OGD 2024' },
    { ville: 'Cagliari',        pays: 'IT', occ: 60, adr: 90,  revpar: 19700, saisonHaute: [5,6,7,8,9],           source: 'ENIT Sardegna 2024' },
    { ville: 'Palermo',         pays: 'IT', occ: 58, adr: 75,  revpar: 15900, saisonHaute: [4,5,6,9,10],          source: 'Regione Siciliana Turismo 2024' },
    // Belgique
    { ville: 'Bruxelles',       pays: 'BE', occ: 67, adr: 108,  revpar: 24300, ouvert: 336, saisonHaute: [4,5,6,7,9,10,12],     source: 'AirDNA, novembre 2026', part: [6.1, 6.7, 7.6, 9.2, 9.4, 8.5, 9.6, 9.6, 7.9, 9.0, 7.1, 9.2] },
    { ville: 'Brugge',          pays: 'BE', occ: 70, adr: 130, revpar: 33200, saisonHaute: [4,5,6,7,8,9,12],      source: 'Westtoer + Statbel 2024' },
    { ville: 'Gent',            pays: 'BE', occ: 65, adr: 95,  revpar: 22500, saisonHaute: [4,5,6,7,8,9],          source: 'Visit Gent + Toerisme Vlaanderen 2024' },
    { ville: 'Antwerpen',       pays: 'BE', occ: 60, adr: 95,  revpar: 20800, saisonHaute: [4,5,6,7,8,9,12],      source: 'Toerisme Vlaanderen 2024' },
    { ville: 'Liège',           pays: 'BE', occ: 55, adr: 70,  revpar: 14100, saisonHaute: [5,6,7,8,12],           source: 'Visit Wallonia 2024' },
    // Allemagne
    { ville: 'Berlin',          pays: 'DE', occ: 69, adr: 129,  revpar: 28700, ouvert: 323, saisonHaute: [4,5,6,7,8,9,12],      source: 'AirDNA, novembre 2026', part: [5.1, 6.4, 6.7, 8.8, 9.2, 9.2, 10.6, 9.6, 9.0, 10.0, 7.6, 7.9] },
    { ville: 'München',         pays: 'DE', occ: 57, adr: 138, revpar: 23600, ouvert: 300, saisonHaute: [4,5,6,7,8,9,10,12],   source: 'AirDNA, décembre 2026' },
    { ville: 'Hamburg',         pays: 'DE', occ: 62, adr: 95,  revpar: 21500, saisonHaute: [5,6,7,8,9,12],         source: 'Hamburg Tourismus + DZT 2024' },
    { ville: 'Köln',            pays: 'DE', occ: 58, adr: 85,  revpar: 18000, saisonHaute: [4,5,6,7,8,9,12],      source: 'KölnTourismus + DZT 2024' },
    { ville: 'Frankfurt am Main', pays: 'DE', occ: 62, adr: 115, revpar: 26000, saisonHaute: [3,4,5,9,10,11],      source: 'Tourismus+Congress Frankfurt + DZT 2024' },
    // Pays-Bas (Amsterdam : max 30 nuits/an par particulier — restriction stricte)
    { ville: 'Amsterdam',       pays: 'NL', occ: 66, adr: 234, revpar: 43200, ouvert: 279, saisonHaute: [4,5,6,7,8,9,12],      source: 'AirDNA, octobre 2026', part: [3.3, 3.7, 5.4, 12.4, 10.0, 10.0, 13.5, 14.5, 8.5, 9.0, 4.3, 5.5] },
    { ville: 'Rotterdam',       pays: 'NL', occ: 62, adr: 95,  revpar: 21500, saisonHaute: [5,6,7,8,9],            source: 'Rotterdam Partners + CBS 2024' },
    { ville: 'Den Haag',        pays: 'NL', occ: 58, adr: 85,  revpar: 18000, saisonHaute: [5,6,7,8,9],            source: 'The Hague Convention Bureau + CBS 2024' },
    { ville: 'Utrecht',         pays: 'NL', occ: 60, adr: 90,  revpar: 19700, saisonHaute: [4,5,6,7,8,9],          source: 'Utrecht Marketing + CBS 2024' },
    { ville: 'Eindhoven',       pays: 'NL', occ: 55, adr: 75,  revpar: 15100, saisonHaute: [4,5,6,9,10],            source: 'Eindhoven Tourism + CBS 2024' },
    // Autriche
    { ville: 'Wien',            pays: 'AT', occ: 46, adr: 145,  revpar: 18900, ouvert: 283, saisonHaute: [4,5,6,7,8,9,12],      source: 'AirROI, septembre 2026', part: [5.6, 5.5, 6.4, 10.0, 8.7, 8.5, 9.5, 9.8, 8.0, 8.8, 7.8, 11.5] },
    { ville: 'Salzburg',        pays: 'AT', occ: 70, adr: 125, revpar: 31900, saisonHaute: [6,7,8,12,1,2],         source: 'SalzburgerLand + Statistik Austria 2024' },
    { ville: 'Innsbruck',       pays: 'AT', occ: 65, adr: 105, revpar: 24900, saisonHaute: [12,1,2,3,7,8],          source: 'Innsbruck Tourismus + Statistik Austria 2024' },
    { ville: 'Graz',            pays: 'AT', occ: 58, adr: 75,  revpar: 15900, saisonHaute: [5,6,7,8,9],            source: 'Graz Tourismus + Statistik Austria 2024' },
    { ville: 'Hallstatt',       pays: 'AT', occ: 72, adr: 145, revpar: 38100, saisonHaute: [5,6,7,8,9,12],         source: 'Salzkammergut Tourismus 2024' },
    // Suisse (ADR converti CHF → EUR ~0.95)
    { ville: 'Zürich',          pays: 'CH', occ: 65, adr: 175, revpar: 41500, saisonHaute: [5,6,7,8,9,12],         source: 'Zürich Tourismus + OFS 2024' },
    { ville: 'Genève',          pays: 'CH', occ: 68, adr: 195, revpar: 48400, saisonHaute: [4,5,6,7,8,9,10],       source: 'Genève Tourisme + OFS 2024' },
    { ville: 'Bern',            pays: 'CH', occ: 58, adr: 145, revpar: 30700, saisonHaute: [5,6,7,8,9],             source: 'Bern Welcome + OFS 2024' },
    { ville: 'Lausanne',        pays: 'CH', occ: 62, adr: 160, revpar: 36200, saisonHaute: [5,6,7,8,9],             source: 'Lausanne Tourisme + OFS 2024' },
    { ville: 'Interlaken',      pays: 'CH', occ: 70, adr: 170, revpar: 43400, saisonHaute: [6,7,8,12,1,2,3],         source: 'Interlaken Tourismus + OFS 2024' },
  ]

  var COUNTRY_AVG = {
    FR: { occ: 52, adr: 85,  source: 'DGE Mémento Tourisme 2024 + INSEE' },
    PT: { occ: 60, adr: 80,  source: 'INE + Turismo de Portugal 2024' },
    ES: { occ: 60, adr: 90,  source: 'INE Encuesta de Ocupación Apartamentos Turísticos 2024' },
    IT: { occ: 58, adr: 95,  source: 'ISTAT + ENIT 2024' },
    BE: { occ: 55, adr: 85,  source: 'Statbel + offices régionaux 2024' },
    DE: { occ: 58, adr: 90,  source: 'DZT + Statistisches Bundesamt 2024' },
    NL: { occ: 60, adr: 100, source: 'CBS Statistics Netherlands + NBTC 2024' },
    AT: { occ: 62, adr: 95,  source: 'Statistik Austria + Österreich Werbung 2024' },
    CH: { occ: 60, adr: 165, source: 'OFS + Suisse Tourisme 2024 (CHF→EUR ≈0.95)' },
  }

  var COUNTRY_LABELS = {
    FR: { flag: '🇫🇷', label: 'France' },
    PT: { flag: '🇵🇹', label: 'Portugal' },
    ES: { flag: '🇪🇸', label: 'Espagne' },
    IT: { flag: '🇮🇹', label: 'Italie' },
    BE: { flag: '🇧🇪', label: 'Belgique' },
    DE: { flag: '🇩🇪', label: 'Allemagne' },
    NL: { flag: '🇳🇱', label: 'Pays-Bas' },
    AT: { flag: '🇦🇹', label: 'Autriche' },
    CH: { flag: '🇨🇭', label: 'Suisse' },
  }

  // ─── Multipliers pour ajustement par caractéristiques bien ────────────────
  // Indicatifs, alignés sur les observations marché LCD (différentiel typique
  // observé sur Airbnb/Booking entre studio et T3+ dans une même ville).
  var TYPE_MULT = { studio: 0.75, t1: 0.85, t2: 1.00, t3: 1.15, maison: 1.30 }
  var CHAMBRES_MULT = { 0: 0.85, 1: 0.90, 2: 1.00, 3: 1.15, 4: 1.30 }

  // Mode d'exploitation : impact sur occupation annuelle
  // Toute l'année = full ; saisonnier été/hiver = 3 mois forts ; weekends = ~30%
  var MODE_MULT = {
    'toute-annee': 1.00,
    'saisonnier-ete': 0.45,
    'saisonnier-hiver': 0.45,
    'weekends': 0.30,
  }

  // Coefficient saisonnier mensuel (haute / neutre / basse)
  var SEASON_COEF = { high: 1.25, neutral: 1.00, low: 0.85 }

  // Ajustement par canal de réservation (impact net sur le PRIX AFFICHÉ
  // recommandé, pour compenser ou capturer la commission)
  // Airbnb prélève 15,5 % côté hôte (frais d'hôte unique dans l'EEE depuis
  // le 13/10/2026, avant : ~3 % hôte + frais voyageur). Booking ~15 %. Direct = 0 %.
  var CHANNEL_ADJ = {
    airbnb: 1.18,   // affiche +18 % pour neutraliser la commission hôte de 15,5 %
    booking: 1.18,  // affiche +18% pour neutraliser la commission Booking
    direct: 0.95,   // -5% : tu peux te permettre légèrement moins cher (pas de commission)
    mix: 1.12,      // moyenne pondérée Airbnb / Booking / direct
  }

  // ─── Helpers ──────────────────────────────────────────────────────────────
  function norm(s) {
    if (!s) return ''
    return String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, ' ').trim()
  }

  function findCity(ville, pays) {
    pays = (pays || 'FR').toUpperCase()
    if (!ville) return null
    var t = norm(ville)
    var exact = CITY_BENCHMARKS.filter(function (b) { return b.pays === pays && norm(b.ville) === t })[0]
    if (exact) return exact
    var partial = CITY_BENCHMARKS.filter(function (b) {
      return b.pays === pays && (t.indexOf(norm(b.ville)) !== -1 || norm(b.ville).indexOf(t) !== -1)
    })[0]
    return partial || null
  }

  function citiesByCountry(pays) {
    return CITY_BENCHMARKS.filter(function (b) { return b.pays === pays }).sort(function (a, b) {
      return a.ville.localeCompare(b.ville, 'fr')
    })
  }

  // ─── Estimateur de revenus ────────────────────────────────────────────────
  function estimateRevenue(input) {
    // input = { pays, ville, typeLogement, nbChambres, mode }
    var bench = findCity(input.ville, input.pays)
    var baseOcc, baseAdr, sourceLabel
    if (bench) {
      baseOcc = bench.occ / 100
      baseAdr = bench.adr
      sourceLabel = bench.source
    } else {
      var avg = COUNTRY_AVG[input.pays] || COUNTRY_AVG.FR
      baseOcc = avg.occ / 100
      baseAdr = avg.adr
      sourceLabel = avg.source + ' (moyenne du pays, ville pas encore dans mes données)'
    }

    var typeMult = TYPE_MULT[input.typeLogement] || 1.00
    var chambresMult = CHAMBRES_MULT[Math.min(4, Math.max(0, input.nbChambres || 0))] || 1.00
    var modeMult = MODE_MULT[input.mode] || 1.00

    var adjustedAdr = baseAdr * typeMult * chambresMult
    var adjustedOcc = Math.min(0.95, baseOcc * modeMult)
    var ouvert = (bench && bench.ouvert) || 365
    var revenuAnnuel = Math.round(adjustedAdr * ouvert * adjustedOcc)

    // Fourchette : ±20% pour refléter l'incertitude (météo, événements,
    // qualité du bien, photos, prix concurrent, etc.)
    var revLow = Math.round(revenuAnnuel * 0.80)
    var revHigh = Math.round(revenuAnnuel * 1.20)

    // Breakdown mensuel
    var monthly = []
    var totalUnitWeight = 0
    var unitWeights = []
    for (var m = 1; m <= 12; m++) {
      var w = (bench && bench.saisonHaute.indexOf(m) !== -1) ? 1.3
            : ouvert < 200 ? 0.15
            : ouvert < 365 ? 0.5
            : (Math.abs(6.5 - m) > 4.5 ? 0.7 : 1.0)
      unitWeights.push(w)
      totalUnitWeight += w
    }
    // « part » : répartition réelle des nuits de la région en 2025 (Eurostat), quand elle est connue
    if (bench && bench.part) { unitWeights = bench.part; totalUnitWeight = unitWeights.reduce(function (a, b) { return a + b }, 0) }
    for (var i = 0; i < 12; i++) {
      var revMonth = Math.round(revenuAnnuel * (unitWeights[i] / totalUnitWeight))
      monthly.push({ month: i + 1, revenu: revMonth, isHigh: bench && bench.saisonHaute.indexOf(i + 1) !== -1 })
    }

    return {
      bench: bench,
      city: bench ? bench.ville : (input.ville || 'Ville inconnue'),
      adr: Math.round(adjustedAdr),
      occupation: Math.round(adjustedOcc * 100),
      ouvert: ouvert,
      revenuAnnuel: revenuAnnuel,
      revenuLow: revLow,
      revenuHigh: revHigh,
      monthly: monthly,
      source: sourceLabel,
      // RevPAR théorique
      revpar: Math.round(adjustedAdr * adjustedOcc),
    }
  }

  // ─── Calculateur de prix ──────────────────────────────────────────────────
  function calculatePrice(input) {
    // input = { pays, ville, typeLogement, nbChambres, month (1-12), channel }
    var bench = findCity(input.ville, input.pays)
    var baseAdr, sourceLabel, saisonHaute
    if (bench) {
      baseAdr = bench.adr
      sourceLabel = bench.source
      saisonHaute = bench.saisonHaute
    } else {
      var avg = COUNTRY_AVG[input.pays] || COUNTRY_AVG.FR
      baseAdr = avg.adr
      sourceLabel = avg.source + ' (moyenne pays)'
      saisonHaute = [6, 7, 8, 9]
    }

    var typeMult = TYPE_MULT[input.typeLogement] || 1.00
    var chambresMult = CHAMBRES_MULT[Math.min(4, Math.max(0, input.nbChambres || 0))] || 1.00
    // Station ouverte surtout en haute saison (moins de 200 nuits) : le prix moyen est déjà celui de la haute saison
    var adjustedAdr = baseAdr * typeMult * chambresMult / (bench && bench.ouvert < 200 ? SEASON_COEF.high : 1)

    var monthCoef = saisonHaute.indexOf(input.month) !== -1 ? SEASON_COEF.high
                  : Math.abs(6.5 - input.month) > 4.5 ? SEASON_COEF.low
                  : SEASON_COEF.neutral
    var channelMult = CHANNEL_ADJ[input.channel] || 1.00

    var basePrice = Math.round(adjustedAdr * monthCoef * channelMult)
    var weekPrice = Math.round(basePrice * 0.92)
    var weekendPrice = Math.round(basePrice * 1.20)
    var minPrice = Math.round(basePrice * 0.75)
    var maxPrice = Math.round(basePrice * 1.45)

    // Prix par mois sur l'année entière
    var yearPricing = []
    for (var m = 1; m <= 12; m++) {
      var c = saisonHaute.indexOf(m) !== -1 ? SEASON_COEF.high
            : Math.abs(6.5 - m) > 4.5 ? SEASON_COEF.low
            : SEASON_COEF.neutral
      yearPricing.push({
        month: m,
        price: Math.round(adjustedAdr * c * channelMult),
        weekend: Math.round(adjustedAdr * c * channelMult * 1.20),
        isHigh: saisonHaute.indexOf(m) !== -1,
      })
    }

    return {
      bench: bench,
      city: bench ? bench.ville : (input.ville || 'Ville inconnue'),
      basePrice: basePrice,
      weekPrice: weekPrice,
      weekendPrice: weekendPrice,
      minPrice: minPrice,
      maxPrice: maxPrice,
      marketAdr: Math.round(baseAdr),
      adjustedAdr: Math.round(adjustedAdr),
      yearPricing: yearPricing,
      source: sourceLabel,
    }
  }

  // Exposer en global
  root.JMCalc = {
    CITIES: CITY_BENCHMARKS,
    COUNTRY_AVG: COUNTRY_AVG,
    COUNTRY_LABELS: COUNTRY_LABELS,
    findCity: findCity,
    citiesByCountry: citiesByCountry,
    estimateRevenue: estimateRevenue,
    calculatePrice: calculatePrice,
    MONTHS: ['Janvier','Février','Mars','Avril','Mai','Juin','Juillet','Août','Septembre','Octobre','Novembre','Décembre'],
    MONTHS_SHORT: ['Jan','Fév','Mar','Avr','Mai','Jun','Jul','Aoû','Sep','Oct','Nov','Déc'],
  }
})(window);
