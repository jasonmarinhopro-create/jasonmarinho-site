// Page de ville d'un pro (06/10/2026, Jason : « mettre aussi les stats liées
// à la page photographe de la ville concernée du client sur son profil »).
// Les pages /photographe-lcd-<ville> et /menage-lcd-<ville> du site
// statique (scripts/build-pages-pros-villes.mjs) : la fiche d'un pro de la
// ville y est présentée (scripts/build-photographers.mjs, build-cleaners.mjs).
// Pur et testé : city-page.test.ts (vérifie aussi la liste contre le site).

import { VILLES_GEO, PAYS_GEO } from '@/lib/geo/registre'

// Depuis le 09/11/2026 : lu dans le registre géographique unique
// (scripts/data/registre-geo.mjs, copie générée lib/geo/registre.ts). Une
// ville française qui a ses pages pros.
export const CITY_PAGE_SLUGS: readonly string[] = VILLES_GEO
  .filter(v => v.pays === 'FR' && v.pages.photographe)
  .map(v => v.slug)

/**
 * Autres façons d'écrire une ville qui a sa page : nom court, anciennes
 * communes fusionnées, département qui n'a qu'une page (06/10/2026 : un
 * photographe client avait saisi « Vendée » et « Les Sables-d'Olonne »).
 * Même liste dans scripts/lib/inject-ville-pros.mjs.
 */
export const CITY_ALIASES: Record<string, string> = {
  'sables-d-olonne': 'les-sables-d-olonne',
  'olonne-sur-mer': 'les-sables-d-olonne',
  'chateau-d-olonne': 'les-sables-d-olonne',
  vendee: 'les-sables-d-olonne',
  riorges: 'roanne',
  // Toulouse Métropole (17/11/2026 : une demande de Beauzelle tombait en « Autre ville » sur /chiffres)
  beauzelle: 'toulouse',
  blagnac: 'toulouse',
  tournefeuille: 'toulouse',
  mably: 'roanne',
  'le-coteau': 'roanne',
  roannais: 'roanne',
  // « valence » seul désigne Valence en Espagne dans le registre (28/12/2026)
  valence: 'valence-drome',
  'les-2-alpes': 'les-deux-alpes',
  '2-alpes': 'les-deux-alpes',
  luchon: 'bagneres-de-luchon',
  trouville: 'trouville-sur-mer',
  rueil: 'rueil-malmaison',
  'cap-ferret': 'lege-cap-ferret',
  evian: 'evian-les-bains',
  'equeurdreville-hainneville': 'cherbourg',
  'la-teste': 'la-teste-de-buch',
  'pyla-sur-mer': 'la-teste-de-buch',
  brive: 'brive-la-gaillarde',
  fourqueux: 'saint-germain-en-laye',
  chalons: 'chalons-en-champagne',
  charleville: 'charleville-mezieres',
  'saint-gervais': 'saint-gervais-les-bains',
  mandelieu: 'mandelieu-la-napoule',
  sanary: 'sanary-sur-mer',
  'ile-d-yeu': 'l-ile-d-yeu',
  'canet-plage': 'canet-en-roussillon',
  'port-grimaud': 'grimaud',
  'port-camargue': 'le-grau-du-roi',
  'grau-du-roi': 'le-grau-du-roi',
  bormes: 'bormes-les-mimosas',
  'les-issambres': 'roquebrune-sur-argens',
  'six-fours': 'six-fours-les-plages',
  levallois: 'levallois-perret',
  huez: 'alpe-d-huez',
  artouste: 'laruns',
  'la-seyne': 'la-seyne-sur-mer',
  cavalaire: 'cavalaire-sur-mer',
  barcares: 'le-barcares',
  'port-barcares': 'le-barcares',
  valfrejus: 'modane',
  'saint-bon-tarentaise': 'courchevel',
  macot: 'la-plagne',
  'belle-plagne': 'la-plagne',
  montchavin: 'la-plagne',
  pinarello: 'zonza',
  bavella: 'zonza',
}

// Communes dont le nom commence comme celui d'une ville qui a sa page, sans en faire
// partie (28/12/2026) : retirées du texte avant la recherche. « Pas-de-Calais », « Seine-Saint-Denis », Saint-Denis de La Réunion : même chose. Même règle dans scripts/lib/inject-ville-pros.mjs.
const HOMONYMES = /(^|-)(?:(?:montreuil-(?:sur|bellay|juigne|aux|en|l|le|la|sous|des|poulay)|castres-gironde|saint-denis-(?:de|d|du|en|le|les|sur)|saint-florent-(?:sur|le|les|des|sous)|chatel-(?:guyon|montagne|censoir|gerard|chehery|moron|saint|en|de|sur)|saint-gervais-(?:de|d|en|la|le|sur|sous))(?:-[a-z]+)?|(?:nord-)?pas-de-calais|seine-saint-denis|97\d+-saint-denis|(?:97\d+-)?saint-denis-(?:97\d+|(?:de-)?(?:la-)?reunion)|(?:les-)?saintes-maries(?:-de-la-mer)?|saint-quentin-(?:en-yvelines|fallavier|la-poterie|de-baron))(?=-|$)/g


/** « Saint-Malo », « Lyon 6e », « Clermont Ferrand » → saint-malo, lyon-6e, clermont-ferrand */
export function slugifyCity(ville: string): string {
  return ville
    .toLowerCase()
    .normalize('NFD').replace(/[̀-ͯ]/g, '')
    .replace(/\bst\b\.?/g, 'saint')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

/** Correspondance la plus longue : ville seule ou suivie d'une précision, puis ville citée dans le texte */
function bestMatch(s: string, names: readonly string[]): string | null {
  const longest = (xs: string[]) => xs.sort((a, b) => b.length - a.length)[0] ?? null
  return longest(names.filter(c => s === c || s.startsWith(`${c}-`)))
    ?? longest(names.filter(c => s.includes(`-${c}-`) || s.endsWith(`-${c}`)))
}

function slugOfText(text: string | null | undefined): string | null {
  if (!text) return null
  const s = slugifyCity(text).replace(HOMONYMES, '').replace(/^-/, '')
  if (!s) return null
  const direct = bestMatch(s, CITY_PAGE_SLUGS)
  if (direct) return direct
  const alias = bestMatch(s, Object.keys(CITY_ALIASES))
  return alias ? CITY_ALIASES[alias] : null
}

/**
 * Page de ville correspondant à la ville saisie par le pro : nom exact, nom
 * suivi d'une précision (« Lyon 6e », « Paris 15 »), nom cité dans le texte
 * (« 75015 Paris », « Vendée, Les Sables-d'Olonne ») ou autre nom connu
 * (CITY_ALIASES). La plus longue correspondance gagne (« La Rochelle »
 * avant « La »). Sans résultat, la zone couverte de la fiche est essayée.
 * Null si aucune page ne correspond.
 */
export function citySlugOf(ville: string | null | undefined, zone?: string | null): string | null {
  return slugOfText(ville) ?? slugOfText(zone)
}

/** Dépannage : pages /depannage-lcd-<ville> depuis le 31/10/2026 (mêmes villes que le ménage) */
export type CityMetier = 'photographe' | 'menage' | 'depannage'

export function cityPagePath(metier: CityMetier, slug: string): string {
  return `/${metier}-lcd-${slug}`
}

/**
 * Villes hors de France (17/10/2026) : page photographe seulement, contenu
 * propre au pays (lues dans le registre géographique).
 * Hors de CITY_PAGE_SLUGS, qui suppose les 2 pages pros et le droit français.
 */
export const INTL_CITY_PAGES: Record<string, { label: string; pays: string }> = Object.fromEntries(
  VILLES_GEO
    .filter(v => v.pays !== 'FR' && (v.pages.photographe || v.pages.menage || v.pages.depannage || v.pages.hote))
    .map(v => [v.slug, { label: v.nom, pays: PAYS_GEO[v.pays] }]),
)

/** « Québec », « Ville de Québec », « Québec, QC » → quebec ; sinon null */
export function intlCitySlugOf(ville: string | null | undefined): string | null {
  const s = slugifyCity(ville ?? '').replace(/^(ville|city)-(de-|of-)?/, '')
  return Object.keys(INTL_CITY_PAGES).find(k => s === k || s.startsWith(`${k}-`)) ?? null
}

/** Ville française d'abord, sinon ville hors de France */
export function anyCitySlugOf(ville: string | null | undefined, zone?: string | null): string | null {
  return citySlugOf(ville, zone) ?? intlCitySlugOf(ville)
}

/** Nom d'affichage : saint-malo → Saint-Malo, la-rochelle → La Rochelle, aix-en-provence → Aix-en-Provence */
export function cityLabel(slug: string): string {
  return VILLES_GEO.find(v => v.slug === slug)?.nom ?? slug.charAt(0).toUpperCase() + slug.slice(1)
}

/** Chemin d'une adresse de référent interne (https://guidhote.fr/x?y → /x), sinon null */
export function internalReferrerPath(referrer: string | null | undefined): string | null {
  if (!referrer) return null
  try {
    const u = new URL(referrer)
    if (!/(^|\.)(guidhote\.fr|jasonmarinho\.com)$/.test(u.hostname)) return null // ancien-domaine
    return u.pathname.replace(/\/+$/, '') || '/'
  } catch { return null }
}
