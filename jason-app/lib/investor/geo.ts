// Département → ancienne région (niveau des statistiques Eurostat, NUTS 2)
const REGIONS: Record<string, string> = {
  FR10: '75 77 78 91 92 93 94 95', FRB0: '18 28 36 37 41 45', FRC1: '21 58 71 89', FRC2: '25 39 70 90',
  FRD1: '14 50 61', FRD2: '27 76', FRE1: '59 62', FRE2: '02 60 80', FRF1: '67 68', FRF2: '08 10 51 52', FRF3: '54 55 57 88',
  FRG0: '44 49 53 72 85', FRH0: '22 29 35 56', FRI1: '24 33 40 47 64', FRI2: '19 23 87', FRI3: '16 17 79 86',
  FRJ1: '11 30 34 48 66', FRJ2: '09 12 31 32 46 65 81 82', FRK1: '03 15 43 63', FRK2: '01 07 26 38 42 69 73 74',
  FRL0: '04 05 06 13 83 84', FRM0: '2A 2B', FRY1: '971', FRY2: '972', FRY3: '973', FRY4: '974', FRY5: '976',
}
export const NUTS2: Record<string, string> = Object.fromEntries(Object.entries(REGIONS).flatMap(([r, d]) => d.split(' ').map(x => [x, r])))

/** Arrondissements de Paris, Lyon et Marseille → la ville entière */
export const VILLE_MERE = (c: string) => /^751\d\d$/.test(c) ? '75056' : /^6938\d$/.test(c) ? '69123' : /^132\d\d$/.test(c) ? '13055' : c

/** Villes de lib/lcd/market-benchmarks.ts → code INSEE (jamais par le nom : « Nice » ou « Tours » ont des homonymes partiels) */
export const REPERES_2024: Record<string, string> = {
  Paris: '75056', Marseille: '13055', Lyon: '69123', Bordeaux: '33063', Nice: '06088', Toulouse: '31555', Strasbourg: '67482', Nantes: '44109',
  Montpellier: '34172', Lille: '59350', Rennes: '35238', Annecy: '74010', 'La Rochelle': '17300', Cannes: '06029', Biarritz: '64122',
  'Aix-en-Provence': '13001', Avignon: '84007', Dijon: '21231', Reims: '51454', Tours: '37261', Carcassonne: '11069', 'Saint-Malo': '35288',
  Honfleur: '14333', Deauville: '14220', 'Saint-Tropez': '83119', Chamonix: '74056', Antibes: '06004',
}
