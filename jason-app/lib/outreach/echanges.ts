// Statistiques des échanges avec les pros (22/12/2026, demande de Jason). Règles
// pures, testées, calculées sur le journal outreach_echanges (dates et sens, sans
// texte). Les e-mails automatiques des séquences ne comptent pas.

import type { Stage, Audience } from './engine'
import type { Metier } from './overview'

export interface EchangeRow { contact_id: string; sens: 'recu' | 'envoye'; at: string }
interface ContactMin { id: string; audience: Audience; stage: Stage }

/** Le même message peut être noté deux fois à quelques secondes près (envoi, puis copie dans « Envoyés »). */
const MEME_MESSAGE_MS = 10 * 60_000
/** Deux messages de suite à moins d'un jour : un complément, pas une relance. */
const RELANCE_MS = 24 * 3600_000

export interface StatsEchanges {
  /** Pros qui ont écrit au moins une fois */
  pros: number
  /** Délai médian de réponse de Jason, en heures (null : aucune réponse) */
  delaiH: number | null
  /** Réponses envoyées, et celles parties en moins de 24 h */
  reponses: number
  sous24: number
  /** Pros à qui Jason a répondu, et ceux qui ont réécrit ensuite */
  repondus: number
  reecrit: number
  /** Pros relancés (Jason réécrit sans nouvelles), ceux qui sont revenus, ceux qui ont une fiche */
  relances: number
  revenus: number
  relancesGagnes: number
  /** Inscrits ou clients qui ont échangé avec Jason, et messages en moyenne */
  inscrits: number
  messagesParInscrit: number | null
  /** Inscrits ou clients qui n'ont jamais écrit */
  inscritsSansEcrire: number
}

export function parContact(rows: EchangeRow[]): Map<string, Array<{ sens: EchangeRow['sens']; t: number }>> {
  const m = new Map<string, Array<{ sens: EchangeRow['sens']; t: number }>>()
  for (const r of rows) {
    const t = new Date(r.at).getTime()
    if (Number.isNaN(t)) continue
    const l = m.get(r.contact_id)
    if (l) l.push({ sens: r.sens, t }); else m.set(r.contact_id, [{ sens: r.sens, t }])
  }
  m.forEach((l, id) => {
    l.sort((a, b) => a.t - b.t)
    const net: typeof l = []
    for (const e of l) {
      const prev = net[net.length - 1]
      if (prev && prev.sens === e.sens && e.t - prev.t < MEME_MESSAGE_MS) continue
      net.push(e)
    }
    m.set(id, net)
  })
  return m
}

export function statsEchanges(contacts: ContactMin[], rows: EchangeRow[], metiers: Metier[]): StatsEchanges {
  const journal = parContact(rows)
  const s: StatsEchanges = { pros: 0, delaiH: null, reponses: 0, sous24: 0, repondus: 0, reecrit: 0, relances: 0, revenus: 0, relancesGagnes: 0, inscrits: 0, messagesParInscrit: null, inscritsSansEcrire: 0 }
  const delais: number[] = []
  let messages = 0
  for (const c of contacts) {
    if (!(metiers as string[]).includes(c.audience)) continue
    const gagne = c.stage === 'inscrit' || c.stage === 'client'
    const l = journal.get(c.id) ?? []
    if (!l.some(e => e.sens === 'recu')) { if (gagne) s.inscritsSansEcrire++; continue }
    s.pros++
    if (gagne) { s.inscrits++; messages += l.length }

    let attente: number | null = null, repondu = false, reecrit = false, relance = false, revenu = false
    l.forEach((e, i) => {
      if (e.sens === 'recu') {
        if (attente === null) attente = e.t
        if (repondu) reecrit = true
        if (relance) revenu = true
        return
      }
      if (attente !== null) { delais.push((e.t - attente) / 3600_000); attente = null; repondu = true }
      const prev = l[i - 1]
      if (prev?.sens === 'envoye' && e.t - prev.t >= RELANCE_MS) relance = true
    })
    if (repondu) s.repondus++
    if (reecrit) s.reecrit++
    if (relance) { s.relances++; if (revenu) s.revenus++; if (gagne) s.relancesGagnes++ }
  }
  delais.sort((a, b) => a - b)
  s.reponses = delais.length
  s.sous24 = delais.filter(d => d < 24).length
  if (delais.length) { const k = Math.floor(delais.length / 2); s.delaiH = delais.length % 2 ? delais[k] : (delais[k - 1] + delais[k]) / 2 }
  if (s.inscrits) s.messagesParInscrit = Math.round((messages / s.inscrits) * 10) / 10
  return s
}

/** « 35 min », « 7 h », « 3 jours » */
export function dureeCourte(h: number | null): string {
  if (h === null) return '–'
  if (h < 1) return `${Math.max(1, Math.round(h * 60))} min`
  if (h < 48) return `${Math.round(h)} h`
  return `${Math.round(h / 24)} jours`
}

/** Jason a-t-il déjà écrit en dernier ? Alors ce nouvel envoi est un rappel, sinon une simple réponse. */
export function estRappel(c: { my_reply_at?: string | null; last_reply_at?: string | null; replied_at?: string | null }): boolean {
  const lui = c.last_reply_at ?? c.replied_at ?? null
  return !!c.my_reply_at && (!lui || new Date(c.my_reply_at) >= new Date(lui))
}
