// Carnet « Mes voyageurs » (23/12/2026) : filtres, statuts, rangement par
// moment du séjour. Calcul pur, testé dans carnet.test.ts.
import { diffDays } from '@/lib/calendar/stays'
import { estPlateforme, groupeOf } from './fiche'

export type CarnetSejour = { id: string; logement: string | null; date_arrivee: string; date_depart: string; montant: number | null }
export type Voyageur = {
  id: string; prenom: string; nom: string
  email: string | null; telephone: string | null; notes: string | null
  tags: string[] | null; source: string | null; bloque: boolean | null
  checkin_expected_count: number | null
  nationalite: string | null
  updated_at: string
  sejours: CarnetSejour[]
  /** Lien d'arrivée : envoyé, rempli, nombre d'accompagnants déclarés */
  lien?: { envoye: boolean; rempli: string | null; accompagnants: number }
  /** Motifs des signalements validés (vide = jamais signalé) */
  motifs: string[]
  /** Ce que l'hôte a passé dans « À régler » (colonne a_regler) */
  aRegler?: ARegler
}
/** Ordre affiché dans la liste, repris par « précédent / suivant » de la fiche (sessionStorage) */
export const ORDRE_KEY = 'jm-voyageurs-ordre'
export type ReglerKey = 'contact' | 'nationalite' | 'signale' | 'lien'
export type ARegler = Partial<Record<ReglerKey, string>>

export const fullName = (v: Pick<Voyageur, 'prenom' | 'nom'>) => `${v.prenom} ${v.nom}`.trim()
export const initials = (v: Pick<Voyageur, 'prenom' | 'nom'>) => `${v.prenom.trim()[0] ?? ''}${v.nom.trim()[0] ?? ''}`.toUpperCase()
export const totalOf = (v: Pick<Voyageur, 'sejours'>) => v.sejours.reduce((t, x) => t + (x.montant ?? 0), 0)

const SOURCES: Record<string, string> = {
  airbnb: 'Airbnb', booking: 'Booking', vrbo: 'Vrbo', abritel: 'Abritel', gites_de_france: 'Gîtes de France',
  driing: 'Driing', direct: 'Direct', recommandation: 'Recommandation',
}
export const sourceLabel = (s: string | null) => (s ? SOURCES[s.toLowerCase()] ?? '' : '')

export type Moment = 'place' | 'venir' | 'passe' | 'aucun'
/** Le séjour qui compte aujourd'hui : en cours, sinon le prochain, sinon le dernier */
export function momentOf(sejours: CarnetSejour[], today: string): { moment: Moment; sejour: CarnetSejour | null } {
  // Deux séjours le même jour (un départ, un retour) : le dernier arrivé
  const here = sejours.filter(x => x.date_arrivee <= today && x.date_depart >= today).sort((a, b) => b.date_arrivee.localeCompare(a.date_arrivee))[0]
  if (here) return { moment: 'place', sejour: here }
  const next = sejours.filter(x => x.date_arrivee > today).sort((a, b) => a.date_arrivee.localeCompare(b.date_arrivee))[0]
  if (next) return { moment: 'venir', sejour: next }
  const last = [...sejours].sort((a, b) => b.date_arrivee.localeCompare(a.date_arrivee))[0]
  return last ? { moment: 'passe', sejour: last } : { moment: 'aucun', sejour: null }
}

const fr = (iso: string, o: Intl.DateTimeFormatOptions) => new Date(`${iso.slice(0, 10)}T12:00:00Z`).toLocaleDateString('fr-FR', { ...o, timeZone: 'UTC' })
/** « Arrive lun. 28 déc. » + « Studio du Port · 4 nuits » */
export function whenLabel(sejours: CarnetSejour[], today: string): { main: string; sub: string } {
  const { moment, sejour: x } = momentOf(sejours, today)
  if (!x) return { main: 'Pas encore de séjour', sub: '' }
  const lg = x.logement?.trim() ?? '', n = diffDays(x.date_arrivee, x.date_depart)
  const year = x.date_arrivee.slice(0, 4) !== today.slice(0, 4) && diffDays(today, x.date_arrivee) > 180 ? { year: 'numeric' as const } : {}
  if (moment === 'place') {
    const end = fr(x.date_depart, { day: 'numeric', month: 'short' })
    if (x.date_depart === today) return { main: "Part aujourd'hui", sub: lg }
    if (x.date_arrivee === today) return { main: "Arrive aujourd'hui", sub: [lg, `jusqu'au ${end}`].filter(Boolean).join(' · ') }
    return { main: `Sur place jusqu'au ${end}`, sub: lg }
  }
  if (moment === 'venir') return { main: `Arrive ${fr(x.date_arrivee, { weekday: 'short', day: 'numeric', month: 'short', ...year })}`, sub: [lg, `${n} nuit${n > 1 ? 's' : ''}`].filter(Boolean).join(' · ') }
  return { main: `Séjour en ${fr(x.date_arrivee, { month: 'long', year: 'numeric' })}`, sub: lg }
}

/** Séjour en cours ou à venir mais nationalité inconnue : aucune déclaration ne peut être créée */
export const missingNationality = (v: Voyageur, today: string) => !v.nationalite && v.sejours.some(x => x.date_depart >= today)
export const isFlagged = (v: Voyageur) => v.motifs.length > 0

// « À régler » : une ligne passée ne revient pas, sauf un nouveau motif de signalement
export const flagSeen = (v: Voyageur) => `vu:${[...v.motifs].sort().join(',')}`
export const todoNationality = (v: Voyageur, today: string) => missingNationality(v, today) && !v.aRegler?.nationalite
export const todoFlagged = (v: Voyageur) => isFlagged(v) && v.aRegler?.signale !== flagSeen(v)
/** Vérifier quelqu'un ne sert qu'avant ou pendant son séjour : un voyageur déjà reparti n'est plus demandé */
export const todoContact = (v: Voyageur, today: string) => !v.email && !v.telephone && !v.aRegler?.contact && v.sejours.some(x => x.date_depart >= today)

/** Arrive dans les 7 jours, joignable, venu en direct, et le lien d'arrivée n'est pas parti */
export const todoLien = (v: Voyageur, today: string) => {
  const { moment, sejour } = momentOf(v.sejours, today)
  return moment === 'venir' && diffDays(today, sejour!.date_arrivee) <= 7 && !!(v.email || v.telephone) && !estPlateforme((v.source ?? '').toLowerCase())
    && !!v.lien && !v.lien.envoye && !v.lien.rempli && !v.aRegler?.lien
}
/** Plus de personnes déclarées que prévu, séjour à venir ou en cours */
export const enTrop = (v: Voyageur, today: string) => {
  if (!v.lien || !v.sejours.some(x => x.date_depart >= today)) return null
  const g = groupeOf(v.checkin_expected_count, v.lien.rempli, v.lien.accompagnants)
  return g.etat === 'trop' ? g : null
}

// Un seul statut par voyageur, par ordre d'importance
export type Status = 'signale' | 'bloque' | 'fidele' | 'recurrent'
export const STATUS_LABEL: Record<Status, string> = { signale: 'Signalé', bloque: 'Bloqué', fidele: 'Fidèle', recurrent: 'Récurrent' }
export function statusOf(v: Voyageur): Status | null {
  if (isFlagged(v)) return 'signale'
  if (v.bloque) return 'bloque'
  if (v.sejours.length >= 4) return 'fidele'
  if (v.sejours.length >= 2) return 'recurrent'
  return null
}

export type FilterKey = 'a-venir' | 'sur-place' | 'sans-nationalite' | 'recurrents' | 'fideles' | 'signales' | 'bloques' | 'sans-contact'
export const FILTERS: { key: FilterKey; label: string; desc: string; test: (v: Voyageur, today: string) => boolean }[] = [
  { key: 'a-venir', label: 'À venir', desc: 'Ont un séjour à venir', test: (v, t) => v.sejours.some(x => x.date_arrivee >= t) },
  { key: 'sur-place', label: 'Sur place', desc: 'En séjour en ce moment', test: (v, t) => v.sejours.some(x => x.date_arrivee <= t && x.date_depart >= t) },
  { key: 'sans-nationalite', label: 'Nationalité manquante', desc: 'Séjour à venir sans nationalité : pas de déclaration possible', test: missingNationality },
  { key: 'recurrents', label: 'Récurrents', desc: '2 séjours ou plus', test: v => v.sejours.length >= 2 },
  { key: 'fideles', label: 'Fidèles', desc: '4 séjours ou plus', test: v => v.sejours.length >= 4 },
  { key: 'signales', label: 'Signalés', desc: 'Signalés par un autre hôte', test: isFlagged },
  { key: 'bloques', label: 'Bloqués', desc: 'Que tu as bloqués', test: v => v.bloque === true },
  { key: 'sans-contact', label: 'Sans contact', desc: 'Ni e-mail ni téléphone', test: v => !v.email && !v.telephone },
]
export const DEFAULT_FILTERS: FilterKey[] = ['a-venir', 'sans-nationalite', 'recurrents', 'signales']

export type SortKey = 'sejour' | 'recent' | 'name' | 'sejours' | 'ca'
export const SORTS: { value: SortKey; label: string }[] = [
  { value: 'sejour', label: 'Par séjour' }, { value: 'recent', label: 'Modifiés récemment' }, { value: 'name', label: 'Nom (A à Z)' },
  { value: 'sejours', label: 'Plus de séjours' }, { value: 'ca', label: 'Plus gros montant' },
]

const plain = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
export function searchVoyageurs(list: Voyageur[], q: string): Voyageur[] {
  const n = plain(q.trim())
  if (!n) return list
  const digits = n.replace(/[\s.+()-]/g, '')
  return list.filter(v => plain([v.prenom, v.nom, v.email ?? '', v.telephone ?? '', ...(v.tags ?? [])].join(' ')).includes(n)
    || (/^\d{3,}$/.test(digits) && (v.telephone ?? '').replace(/\D/g, '').includes(digits)))
}

const ORDER: Moment[] = ['place', 'venir', 'passe', 'aucun']
export function sortVoyageurs(list: Voyageur[], by: SortKey, today: string): Voyageur[] {
  const out = [...list]
  if (by === 'recent') return out.sort((a, b) => b.updated_at.localeCompare(a.updated_at))
  if (by === 'name') return out.sort((a, b) => fullName(a).localeCompare(fullName(b), 'fr'))
  if (by === 'sejours') return out.sort((a, b) => b.sejours.length - a.sejours.length)
  if (by === 'ca') return out.sort((a, b) => totalOf(b) - totalOf(a))
  const m = new Map(list.map(v => [v.id, momentOf(v.sejours, today)]))
  return out.sort((a, b) => {
    const x = m.get(a.id)!, y = m.get(b.id)!
    if (x.moment !== y.moment) return ORDER.indexOf(x.moment) - ORDER.indexOf(y.moment)
    if (x.moment === 'aucun') return b.updated_at.localeCompare(a.updated_at)
    const d = x.moment === 'place'
      ? x.sejour!.date_depart.localeCompare(y.sejour!.date_depart)
      : x.sejour!.date_arrivee.localeCompare(y.sejour!.date_arrivee)
    return x.moment === 'passe' ? -d : d
  })
}

export const MOMENT_LABEL: Record<Moment, string> = { place: 'Sur place', venir: 'Arrivent bientôt', passe: 'Déjà venus', aucun: 'Sans séjour' }
/** Groupes dans l'ordre de lecture. `limit` : lignes affichées en tout, le total de chaque groupe reste exact */
export function groupByMoment(sorted: Voyageur[], today: string, limit = Infinity) {
  let left = limit
  return ORDER.map(moment => {
    const all = sorted.filter(v => momentOf(v.sejours, today).moment === moment)
    const items = all.slice(0, Math.max(0, left))
    left -= items.length
    return { moment, label: MOMENT_LABEL[moment], total: all.length, items }
  }).filter(g => g.items.length > 0)
}

/** Ceux qui reviennent (2 séjours ou plus), les plus fidèles d'abord. Sans les signalés ni les bloqués. */
export const regulars = (list: Voyageur[]) => list
  .filter(v => v.sejours.length >= 2 && !v.bloque && !isFlagged(v))
  .sort((a, b) => b.sejours.length - a.sejours.length || totalOf(b) - totalOf(a))
