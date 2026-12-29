// Grille 2026 de la taxe de séjour d'une ville, d'après la base officielle de
// la DGFiP (données DELTA, relevées par scripts/taxe-officielle.mjs dans
// scripts/data/taxe-sejour-officielle.json). Pour chaque sorte
// d'hébergement, la délibération la plus récente en vigueur en 2026 gagne
// (une délibération reste valable tant qu'elle n'est pas remplacée).
// tarif = part votée par la commune ; total = avec les taxes additionnelles
// (départementale, régionale, Île-de-France), tel que publié par la DGFiP.
import { readFileSync, existsSync } from 'node:fs'
import { ANNEE_TARIFS } from './annee.mjs'

const FILE = new URL('../data/taxe-sejour-officielle.json', import.meta.url)
export const TAXE_SOURCE_URL = 'https://data.economie.gouv.fr/explore/dataset/delta_deliberation_ts_tarif0/'

// slug de mes pages → clé du relevé et libellé exact de la commune dans DELTA
export const COMMUNES = {
  amiens: ['Amiens|80', 'AMIENS'], lyon: ['Lyon|69', 'LYON'], bordeaux: ['Bordeaux|33', 'BORDEAUX'], annecy: ['Annecy|74', 'ANNECY'],
  nice: ['Nice|06', 'NICE'], strasbourg: ['Strasbourg|67', 'STRASBOURG VILLE'], biarritz: ['Biarritz|64', 'BIARRITZ'],
  'la-rochelle': ['La Rochelle|17', 'LA ROCHELLE'], marseille: ['Marseille|13', 'MARSEILLE'], toulouse: ['Toulouse|31', 'TOULOUSE'],
  montpellier: ['Montpellier|34', 'MONTPELLIER'], nantes: ['Nantes|44', 'NANTES'], lille: ['Lille|59', 'LILLE'],
  'aix-en-provence': ['Aix-en-Provence|13', 'AIX-EN-PROVENCE'], cannes: ['Cannes|06', 'CANNES'], avignon: ['Avignon|84', 'AVIGNON'],
  chamonix: ['Chamonix|74', 'CHAMONIX-MONT-BLANC'], 'saint-malo': ['Saint-Malo|35', 'SAINT-MALO'], rennes: ['Rennes|35', 'RENNES'],
  colmar: ['Colmar|68', 'COLMAR'], dijon: ['Dijon|21', 'DIJON'], arcachon: ['Arcachon|33', 'ARCACHON'], deauville: ['Deauville|14', 'DEAUVILLE'],
  reims: ['Reims|51', 'REIMS'], tours: ['Tours|37', 'TOURS'], metz: ['Metz|57', 'METZ'], rouen: ['Rouen|76', 'ROUEN'],
  perpignan: ['Perpignan|66', 'PERPIGNAN'], grenoble: ['Grenoble|38', 'GRENOBLE'], bayonne: ['Bayonne|64', 'BAYONNE'], caen: ['Caen|14', 'CAEN'],
  vannes: ['Vannes|56', 'VANNES'], angers: ['Angers|49', 'ANGERS'], 'la-baule': ['La Baule|44', 'LA BAULE-ESCOUBLAC'],
  chambery: ['Chambery|73', 'CHAMBERY'], sete: ['Sete|34', 'SETE'], brest: ['Brest|29', 'BREST'], pau: ['Pau|64', 'PAU'],
  'saint-tropez': ['Saint-Tropez|83', 'SAINT-TROPEZ'], honfleur: ['Honfleur|14', 'HONFLEUR'], 'le-touquet': ['Le Touquet|62', 'LE TOUQUET-PARIS-PLAGE'],
  carcassonne: ['Carcassonne|11', 'CARCASSONNE'], ajaccio: ['Ajaccio|2A', 'AJACCIO'], antibes: ['Antibes|06', 'ANTIBES'],
  sarlat: ['Sarlat|24', 'SARLAT-LA-CANEDA'], nimes: ['Nimes|30', 'NIMES'], 'le-mans': ['Le Mans|72', 'LE MANS'],
  paris: ['Paris|75', 'VILLE DE PARIS'], megeve: ['Megeve|74', 'MEGEVE'], beaune: ['Beaune|21', 'BEAUNE'],
  epernay: ['Epernay|51', 'EPERNAY'], etretat: ['Etretat|76', 'ETRETAT'], menton: ['Menton|06', 'MENTON'], dinard: ['Dinard|35', 'DINARD'],
  quimper: ['Quimper|29', 'QUIMPER'], nancy: ['Nancy|54', 'NANCY'], troyes: ['Troyes|10', 'TROYES'], bastia: ['Bastia|2B', 'BASTIA'],
  'clermont-ferrand': ['Clermont|63', 'CLERMONT FERRAND CLT FD'], poitiers: ['Poitiers|86', 'POITIERS'], roanne: ['Roanne|42', 'ROANNE'],
  'les-sables-d-olonne': ['Les Sables|85', "LES SABLES-D'OLONNE"],
  'saint-raphael': ["Saint-Raphael|83", "SAINT-RAPHAEL"],
  frejus: ["Frejus|83", "FREJUS"],
  hyeres: ["Hyeres|83", "HYERES"],
  'cagnes-sur-mer': ["Cagnes-sur-Mer|06", "CAGNES-SUR-MER"],
  'le-havre': ["Le Havre|76", "LE HAVRE"],
  'aix-les-bains': ["Aix-les-Bains|73", "AIX-LES-BAINS"],
  blois: ["Blois|41", "BLOIS"],
  'la-ciotat': ["La Ciotat|13", "LA CIOTAT"],
  'valence-drome': ["Valence|26", "VALENCE"],
  'les-deux-alpes': ["Les Deux Alpes|38", "LES DEUX ALPES"],
  agde: ["Agde|34", "AGDE"],
  'porto-vecchio': ["Porto-Vecchio|2A", "PORTO VECCHIO"],
  anglet: ["Anglet|64", "ANGLET"],
  capbreton: ["Capbreton|40", "CAPBRETON"],
  dunkerque: ["Dunkerque|59", "DUNKERQUE"],
  'saint-nazaire': ["Saint-Nazaire|44", "SAINT-NAZAIRE"],
  albi: ["Albi|81", "ALBI"],
  villeurbanne: ["Villeurbanne|69", "VILLEURBANNE"],
  cholet: ["Cholet|49", "CHOLET"],
  biscarrosse: ["Biscarrosse|40", "BISCARROSSE"],
  arles: ["Arles|13", "ARLES"],
  'saint-remy-de-provence': ["Saint-Remy-de-Provence|13", "SAINT-REMY-DE-PROVENCE"],
  'sainte-maxime': ["Sainte-Maxime|83", "SAINTE-MAXIME"],
  'thonon-les-bains': ["Thonon-les-Bains|74", "THONON-LES-BAINS"],
  'bourg-saint-maurice': ["Bourg-Saint-Maurice|73", "BOURG-SAINT-MAURICE"],
  gerardmer: ["Gerardmer|88", "GERARDMER"],
  tarbes: ["Tarbes|65", "TARBES"],
  cassis: ["Cassis|13", "CASSIS"],
  calvi: ["Calvi|2B", "CALVI"],
  lacanau: ["Lacanau|33", "LACANAU"],
  'bagneres-de-luchon': ["Bagneres-de-Luchon|31", "BAGNERES-DE-LUCHON"],
  bandol: ["Bandol|83", "BANDOL"],
  dinan: ["Dinan|22", "DINAN"],
  perigueux: ["Perigueux|24", "PERIGUEUX"],
  dax: ["Dax|40", "DAX"],
  vichy: ["Vichy|03", "VICHY"],
  fontainebleau: ["Fontainebleau|77", "FONTAINEBLEAU"],
  'boulogne-sur-mer': ["Boulogne-sur-Mer|62", "BOULOGNE-SUR-MER"],
  'boulogne-billancourt': ["Boulogne-Billancourt|92", "BOULOGNE-BILLANCOURT"],
  montreuil: ["Montreuil|93", "MONTREUIL"],
  royan: ["Royan|17", "ROYAN"],
  briancon: ["Briancon|05", "BRIANCON"],
  'trouville-sur-mer': ["Trouville-sur-Mer|14", "TROUVILLE-SUR-MER"],
  concarneau: ["Concarneau|29", "CONCARNEAU"],
  bergerac: ["Bergerac|24", "BERGERAC"],
  cahors: ["Cahors|46", "CAHORS"],
  castres: ["Castres|81", "CASTRES"],
  agen: ["Agen|47", "AGEN"],
  vincennes: ["Vincennes|94", "VINCENNES"],
  'rueil-malmaison': ["Rueil-Malmaison|92", "RUEIL-MALMAISON"],
  'lege-cap-ferret': ["Lege-Cap-Ferret|33", "LEGE-CAP-FERRET"],
  'font-romeu': ["Font-Romeu|66", "FONT-ROMEU-ODEILLO-VIA"],
  'ax-les-thermes': ["Ax-les-Thermes|09", "AX LES THERMES"],
  dieppe: ["Dieppe|76", "DIEPPE"],
  'evian-les-bains': ["Evian|74", "EVIAN-LES-BAINS"],
  angouleme: ["Angouleme|16", "ANGOULEME"],
  niort: ["Niort|79", "NIORT"],
  cherbourg: ["Cherbourg|50", "CHERBOURG-EN-COTENTIN"],
  macon: ["Macon|71", "MACON"],
  bourges: ["Bourges|18", "BOURGES"],
  morzine: ["Morzine|74", "MORZINE"],
  'la-teste-de-buch': ["La Teste-de-Buch|33", "LA TESTE-DE-BUCH"],
  'brive-la-gaillarde': ["Brive-la-Gaillarde|19", "BRIVE-LA-GAILLARDE"],
  epinal: ["Epinal|88", "EPINAL"],
  'saint-brieuc': ["Saint-Brieuc|22", "SAINT-BRIEUC"],
  uzes: ["Uzes|30", "UZES"],
  fecamp: ["Fecamp|76", "FECAMP"],
  propriano: ["Propriano|2A", "PROPRIANO"],
  'saint-germain-en-laye': ["Saint-Germain-en-Laye|78", "SAINT-GERMAIN-EN-LAYE"],
  montelimar: ["Montelimar|26", "MONTELIMAR"],
  bayeux: ["Bayeux|14", "BAYEUX"],
  calais: ["Calais|62", "CALAIS"],
  tignes: ["Tignes|73", "TIGNES"],
  auxerre: ["Auxerre|89", "AUXERRE"],
  'villeneuve-loubet': ["Villeneuve-Loubet|06", "VILLENEUVE-LOUBET"],
  belfort: ["Belfort|90", "BELFORT"],
  valenciennes: ["Valenciennes|59", "VALENCIENNES"],
  orange: ["Orange|84", "ORANGE"],
  'chalons-en-champagne': ["Chalons-en-Champagne|51", "CHALONS-EN-CHAMPAGNE"],
  'charleville-mezieres': ["Charleville-Mezieres|08", "CHARLEVILLE-MEZIERES"],
  'saint-gervais-les-bains': ["Saint-Gervais-les-Bains|74", "SAINT-GERVAIS-LES-BAINS"],
  'mandelieu-la-napoule': ["Mandelieu-la-Napoule|06", "MANDELIEU-LA-NAPOULE"],
  'sanary-sur-mer': ["Sanary-sur-Mer|83", "SANARY-SUR-MER"],
  amboise: ["Amboise|37", "AMBOISE"],
  'la-clusaz': ["La Clusaz|74", "LA CLUSAZ"],
  'les-gets': ["Les Gets|74", "LES GETS"],
  serris: ["Serris|77", "SERRIS"],
  'saint-denis': ["Saint-Denis|93", "SAINT-DENIS"],
  'l-ile-d-yeu': ["L'Ile-d'Yeu|85", "L'ILE-D'YEU"],
  'le-lavandou': ["Le Lavandou|83", "LE LAVANDOU"],
  'la-grande-motte': ["La Grande-Motte|34", "GRANDE-MOTTE LA"],
  'canet-en-roussillon': ["Canet-en-Roussillon|66", "CANET-EN-ROUSSILLON"],
  cauterets: ["Cauterets|65", "CAUTERETS"],
  compiegne: ["Compiegne|60", "COMPIEGNE"],
  mimizan: ["Mimizan|40", "MIMIZAN"],
  'saint-quay-portrieux': ["Saint-Quay-Portrieux|22", "SAINT-QUAY-PORTRIEUX"],
  lens: ["Lens|62", "LENS"],
  'saint-paul-de-vence': ["Saint-Paul|06", "SAINT-PAUL"],
  chessy: ["Chessy|77", "CHESSY"],
  grimaud: ["Grimaud|83", "GRIMAUD"],
  'le-grau-du-roi': ["Le Grau-du-Roi|30", "LE GRAU DU ROI"],
  'bormes-les-mimosas': ["Bormes-les-Mimosas|83", "BORMES-LES-MIMOSAS"],
  'roquebrune-cap-martin': ["Roquebrune-Cap-Martin|06", "ROQUEBRUNE-CAP-MARTIN"],
  'la-seyne-sur-mer': ["La Seyne-sur-Mer|83", "LA SEYNE-SUR-MER"],
  'chalon-sur-saone': ["Chalon-sur-Saone|71", "CHALON-SUR-SAONE"],
  beauvais: ["Beauvais|60", "BEAUVAIS"],
  courbevoie: ["Courbevoie|92", "COURBEVOIE"],
  saintes: ["Saintes|17", "SAINTES"],
  'saint-gilles-croix-de-vie': ["Saint-Gilles-Croix-de-Vie|85", "SAINT-GILLES-CROIX-DE-VIE"],
  'roquebrune-sur-argens': ["Roquebrune-sur-Argens|83", "ROQUEBRUNE-SUR-ARGENS"],
  'six-fours-les-plages': ["Six-Fours-les-Plages|83", "SIX-FOURS-LES-PLAGES"],
  martigues: ["Martigues|13", "MARTIGUES"],
  nevers: ["Nevers|58", "NEVERS"],
  'levallois-perret': ["Levallois-Perret|92", "LEVALLOIS-PERRET"],
  'saint-quentin': ["Saint-Quentin|02", "SAINT-QUENTIN"],
  'saint-cyr-sur-mer': ["Saint-Cyr-sur-Mer|83", "SAINT-CYR-SUR-MER"],
  'alpe-d-huez': ["Huez|38", "HUEZ"],
  dole: ["Dole|39", "DOLE"],
  laruns: ["Laruns|64", "LARUNS"],
  orleans: ["Orleans|45", "ORLEANS"],
  'cavalaire-sur-mer': ["Cavalaire-sur-Mer|83", "CAVALAIRE-SUR-MER"],
  'villefranche-sur-mer': ["Villefranche-sur-Mer|06", "VILLEFRANCHE-SUR-MER"],
  arras: ["Arras|62", "ARRAS"],
  'la-tranche-sur-mer': ["La Tranche-sur-Mer|85", "LA TRANCHE-SUR-MER"],
  vars: ["Vars|05", "VARS"],
  'la-croix-valmer': ["La Croix-Valmer|83", "LA CROIX-VALMER"],
  apt: ["Apt|84", "APT"],
  colomiers: ["Colomiers|31", "COLOMIERS"],
  'saint-laurent-du-var': ["Saint-Laurent-du-Var|06", "SAINT-LAURENT-DU-VAR"],
  bonifacio: ["Bonifacio|2A", "BONIFACIO"],
  'saint-florent': ["Saint-Florent|2B", "SAINT-FLORENT"],
  'ile-rousse': ["L'Île-Rousse|2B", "L ILE-ROUSSE"],
  corte: ["Corte|2B", "CORTE"],
  gordes: ["Gordes|84", "GORDES"],
  mougins: ["Mougins|06", "MOUGINS"],
  beausoleil: ["Beausoleil|06", "BEAUSOLEIL"],
  'le-barcares': ["Le Barcarès|66", "BARCARES LE"],
  sallanches: ["Sallanches|74", "SALLANCHES"],
  modane: ["Modane|73", "MODANE"],
  courchevel: ["Courchevel|73", "COURCHEVEL"],
  'val-d-isere': ["Val-d'Isère|73", "VAL-D'ISERE"],
  'la-plagne': ["La Plagne Tarentaise|73", "LA PLAGNE-TARENTAISE"],
  chatel: ["Châtel|74", "CHATEL"],
  'les-contamines-montjoie': ["Contamines|74", "CONTAMINES-MONTJOIE"],
  cancale: ["Cancale|35", "CANCALE"],
  ares: ["Arès|33", "ARES"],
  lorgues: ["Lorgues|83", "LORGUES"],
  zonza: ["Zonza|2A", "ZONZA"],
  chatellerault: ["Châtellerault|86", "CHATELLERAULT"],
  besancon: ['Besancon|25', 'BESANCON'], toulon: ['Toulon|83', 'TOULON'], 'saint-etienne': ['Saint-Etienne|42', 'SAINT-ETIENNE'],
  mulhouse: ['Mulhouse|68', 'MULHOUSE'], narbonne: ['Narbonne|11', 'NARBONNE'],
  // Versailles et Meaux : absentes ou incomplètes dans la base (taxes
  // d'Île-de-France manquantes) : grilles lues sur taxesejour.impots.gouv.fr
  // (GRILLES_IMPOTS, plus bas).
}

/** Grilles relevées à la main sur taxesejour.impots.gouv.fr (28/11/2026, Jason :
 *  « ajoute Versailles et Meaux »), quand la base DGFiP ne suffit pas. Tarifs
 *  votés tels qu'affichés ; le total ajoute les taxes additionnelles marquées
 *  OUI (même calcul que la base : arrondi au centime, 1,70 € x 3,25 = 5,53 €). */
const GRILLES_IMPOTS = {
  versailles: {
    deliberation: '25/06/2024, CA Versailles Grand Parc', releve: '2026-11-28',
    additions: [['départementale 10 %', 10], ['Île-de-France 15 %', 15], ['Île-de-France Mobilités 200 %', 200]],
    tarifs: { nc: 5, e1: 0.8, e2: 1, e3: 1.7, e4: 2.6, e5: 3.5, palace: 4.8 },
  },
  meaux: {
    deliberation: "14/06/2024, Communauté d'agglomération du Pays de Meaux", releve: '2026-11-28',
    additions: [['départementale 10 %', 10], ['Île-de-France 15 %', 15], ['Île-de-France Mobilités 200 %', 200]],
    tarifs: { nc: 3, e1: 0.8, e2: 0.9, e3: 1.5, e4: 2, e5: 3.1, palace: 4.3 },
  },
}

function grilleImpots(slug) {
  const m = GRILLES_IMPOTS[slug]
  if (!m) return null
  const k = 1 + m.additions.reduce((t, [, pc]) => t + pc, 0) / 100
  const tot = v => Math.round(v * k * 100 + 1e-9) / 100
  const t = m.tarifs
  const ligne = (label, v, unite = '€') => ({ label, tarif: v, total: tot(v), unite })
  return {
    annee: ANNEE_TARIFS, releve: m.releve, source: 'impots', deliberation: m.deliberation,
    lignes: [ligne('Meublé non classé', t.nc, '%'), ligne("Chambres d'hôtes", t.e1), ligne('Meublé 1 étoile', t.e1), ligne('Meublé 2 étoiles', t.e2),
      ligne('Meublé 3 étoiles', t.e3), ligne('Meublé 4 étoiles', t.e4), ligne('Meublé 5 étoiles', t.e5)],
    additions: m.additions.map(([l]) => l),
  }
}

const LIGNES = [
  ['sans classement', 'Meublé non classé'],
  ['Chambres', "Chambres d'hôtes"],
  ['Meublés de tourisme 1', 'Meublé 1 étoile'],
  ['Meublés de tourisme 2', 'Meublé 2 étoiles'],
  ['Meublés de tourisme 3', 'Meublé 3 étoiles'],
  ['Meublés de tourisme 4', 'Meublé 4 étoiles'],
  ['Meublés de tourisme 5', 'Meublé 5 étoiles'],
]

const num = v => (v == null || v === '' ? null : Number(String(v).replace(',', '.')))

let data
function load() {
  if (data !== undefined) return data
  data = existsSync(FILE) ? JSON.parse(readFileSync(FILE, 'utf8')) : null
  return data
}

/** Taxes additionnelles lues sur une ligne (en %) */
function additions(r) {
  const out = []
  const dep = num(r.taxe_add_dep)
  if (dep) out.push(`départementale ${dep} %`)
  const reg = num(r.taxe_add_article_l_4332_4_du_code_general_des_collectivites_territoriales)
    ?? num(r.taxe_add_article_l_4332_5_du_code_general_des_collectivites_territoriales)
    ?? num(r.taxe_add_article_l_4332_6_du_code_general_des_collectivites_territoriales)
  if (reg) out.push(`régionale ${reg} %`)
  const idf = num(r.taxe_add_article_l_2531_17_du_code_general_des_collectivites_territoriales)
  if (idf) out.push(`Île-de-France ${idf} %`)
  // Île-de-France Mobilités (200 %) : visible seulement dans le total
  if (idf && r.tarif && r.tarif_total / r.tarif > 3) out.push('Île-de-France Mobilités 200 %')
  return out
}

/**
 * Grille de la ville, ou null (pas de relevé, commune absente, ligne manquante).
 * { annee, releve, lignes: [{ label, tarif, total, unite }], additions: [] }
 */
export function officialGrid(slug) {
  const manuelle = grilleImpots(slug)
  if (manuelle) return manuelle
  const d = load()
  const c = COMMUNES[slug]
  if (!d || !c) return null
  const rows = (d.communes[c[0]] ?? []).filter(r => r.libelle_commune === c[1] && Number(String(r.date_effet).slice(0, 4)) <= ANNEE_TARIFS)
  const best = new Map()
  for (const r of rows) {
    const k = r.hebergement
    // La base a parfois deux lignes de la même année pour la même catégorie,
    // l'une avec les taxes additionnelles, l'autre sans (Caen, Reims,
    // Saint-Tropez…) : avant le 19/11/2026, l'ordre de réponse de l'API
    // décidait. À égalité d'année, la ligne la plus complète (total le plus
    // élevé, taxes additionnelles comprises) l'emporte.
    const b = best.get(k)
    const an = x => Number(String(x.date_effet).slice(0, 4))
    if (!b || an(b) < an(r) || (an(b) === an(r) && Number(r.tarif_total ?? 0) > Number(b.tarif_total ?? 0))) best.set(k, r)
  }
  const lignes = []
  let annee = 0
  const adds = new Set()
  for (const [key, label] of LIGNES) {
    const r = [...best.values()].find(x => x.hebergement.includes(key))
    if (!r || r.tarif == null || r.tarif_total == null) return null
    lignes.push({ label, tarif: Number(r.tarif), total: Number(r.tarif_total), unite: r.unite === '%' ? '%' : '€' })
    annee = Math.max(annee, Number(String(r.date_effet).slice(0, 4)))
    adds.add(additions(r).join(', '))
  }
  if (lignes[0].unite !== '%') return null
  // Taxes additionnelles citées seulement si toutes les lignes ont les mêmes
  const one = adds.size === 1 ? [...adds][0] : null
  return { annee, releve: d.releve, lignes, additions: one === null ? null : one ? one.split(', ') : [] }
}

const fr = (n, d = 2) => n.toLocaleString('fr-FR', { minimumFractionDigits: d, maximumFractionDigits: d })
export const fmtTarif = l => (l.unite === '%' ? `${fr(l.tarif, l.tarif % 1 ? 2 : 0)} %` : `${fr(l.tarif)} €`)
export const fmtTotal = l => (l.unite === '%' ? `${fr(l.total, l.total % 1 ? 2 : 0)} %` : `${fr(l.total)} €`)

/** « la taxe additionnelle départementale de 10 % », « les taxes additionnelles
 *  (départementale 10 %, régionale 34 %) », ou null sans taxe additionnelle.
 *  Le tarif voté est celui de taxesejour.impots.gouv.fr ; le voyageur paie en
 *  plus ces taxes additionnelles (Jason, 28/11/2026 : « 1,85 € à Colmar alors
 *  que c'est 1,68 € » : les deux sont justes, il faut dire lequel est lequel). */
export function phraseAdditions(g) {
  if (g.lignes.every(l => Math.abs(l.total - l.tarif) < 0.005)) return null
  if (!g.additions || !g.additions.length) return 'les taxes additionnelles'
  if (g.additions.length === 1) {
    const [nom, taux] = g.additions[0].split(/ (?=[\d,.]+ %$)/)
    return taux ? `la taxe additionnelle ${nom} de ${taux}` : `la taxe additionnelle ${g.additions[0]}`
  }
  return `les taxes additionnelles (${g.additions.join(', ')})`
}
export const TAXE_IMPOTS_URL = 'https://taxesejour.impots.gouv.fr/'
