import 'server-only'
// Repères de marché par commune, lus dans lib/investor/data (fabriqués par
// scripts/build-marche-investisseur.py, sources et licences dans son en-tête).
import communes from './data/communes.json'
import nuits from './data/nuits.json'
import saisons from './data/saisons.json'
import { allCityBenchmarks } from '@/lib/lcd/market-benchmarks'
import { NUTS2, REPERES_2024, VILLE_MERE } from './geo'
import type { Marche } from './calcul'

type Ligne = [insee: string, nom: string, petit: number | null, grand: number | null, maison: number | null, prix: number | null, pop: number]
const LIGNES = communes as unknown as Ligne[]
const PAR_CODE = new Map(LIGNES.map(l => [l[0], l]))
type Taille = { prix: number[]; nuits?: number[] }
const VILLES = nuits.villes as unknown as Record<string, { nom: string; source: string; date: string; t: Record<string, Taille> }>
const COMMUN = nuits.commun as Record<string, number[]>
const MENAGE = nuits.menage as Record<string, number>
const SAISONS = saisons as Record<string, { nom: string; part: number[]; sejour: number }>

const net = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/œ/g, 'oe').replace(/[^a-z0-9]+/g, ' ').trim()
const depDe = (c: string) => c.startsWith('97') ? c.slice(0, 3) : c.slice(0, 2)

let index: Array<{ l: Ligne; n: string }> | null = null
export interface CommuneTrouvee { insee: string; nom: string; dep: string }
/** Communes dont le nom commence par (puis contient) la saisie, les plus peuplées d'abord */
export function chercherCommunes(q: string, max = 7): CommuneTrouvee[] {
  const t = net(q).replace(/^st /, 'saint ').replace(/^ste /, 'sainte ')
  if (t.length < 2) return []
  index ??= LIGNES.map(l => ({ l, n: net(l[1]) }))
  const rang = (n: string) => n === t ? 0 : n.startsWith(t) ? 1 : n.includes(` ${t}`) ? 2 : 9
  return index.map(x => ({ l: x.l, r: rang(x.n) })).filter(x => x.r < 9)
    .sort((a, z) => a.r - z.r || z.l[6] - a.l[6] || a.l[1].localeCompare(z.l[1], 'fr')).slice(0, max)
    .map(({ l }) => ({ insee: l[0], nom: l[1], dep: depDe(l[0]) }))
}

const REPERE = new Map(allCityBenchmarks().filter(b => b.pays === 'FR').map(b => [REPERES_2024[b.ville], b.adrEur]))
// Même ajustement que l'estimateur : studio, une, deux, trois chambres
const PAR_CHAMBRES = [0.75 * 0.85, 0.9, 1, 1.15 * 1.15]

export function marcheDe(insee: string | null | undefined, chambres: number): Marche | null {
  const l = insee ? PAR_CODE.get(insee) : undefined
  if (!l) return null
  const mere = VILLE_MERE(l[0]), k = Math.min(3, Math.max(0, chambres))
  const v = VILLES[mere], t = v?.t[String(k)], repere = REPERE.get(mere)
  const region = SAISONS[NUTS2[depDe(l[0])]] ?? SAISONS.FR
  return {
    insee: l[0], nom: l[1], dep: depDe(l[0]),
    loyerM2: { petit: l[2], grand: l[3], maison: l[4] }, prixM2: l[5],
    nuit: t ? { prix: t.prix[1], bas: t.prix[0], haut: t.prix[2], source: v.source, date: v.date, releve: true }
      : repere ? { prix: Math.round(repere * PAR_CHAMBRES[k]), bas: null, haut: null, source: 'Repère Guidhôte', date: '2024', releve: false } : null,
    nuits: (t?.nuits ?? COMMUN[String(k)]) as [number, number, number], nuitsRelevees: !!t?.nuits,
    menage: MENAGE[String(k)],
    saison: { region: region.nom, part: region.part, sejour: region.sejour },
  }
}

/** Le même logement ailleurs : villes où un prix à la nuit est connu */
const AILLEURS = ['69123', '33063', '64102', '17300', '31555', '84007', '34172', '44109']
export function ailleurs(insee: string | null, chambres: number) {
  return AILLEURS.filter(c => c !== (insee ? VILLE_MERE(insee) : ''))
    .map(c => ({ c, m: marcheDe(c === '69123' ? '69381' : c, chambres) }))
    .flatMap(({ c, m }) => m?.nuit ? [{ insee: c, nom: c === '69123' ? 'Lyon' : m.nom, prix: m.nuit.prix, nuits: m.nuits[1], an: m.nuit.prix * m.nuits[1], achatM2: c === '69123' ? null : m.prixM2, releve: m.nuit.releve }] : [])
    .slice(0, 4).sort((a, z) => z.an - a.an)
}
