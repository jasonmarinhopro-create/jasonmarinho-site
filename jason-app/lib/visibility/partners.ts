// Onglet « Partenaires » de la page Visibilité (05/10/2026) : clics vers les
// liens affiliés du site (affiliate_clicks, écrits par nav.js sur tout lien
// rel="sponsored"), croisés avec nos visites (d'où viennent les visiteurs qui
// cliquent, quelles pages envoient des clics) et avec Google (place des
// pages), plus les ventes suivies par Affilae (Indy, LegalPlace, Tiime, Shine) et
// PartnerStack (Brevo, 06/10/2026).
// Pur et testé (partners.test.ts). Un clic n'est pas une vente : les ventes
// Lodgify, Hospitable et AirDNA restent dans le tableau de bord du partenaire.
import { compareIso } from '@/lib/time/paris-day'
import type { AffilaeOverview } from '@/lib/affiliation/affilae'
import type { PartnerStackOverview } from '@/lib/affiliation/partnerstack'
import type { ConversionStatus } from '@/lib/affiliation/affilae-parse'
import {
  bucketKeys, bucketOf, granularityFor, pageKind, pageLabel, parisDay, pctChange, placeOf, sourceOf, SOURCE_LABEL,
  type Granularity, type PageKind, type Period, type SourceKind, type VisitRow, type SearchStat,
} from './rules'
import { PAGES_APP, estClicApp } from '@/lib/ecosysteme/clics'

export interface ClickRow { session_id: string; path: string; partner: string; created_at: string }

export interface PartnerInfo {
  name: string
  /** Ce que rapporte un client amené (faits relevés, voir CLAUDE.md « Liens affiliés ») */
  reward: string
  /** Où voir les ventes */
  salesWhere: string
  affilae: boolean
  /** Ventes lues dans PartnerStack (Brevo) */
  partnerstack?: boolean
}

export const PARTNERS: Record<string, PartnerInfo> = {
  lodgify: { name: 'Lodgify', reward: '20 % des abonnements des clients amenés (25 % au-delà de 3 000 $ de ventes, 30 % au-delà de 10 000 $)', salesWhere: 'Tableau de bord affilié Lodgify', affilae: false },
  hospitable: { name: 'Hospitable', reward: '200 $ par client parrainé, sans plafond', salesWhere: 'Espace partenaire Hospitable', affilae: false },
  shine: { name: 'Shine', reward: 'Commission par compte ouvert (programme Affilae, 100 à 130 € selon le compte, conditions relevées en octobre 2026)', salesWhere: 'Affilae', affilae: true },
  qonto: { name: 'Qonto', reward: 'Commission Affilae par inscription terminée, plus une prime par compte activé (montant selon les performances, cookie 30 jours, conditions relevées en octobre 2026)', salesWhere: 'Affilae', affilae: true },
  'shine-facture': { name: 'Shine Facture', reward: 'Commission Affilae par inscription', salesWhere: 'Affilae', affilae: true },
  airdna: { name: 'AirDNA', reward: '15 % des abonnements des clients amenés (conditions relevées en octobre 2026)', salesWhere: 'Tableau de bord affilié AirDNA', affilae: false },
  indy: { name: 'Indy', reward: 'De 10 € HT (inscription) à 250 € HT (société), selon le compte ouvert', salesWhere: 'Affilae', affilae: true },
  jd2m: { name: 'JD2M', reward: 'Jusqu\'à 10 % des ventes, premier clic, cookie 30 jours, paiement dès 100 € (conditions relevées en octobre 2026)', salesWhere: 'Affilae', affilae: true },
  keobiz: { name: 'Keobiz', reward: '110 € par client signé (lettre de mission signée et payée), dernier clic, 30 jours (conditions relevées en octobre 2026)', salesWhere: 'Affilae', affilae: true },
  'sport-decouverte': { name: 'Sport Découverte', reward: '8 % des réservations, premier clic, suivi de plus de 30 jours (conditions relevées en novembre 2026)', salesWhere: 'Affilae', affilae: true },
  'orange-travel': { name: 'Orange Travel', reward: 'Commission Affilae par achat, attribution partagée, suivi de plus de 30 jours (conditions relevées en novembre 2026)', salesWhere: 'Affilae', affilae: true },
  legalstart: { name: 'Legalstart', reward: 'Commission Affilae par vente, premier clic (gain moyen par clic de 8,01 € annoncé par le programme en novembre 2026)', salesWhere: 'Affilae', affilae: true },
  lestricolores: { name: 'Les Tricolores', reward: '55 € par client converti, suivi de 30 jours, validation immédiate (conditions relevées en décembre 2026)', salesWhere: 'Affilae', affilae: true },
  payfit: { name: 'PayFit', reward: '10 € par lead (demande de démo), attribution partagée, suivi de 30 jours (conditions relevées en décembre 2026)', salesWhere: 'Affilae', affilae: true },
  samboat: { name: 'SamBoat', reward: "Jusqu'à 5 % des locations et 5 € par lead, attribution partagée, suivi de plus de 30 jours (conditions relevées en décembre 2026)", salesWhere: 'Affilae', affilae: true },
  bankin: { name: "Bankin'", reward: "Commission Affilae par installation, dernier clic, suivi de plus de 30 jours (conditions relevées en décembre 2026)", salesWhere: 'Affilae', affilae: true },
  legalplace: { name: 'LegalPlace', reward: 'Jusqu\'à 150 € par vente', salesWhere: 'Affilae', affilae: true },
  tiime: { name: 'Tiime', reward: 'Commission Affilae', salesWhere: 'Affilae', affilae: true },
  driing: { name: 'Driing', reward: 'Aucune commission : plateforme co-fondée par Jason. Compte les passages du site vers Driing', salesWhere: 'CRM Driing (source guidhote.fr)', affilae: false },
  brevo: { name: 'Brevo', reward: '5 € par inscription gratuite, 100 € par abonnement payant (conditions relevées en octobre 2026, à vérifier dans PartnerStack)', salesWhere: 'PartnerStack', affilae: false, partnerstack: true },
}

export function partnerInfo(slug: string): PartnerInfo {
  const known = PARTNERS[slug.toLowerCase()]
  if (known) return known
  const name = slug ? slug.charAt(0).toUpperCase() + slug.slice(1) : 'Autre'
  return { name, reward: '', salesWhere: 'Tableau de bord du partenaire', affilae: slug === 'affilae', partnerstack: false }
}

const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]/g, '')

export interface PartnerSales {
  conversions: number
  commissionCents: number
  byStatus: Record<ConversionStatus, number>
  status: string | null
  affilaeClicks: number | null
}

export interface PartnerItem {
  slug: string
  name: string
  reward: string
  salesWhere: string
  affilae: boolean
  partnerstack?: boolean
  clicks: number
  prevClicks: number
  clicksPct: number | null
  /** Visiteurs distincts qui ont cliqué */
  clickers: number
  pages: Array<{ path: string; label: string; clicks: number }>
  sources: Array<{ key: SourceKind; label: string; count: number }>
  sales: PartnerSales | null
}

export interface PartnerPageItem {
  path: string
  label: string
  kind: PageKind
  clicks: number
  clickers: number
  visitors: number
  /** Part des visiteurs de la page qui ont cliqué un lien partenaire */
  ratePct: number | null
  partners: Array<{ name: string; clicks: number }>
  place: number | null
  impressions: number
}

export interface PartnerOpportunity {
  path: string
  label: string
  kind: PageKind
  visitors: number
  impressions: number
  place: number | null
  clicks: number
  ratePct: number | null
}

export interface ClicsApp {
  clicks: number
  prevClicks: number
  /** Page de l'app, sans rien sur le membre (lib/ecosysteme/clics.ts) */
  pages: Array<{ path: string; label: string; clicks: number }>
  /** Clics du site et de l'app, partenaire par partenaire (seulement ceux qui en ont) */
  parPartenaire: Array<{ slug: string; name: string; site: number; app: number }>
}

export interface PartnersData {
  /** Clics partis de l'app (25/12/2026). Tout le reste ne compte que le site. */
  app: ClicsApp
  clicks: number
  prevClicks: number
  clicksPct: number | null
  clickers: number
  siteVisitors: number
  /** Part des visiteurs du site qui ont cliqué au moins un lien partenaire */
  clickRatePct: number | null
  granularity: Granularity
  series: Array<{ key: string; clicks: number; prev: number | null }>
  partners: PartnerItem[]
  pages: PartnerPageItem[]
  opportunities: PartnerOpportunity[]
  sources: Array<{ key: SourceKind; label: string; count: number; pct: number }>
  affilae: AffilaeOverview | null
  partnerstack: PartnerStackOverview | null
  /** Pages des partenaires dans Google (rempli par admin-build) */
  seo?: PartnerSeoGroup[]
}

const pct = (a: number, b: number) => (b > 0 ? Math.round((a / b) * 1000) / 10 : null)

function firstVisitBySession(visits: VisitRow[]): Map<string, VisitRow> {
  const out = new Map<string, VisitRow>()
  for (const v of [...visits].sort((a, b) => compareIso(a.created_at, b.created_at))) {
    if (!out.has(v.session_id)) out.set(v.session_id, v)
  }
  return out
}

function sessionsPerPath(visits: VisitRow[]): Map<string, number> {
  const m = new Map<string, Set<string>>()
  for (const v of visits) {
    if (!m.has(v.path)) m.set(v.path, new Set())
    m.get(v.path)!.add(v.session_id)
  }
  return new Map([...m.entries()].map(([p, s]) => [p, s.size]))
}

/** Ventes Affilae d'un partenaire, retrouvées par le nom du programme */
// Noms sous lesquels Affilae présente un programme, quand ils diffèrent du
// nom affiché sur le site (22/12/2026 : JD2M apparaissait « non suivi »)
const AFFILAE_ALIASES: Record<string, string[]> = { jd2m: ['jedeclaremonmeuble'] }

export function affilaeSalesFor(name: string, overview: AffilaeOverview | null): PartnerSales | null {
  if (!overview || overview.state !== 'ok') return null
  const progs = overview.summary.programs
  const find = (n: string) =>
    // Nom exact d'abord : « Shine » ne doit pas prendre les ventes de « Shine Facture »
    progs.find(p => norm(p.name) === n) ?? progs.find(p => norm(p.name).includes(n) || (n.length > 3 && n.includes(norm(p.name))))
  const n = norm(name)
  let prog = find(n)
  for (const alias of AFFILAE_ALIASES[n] ?? []) prog = prog ?? find(alias)
  if (!prog) return null
  return {
    conversions: prog.conversions,
    commissionCents: prog.commissionCents,
    byStatus: prog.byStatus,
    status: prog.status,
    affilaeClicks: prog.clicks,
  }
}

/** Ventes PartnerStack d'un partenaire (Brevo), retrouvées par le nom du programme */
export function partnerstackSalesFor(name: string, overview: PartnerStackOverview | null): PartnerSales | null {
  if (!overview || overview.state !== 'ok') return null
  const n = norm(name)
  const progs = overview.summary.programs
  const prog = progs.find(p => norm(p.name).includes(n) || (n.length > 3 && n.includes(norm(p.name)))) ?? (progs.length === 1 ? progs[0] : undefined)
  if (!prog) return null
  return { conversions: prog.rewards, commissionCents: prog.commissionCents, byStatus: prog.byStatus, status: null, affilaeClicks: null }
}

function clicsApp(clicks: ClickRow[], prev: ClickRow[]): ClicsApp {
  const deLApp = clicks.filter(c => estClicApp(c.path))
  const pages = new Map<string, number>()
  for (const c of deLApp) pages.set(c.path, (pages.get(c.path) ?? 0) + 1)
  const par = new Map<string, { site: number; app: number }>()
  for (const c of clicks) {
    const n = par.get(c.partner) ?? { site: 0, app: 0 }
    n[estClicApp(c.path) ? 'app' : 'site']++
    par.set(c.partner, n)
  }
  return {
    clicks: deLApp.length,
    prevClicks: prev.filter(c => estClicApp(c.path)).length,
    pages: [...pages].map(([path, n]) => ({ path, label: PAGES_APP[path] ?? path, clicks: n })).sort((a, b) => b.clicks - a.clicks),
    parPartenaire: [...par].map(([slug, n]) => ({ slug, name: partnerInfo(slug).name, ...n }))
      .sort((a, b) => b.site + b.app - a.site - a.app || a.name.localeCompare(b.name)),
  }
}

/** Pages où un lien partenaire a du sens (avis, prix, comparatifs, pages partenaires) */
const PARTNER_PAGE_KINDS: PageKind[] = ['partenaire', 'comparatif']

export function buildPartners(input: {
  clicks: ClickRow[]
  prevClicks: ClickRow[]
  visits: VisitRow[]
  period: Period
  /** Place et affichages Google par chemin */
  pages: Map<string, { impressions: number; position: number }>
  affilae: AffilaeOverview | null
  partnerstack?: PartnerStackOverview | null
}): PartnersData {
  const { visits, period, pages, affilae } = input
  // Les clics de l'app n'ont pas de visite du site : ils fausseraient les taux et les provenances
  const clicks = input.clicks.filter(c => !estClicApp(c.path))
  const prevClicks = input.prevClicks.filter(c => !estClicApp(c.path))
  const app = clicsApp(input.clicks, input.prevClicks)
  const partnerstack = input.partnerstack ?? null
  const first = firstVisitBySession(visits)
  const visitorsByPath = sessionsPerPath(visits)
  const siteVisitors = first.size

  // ── Par partenaire ──
  const bySlug = new Map<string, ClickRow[]>()
  for (const c of clicks) bySlug.set(c.partner, [...(bySlug.get(c.partner) ?? []), c])
  const prevBySlug = new Map<string, number>()
  for (const c of prevClicks) prevBySlug.set(c.partner, (prevBySlug.get(c.partner) ?? 0) + 1)
  const slugs = new Set([...bySlug.keys(), ...prevBySlug.keys(), ...Object.keys(PARTNERS)])

  const partners: PartnerItem[] = [...slugs].map(slug => {
    const list = bySlug.get(slug) ?? []
    const info = partnerInfo(slug)
    const pageCount = new Map<string, number>()
    for (const c of list) pageCount.set(c.path, (pageCount.get(c.path) ?? 0) + 1)
    const sessions = new Set(list.map(c => c.session_id))
    const srcCount = new Map<SourceKind, number>()
    for (const s of sessions) {
      const v = first.get(s)
      if (v) { const k = sourceOf(v).kind; srcCount.set(k, (srcCount.get(k) ?? 0) + 1) }
    }
    const prev = prevBySlug.get(slug) ?? 0
    return {
      slug,
      ...info,
      clicks: list.length,
      prevClicks: prev,
      clicksPct: pctChange(list.length, prev),
      clickers: sessions.size,
      pages: [...pageCount.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5).map(([path, n]) => ({ path, label: pageLabel(path), clicks: n })),
      sources: [...srcCount.entries()].sort((a, b) => b[1] - a[1]).map(([key, count]) => ({ key, label: SOURCE_LABEL[key], count })),
      sales: info.affilae ? affilaeSalesFor(info.name, affilae) : info.partnerstack ? partnerstackSalesFor(info.name, partnerstack) : null,
    }
  }).sort((a, b) => b.clicks - a.clicks || b.prevClicks - a.prevClicks || a.name.localeCompare(b.name))

  // ── Par page ──
  const byPath = new Map<string, ClickRow[]>()
  for (const c of clicks) byPath.set(c.path, [...(byPath.get(c.path) ?? []), c])
  const pageItems: PartnerPageItem[] = [...byPath.entries()].map(([path, list]) => {
    const clickers = new Set(list.map(c => c.session_id)).size
    const visitors = visitorsByPath.get(path) ?? 0
    const per = new Map<string, number>()
    for (const c of list) per.set(c.partner, (per.get(c.partner) ?? 0) + 1)
    const g = pages.get(path)
    return {
      path, label: pageLabel(path), kind: pageKind(path), clicks: list.length, clickers, visitors,
      ratePct: visitors ? pct(clickers, Math.max(visitors, clickers)) : null,
      partners: [...per.entries()].sort((a, b) => b[1] - a[1]).map(([slug, n]) => ({ name: partnerInfo(slug).name, clicks: n })),
      place: g && g.impressions > 0 ? placeOf(g.position) : null,
      impressions: g?.impressions ?? 0,
    }
  }).sort((a, b) => b.clicks - a.clicks || b.visitors - a.visitors)

  // ── Pages à améliorer : vues (Google ou visiteurs) mais peu de clics ──
  const candidates = new Set<string>([...visitorsByPath.keys(), ...pages.keys()].filter(p => PARTNER_PAGE_KINDS.includes(pageKind(p))))
  const opportunities: PartnerOpportunity[] = [...candidates].map(path => {
    const list = byPath.get(path) ?? []
    const clickers = new Set(list.map(c => c.session_id)).size
    const visitors = visitorsByPath.get(path) ?? 0
    const g = pages.get(path)
    return {
      path, label: pageLabel(path), kind: pageKind(path), visitors,
      impressions: g?.impressions ?? 0,
      place: g && g.impressions > 0 ? placeOf(g.position) : null,
      clicks: list.length,
      ratePct: visitors ? pct(clickers, Math.max(visitors, clickers)) : null,
    }
  })
    .filter(o => (o.visitors >= 5 || o.impressions >= 50) && (o.ratePct === null || o.ratePct < 5))
    .sort((a, b) => (b.visitors * 20 + b.impressions) - (a.visitors * 20 + a.impressions))
    .slice(0, 8)

  // ── Courbe des clics ──
  const granularity = granularityFor(period.days)
  const keys = bucketKeys(period.start, period.end, granularity)
  const prevKeys = bucketKeys(period.prevStart, period.prevEnd, granularity)
  const count = (rows: ClickRow[]) => {
    const m = new Map<string, number>()
    for (const c of rows) { const k = bucketOf(parisDay(c.created_at), granularity); m.set(k, (m.get(k) ?? 0) + 1) }
    return m
  }
  const cur = count(clicks)
  const prev = count(prevClicks)
  const series = keys.map((key, i) => ({ key, clicks: cur.get(key) ?? 0, prev: prevKeys[i] ? prev.get(prevKeys[i]) ?? 0 : null }))

  // ── D'où viennent ceux qui cliquent ──
  const clickerSessions = new Set(clicks.map(c => c.session_id))
  const src = new Map<SourceKind, number>()
  let known = 0
  for (const s of clickerSessions) {
    const v = first.get(s)
    if (v) { known++; const k = sourceOf(v).kind; src.set(k, (src.get(k) ?? 0) + 1) }
  }

  return {
    app,
    clicks: clicks.length,
    prevClicks: prevClicks.length,
    clicksPct: pctChange(clicks.length, prevClicks.length),
    clickers: clickerSessions.size,
    siteVisitors,
    clickRatePct: siteVisitors ? pct(clickerSessions.size, Math.max(siteVisitors, clickerSessions.size)) : null,
    granularity,
    series,
    partners,
    pages: pageItems.slice(0, 40),
    opportunities,
    sources: [...src.entries()].sort((a, b) => b[1] - a[1]).map(([key, n]) => ({ key, label: SOURCE_LABEL[key], count: n, pct: known ? Math.round((n / known) * 100) : 0 })),
    affilae,
    partnerstack,
  }
}

/** « 12,50 € » à partir de centimes */
export function euros(cents: number): string {
  return (cents / 100).toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' €'
}

// ── Pages des partenaires dans Google (demande de Jason, 05/10/2026 :
// « où se positionnent les pages de mes partenaires, et sur quelles
// recherches ») ─────────────────────────────────────────────────────────


export interface SeoQuery { query: string; clicks: number; impressions: number; place: number; delta: number | null; isNew: boolean }

export interface PartnerSeoPage {
  path: string
  label: string
  clicks: number
  impressions: number
  place: number | null
  delta: number | null
  /** Taux de clic Google (clics / affichages), en % */
  ctrPct: number | null
  queries: SeoQuery[]
}

export interface PartnerTarget {
  query: string
  /** Meilleure place d'une page du site sur cette recherche, null si Google ne nous a pas montrés */
  place: number | null
  impressions: number
  clicks: number
  pageLabel: string | null
}

export interface PartnerSeoGroup {
  key: string
  name: string
  clicks: number
  impressions: number
  pages: PartnerSeoPage[]
  /** Recherches visées par ces pages : où l'on sort (ou pas encore) */
  targets: PartnerTarget[]
  /** Les recherches qui amènent le plus de clics, toutes pages du groupe confondues */
  best: SeoQuery[]
}

/**
 * Pages de chaque partenaire et recherches visées. Toute autre page dont
 * l'adresse contient le nom du partenaire est ajoutée automatiquement.
 */
export const PARTNER_SEO: Array<{ key: string; name: string; paths: string[]; match?: RegExp; targets: string[] }> = [
  {
    key: 'lodgify', name: 'Lodgify',
    paths: ['/partenaires/lodgify', '/lodgify-avis', '/lodgify-prix', '/code-promo-lodgify', '/tutoriel-lodgify-site-reservation-directe', '/comparatif-lodgify-smoobu'],
    match: /lodgify/,
    targets: ['lodgify', 'lodgify avis', 'lodgify prix', 'lodgify tarif', 'code promo lodgify', 'lodgify code promo', 'lodgify site de reservation', 'lodgify vs smoobu'],
  },
  {
    key: 'hospitable', name: 'Hospitable',
    paths: ['/hospitable-avis', '/comparatif-smoobu-hospitable', '/blog/hospitable-tarification-dynamique-incluse-pms-fin-outils-seuls'],
    match: /hospitable/,
    targets: ['hospitable', 'hospitable avis', 'hospitable prix', 'hospitable francais', 'smoobu vs hospitable'],
  },
  {
    key: 'indy', name: 'Indy',
    paths: ['/partenaires/indy', '/blog/indy-lmnp-location-courte-duree-avis-2026', '/comparatif-indy-tiime-henrri'],
    match: /(^|[-/])indy([-/]|$)/,
    targets: ['indy', 'indy avis', 'indy lmnp', 'indy lmnp avis', 'indy location meublee', 'indy code promo'],
  },
  {
    key: 'legalplace', name: 'LegalPlace',
    paths: ['/partenaires/legalplace', '/blog/creer-societe-conciergerie-en-ligne-legalplace-2026'],
    match: /legalplace/,
    targets: ['legalplace', 'legalplace avis', 'creer societe conciergerie', 'creer sa conciergerie', 'statut conciergerie'],
  },
  {
    key: 'orange-travel', name: 'Orange Travel',
    paths: ['/partenaires/orange-travel'],
    match: /orange-travel/,
    targets: ['orange travel', 'orange travel esim', 'esim voyage', 'esim france touriste', 'livret accueil internet voyageurs'],
  },
  {
    key: 'legalstart', name: 'Legalstart',
    paths: ['/partenaires/legalstart'],
    match: /legalstart/,
    targets: ['legalstart', 'legalstart avis', 'legalstart ou legalplace', 'creation entreprise en ligne', 'creer sasu en ligne'],
  },
  {
    key: 'lestricolores', name: 'Les Tricolores',
    paths: ['/partenaires/les-tricolores', '/code-promo-les-tricolores', '/les-tricolores-prix', '/les-tricolores-avis', '/comparatif-domiciliation-domicile-bureau', '/les-tricolores-vs-sedomicilier', '/blog/domiciliation-entreprise-paris-cfe'],
    match: /les-tricolores|domiciliation/,
    targets: ['les tricolores', 'les tricolores avis', 'code promo les tricolores', 'les tricolores prix', 'les tricolores ou sedomicilier', 'domiciliation paris', 'domiciliation a paris', 'adresse a paris', 'cfe paris', 'domiciliation conciergerie', 'domicilier sa societe'],
  },
  {
    key: 'payfit', name: 'PayFit',
    paths: ['/partenaires/payfit'],
    match: /payfit/,
    targets: ['payfit', 'payfit avis', 'payfit prix', 'logiciel paie conciergerie', 'paie conciergerie airbnb'],
  },
  {
    key: 'samboat', name: 'SamBoat',
    paths: ['/partenaires/samboat'],
    match: /samboat/,
    targets: ['samboat', 'samboat avis', 'location bateau avec skipper', 'location bateau entre particuliers'],
  },
  {
    key: 'bankin', name: "Bankin'",
    paths: ['/partenaires/bankin'],
    match: /bankin/,
    targets: ['bankin', 'bankin avis', 'appli budget', 'application gestion budget gratuite'],
  },
  {
    key: 'tiime', name: 'Tiime',
    paths: ['/comparatif-indy-tiime-henrri'],
    match: /tiime/,
    targets: ['tiime', 'tiime avis', 'tiime facturation', 'indy ou tiime'],
  },
  {
    key: 'brevo', name: 'Brevo',
    paths: ['/partenaires/brevo', '/blog/email-marketing-newsletter-hote-lcd', '/blog/base-voyageurs-fideles-location-directe-durable'],
    match: /brevo/,
    targets: ['brevo', 'brevo avis', 'brevo gratuit', 'newsletter location saisonniere', 'newsletter airbnb', 'email marketing location courte duree', 'crm conciergerie'],
  },
  {
    key: 'shine', name: 'Shine',
    paths: ['/partenaires/shine', '/blog/compte-bancaire-pro-hote-lcd-6-raisons-choisir-2026'],
    match: /(^|[-/])shine([-/]|$)/,
    targets: ['shine', 'shine avis', 'shine compte pro', 'shine facture', 'compte bancaire pro location courte duree', 'compte pro lmnp'],
  },
  {
    key: 'jd2m', name: 'JD2M',
    paths: ['/partenaires/jd2m', '/blog/regime-reel-vs-micro-bic-decision-2026', '/blog/declarer-lmnp-sans-expert-comptable-decla-fr'],
    match: /jd2m/,
    targets: ['jd2m', 'jd2m avis', 'je declare mon meuble', 'jedeclaremonmeuble avis', 'comptable lmnp', 'expert comptable lmnp location courte duree'],
  },
  {
    key: 'keobiz', name: 'Keobiz',
    paths: ['/partenaires/keobiz', '/blog/regime-reel-vs-micro-bic-decision-2026', '/blog/lmnp-vs-lmp-changement-2026-impact', '/blog/cloture-comptable-lcd-2026-7-actions-avant-31-decembre', '/blog/tva-location-courte-duree-2026', '/blog/creer-conciergerie-airbnb-2025'],
    match: /keobiz/,
    targets: ['keobiz', 'keobiz avis', 'keobiz lmnp', 'expert comptable conciergerie', 'expert comptable location meublee', 'expert comptable sci lmnp'],
  },
  {
    key: 'sport-decouverte', name: 'Sport Découverte',
    paths: ['/partenaires/sport-decouverte', '/blog/partenariats-locaux-hotes-lcd-restaurants-activites', '/blog/livret-accueil-digital-creer-location-courte-duree', '/blog/equipe-menage-conciergerie-recruter-fideliser'],
    match: /sport-decouverte/,
    targets: ['sport decouverte', 'sport decouverte avis', 'bon cadeau sport decouverte', 'activites autour location', 'idee cadeau equipe menage'],
  },
  {
    key: 'qonto', name: 'Qonto',
    paths: ['/partenaires/qonto', '/blog/compte-bancaire-pro-hote-lcd-6-raisons-choisir-2026'],
    match: /qonto/,
    targets: ['qonto', 'qonto avis', 'qonto lmnp', 'qonto ou shine', 'compte pro location courte duree'],
  },
  {
    key: 'airdna', name: 'AirDNA',
    paths: ['/partenaires/airdna', '/blog/airdna-mode-emploi-hote-lcd-debutant', '/comparatif-airdna-mashvisor'],
    match: /airdna/,
    targets: ['airdna', 'airdna avis', 'airdna prix', 'airdna gratuit', 'airdna france', 'airdna rentalizer', 'airdna vs mashvisor'],
  },
  {
    key: 'catalogue', name: 'Page Partenaires',
    paths: ['/partenaires'],
    targets: ['partenaires location courte duree', 'outils location courte duree'],
  },
]

const plain = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\s+/g, ' ').trim()

const seoQuery = (s: SearchStat): SeoQuery => ({ query: s.query, clicks: s.clicks, impressions: s.impressions, place: placeOf(s.position), delta: s.delta, isNew: s.isNew })

export function buildPartnerSeo(input: {
  /** Pages du site avec leurs recherches (aggregatePages) */
  pageStats: Array<{ path: string; clicks: number; impressions: number; position: number; delta: number | null; queries: SearchStat[] }>
  /** Vrais totaux Google par chemin (recherches masquées comprises) */
  totals: Map<string, { clicks: number; impressions: number; position: number; prevPosition: number | null }>
  /** Recherches de tout le site (aggregateQueries) */
  queries: SearchStat[]
}): PartnerSeoGroup[] {
  const statByPath = new Map(input.pageStats.map(p => [p.path, p]))
  const allPaths = new Set([...input.totals.keys(), ...statByPath.keys()])
  const queryByText = new Map(input.queries.map(q => [plain(q.query), q]))
  // Page principale (la plus vue) de chaque recherche, pour dire quelle page sort
  const pageOfQuery = new Map<string, { path: string; impressions: number }>()
  for (const p of input.pageStats) {
    for (const q of p.queries) {
      const k = plain(q.query)
      const cur = pageOfQuery.get(k)
      if (!cur || q.impressions > cur.impressions) pageOfQuery.set(k, { path: p.path, impressions: q.impressions })
    }
  }

  return PARTNER_SEO.map(g => {
    const paths = new Set(g.paths)
    if (g.match) for (const p of allPaths) if (g.match.test(p) && !p.startsWith('/annuaires')) paths.add(p)
    const pages: PartnerSeoPage[] = [...paths].map(path => {
      const t = input.totals.get(path)
      const st = statByPath.get(path)
      const clicks = t?.clicks ?? st?.clicks ?? 0
      const impressions = t?.impressions ?? st?.impressions ?? 0
      const position = t?.position ?? st?.position ?? null
      const prev = t?.prevPosition ?? null
      const place = impressions > 0 && position !== null ? placeOf(position) : null
      return {
        path, label: pageLabel(path), clicks, impressions, place,
        delta: place !== null && prev !== null ? placeOf(prev) - place : st?.delta ?? null,
        ctrPct: impressions ? Math.round((clicks / impressions) * 1000) / 10 : null,
        queries: (st?.queries ?? []).slice(0, 30).map(seoQuery),
      }
    }).sort((a, b) => b.clicks - a.clicks || b.impressions - a.impressions || a.label.localeCompare(b.label))

    const targets: PartnerTarget[] = g.targets.map(t => {
      const q = queryByText.get(plain(t))
      const page = pageOfQuery.get(plain(t))
      return {
        query: t,
        place: q ? placeOf(q.position) : null,
        impressions: q?.impressions ?? 0,
        clicks: q?.clicks ?? 0,
        pageLabel: page ? pageLabel(page.path) : null,
      }
    })

    // Meilleures recherches du groupe (une recherche peut toucher plusieurs pages : on garde la meilleure ligne)
    const best = new Map<string, SeoQuery>()
    for (const p of pages) for (const q of p.queries) {
      const cur = best.get(q.query)
      if (!cur || q.clicks > cur.clicks || (q.clicks === cur.clicks && q.impressions > cur.impressions)) best.set(q.query, q)
    }

    return {
      key: g.key,
      name: g.name,
      clicks: pages.reduce((n, p) => n + p.clicks, 0),
      impressions: pages.reduce((n, p) => n + p.impressions, 0),
      pages,
      targets,
      best: [...best.values()].sort((a, b) => b.clicks - a.clicks || b.impressions - a.impressions).slice(0, 8),
    }
  })
}
