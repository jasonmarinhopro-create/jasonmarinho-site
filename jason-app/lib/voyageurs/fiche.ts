// Fiche complète d'un voyageur (23/12/2026) : où en est son séjour, qui a
// rempli le lien d'arrivée, textes prêts à envoyer. Pur, testé dans fiche.test.ts.
import { diffDays, shiftDay } from '@/lib/calendar/stays'
import { DIRECT_SOURCES } from './newsletter'

export type Phase = 'avant' | 'place' | 'apres' | 'longtemps'
type Dates = { date_arrivee: string; date_depart: string }

/** À partir de quand un séjour passé devient un souvenir (on propose de réécrire) */
const LONGTEMPS = 300
export function phaseOf(x: Dates, today: string): Phase {
  if (x.date_arrivee > today) return 'avant'
  if (x.date_depart >= today) return 'place'
  return diffDays(x.date_depart, today) >= LONGTEMPS ? 'longtemps' : 'apres'
}

const pl = (n: number) => (n > 1 ? 's' : '')
/** Le grand chiffre de l'en-tête */
export function compteur(x: Dates, today: string): { n: string; label: string } {
  const p = phaseOf(x, today)
  if (p === 'avant') { const n = diffDays(today, x.date_arrivee); return { n: String(n), label: `jour${pl(n)} avant son arrivée` } }
  if (p === 'place') {
    const n = diffDays(today, x.date_depart)
    return n === 0 ? { n: 'Jour J', label: 'de son départ' } : { n: String(n), label: `nuit${pl(n)} encore chez toi` }
  }
  const d = diffDays(x.date_depart, today)
  if (d < 60) return { n: String(d), label: `jour${pl(d)} depuis son départ` }
  const m = Math.round(d / 30.4)
  if (m < 24) return { n: String(m), label: 'mois depuis son séjour' }
  return { n: String(Math.floor(d / 365)), label: 'ans depuis son séjour' }
}

/** D'où vient ce séjour : la plateforme du séjour d'abord, sinon l'origine du voyageur */
export const canalDuSejour = (plateforme: string | null | undefined, source: string | null | undefined) => (plateforme || source || '').toLowerCase()
export const estDirect = (canal: string) => (DIRECT_SOURCES as readonly string[]).includes(canal)
export const estPlateforme = (canal: string) => ['airbnb', 'booking', 'vrbo', 'abritel', 'gites_de_france'].includes(canal)

export type Groupe = { declares: number; attendus: number; etat: 'vide' | 'manque' | 'ok' | 'trop' }
/** Personnes déclarées par le lien d'arrivée, comparées au nombre attendu */
export function groupeOf(attendus: number | null | undefined, completedAt: string | null | undefined, accompagnants: number): Groupe {
  const declares = completedAt ? accompagnants + 1 : 0
  if (!declares) return { declares: 0, attendus: attendus ?? 1, etat: 'vide' }
  // Nombre attendu inconnu : rien à comparer
  if (!attendus) return { declares, attendus: declares, etat: 'ok' }
  return { declares, attendus, etat: declares > attendus ? 'trop' : declares < attendus ? 'manque' : 'ok' }
}

export type Avis = 'oui' | 'bof' | 'non'
export type Bilan = { avis: Avis; points: string[]; le: string }
/** Colonne voyageurs.suivi (migration 233) */
export type Suivi = {
  bilans?: Record<string, Bilan>
  /** Jour où l'app rappelle à l'hôte de l'inviter */
  rappel?: string | null
  invite_le?: string | null
  /** L'hôte ne veut plus qu'on lui propose de l'inviter */
  jamais?: boolean
  /** Fiches au même nom que l'hôte a dites différentes */
  distincts?: string[]
}
export const POINTS = ['Propre', 'Ponctuel', 'Bon contact', 'Règles suivies'] as const
export const AVIS_LABEL: Record<Avis, string> = { oui: 'Avec plaisir', bof: 'Pourquoi pas', non: 'Plutôt non' }

const ISO = /^\d{4}-\d{2}-\d{2}$/
const jour = (v: unknown) => (typeof v === 'string' && ISO.test(v) ? v : null)
/** Garde seulement ce qui est attendu (la valeur vient du navigateur) */
export function cleanSuivi(raw: unknown): Suivi {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>
  const out: Suivi = {}
  if (r.bilans && typeof r.bilans === 'object') {
    const b: Record<string, Bilan> = {}
    for (const [id, x] of Object.entries(r.bilans as Record<string, Partial<Bilan> | null>).slice(0, 200)) {
      if (!x || !['oui', 'bof', 'non'].includes(String(x.avis))) continue
      b[id.slice(0, 60)] = { avis: x.avis as Avis, points: POINTS.filter(p => Array.isArray(x.points) && x.points.includes(p)), le: jour(x.le) ?? '' }
    }
    out.bilans = b
  }
  if ('rappel' in r) out.rappel = jour(r.rappel)
  if ('invite_le' in r) out.invite_le = jour(r.invite_le)
  if ('jamais' in r) out.jamais = r.jamais === true
  if (Array.isArray(r.distincts)) out.distincts = r.distincts.filter((x): x is string => typeof x === 'string').map(x => x.slice(0, 60)).slice(0, 50)
  return out
}

const joinFr = (l: string[]) => (l.length > 1 ? `${l.slice(0, -1).join(', ')} et ${l[l.length - 1]}` : l[0] ?? '')
const PHRASE: Record<string, string> = {
  'Propre': 'a laissé le logement propre', 'Ponctuel': 'a respecté les horaires',
  'Bon contact': 'a été très facile à joindre', 'Règles suivies': 'a suivi toutes les règles de la maison',
}
/** Avis public à coller sur la plateforme */
export function avisPublic(prenom: string, avis: Avis, points: string[]): string {
  const l = POINTS.filter(p => points.includes(p)).map(p => PHRASE[p])
  return `${prenom} ${l.length ? joinFr(l) : 'a séjourné chez moi'}.${avis === 'oui' ? ' Je recommande ce voyageur à tous les hôtes.' : avis === 'bof' ? ' Merci pour ce séjour.' : ''}`
}
/** Airbnb ferme les avis 14 jours après le départ */
export const finAvisAirbnb = (depart: string) => shiftDay(depart, 14)

/** « même période » : la même date un an plus tard, décalée au même jour de la semaine */
export function dansUnAn(x: Dates, today: string): Dates {
  let a = x.date_arrivee
  do { a = shiftDay(a, 364) } while (a <= today)
  return { date_arrivee: a, date_depart: shiftDay(a, diffDays(x.date_arrivee, x.date_depart)) }
}
/** Quand rappeler à l'hôte de l'inviter : juste après le départ, sinon 3 mois avant la même période */
export function dateRappel(x: Dates, today: string): string {
  if (x.date_depart >= today) return shiftDay(x.date_depart, 1)
  const d = shiftDay(dansUnAn(x, today).date_arrivee, -90)
  return d > shiftDay(today, 7) ? d : shiftDay(today, 30)
}

const fr = (iso: string, o: Intl.DateTimeFormatOptions) => new Date(`${iso}T12:00:00Z`).toLocaleDateString('fr-FR', { ...o, timeZone: 'UTC' })
/** « du 26 au 30 décembre 2027 » */
export function duAu(x: Dates): string {
  const memeMois = x.date_arrivee.slice(0, 7) === x.date_depart.slice(0, 7), memeAn = x.date_arrivee.slice(0, 4) === x.date_depart.slice(0, 4)
  return `du ${fr(x.date_arrivee, { day: 'numeric', ...(memeMois ? {} : { month: 'long' }), ...(memeAn ? {} : { year: 'numeric' }) })} au ${fr(x.date_depart, { day: 'numeric', month: 'long', year: 'numeric' })}`
}

export type Geste = '' | 'depart' | 'remise'
export const GESTES: { key: Geste; label: string; phrase: string }[] = [
  { key: '', label: 'Rien', phrase: '' },
  { key: 'depart', label: 'Départ tardif', phrase: ' Je vous offre le départ tardif.' },
  { key: 'remise', label: 'Moins 10 %', phrase: ' Je vous fais 10 % de remise en réservant directement avec moi.' },
]
/** Message d'invitation : toujours avec la possibilité de refuser les suivants */
export function invitation(prenom: string, logement: string | null, dates: Dates | null, geste: Geste): string {
  const g = GESTES.find(x => x.key === geste)?.phrase ?? ''
  const quand = dates ? `Si l'envie vous prend de revenir, je peux vous proposer le logement ${duAu(dates)}.` : "Si l'envie vous prend de revenir, dites-moi vos dates : je vous répondrai en premier."
  return `Bonjour ${prenom},\n\nJ'ai eu plaisir à vous accueillir${logement ? ` (${logement})` : ''}. ${quand}${g}\n\nSi vous préférez que je ne vous écrive plus, dites-le-moi simplement.`
}

export const messageLien = (prenom: string, url: string, attendus: number | null | undefined) =>
  `Bonjour ${prenom},\n\nPour préparer votre arrivée, pouvez-vous remplir ce court formulaire ?${attendus && attendus > 1 ? ` Il faut indiquer les ${attendus} voyageurs.` : ''}\n${url}\n\nMerci et à bientôt !`
export const messageEnTrop = (prenom: string, g: Groupe) =>
  `Bonjour ${prenom},\n\nJe prépare votre arrivée : le formulaire indique ${g.declares} personnes, et la réservation ${g.attendus}. Pouvez-vous me confirmer combien vous serez ?\n\nMerci !`
export const messageManque = (prenom: string, g: Groupe, url: string) =>
  `Bonjour ${prenom},\n\nMerci pour le formulaire. Il manque encore ${g.attendus - g.declares} voyageur${pl(g.attendus - g.declares)} sur ${g.attendus} : pouvez-vous le compléter ici ?\n${url}\n\nMerci !`
