// La suite d'une demande, vue du QG (26/12/2026, Jason : « le plus simple
// possible, le plus automatique », « des fois je n'ai aucun retour »).
// Règles pures, testées (suite.test.ts) :
// - où en est la demande (4 étapes) et ce qui va se passer ensuite, avec le jour ;
// - ce qui attend Jason (« À toi de jouer »), ce qui avance tout seul, ce qui est fini ;
// - quand partent le 2e e-mail à l'hôte et « Où en es-tu ? » au pro (jour 5),
//   et quand une demande sans nouvelles se classe toute seule (jour 14).
import { etatAdmin, proAOuvert, type EtatAdmin } from './admin'
import { RELANCE_APRES_H, NOUVEAUX_PROS_JOURS, prochainRelais, type EnvoiPro } from './rules'
import { RELANCE_HOTE_APRES_H, RELANCE_HOTE_MAX_JOURS } from './relance'

const H = 3_600_000
const J = 24 * H

export const SUITE_JOUR = 5
/** Au-delà, l'e-mail du jour 5 ne part plus (tâche en panne quelques jours, par exemple) */
export const SUITE_MAX_JOURS = 9
export const CLASSEMENT_JOUR = 14
/** Jamais classée moins de 7 jours après le dernier mouvement (nouvelle vague, réponse) */
const CALME_JOURS = 7
/** Les e-mails du jour 5 ne concernent que les demandes reçues depuis leur mise en ligne */
export const SUITE_DEPUIS = '2026-12-27T15:00:00Z'

export type ReponsePro = 'en_cours' | 'fait' | 'non'
export const REPONSES_PRO: readonly ReponsePro[] = ['en_cours', 'fait', 'non']

export interface DemandeSuite {
  status: 'envoyee' | 'elargie' | 'sans_pro' | 'close'
  created_at: string
  last_round_at: string | null
  sent_to: EnvoiPro[]
  admin_done_at: string | null
  host_closed_at?: string | null
  relance_hote_at?: string | null
  hote_reponse?: string | null
  hote_reponse_at?: string | null
  relance_hote2_at?: string | null
  relance_pro_at?: string | null
  pro_reponse?: string | null
  pro_reponse_at?: string | null
  classee_at?: string | null
  admin_attente_at?: string | null
  /** Rouverte par Jason : 7 jours de plus avant d'être rangée à nouveau */
  rouverte_at?: string | null
}

/** Colonnes lues pour calculer la suite */
export const COLONNES_SUITE = 'status, created_at, last_round_at, sent_to, admin_done_at, host_closed_at, relance_hote_at, hote_reponse, hote_reponse_at, relance_hote2_at, relance_pro_at, pro_reponse, pro_reponse_at, classee_at, admin_attente_at, rouverte_at'

const ms = (iso: string | null | undefined) => (iso ? new Date(iso).getTime() : 0)
const ouverte = (d: DemandeSuite) => (d.status === 'envoyee' || d.status === 'elargie') && !d.admin_done_at && !d.classee_at && !d.host_closed_at
const nouvelle = (d: DemandeSuite) => ms(d.created_at) >= ms(SUITE_DEPUIS)

/** Pros qui ont pris la demande, sans suite connue (« Répondue ») : à eux de dire où ils en sont */
export function prosEnCharge(d: Pick<DemandeSuite, 'sent_to'>, statuts: Map<string, string>): EnvoiPro[] {
  return d.sent_to.filter(s => !s.ecarte_at && !!s.contact_id && ['repondue', 'devis_envoye'].includes(statuts.get(s.contact_id) ?? ''))
}

// ── Les deux e-mails du jour 5 ───────────────────────────────────────────

const dansLaFenetre = (d: DemandeSuite, now: Date) => {
  const age = now.getTime() - ms(d.created_at)
  return age >= SUITE_JOUR * J && age <= SUITE_MAX_JOURS * J
}

/** 2e et dernier e-mail à l'hôte : il a reçu le premier il y a 2 jours au moins et n'a rien dit */
export function relanceHote2Due(d: DemandeSuite, now: Date): boolean {
  if (!ouverte(d) || !nouvelle(d) || !dansLaFenetre(d, now)) return false
  if (!d.relance_hote_at || d.relance_hote2_at || d.hote_reponse || !d.sent_to.length) return false
  return now.getTime() - ms(d.relance_hote_at) >= 2 * J - H
}

/** « Où en es-tu ? » au pro qui s'en occupe : une seule fois, rien si l'hôte a déjà répondu */
export function relanceProDue(d: DemandeSuite, statuts: Map<string, string>, now: Date): boolean {
  if (!ouverte(d) || !nouvelle(d) || !dansLaFenetre(d, now)) return false
  if (d.relance_pro_at || d.hote_reponse || d.pro_reponse) return false
  return prosEnCharge(d, statuts).length > 0
}

// ── Classement tout seul ─────────────────────────────────────────────────

/** Date à laquelle la demande se classe toute seule, null si elle attend quelqu'un */
export function dateClassement(d: DemandeSuite, statuts: Map<string, string>): Date | null {
  if (d.admin_done_at || d.classee_at || d.host_closed_at || d.status === 'close') return null
  // Jason a choisi d'attendre un nouveau pro : gardée 30 jours
  if (d.status === 'sans_pro') return d.admin_attente_at ? new Date(ms(d.created_at) + NOUVEAUX_PROS_JOURS * J) : null
  // Personne ne l'a prise : jamais classée toute seule, elle remonte à Jason
  if (!d.sent_to.some(s => !s.ecarte_at && proAOuvert(s.contact_id, statuts))) return null
  const bouge = Math.max(ms(d.last_round_at), ms(d.hote_reponse_at), ms(d.pro_reponse_at), ms(d.rouverte_at))
  return new Date(Math.max(ms(d.created_at) + CLASSEMENT_JOUR * J, bouge + CALME_JOURS * J))
}

export function aClasser(d: DemandeSuite, statuts: Map<string, string>, now: Date): boolean {
  const quand = dateClassement(d, statuts)
  return !!quand && quand.getTime() <= now.getTime()
}

// ── Ce que montre le QG ──────────────────────────────────────────────────

export type ZoneQG = 'toi' | 'route' | 'fini'
export interface SuiteQG {
  zone: ZoneQG
  /** 1 reçue, 2 envoyée, 3 prise en charge, 4 pro trouvé */
  etape: 1 | 2 | 3 | 4
  /** Ce qui bloque, ce qui va se passer, ou comment ça s'est fini */
  texte: string
  /** Pour trier : la plus proche d'abord en route, la plus ancienne d'abord chez Jason, la plus récente d'abord une fois finie */
  tri: number
  /** Sans pro depuis moins de 30 jours : Jason peut la laisser attendre une inscription */
  peutAttendre?: boolean
  issue?: 'trouve' | 'plus_besoin' | 'sans_nouvelles' | 'aucun_pro' | 'reglee'
}

export const ISSUE_LABELS: Record<NonNullable<SuiteQG['issue']>, string> = {
  trouve: 'Pro trouvé', plus_besoin: 'Plus besoin', sans_nouvelles: 'Sans nouvelles', aucun_pro: 'Aucun pro', reglee: 'Réglée par toi',
}

const TZ = 'Europe/Paris'
const cle = (d: Date) => d.toLocaleDateString('sv-SE', { timeZone: TZ })
/** « aujourd'hui », « demain », « vendredi », « le 14 janvier » */
export function jourTxt(quand: Date, now: Date): string {
  const n = Math.round((Date.parse(cle(quand)) - Date.parse(cle(now))) / J)
  if (n <= 0) return 'aujourd’hui'
  if (n === 1) return 'demain'
  if (n < 7) return quand.toLocaleDateString('fr-FR', { timeZone: TZ, weekday: 'long' })
  return `le ${quand.toLocaleDateString('fr-FR', { timeZone: TZ, day: 'numeric', month: 'long' }).replace(/^1 /, '1er ')}`
}
const maj = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)

/** Prochain passage de la tâche du matin (UTC : 7 h pour les relais, 9 h 07 pour les e-mails de suivi) à partir d'une date */
export function prochainPassage(depuis: Date, now: Date, h: number, m = 0): Date {
  const t = new Date(Math.max(depuis.getTime(), now.getTime()))
  const p = new Date(Date.UTC(t.getUTCFullYear(), t.getUTCMonth(), t.getUTCDate(), h, m))
  return p.getTime() < t.getTime() ? new Date(p.getTime() + J) : p
}

export function suiteQG(d: DemandeSuite, statuts: Map<string, string>, now: Date): SuiteQG {
  const etat: EtatAdmin = etatAdmin(d, statuts)
  const prise = d.sent_to.some(s => !s.ecarte_at && proAOuvert(s.contact_id, statuts))
  const gagnee = d.sent_to.some(s => !!s.contact_id && statuts.get(s.contact_id) === 'gagnee')
  const n = d.sent_to.length

  // Finies
  if (d.hote_reponse === 'trouve' || (d.host_closed_at && d.hote_reponse !== 'plus_besoin'))
    return { zone: 'fini', etape: 4, issue: 'trouve', texte: 'L’hôte l’a confirmé.', tri: ms(d.host_closed_at ?? d.hote_reponse_at) }
  if (d.hote_reponse === 'plus_besoin') return { zone: 'fini', etape: prise ? 3 : n ? 2 : 1, issue: 'plus_besoin', texte: 'L’hôte n’en a plus besoin.', tri: ms(d.hote_reponse_at) }
  if (gagnee) return { zone: 'fini', etape: 4, issue: 'trouve', texte: 'Le pro l’a confirmé.', tri: ms(d.pro_reponse_at ?? d.last_round_at ?? d.created_at) }
  if (d.admin_done_at) return { zone: 'fini', etape: prise ? 3 : n ? 2 : 1, issue: 'reglee', texte: 'Tu l’as rangée ici.', tri: ms(d.admin_done_at) }
  if (d.classee_at) return d.status === 'sans_pro'
    ? { zone: 'fini', etape: n ? 2 : 1, issue: 'aucun_pro', texte: 'Aucun pro en 30 jours. Rangée toute seule.', tri: ms(d.classee_at) }
    : { zone: 'fini', etape: 3, issue: 'sans_nouvelles', texte: 'Personne n’a répondu. Rangée toute seule.', tri: ms(d.classee_at) }
  if (etat === 'traitee') return { zone: 'fini', etape: prise ? 3 : n ? 2 : 1, issue: 'reglee', texte: 'Demande fermée.', tri: ms(d.last_round_at ?? d.created_at) }

  // Sans pro
  if (etat === 'sans_pro') {
    const etape = n ? 2 : 1
    if (d.admin_attente_at) {
      const fin = new Date(ms(d.created_at) + NOUVEAUX_PROS_JOURS * J)
      return { zone: 'route', etape, texte: `Attend qu’un pro s’inscrive, jusqu’au ${fin.toLocaleDateString('fr-FR', { timeZone: TZ, day: 'numeric', month: 'long' }).replace(/^1 /, '1er ')}.`, tri: fin.getTime() }
    }
    return { zone: 'toi', etape, texte: n ? `${n} pro${n > 1 ? 's' : ''} prévenu${n > 1 ? 's' : ''}, sans suite. Plus personne dans la zone.` : 'Aucun pro dans la zone.', tri: ms(d.created_at), peutAttendre: now.getTime() - ms(d.created_at) < NOUVEAUX_PROS_JOURS * J }
  }

  // Envoyée, personne ne l'a prise
  if (etat === 'attente') {
    const relais = prochainRelais(d, statuts)
    if (relais) {
      const p = prochainPassage(new Date(relais), now, 7)
      return { zone: 'route', etape: 2, texte: `Pas de réponse ${jourTxt(p, now)} ? Elle part à d’autres pros.`, tri: p.getTime() }
    }
    const limite = ms(d.last_round_at ?? d.created_at) + RELANCE_APRES_H * 2 * H
    if (now.getTime() > limite) return { zone: 'toi', etape: 2, texte: n > 1 ? `${n} pros prévenus, aucun n’a répondu.` : 'Le pro prévenu n’a pas répondu.', tri: ms(d.created_at) }
    return { zone: 'route', etape: 2, texte: `Pas de réponse ${jourTxt(new Date(limite), now)} ? Elle remonte en haut.`, tri: limite }
  }

  // Un pro s'en occupe : prochain e-mail, puis classement
  const age = now.getTime() - ms(d.created_at)
  const fin = dateClassement(d, statuts) ?? now
  const range = prochainPassage(fin, now, 9, 7)
  if (d.hote_reponse === 'pas_encore') return { zone: 'route', etape: 3, texte: `Un nouveau pro s’en occupe. Rangée toute seule ${jourTxt(range, now)}.`, tri: range.getTime() }
  if (d.pro_reponse === 'en_cours') return { zone: 'route', etape: 3, texte: `Le pro dit que ça avance. Rangée toute seule ${jourTxt(range, now)}.`, tri: range.getTime() }
  if (!d.relance_hote_at && age < RELANCE_HOTE_MAX_JOURS * J) {
    const p = prochainPassage(new Date(ms(d.created_at) + RELANCE_HOTE_APRES_H * H), now, 9, 7)
    return { zone: 'route', etape: 3, texte: `${maj(jourTxt(p, now))}, l’hôte reçoit un e-mail : a-t-il trouvé ?`, tri: p.getTime() }
  }
  if (d.relance_hote_at && !d.relance_hote2_at && nouvelle(d) && age < SUITE_MAX_JOURS * J) {
    const p = prochainPassage(new Date(ms(d.created_at) + SUITE_JOUR * J), now, 9, 7)
    return { zone: 'route', etape: 3, texte: `L’hôte n’a pas répondu. Dernier e-mail ${jourTxt(p, now)}.`, tri: p.getTime() }
  }
  return { zone: 'route', etape: 3, texte: `Personne ne répond. Rangée toute seule ${jourTxt(range, now)}.`, tri: range.getTime() }
}

/** Ordre d'affichage dans sa partie de la page */
export function trierSuite<T extends { suite: SuiteQG }>(l: T[], zone: ZoneQG): T[] {
  return l.filter(d => d.suite.zone === zone).sort((a, b) => zone === 'fini' ? b.suite.tri - a.suite.tri : a.suite.tri - b.suite.tri)
}
