// Trouver des voyageurs : quels groupes Facebook proposer à un hôte
// (25/12/2026). Seulement ceux où des voyageurs cherchent, près de son
// logement d'abord. Pur, testé dans groupes.test.ts.
import { diffDays } from '@/lib/calendar/stays'
import { sansAccent, tagsDe } from '@/lib/pros/groupes-liste'

export interface GroupeVoyageurs { id: string; name: string; members_count: number; tag: string | null }

/** Repos avant de republier dans le même groupe : ma prudence, Meta ne donne aucun chiffre */
export const REPOS_JOURS = 7

const REGIONS = ['Île-de-France', 'PACA', 'Bretagne', 'Normandie', 'Occitanie', 'Hauts-de-France', 'Auvergne', 'Bourgogne', 'Corse', 'Réunion', 'Belgique', 'Alpes', 'Pyrénées'] as const
const THEMES = ['Montagne', 'Ski', 'Plage'] as const
const DEPS: Record<string, string[]> = {
  'Île-de-France': ['75', '77', '78', '91', '92', '93', '94', '95'],
  'PACA': ['04', '05', '06', '13', '83', '84'],
  'Bretagne': ['22', '29', '35', '56'],
  'Normandie': ['14', '27', '50', '61', '76'],
  'Occitanie': ['09', '11', '12', '30', '31', '32', '34', '46', '48', '65', '66', '81', '82'],
  'Hauts-de-France': ['02', '59', '60', '62', '80'],
  'Auvergne': ['03', '15', '43', '63'],
  'Bourgogne': ['21', '25', '39', '58', '70', '71', '89', '90'],
  'Corse': ['20'],
  'Réunion': ['974'],
  'Alpes': ['04', '05', '38', '73', '74'],
  'Pyrénées': ['09', '31', '64', '65', '66'],
  'Montagne': ['05', '65', '73', '74'],
  'Ski': ['05', '73', '74'],
}
/** Sans code postal dans l'adresse : quelques mots sûrs, en mot entier */
const MOTS: Record<string, string[]> = {
  'Île-de-France': ['paris', 'versailles'], 'PACA': ['marseille', 'nice', 'cannes', 'avignon', 'toulon', 'antibes', 'provence'],
  'Bretagne': ['bretagne', 'rennes', 'brest', 'quimper', 'vannes', 'saint-malo'], 'Normandie': ['normandie', 'rouen', 'caen', 'deauville', 'honfleur', 'etretat'],
  'Occitanie': ['toulouse', 'montpellier', 'nimes', 'perpignan'], 'Hauts-de-France': ['lille', 'amiens', 'arras', 'calais'],
  'Auvergne': ['auvergne', 'clermont-ferrand', 'vichy'], 'Bourgogne': ['bourgogne', 'dijon', 'beaune', 'macon', 'auxerre'],
  'Corse': ['corse', 'ajaccio', 'bastia', 'porto-vecchio', 'calvi', 'bonifacio'], 'Réunion': ['reunion'], 'Belgique': ['belgique', 'bruxelles', 'liege', 'namur', 'ostende'],
  'Alpes': ['chamonix', 'megeve', 'annecy', 'grenoble', 'courchevel', 'tignes'], 'Pyrénées': ['pyrenees', 'lourdes', 'tarbes'],
  'Montagne': ['chamonix', 'megeve', 'morzine', 'avoriaz', 'courchevel', 'tignes', 'val thorens'], 'Ski': ['chamonix', 'megeve', 'morzine', 'avoriaz', 'courchevel', 'tignes', 'val thorens'],
  'Plage': ['plage', 'arcachon', 'biarritz', 'la baule', 'cap ferret', 'berck', 'deauville', 'cannes', 'antibes'],
}
const mot = (texte: string, m: string) => ` ${texte.replace(/[^a-z0-9-]+/g, ' ')} `.includes(` ${m} `)

/** Régions et thèmes (mêmes noms que les étiquettes des groupes) d'une adresse */
export function lieuxDe(adresse: string | null | undefined): string[] {
  const t = sansAccent(adresse ?? '')
  if (!t) return []
  const cp = t.match(/(?:^|\D)(\d{5})(?!\d)/)?.[1] ?? null
  const out = new Set<string>()
  if (cp) { const d = cp.startsWith('97') ? cp.slice(0, 3) : cp.slice(0, 2); for (const [r, l] of Object.entries(DEPS)) if (l.includes(d)) out.add(r) }
  for (const [r, l] of Object.entries(MOTS)) {
    // Un code postal connu tranche pour la région ; les mots ne servent alors qu'aux thèmes
    if (cp && out.size > 0 && !(THEMES as readonly string[]).includes(r)) continue
    if (l.some(m => mot(t, m))) out.add(r)
  }
  return [...out]
}
const EN: Record<string, string> = { 'PACA': 'en Provence et Côte d’Azur', 'Hauts-de-France': 'dans les Hauts-de-France', 'Réunion': 'à La Réunion', 'Alpes': 'dans les Alpes', 'Pyrénées': 'dans les Pyrénées' }
/** « en Bourgogne », ou '' si la région n'est pas connue */
export function enRegion(lieux: string[]): string {
  const r = REGIONS.find(x => lieux.includes(x))
  return r ? EN[r] ?? `en ${r}` : ''
}

/** Un groupe où des hôtes parlent entre eux ne remplit pas un calendrier */
export function groupeEntreHotes(g: Pick<GroupeVoyageurs, 'tag'>): boolean {
  const t = tagsDe(g)
  return t.some(x => x === 'Conciergeries' || x === 'Investisseurs') || (t.length > 0 && t.every(x => x === 'Hôtes LCD' || x === 'Airbnb'))
}

/** Nom affiché : sans émoji ni cœur */
export const nomPropre = (n: string) => n.replace(/[\p{Extended_Pictographic}\u2600-\u27BF\uFE0F\u200D]/gu, '').replace(/\s{2,}/g, ' ').trim()

/** Les groupes qui conviennent, les plus proches d'abord */
export function groupesPour<T extends GroupeVoyageurs>(groupes: T[], o: { lieux: string[]; type: string | null; animaux: boolean }): T[] {
  const lieux = new Set(o.lieux)
  const note = (g: T): number | null => {
    if (groupeEntreHotes(g)) return null
    const t = tagsDe(g)
    const regions = t.filter(x => (REGIONS as readonly string[]).includes(x)), themes = t.filter(x => (THEMES as readonly string[]).includes(x))
    if (regions.length) return regions.some(x => lieux.has(x)) ? 100 : null
    if (themes.length) return themes.some(x => lieux.has(x)) ? 60 : null
    if (t.includes('Animaux')) return o.animaux ? 50 : null
    return t.includes('Gîtes') && ['gite', 'chambres-hotes'].includes(o.type ?? '') ? 30 : 10
  }
  return groupes.map(g => ({ g, n: note(g) })).filter((x): x is { g: T; n: number } => x.n !== null)
    .sort((a, b) => b.n - a.n || (b.g.members_count || 0) - (a.g.members_count || 0) || a.g.name.localeCompare(b.g.name, 'fr')).map(x => x.g)
}

export const membres = (n: number) => (n > 0 ? `Environ ${n.toLocaleString('fr-FR')} membres` : '')

/** Peut-on republier dans ce groupe ? */
export const peutPublier = (dernier: string | null | undefined, today: string) => !dernier || diffDays(dernier, today) >= REPOS_JOURS
