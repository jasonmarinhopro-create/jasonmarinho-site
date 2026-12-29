// Page Trafic & SEO de l'admin (26/12/2026, maquette validée par Jason) :
// toutes les rubriques au même format (« ça monte, ça descend »), et des
// conseils tirés des chiffres. Fonctions pures, testées (trafic.test.ts) ; le
// chargement est dans trafic-load.ts.
import type { VisibilityData } from './admin-build'
import type { QueryLite, ZoneItem } from './admin-rules'
import { sessionsByPath, fmtInt } from './admin-rules'
import { pageKind, pageLabel, parisDay, sourceOf, formatDuration, type Period, type VisitRow, type PageKind } from './rules'
import { partnerInfo, type ClickRow } from './partners'
import { compareIso } from '@/lib/time/paris-day'
import { visitChannel, acquisitionChannel, isGroupReplyVisit, type ChannelKey } from '@/lib/acquisition/traffic'
import { channelOf, isPrivateChannel } from '@/lib/acquisition/rules'
import type { MemberRow, LinkRow, LinkClickRow } from '@/lib/acquisition/report'
import { SPACE_LABEL } from '@/lib/acquisition/report'
import { PAGES_APP } from '@/lib/ecosysteme/clics'
import type { Duree } from './semaines'

// ── Rubriques ─────────────────────────────────────────────────────────────

export type RubKey =
  | 'ensemble' | 'conseils' | 'direct' | 'visiteurs' | 'inscrits' | 'recherches' | 'villes' | 'pagespros' | 'fiches'
  | 'pages' | 'controle' | 'groupes' | 'messages' | 'liens' | 'newsletter' | 'partenaires'

export const RUB_NOM: Record<RubKey, string> = {
  ensemble: 'Vue d’ensemble', conseils: 'Mes conseils', direct: 'En direct', visiteurs: 'Visiteurs', inscrits: 'Inscrits',
  recherches: 'Toutes les recherches', villes: 'Villes', pagespros: 'Pages pros par ville', fiches: 'Fiches pros',
  pages: 'Pages et blog', controle: 'Pages dans Google', groupes: 'Groupes Facebook', messages: 'Messages privés',
  liens: 'Liens suivis', newsletter: 'La lettre', partenaires: 'Partenaires',
}

export const RUB_GROUPES: Array<{ titre: string; cles: RubKey[] }> = [
  { titre: 'Les gens', cles: ['visiteurs', 'inscrits', 'direct'] },
  { titre: 'Dans Google', cles: ['recherches', 'villes', 'pagespros', 'fiches', 'pages', 'controle'] },
  { titre: 'Ce que je partage', cles: ['groupes', 'messages', 'liens', 'newsletter'] },
  { titre: 'Ce que ça rapporte', cles: ['partenaires'] },
]

const PROVENANCE: Partial<Record<RubKey, string>> = {
  direct: 'resultats', groupes: 'groupes', messages: 'messages', liens: 'liens', inscrits: 'inscriptions', newsletter: 'newsletter',
}
/** Adresse d'une rubrique : les anciennes adresses des 3 pages restent valables */
export function rubHref(k: RubKey, duree: Duree): string {
  const p = duree === 'mois' ? 'periode=mois' : ''
  if (k === 'controle') return `/dashboard/admin/indexation${p ? `?${p}` : ''}`
  if (PROVENANCE[k]) return `/dashboard/admin/provenance?onglet=${PROVENANCE[k]}${p ? `&${p}` : ''}`
  if (k === 'ensemble') return `/dashboard/admin/visibilite${p ? `?${p}` : ''}`
  return `/dashboard/admin/visibilite?onglet=${k}${p ? `&${p}` : ''}`
}
const VIS_KEYS: RubKey[] = ['ensemble', 'conseils', 'visiteurs', 'recherches', 'villes', 'pagespros', 'fiches', 'pages', 'partenaires']
export const parseVisRub = (v?: string | null): RubKey => VIS_KEYS.find(k => k === v) ?? 'ensemble'
export const parseProvRub = (v?: string | null): RubKey => (Object.keys(PROVENANCE) as RubKey[]).find(k => PROVENANCE[k] === v) ?? 'direct'
/** Rubrique d'une adresse des 3 pages, null ailleurs */
export function rubDeAdresse(href: string): { rub: RubKey; page: 'visibilite' | 'provenance' | 'indexation' } | null {
  const m = /^\/dashboard\/admin\/(visibilite|provenance|indexation)\/?(?:\?([^#]*))?(?:#.*)?$/.exec(href)
  if (!m) return null
  const onglet = new URLSearchParams(m[2] ?? '').get('onglet'), page = m[1] as 'visibilite' | 'provenance' | 'indexation'
  return { page, rub: page === 'indexation' ? 'controle' : page === 'provenance' ? parseProvRub(onglet) : parseVisRub(onglet) }
}

// ── Formes ────────────────────────────────────────────────────────────────

export interface Ligne {
  id: string
  nom: string
  sous: string
  n: number
  /** Période d'avant ; null = pas mesuré (pas de flèche) */
  avant: number | null
  /** Place dans Google : plus petit = mieux */
  place?: boolean
  /** Pages d'une ville, métier par métier (tableau des pages pros) */
  metiers?: Array<{ cle: string; n: number; pro: boolean; href: string }>
  /** Clics venus de Google */
  clics?: number
  /** Poids pour écarter les écarts sans importance (affichages d'une recherche) */
  poids?: number
  tags?: string[]
  faits?: string[]
  recherches?: Array<{ q: string; place: number; vues: number; clics: number }>
  liens?: Array<{ href: string; label: string }>
}
/** `ref` : la règle et sa cible, « titre:/partenaires » ; sert à « C'est fait » */
export interface Conseil { id: string; ref: string; titre: string; texte: string; bouton: string; href: string; rub: RubKey }
export interface Rubrique {
  key: RubKey
  phrase: string
  unite: string
  lignes: Ligne[]
  filtres?: Array<{ key: string; label: string }>
  /** Filtre ouvert d'office (villes : pas les départements mélangés) */
  filtreDefaut?: string
  faits?: Array<{ b: string; t: string }>
  /** Ce qu'affiche le menu : « 262 personnes », avec la flèche */
  menu: { texte: string; gain: number | null }
  /** Grand chiffre en haut de la rubrique */
  tete: { n: number; avant: number | null; mot: string }
  /** Deuxième liste propre à la rubrique (partenaires : pages lues sans clic) */
  aide?: Ligne[]
  /** Nombre réel de lignes si la liste envoyée est coupée */
  total?: number
}
export interface Chiffre { key: RubKey; nom: string; n: number | null; avant: number | null }
export interface Mouvement extends Ligne { rub: RubKey; type: string }
export interface TraficData {
  periode: Period
  duree: Duree
  chiffres: Chiffre[]
  monte: Mouvement[]
  descend: Mouvement[]
  /** À faire, un par règle (après trierConseils) ; tous les candidats à la sortie de buildTrafic */
  conseils: Conseil[]
  /** Marqués « C'est fait » sur la période */
  conseilsFaits: Conseil[]
  rubriques: Partial<Record<RubKey, Rubrique>>
  alertes: { google: { texte: string; reconnecter: boolean } | null; visites: string | null; autres: string[] }
}

/** Gain d'une ligne (positif = mieux), 0 si rien à comparer */
export function gainDe(l: Pick<Ligne, 'n' | 'avant' | 'place'>): number {
  if (l.avant === null) return 0
  return l.place ? l.avant - l.n : l.n - l.avant
}

/** Rubriques voisines, celle-ci comprise ; vide si elle est seule */
export const voisines = (k: RubKey): RubKey[] => { const c = RUB_GROUPES.find(g => g.cles.includes(k))?.cles ?? []; return c.length > 1 ? c : [] }

export type SensClassement = 'tout' | 'monte' | 'descend'
/**
 * Classement d'une rubrique : du plus vu au moins vu (ou de la meilleure place
 * à la moins bonne), ou seulement ce qui monte ou descend, du plus grand écart
 * au plus petit. Sans filtre, les recherches sur mon nom sont écartées.
 */
export function classement(r: Pick<Rubrique, 'lignes'>, filtre: string, sens: SensClassement): Ligne[] {
  const l = r.lignes.filter(x => (filtre ? x.tags?.includes(filtre) : !x.tags?.includes('marque')))
  if (sens !== 'tout') {
    const s = sens === 'monte' ? 1 : -1
    // Une recherche presque jamais montrée saute de place au hasard
    return l.filter(x => gainDe(x) * s > 0 && (!x.place || (x.poids ?? 0) >= 5)).sort((a, b) => (gainDe(b) - gainDe(a)) * s)
  }
  return l.sort((a, b) => (a.place ? a.n - b.n || (b.poids ?? 0) - (a.poids ?? 0) : 0))
}

export interface VilleMetiers { nom: string; t: number; vues: number; c: Record<string, Ligne> }
/** Pages pros rangées ville par ville, un métier par colonne */
export function villesParMetier(lignes: Ligne[], max: number): VilleMetiers[] {
  const m = new Map<string, VilleMetiers>()
  for (const l of lignes) {
    const metier = ['photographe', 'menage', 'depannage'].find(k => l.tags?.includes(k))
    if (!metier) continue
    const nom = l.nom.replace(/^\S+ à /, ''), x = m.get(nom) ?? { nom, t: 0, vues: 0, c: {} }
    x.t += l.n; x.vues += l.poids ?? 0; x.c[metier] = l
    m.set(nom, x)
  }
  return [...m.values()].sort((p, q) => q.t - p.t || q.vues - p.vues).slice(0, max)
}

// ── Vrais visiteurs ───────────────────────────────────────────────────────

/**
 * Visites qui ont vraiment regardé : 2 pages, 5 secondes, ou un clic vers un
 * partenaire. Le reste (robots, page refermée aussitôt) est compté à part :
 * en décembre 2026, ces passages éclair faisaient plus de la moitié du total.
 */
/** Pays d'où viennent les hôtes et leurs proches : France et outre-mer, voisins francophones, Québec */
const PAYS_SUIVIS = new Set(['FR', 'MC', 'BE', 'CH', 'LU', 'CA', 'GP', 'MQ', 'GF', 'RE', 'YT', 'PM', 'BL', 'MF', 'NC', 'PF', 'WF'])

/**
 * Une seule page, sans aucune source, depuis un autre pays : presque toujours
 * un robot. Semaine du 14/12/2026 : les « 7 visiteurs » de Saint-Tropez
 * venaient d'Allemagne ainsi, en partie vers 4 h du matin.
 */
const robotLointain = (r: VisitRow) => !!r.country && !PAYS_SUIVIS.has(r.country.toUpperCase()) && !r.referrer && !r.utm_source

export function vraiesVisites(rows: VisitRow[], cliqueurs: Set<string> = new Set()): { rows: VisitRow[]; ecartes: number } {
  const pages = new Map<string, Set<string>>()
  const secondes = new Map<string, number>()
  for (const r of rows) {
    if (!pages.has(r.session_id)) pages.set(r.session_id, new Set())
    pages.get(r.session_id)!.add(r.path)
    if (r.duration_s && r.duration_s > 0) secondes.set(r.session_id, (secondes.get(r.session_id) ?? 0) + r.duration_s)
  }
  const lointains = new Set(rows.filter(robotLointain).map(r => r.session_id))
  const ok = new Set<string>()
  for (const [s, p] of pages) if (p.size >= 2 || cliqueurs.has(s) || ((secondes.get(s) ?? 0) >= 5 && !lointains.has(s))) ok.add(s)
  return { rows: rows.filter(r => ok.has(r.session_id)), ecartes: pages.size - ok.size }
}

// ── Ça monte, ça descend ──────────────────────────────────────────────────

const TYPE: Partial<Record<RubKey, string>> = {
  visiteurs: 'Source', villes: 'Ville', fiches: 'Fiche pro', pages: 'Page', recherches: 'Recherche', partenaires: 'Partenaire',
  groupes: 'Groupe Facebook', messages: 'Message privé', newsletter: 'La lettre',
}

/** Vrai changement ou hasard ? Un écart de 1 ou 2 personnes ne dit rien. */
export function ecartNotable(l: Ligne, duree: Duree): boolean {
  const g = Math.abs(gainDe(l))
  if (l.place) return g >= 3 && Math.min(l.n, l.avant ?? 99) <= 20 && (l.poids ?? 0) >= (duree === 'mois' ? 40 : 15)
  const grand = Math.max(l.n, l.avant ?? 0)
  return g >= (duree === 'mois' ? 5 : 3) && g / grand >= 0.2
}

export function mouvements(rubriques: TraficData['rubriques'], duree: Duree): Pick<TraficData, 'monte' | 'descend'> {
  const tous: Array<Mouvement & { score: number }> = []
  for (const k of Object.keys(TYPE) as RubKey[]) {
    const r = rubriques[k]
    if (!r) continue
    for (const l of r.lignes) {
      // Un département ou une région répéterait ses villes
      if (l.tags?.includes('departement') || l.tags?.includes('region') || !ecartNotable(l, duree)) continue
      const g = Math.abs(gainDe(l))
      const score = l.place ? Math.min(g, 15) / 4 + Math.log10(1 + (l.poids ?? 0)) : g / Math.sqrt(Math.max(l.n, l.avant ?? 0, 1))
      tous.push({ ...l, recherches: undefined, faits: undefined, liens: undefined, rub: k, type: `${TYPE[k]}, ${l.place ? 'place dans Google' : r.unite}`, score })
    }
  }
  const garder = (sens: 1 | -1) => {
    const parRub = new Map<RubKey, number>()
    const out: Mouvement[] = []
    for (const m of tous.filter(x => Math.sign(gainDe(x)) === sens).sort((a, b) => b.score - a.score)) {
      const deja = parRub.get(m.rub) ?? 0
      if (deja >= 2) continue
      parRub.set(m.rub, deja + 1)
      const { score: _score, ...reste } = m
      void _score
      out.push(reste)
      if (out.length === 5) break
    }
    return out
  }
  return { monte: garder(1), descend: garder(-1) }
}

// ── Assemblage ────────────────────────────────────────────────────────────

type SourceCle = 'google' | 'direct' | 'reseaux' | 'emails' | 'ia' | 'autres' | 'inconnue'
const SOURCES: Array<{ key: SourceCle; nom: string }> = [
  { key: 'google', nom: 'Google' },
  { key: 'direct', nom: 'Adresse tapée ou favori' },
  { key: 'reseaux', nom: 'Facebook et Instagram' },
  { key: 'emails', nom: 'Mes e-mails' },
  { key: 'ia', nom: 'ChatGPT et autres IA' },
  { key: 'autres', nom: 'Autres sites et réseaux' },
  { key: 'inconnue', nom: 'Source inconnue' },
]
const DE_CANAL: Record<ChannelKey, SourceCle> = {
  google: 'google', direct: 'direct', facebook: 'reseaux', instagram: 'reseaux', email: 'emails', ia: 'ia', liens: 'autres', autres: 'autres', sans: 'inconnue',
}

export interface DemandeRow { created_at: string; acquisition: unknown; metier: string | null; ville: string | null }
export interface PageSuivie { path: string; indexee: boolean; aDemander: boolean }

export interface TraficInput {
  periode: Period
  duree: Duree
  /** Assemblage existant, calculé sur les vraies visites, toutes rubriques */
  vis: VisibilityData
  visites: VisitRow[]
  visitesAvant: VisitRow[]
  visitesOk: boolean
  visitesAvantOk: boolean
  ecartes: number
  clics: ClickRow[]
  clicsAvant: ClickRow[]
  /** null : lecture en échec */
  liens: { members: MemberRow[]; links: LinkRow[]; clicks: LinkClickRow[] } | null
  demandes: Array<Omit<DemandeRow, 'acquisition'> & { acquisition: MemberRow['acquisition'] }> | null
  pagesSuivies: PageSuivie[] | null
}

const pl = (n: number, un: string, plusieurs = `${un}s`) => `${fmtInt(n)} ${n > 1 ? plusieurs : un}`
const ecart = (g: number | null) => (g === null ? '' : g > 0 ? `, ${fmtInt(g)} de plus` : g < 0 ? `, ${fmtInt(-g)} de moins` : ', pareil qu’avant')
const bold = (n: number | string) => `**${typeof n === 'number' ? fmtInt(n) : n}**`
const rang = (p: number) => (p === 1 ? '1re' : `${p}e`)
const placeTxt = (p: number | null | undefined) => (p ? `${rang(p)} place` : null)
const vuesTxt = (n: number) => (n > 0 ? `montrée ${fmtInt(n)} fois par Google` : 'pas montrée par Google')
const rech = (qs: QueryLite[]) => qs.slice(0, 5).map(q => ({ q: q.query, place: q.place, vues: q.impressions, clics: q.clicks }))
const parN = (a: Ligne, b: Ligne) => b.n - a.n || (b.avant ?? 0) - (a.avant ?? 0) || (b.poids ?? 0) - (a.poids ?? 0)
const site = (path: string) => `https://guidhote.fr${path === '/' ? '' : path}`
/** « Ménage · Nice » → « Ménage à Nice », sans le mot de la famille devant les articles */
export function nomPage(path: string): string {
  const l = pageLabel(path)
  const k = pageKind(path)
  if (k === 'ville') return l.replace(' · ', ' à ')
  return (l.includes(' · ') ? l.slice(l.indexOf(' · ') + 3) : l).replace(/\b(lmnp|lmp|lcd|dpe|seo|tva|cfe)\b/gi, m => m.toUpperCase())
}
const FAMILLE: Record<PageKind, string> = {
  accueil: 'Accueil', 'fiche-photographe': 'Fiches des pros', 'fiche-menage': 'Fiches des pros', 'fiche-depannage': 'Fiches des pros',
  annuaire: 'Annuaires', ville: 'Pages de ville', blog: 'Articles', simulateur: 'Simulateurs et outils', service: 'Services',
  partenaire: 'Partenaires', comparatif: 'Comparatifs', autre: 'Autres pages',
}
/** Famille d'une page suivie dans Google (les formations obligatoires à part : 241 pages) */
export const familleDe = (path: string) => (path.startsWith('/formations-obligatoires') ? 'Formations obligatoires' : FAMILLE[pageKind(path)])

const compter = <T,>(l: T[], cle: (x: T) => string | null) => {
  const m = new Map<string, number>()
  for (const x of l) { const k = cle(x); if (k !== null) m.set(k, (m.get(k) ?? 0) + 1) }
  return m
}
function premieres(rows: VisitRow[]): VisitRow[] {
  const m = new Map<string, VisitRow>()
  for (const v of [...rows].sort((a, b) => compareIso(a.created_at, b.created_at))) if (!m.has(v.session_id)) m.set(v.session_id, v)
  return [...m.values()]
}

export function buildTrafic(input: TraficInput): TraficData {
  const { periode, duree, vis, liens, demandes, pagesSuivies } = input
  const dans = (iso: string, avant = false) => { const d = parisDay(iso); return avant ? d >= periode.prevStart && d <= periode.prevEnd : d >= periode.start && d <= periode.end }
  const compare = input.visitesAvantOk
  const R: TraficData['rubriques'] = {}
  const linkMap = new Map((liens?.links ?? []).map(l => [l.code, l]))
  const canal = (v: VisitRow): SourceCle => DE_CANAL[visitChannel({ ...v, utm_campaign: v.utm_campaign ?? null }, linkMap)]

  const prem = premieres(input.visites), premAvant = premieres(input.visitesAvant)
  const sourceDe = new Map(prem.map(v => [v.session_id, canal(v)]))
  const visiteurs = prem.length, visiteursAvant = premAvant.length
  const parPage = sessionsByPath(input.visites), parPageAvant = sessionsByPath(input.visitesAvant)
  const avantPage = (path: string) => (compare ? parPageAvant.get(path) ?? 0 : null)
  /** Personnes (pas des pages additionnées) passées par une liste de pages */
  const gens = (rows: VisitRow[], paths: string[]) => { const s = new Set(paths); return new Set(rows.filter(r => s.has(r.path)).map(r => r.session_id)).size }

  const membres = (liens?.members ?? []).filter(m => dans(m.created_at)), membresAvant = (liens?.members ?? []).filter(m => dans(m.created_at, true))
  const canalAcq = (a: MemberRow['acquisition']) => DE_CANAL[acquisitionChannel(a, linkMap)]
  const dem = (demandes ?? []).filter(d => dans(d.created_at)), demAvant = (demandes ?? []).filter(d => dans(d.created_at, true))
  const clics = input.clics, clicsAvant = input.clicsAvant

  // ── Visiteurs, source par source ──
  if (input.visitesOk) {
    const n = compter(prem, canal), a = compter(premAvant, canal)
    const ins = compter(membres, m => canalAcq(m.acquisition)), de = compter(dem, d => canalAcq(d.acquisition))
    const cl = compter(clics, c => sourceDe.get(c.session_id) ?? null)
    const lignes = SOURCES.filter(s => (n.get(s.key) ?? 0) + (a.get(s.key) ?? 0) > 0).map((s): Ligne => {
      const entrees = [...compter(prem.filter(v => sourceDe.get(v.session_id) === s.key), v => v.path)].sort((x, y) => y[1] - x[1]).slice(0, 3)
      const sites = s.key === 'google' || s.key === 'direct' ? [] : [...compter(prem.filter(v => sourceDe.get(v.session_id) === s.key), v => nomSource(v, linkMap))].sort((x, y) => y[1] - x[1]).slice(0, 4)
      const res = [
        ins.get(s.key) ? pl(ins.get(s.key)!, 'inscrit') : null, de.get(s.key) ? pl(de.get(s.key)!, 'demande') : null, cl.get(s.key) ? pl(cl.get(s.key)!, 'clic partenaire', 'clics partenaires') : null,
      ].filter(Boolean)
      return {
        id: s.key, nom: s.nom, sous: res.length ? res.join(', ') : 'aucun résultat', n: n.get(s.key) ?? 0, avant: compare ? a.get(s.key) ?? 0 : null,
        faits: [
          ...entrees.map(([p, c]) => `${bold(c)} ${c > 1 ? 'sont entrées' : 'est entrée'} par « ${nomPage(p)} »`),
          ...(sites.length ? [`D’où exactement : ${sites.map(([k, c]) => `${k} ${bold(c)}`).join(', ')}`] : []),
        ],
      }
    }).sort(parN)
    const g = compare ? visiteurs - visiteursAvant : null
    const s = vis.visiteurs?.summary
    const fr = s?.countries.find(c => c.key === 'FR')
    const mesurees = s?.countries.reduce((t, c) => t + c.count, 0) ?? 0
    R.visiteurs = {
      key: 'visiteurs', tete: { n: visiteurs, avant: compare ? visiteursAvant : null, mot: 'personnes venues sur le site' }, unite: 'visiteurs', lignes,
      phrase: visiteurs ? `${pl(visiteurs, 'personne est venue', 'personnes sont venues')}${ecart(g)}. Touche une source pour le détail.` : 'Aucune visite mesurée sur la période.',
      faits: [
        ...(vis.visiteurs?.mobilePct ? [{ b: `${vis.visiteurs.mobilePct} %`, t: 'sur téléphone' }] : []),
        ...(s?.avgSeconds ? [{ b: formatDuration(s.avgSeconds), t: 'par visite' }] : []),
        ...(fr && mesurees >= 10 ? [{ b: `${fr.pct} %`, t: `en France (pays connu pour ${mesurees} visites)` }] : []),
        ...(input.ecartes ? [{ b: fmtInt(input.ecartes), t: 'passages mis de côté : robots, ou page refermée en moins de 5 secondes' }] : []),
      ],
      menu: { texte: visiteurs ? pl(visiteurs, 'personne') : 'aucune visite', gain: g },
    }
  }

  // ── Inscrits ──
  if (liens) {
    const n = compter(membres, m => canalAcq(m.acquisition)), a = compter(membresAvant, m => canalAcq(m.acquisition))
    const g = membres.length - membresAvant.length
    R.inscrits = {
      key: 'inscrits', unite: 'inscrits', tete: { n: membres.length, avant: membresAvant.length, mot: 'nouveaux comptes' },
      lignes: SOURCES.filter(s => (n.get(s.key) ?? 0) + (a.get(s.key) ?? 0) > 0).map((s): Ligne => {
        const l = membres.filter(m => canalAcq(m.acquisition) === s.key)
        const espaces = [...compter(l, m => SPACE_LABEL[m.spaces[0]] ?? null)].map(([k, c]) => `${k} ${c}`).join(', ')
        return {
          id: s.key, nom: s.nom, sous: espaces || 'personne cette fois', n: l.length, avant: a.get(s.key) ?? 0,
          faits: [...compter(l, m => m.acquisition?.landing ?? null)].slice(0, 4).map(([p, c]) => `${bold(c)} ${c > 1 ? 'arrivés' : 'arrivé'} par « ${nomPage(p)} »`),
        }
      }).sort(parN),
      phrase: membres.length ? `${pl(membres.length, 'nouveau compte', 'nouveaux comptes')}${ecart(g)}. Voici d’où ils viennent.` : 'Personne ne s’est inscrit sur la période.',
      menu: { texte: membres.length ? pl(membres.length, 'nouveau compte', 'nouveaux comptes') : 'personne cette fois', gain: g },
    }
  }

  // ── Google : recherches ──
  if (vis.gsc.ok && vis.recherches) {
    const items = vis.recherches.items.slice(0, 400)
    const cl = vis.hero.clicks ?? 0
    R.recherches = {
      key: 'recherches', tete: { n: vis.recherches.total, avant: null, mot: `recherches où Google te montre, ${pl(cl, 'clic')}` }, unite: 'place',
      lignes: items.map((q): Ligne => ({
        id: q.query, nom: q.query, sous: `${q.mainPath ? nomPage(q.mainPath) : 'Page inconnue'}, montrée ${fmtInt(q.impressions)} fois, ${pl(q.clicks, 'clic')}`,
        n: q.place, avant: q.prevPlace, place: true, clics: q.clicks, poids: q.brand ? 0 : q.impressions,
        tags: [...(q.place >= 11 && q.place <= 20 && !q.brand ? ['presque'] : []), ...(q.place <= 10 && !q.brand ? ['premiere'] : []), ...(q.isNew ? ['nouvelle'] : []), ...(q.brand ? ['marque'] : [])],
        liens: q.mainPath ? [{ href: site(q.mainPath), label: 'Ouvrir la page' }] : [],
      })),
      filtres: [{ key: 'premiere', label: 'En première page' }, { key: 'presque', label: 'Presque en première page' }, { key: 'nouvelle', label: 'Nouvelles' }, { key: 'marque', label: 'Sur mon nom' }],
      phrase: `${pl(vis.recherches.total, 'recherche')} où Google montre ton site. ${pl(cl, 'clic')} au total. Le chiffre à droite est ta place.`,
      total: vis.recherches.total,
      menu: { texte: pl(vis.recherches.total, 'recherche'), gain: null },
    }
  }

  // ── Villes, départements, régions ──
  const villesPages = (vis.villes?.items ?? []).map(c => ({ c, paths: c.themes.map(t => t.path) }))
  if (vis.villes && input.visitesOk) {
    const pros = (p: { photographes: number; menage: number; depannage: number }) => p.photographes + p.menage + p.depannage
    const prosTxt = (n: number) => (n ? pl(n, 'pro inscrit', 'pros inscrits') : 'aucun pro inscrit')
    const bySlug = new Map(villesPages.map(x => [x.c.slug, x.paths]))
    const zone = (z: ZoneItem): Ligne => {
      const paths = z.villes.flatMap(v => bySlug.get(v.slug) ?? [])
      return {
        id: `${z.niveau}-${z.code}`, nom: z.nom, sous: `${pl(z.villes.length, 'ville')}, ${prosTxt(pros(z.pros))}${z.demandes ? `, ${pl(z.demandes, 'demande')}` : ''}`,
        n: gens(input.visites, paths), avant: compare ? gens(input.visitesAvant, paths) : null, poids: z.impressions, tags: [z.niveau],
        faits: [`Villes : ${z.villes.map(v => v.name).join(', ')}`, ...(z.prosHorsPages ? [`${bold(z.prosHorsPages)} ${z.prosHorsPages > 1 ? 'pros sont' : 'pro est'} dans une ville sans page`] : [])],
      }
    }
    const lignes = villesPages.map(({ c, paths }): Ligne => {
      const d = c.themes.reduce((t, x) => t + (x.demandes ?? 0), 0)
      return {
        id: c.slug, nom: c.name, n: gens(input.visites, paths), avant: compare ? gens(input.visitesAvant, paths) : null, poids: c.impressions,
        sous: [pl(c.themes.length, 'page'), prosTxt(pros(c.pros)), d ? pl(d, 'demande') : null, c.best ? `${placeTxt(c.best.place)} dans Google` : null].filter(Boolean).join(', '),
        metiers: c.themes.map(t => ({ cle: t.label, n: parPage.get(t.path) ?? 0, pro: /photo/i.test(t.label) ? c.pros.photographes > 0 : /m[ée]nage/i.test(t.label) ? c.pros.menage > 0 : /d[ée]pann/i.test(t.label) ? c.pros.depannage > 0 : false, href: site(t.path) })),
        tags: ['ville', ...(pros(c.pros) ? [] : ['sanspro'])],
        faits: c.themes.filter(t => t.visitors || t.impressions).map(t => `${bold(parPage.get(t.path) ?? 0)} sur « ${nomPage(t.path)} », ${vuesTxt(t.impressions)}`),
        recherches: rech(c.themes.flatMap(t => t.queries).sort((x, y) => y.impressions - x.impressions)),
        liens: c.themes.map(t => ({ href: site(t.path), label: t.label })),
      }
    }).sort(parN)
    const tous = villesPages.flatMap(x => x.paths)
    const n = gens(input.visites, tous), a = compare ? gens(input.visitesAvant, tous) : null
    R.villes = {
      key: 'villes', tete: { n, avant: a, mot: 'personnes sur tes pages de ville' }, unite: 'visiteurs', lignes: [...lignes, ...(vis.villes.departements ?? []).map(zone).sort(parN), ...(vis.villes.regions ?? []).map(zone).sort(parN)],
      filtres: [{ key: 'ville', label: 'Villes' }, { key: 'sanspro', label: 'Villes sans pro' }, { key: 'departement', label: 'Départements' }, { key: 'region', label: 'Régions' }],
      phrase: `${pl(n, 'personne a ouvert', 'personnes ont ouvert')} une page de ville${ecart(a === null ? null : n - a)}.`,
      total: lignes.length, filtreDefaut: 'ville',
      menu: { texte: n ? pl(n, 'personne') : 'aucune visite', gain: a === null ? null : n - a },
    }
  }

  // ── Pages pros par ville ──
  if (vis.pagespros && input.visitesOk) {
    const metiers = [['photographe', 'Photographe'], ['menage', 'Ménage'], ['depannage', 'Dépannage']] as const
    const lignes = metiers.flatMap(([k, nom]) => vis.pagespros![k].items.filter(p => p.impressions || p.visitors || p.prevVisitors).map((p): Ligne => {
      const enLigne = p.pros.filter(x => x.online)
      return {
        id: p.path, nom: `${nom} à ${p.label}`, n: p.visitors, avant: compare ? p.prevVisitors : null, poids: p.impressions,
        sous: [enLigne.length ? pl(enLigne.length, 'pro en ligne', 'pros en ligne') : 'aucun pro', vuesTxt(p.impressions), placeTxt(p.pagePlace)].filter(Boolean).join(', '),
        tags: [k, ...(enLigne.length ? [] : ['sanspro'])],
        faits: [...(p.toFiches ? [`${bold(p.toFiches)} ${p.toFiches > 1 ? 'ont ouvert' : 'a ouvert'} la fiche d’un pro ensuite`] : []), ...(p.pros.length ? [`Pros : ${p.pros.map(x => x.name + (x.online ? '' : ' (pas en ligne)')).join(', ')}`] : []), `${bold(p.clicks)} ${p.clicks > 1 ? 'clics' : 'clic'} depuis Google`],
        recherches: rech(p.queries), liens: [{ href: site(p.path), label: 'Ouvrir la page' }],
      }
    })).sort(parN)
    const paths = lignes.map(l => l.id)
    const n = gens(input.visites, paths), a = compare ? gens(input.visitesAvant, paths) : null
    R.pagespros = {
      key: 'pagespros', tete: { n, avant: a, mot: 'personnes sur ces pages' }, unite: 'visiteurs', lignes,
      filtres: [...metiers.map(([key, label]) => ({ key, label })), { key: 'sanspro', label: 'Sans pro : où recruter' }],
      phrase: `Tes pages « ménage », « photographe » et « dépannage », ville par ville : ${pl(n, 'visiteur')}${ecart(a === null ? null : n - a)}.`,
      menu: { texte: n ? pl(n, 'personne') : 'aucune visite', gain: a === null ? null : n - a },
    }
  }

  // ── Fiches pros ──
  if (vis.fiches && vis.pros.ok) {
    const metier = { photographe: 'photographe', menage: 'ménage', depannage: 'dépannage' }
    const chemin = (p: { kind: string; slug: string | null }) => (p.slug ? `/annuaires/${p.kind === 'photographe' ? 'photographes' : p.kind}/${p.slug}` : null)
    const lignes = vis.fiches.items.map((p): Ligne => {
      const path = chemin(p)
      return {
        id: p.id, nom: p.ville ? `${p.name}, ${p.ville}` : p.name, n: p.visitors, avant: path ? avantPage(path) : null, poids: p.impressions,
        sous: [metier[p.kind], p.online ? (p.impressions ? `${placeTxt(p.main?.place ?? p.pagePlace) ?? ''} dans Google`.trim() : 'jamais montrée par Google') : (p.statusLabel ?? 'pas en ligne').toLowerCase(), p.demandes ? pl(p.demandes, 'demande') : null].filter(Boolean).join(', '),
        tags: [p.kind, ...(p.founder ? ['fondateur'] : []), ...(p.online && !p.impressions ? ['jamais'] : []), ...(p.online ? [] : ['horsligne'])],
        faits: [`${bold(p.clicks)} ${p.clicks > 1 ? 'clics' : 'clic'} depuis Google, ${vuesTxt(p.impressions)}`],
        recherches: rech(p.queries), liens: path && p.online ? [{ href: site(path), label: 'Ouvrir la fiche' }] : [],
      }
    }).sort(parN)
    const paths = vis.fiches.items.map(chemin).filter((x): x is string => !!x)
    const n = gens(input.visites, paths), a = compare ? gens(input.visitesAvant, paths) : null
    R.fiches = {
      key: 'fiches', tete: { n, avant: a, mot: `personnes sur tes ${lignes.length} fiches payées` }, unite: 'visiteurs', lignes,
      filtres: [{ key: 'photographe', label: 'Photographes' }, { key: 'menage', label: 'Ménage' }, { key: 'depannage', label: 'Dépannage' }, { key: 'fondateur', label: 'Fondateurs' }, { key: 'jamais', label: 'Jamais montrées par Google' }, { key: 'horsligne', label: 'Pas en ligne' }],
      phrase: `${pl(lignes.length, 'fiche payée', 'fiches payées')}. ${pl(n, 'personne a ouvert', 'personnes ont ouvert')} l’une d’elles${ecart(a === null ? null : n - a)}.`,
      menu: { texte: n ? pl(n, 'personne') : 'aucune visite', gain: a === null ? null : n - a },
    }
  }

  // ── Pages et blog ──
  if (vis.pages && input.visitesOk) {
    const connues = new Map(vis.pages.items.map(p => [p.path, p]))
    // Pages visitées que Google n'a pas montrées : elles comptent aussi
    const autres = new Set([...parPage.keys(), ...parPageAvant.keys()].filter(p => !connues.has(p) && !['ville', 'fiche-photographe', 'fiche-menage', 'fiche-depannage'].includes(pageKind(p))))
    const partenaire = compter(clics, c => c.path)
    const lignes = [...connues.keys(), ...autres].map((path): Ligne => {
      const p = connues.get(path), k = pageKind(path)
      const tag = k === 'blog' ? 'article' : k === 'simulateur' ? 'outil' : k === 'partenaire' || k === 'comparatif' ? 'partenaire' : 'autre'
      const pc = partenaire.get(path) ?? 0
      return {
        id: path, nom: nomPage(path), n: parPage.get(path) ?? 0, avant: avantPage(path), poids: p?.impressions ?? 0, clics: p?.clicks ?? 0,
        sous: [FAMILLE_UNE[k], vuesTxt(p?.impressions ?? 0), placeTxt(p?.main?.place ?? p?.pagePlace)].filter(Boolean).join(', '),
        tags: [tag], faits: [`${bold(p?.clicks ?? 0)} ${(p?.clicks ?? 0) > 1 ? 'clics' : 'clic'} depuis Google`, ...(pc ? [`${bold(pc)} ${pc > 1 ? 'clics' : 'clic'} vers un partenaire`] : [])],
        recherches: rech(p?.queries ?? []), liens: [{ href: site(path), label: 'Ouvrir la page' }],
      }
    }).filter(l => l.n || l.avant || l.poids).sort(parN)
    const paths = lignes.map(l => l.id)
    const n = gens(input.visites, paths), a = compare ? gens(input.visitesAvant, paths) : null
    R.pages = {
      key: 'pages', tete: { n, avant: a, mot: 'personnes sur tes pages et articles' }, unite: 'visiteurs', lignes: lignes.slice(0, 300), total: lignes.length,
      filtres: [{ key: 'article', label: 'Articles' }, { key: 'outil', label: 'Simulateurs et outils' }, { key: 'partenaire', label: 'Partenaires et comparatifs' }, { key: 'autre', label: 'Autres pages' }],
      phrase: `Tes articles, guides et outils : ${pl(n, 'visiteur')}${ecart(a === null ? null : n - a)}.`,
      menu: { texte: n ? pl(n, 'personne') : 'aucune visite', gain: a === null ? null : n - a },
    }
  }

  // ── Pages dans Google (contrôle) ──
  const aDemander = (pagesSuivies ?? []).filter(p => p.aDemander)
  if (pagesSuivies) {
    const fam = new Map<string, { ok: number; tout: number; dem: number }>()
    for (const p of pagesSuivies) {
      const f = familleDe(p.path), x = fam.get(f) ?? { ok: 0, tout: 0, dem: 0 }
      x.tout++; if (p.indexee) x.ok++; if (p.aDemander) x.dem++
      fam.set(f, x)
    }
    const ok = pagesSuivies.filter(p => p.indexee).length
    R.controle = {
      key: 'controle', tete: { n: ok, avant: null, mot: `pages dans Google, sur ${fmtInt(pagesSuivies.length)}` }, unite: 'pages dans Google',
      lignes: [...fam].map(([nom, x]): Ligne => ({ id: nom, nom, n: x.ok, avant: null, poids: x.tout, sous: `sur ${fmtInt(x.tout)}${x.dem ? `, ${fmtInt(x.dem)} à demander à Google` : x.ok === x.tout ? ', tout y est' : ', demandes déjà faites'}` })).sort((a, b) => (b.poids ?? 0) - (a.poids ?? 0)),
      phrase: `${fmtInt(ok)} de tes ${fmtInt(pagesSuivies.length)} pages sont dans Google.`,
      menu: { texte: `${fmtInt(ok)} sur ${fmtInt(pagesSuivies.length)}`, gain: null },
    }
  }

  // ── Ce que je partage ──
  if (liens && input.visitesOk) {
    const lignesVisites = (garde: (v: VisitRow) => boolean, cle: (v: VisitRow) => string, nom: (k: string) => { nom: string; sous: string }): Ligne[] => {
      const n = compter(prem.filter(garde), cle), a = compter(premAvant.filter(garde), cle)
      return [...new Set([...n.keys(), ...a.keys()])].map((k): Ligne => ({ id: k, ...nom(k), n: n.get(k) ?? 0, avant: compare ? a.get(k) ?? 0 : null })).sort(parN)
    }
    const code = (v: VisitRow) => v.utm_campaign ?? ''
    const lien = (v: VisitRow) => linkMap.get(code(v))
    const deLien = (k: string) => ({ nom: linkMap.get(k)?.label.replace(/^Groupe : /, '') ?? k, sous: linkMap.has(k) ? channelOf(linkMap.get(k)!.channel).label : 'lien suivi' })
    const somme = (l: Ligne[]) => ({ n: l.reduce((t, x) => t + x.n, 0), a: compare ? l.reduce((t, x) => t + (x.avant ?? 0), 0) : null })
    const poser = (key: RubKey, unite: string, lignes: Ligne[], phrase: (n: number) => string, vide: string) => {
      const { n, a } = somme(lignes)
      R[key] = { key, unite, lignes, tete: { n, avant: a, mot: 'personnes venues par là' }, phrase: n ? `${phrase(n)}${ecart(a === null ? null : n - a)}.` : vide, menu: { texte: n ? pl(n, 'visiteur') : 'personne cette fois', gain: a === null ? null : n - a } }
    }
    const estGroupe = (v: VisitRow) => isGroupReplyVisit(v) || lien(v)?.channel === 'facebook_groupe'
    poser('groupes', 'visiteurs', lignesVisites(estGroupe, v => (lien(v) ? code(v) : 'reponses'), k => (k === 'reponses' ? { nom: 'Réponses préparées ici', sous: 'liens mis dans tes réponses' } : deLien(k))),
      n => `${pl(n, 'personne est venue', 'personnes sont venues')} de tes messages dans les groupes`, 'Personne n’est venu d’un groupe sur la période. Colle un message ci-dessous pour préparer une réponse.')
    const estPrive = (v: VisitRow) => (v.utm_medium ?? '') === 'prive' || !!(lien(v) && isPrivateChannel(lien(v)!.channel))
    poser('messages', 'visiteurs', lignesVisites(estPrive, v => code(v) || 'message', k => deLien(k)),
      n => `${pl(n, 'personne est venue', 'personnes sont venues')} de tes messages privés`, 'Personne n’est venu d’un message privé sur la période.')
    const estLettre = (v: VisitRow) => (v.utm_source ?? '').toLowerCase() === 'newsletter'
    poser('newsletter', 'visiteurs', lignesVisites(estLettre, v => code(v) || 'lettre', k => ({ nom: nomLettre(k), sous: 'lien ouvert dans la lettre' })),
      n => `${pl(n, 'personne est venue', 'personnes sont venues')} de ta lettre`, 'Personne n’est venu de la lettre sur la période.')

    // Liens suivis : clics comptés à l'ouverture du lien. « groupe_sortie » mène vers Facebook, pas vers le site.
    const utiles = liens.links.filter(l => l.channel !== 'groupe_sortie')
    const n = compter(liens.clicks.filter(c => dans(c.created_at)), c => c.code), a = compter(liens.clicks.filter(c => dans(c.created_at, true)), c => c.code)
    const lignes = utiles.filter(l => n.get(l.code) || a.get(l.code)).map((l): Ligne => ({
      id: l.code, nom: l.label, sous: channelOf(l.channel).label, n: n.get(l.code) ?? 0, avant: a.get(l.code) ?? 0, liens: [{ href: l.destination, label: 'Ouvrir la page d’arrivée' }],
    })).sort(parN)
    const t = lignes.reduce((s, x) => s + x.n, 0), ta = lignes.reduce((s, x) => s + (x.avant ?? 0), 0)
    R.liens = {
      key: 'liens', tete: { n: t, avant: ta, mot: 'clics sur tes liens' }, unite: 'clics', lignes, menu: { texte: t ? pl(t, 'clic') : 'aucun clic', gain: t - ta },
      phrase: t ? `${pl(t, 'clic')} sur tes liens${ecart(t - ta)}.` : 'Aucun clic sur tes liens suivis sur la période.',
    }
  }

  // ── Partenaires ──
  if (vis.affClicks.ok) {
    const n = compter(clics, c => c.partner), a = compter(clicsAvant, c => c.partner)
    const g = clics.length - clicsAvant.length
    R.partenaires = {
      key: 'partenaires', unite: 'clics', tete: { n: clics.length, avant: clicsAvant.length, mot: 'clics vers tes partenaires' },
      aide: (vis.partenaires?.opportunities ?? []).filter(o => o.clicks === 0 && o.visitors > 0).slice(0, 5).map((o): Ligne => ({ id: o.path, nom: nomPage(o.path), sous: vuesTxt(o.impressions), n: o.visitors, avant: null, liens: [{ href: site(o.path), label: 'Ouvrir la page' }] })),
      lignes: [...new Set([...n.keys(), ...a.keys()])].map((k): Ligne => {
        const pages = [...compter(clics.filter(c => c.partner === k), c => c.path)].sort((x, y) => y[1] - x[1])
        return {
          id: k, nom: partnerInfo(k).name, n: n.get(k) ?? 0, avant: a.get(k) ?? 0, sous: pages.length ? `surtout depuis « ${nomClic(pages[0][0])} »` : 'aucun clic cette fois',
          faits: pages.slice(0, 5).map(([p, c]) => `${bold(c)} depuis « ${nomClic(p)} »`),
        }
      }).sort(parN),
      phrase: clics.length ? `${pl(clics.length, 'clic')} vers tes partenaires${ecart(g)}, depuis le site et l’app.` : 'Aucun clic vers un partenaire sur la période.',
      menu: { texte: clics.length ? pl(clics.length, 'clic') : 'aucun clic', gain: g },
    }
  }

  const chiffres: Chiffre[] = [
    { key: 'visiteurs', nom: 'Visiteurs', n: input.visitesOk ? visiteurs : null, avant: compare ? visiteursAvant : null },
    { key: 'inscrits', nom: 'Inscrits', n: liens ? membres.length : null, avant: membresAvant.length },
    { key: 'pagespros', nom: 'Demandes', n: demandes ? dem.length : null, avant: demAvant.length },
    { key: 'partenaires', nom: 'Clics partenaires', n: vis.affClicks.ok ? clics.length : null, avant: clicsAvant.length },
  ]
  const alertes: TraficData['alertes'] = {
    google: vis.gsc.ok ? null : { texte: vis.gsc.error, reconnecter: !!vis.gsc.auth },
    visites: vis.visits.ok ? null : vis.visits.error,
    autres: [
      ...(vis.pros.ok ? [] : ['Les fiches pros n’ont pas pu être lues.']), ...(vis.affClicks.ok ? [] : ['Les clics vers les partenaires n’ont pas pu être lus.']),
      ...(liens ? [] : ['Les inscriptions et les liens suivis n’ont pas pu être lus.']), ...(demandes ? [] : ['Les demandes n’ont pas pu être lues.']),
      ...(pagesSuivies ? [] : ['Le contrôle des pages dans Google n’a pas pu être lu.']),
    ],
  }
  return { periode, duree, chiffres, ...mouvements(R, duree), conseils: conseilsDe(R, vis, aDemander.length, duree, new Set((pagesSuivies ?? []).filter(p => p.indexee).map(p => p.path))), conseilsFaits: [], rubriques: R, alertes }
}

const FAMILLE_UNE: Record<PageKind, string> = {
  accueil: 'site', 'fiche-photographe': 'fiche', 'fiche-menage': 'fiche', 'fiche-depannage': 'fiche', annuaire: 'annuaire', ville: 'ville', blog: 'article',
  simulateur: 'outil', service: 'service', partenaire: 'partenaire', comparatif: 'comparatif', autre: 'page',
}
/** Les clics partis de l'app portent une page en « /app/ » */
const nomClic = (p: string) => (p.startsWith('/app/') ? `l’app, ${PAGES_APP[p] ?? 'autre page'}` : nomPage(p))

const MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre']
export function nomLettre(code: string): string {
  const m = /^lettre-(\d{4})-(\d{2})(?:-(.+))?$/.exec(code)
  if (!m || !MOIS[Number(m[2]) - 1]) return code === 'lettre' ? 'La lettre' : code
  const mois = MOIS[Number(m[2]) - 1]
  return `Lettre ${/^[aeiouàâéèêîô]/.test(mois) ? 'd’' : 'de '}${mois} ${m[1]}${m[3] ? `, ${m[3].replace(/-/g, ' ')}` : ''}`
}

function nomSource(v: VisitRow, links: Map<string, LinkRow>): string {
  const l = v.utm_campaign ? links.get(v.utm_campaign) : undefined
  if (l) return l.label.replace(/^Groupe : /, '')
  const s = sourceOf(v)
  if (s.ai) return s.ai
  if (s.kind === 'facebook') return 'Facebook'
  if (s.kind === 'instagram') return 'Instagram'
  if (s.kind === 'whatsapp') return 'WhatsApp'
  if (s.kind === 'qr') return 'QR code'
  if (s.kind === 'e-mail') return v.utm_source === 'prospection' ? 'prospection' : v.utm_source === 'newsletter' ? 'la lettre' : 'e-mail'
  return s.site ?? 'autre'
}

// ── Conseils ──────────────────────────────────────────────────────────────

/**
 * Longues questions toutes faites (« quelles alternatives à pricelabs sont les
 * moins chères ? ») : posées par des assistants IA, qui lisent sans cliquer. Un
 * nouveau titre n'y changerait rien.
 */
const surtoutQuestionsIA = (l: Array<{ query: string; impressions: number }> = []) => {
  const tout = l.reduce((t, q) => t + q.impressions, 0)
  return tout > 0 && l.filter(q => q.query.trim().split(/\s+/).length >= 8).reduce((t, q) => t + q.impressions, 0) > tout / 2
}

/**
 * Règles simples sur les chiffres de la période, sans IA, du plus utile au
 * moins urgent : jusqu'à 4 cibles par règle, la meilleure d'abord. L'écran n'en
 * montre qu'une par règle (trierConseils). Une règle sans matière ne dit rien.
 */
export function conseilsDe(R: TraficData['rubriques'], vis: VisibilityData, aDemander: number, duree: Duree, dansGoogle: Set<string> = new Set()): Conseil[] {
  const out: Conseil[] = []
  const mois = duree === 'mois'
  const quand = mois ? 'sur ces 4 semaines' : 'cette semaine'
  const premiers = <T,>(l: T[], f: (x: T) => number) => [...l].sort((a, b) => f(b) - f(a)).slice(0, 4)

  // 1. Bien placée, souvent montrée, presque jamais ouverte
  const candidates = [
    ...(vis.pages?.items ?? []).map(p => ({ path: p.path, vues: p.impressions, clics: p.clicks, place: p.pagePlace, rub: 'pages' as RubKey, queries: p.queries })),
    ...(vis.villes?.items ?? []).flatMap(c => c.themes.map(t => ({ path: t.path, vues: t.impressions, clics: t.clicks, place: t.place, rub: 'villes' as RubKey, queries: t.queries }))),
  ]
  for (const titre of premiers(candidates.filter(p => !surtoutQuestionsIA(p.queries) && p.vues >= (mois ? 200 : 60) && (p.place ?? 99) <= 12 && p.clics / p.vues < 0.01), p => p.vues)) out.push({
    id: 'titre', ref: `titre:${titre.path}`, rub: titre.rub, titre: `Change le titre de « ${nomPage(titre.path)} »`,
    texte: `Google l’a montrée ${fmtInt(titre.vues)} fois ${quand}, ${titre.clics ? `${pl(titre.clics, 'personne a cliqué', 'personnes ont cliqué')}` : 'personne n’a cliqué'}. Elle est pourtant ${rang(titre.place ?? 99)} dans Google.`,
    bouton: 'Ouvrir la page', href: site(titre.path),
  })

  // 2. Une page qui perd du monde
  for (const chute of premiers((R.pages?.lignes ?? []).filter(l => l.id !== '/' && !/\/(exemple-fiche|inscription)$/.test(l.id) && gainDe(l) < 0 && ecartNotable(l, duree)), l => -gainDe(l))) out.push({
    id: 'chute', ref: `chute:${chute.id}`, rub: 'pages', titre: (chute.poids ?? 0) < 20 ? `Repartage « ${chute.nom} »` : `Remets à jour « ${chute.nom} »`,
    texte: `Elle est passée de ${fmtInt(chute.avant ?? 0)} à ${pl(chute.n, 'visiteur')}. ${(chute.poids ?? 0) < 20 ? 'Google ne la montre presque pas : ce sont surtout tes partages qui la font vivre.' : 'Vérifie les dates, les prix et les liens.'}`, bouton: 'Ouvrir la page', href: site(chute.id),
  })

  // 3. À un pas de la première page
  for (const presque of premiers((R.recherches?.lignes ?? []).filter(l => l.tags?.includes('presque') && l.n <= 15 && (l.poids ?? 0) >= (mois ? 30 : 10) && l.liens?.length), l => (l.poids ?? 0) / l.n)) out.push({
    id: 'presque', ref: `presque:${presque.id}`, rub: 'recherches', titre: `« ${presque.nom} » est presque en première page`,
    texte: `Ta page est ${rang(presque.n)}, la première page s’arrête à la 10e. Complète-la et ajoute deux liens vers elle depuis d’autres pages.`, bouton: 'Ouvrir la page', href: presque.liens![0].href,
  })

  // 4. Une ville où des hôtes viennent, sans aucun pro
  for (const ville of premiers((R.villes?.lignes ?? []).filter(l => l.tags?.includes('ville') && l.tags.includes('sanspro') && l.n >= (mois ? 5 : 2)), l => l.n)) out.push({
    id: 'ville', ref: `ville:${ville.id}`, rub: 'villes', titre: `Trouve un pro à ${ville.nom}`,
    texte: `${pl(ville.n, 'personne est venue', 'personnes sont venues')} sur tes pages de ${ville.nom} ${quand}, et aucun pro n’y est inscrit. Regarde d’abord qui a déjà été contacté là-bas.`, bouton: 'Aller à la prospection', href: '/dashboard/admin/prospection',
  })

  // 5. Des pages que Google n'a pas encore
  if (aDemander > 0) out.push({
    id: 'controle', ref: 'controle:pages', rub: 'controle', titre: aDemander > 1 ? `${fmtInt(aDemander)} pages à montrer à Google` : '1 page à montrer à Google',
    texte: aDemander > 10 ? 'Il ne les a pas encore. Fais-en une dizaine par jour, c’est la limite de Google.' : 'Il ne les a pas encore. La demande se fait en un clic par page.', bouton: 'Voir ces pages', href: '/dashboard/admin/indexation',
  })

  // 6. Une fiche payée absente de Google. Déjà dans Google mais pas cherchée cette semaine : rien à corriger
  const cachees = (R.fiches?.lignes ?? []).filter(l => l.tags?.includes('jamais') && !dansGoogle.has((l.liens?.[0]?.href ?? '').replace(/^https?:\/\/[^/]+/, '')))
  if (cachees.length && vis.gsc.ok) out.push({
    id: 'fiche', ref: `fiche:${cachees.map(l => l.id).sort().join(',').slice(0, 300)}`, rub: 'fiches', titre: cachees.length > 1 ? `${cachees.length} pros payants ne sortent pas dans Google` : `La fiche « ${cachees[0].nom} » ne sort pas dans Google`,
    texte: `Aucun affichage ${quand}. Si la description et les photos sont complètes, il reste à demander à Google de venir la voir.`, bouton: 'Montrer à Google', href: '/dashboard/admin/indexation',
  })

  // 7. Un message de groupe qui amène du monde
  for (const groupe of premiers((R.groupes?.lignes ?? []).filter(l => l.n >= 3), l => l.n)) out.push({
    id: 'groupe', ref: `groupe:reponses`, rub: 'groupes', titre: 'Réponds encore dans les groupes Facebook',
    texte: `« ${groupe.nom} » a amené ${pl(groupe.n, 'personne')} ${quand}.`, bouton: 'Préparer une réponse', href: rubHref('groupes', duree),
  })

  // 8. Des lecteurs, mais aucun clic vers un partenaire
  for (const opp of premiers((vis.partenaires?.opportunities ?? []).filter(o => o.clicks === 0 && o.visitors >= (mois ? 10 : 4)), o => o.visitors)) out.push({
    id: 'partenaire', ref: `partenaire:${opp.path}`, rub: 'partenaires', titre: `Mets mieux en avant le partenaire dans « ${nomPage(opp.path)} »`,
    texte: `${pl(opp.visitors, 'visiteur')} ${quand}, et personne n’a cliqué vers un partenaire.`, bouton: 'Ouvrir la page', href: site(opp.path),
  })
  return out
}
