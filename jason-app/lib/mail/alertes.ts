// Alertes « nouvel e-mail » de l'onglet Mails (22/12/2026, demande de Jason).
// Règles pures, testées. Envoi : app/api/cron/mails/route.ts.
import type { EnvMsg } from './threads'

/** Au-delà, un e-mail non lu n'est plus « nouveau » : le résumé du matin s'en charge. */
export const FENETRE_H = 12
/** Alertes au plus par passage (toutes les 5 minutes) */
export const MAX_ALERTES = 5

/** E-mails qui méritent une alerte : reçus, non lus, récents, écrits par une personne. */
export function aSignaler(msgs: EnvMsg[], mine: string[], now = new Date()): EnvMsg[] {
  const moi = new Set(mine.map(x => x.toLowerCase()))
  const vus = new Set<string>()
  return msgs
    .filter(m => {
      if (m.box !== 'in' || m.seen || m.automated || !m.date || !m.fromAddr || moi.has(m.fromAddr.toLowerCase())) return false
      const age = now.getTime() - new Date(m.date).getTime()
      if (age > FENETRE_H * 3600_000) return false
      // Le même message peut arriver dans deux boîtes
      const k = m.messageId ?? `${m.acc}|${m.uid}`
      return vus.has(k) ? false : !!vus.add(k)
    })
    .sort((a, b) => (a.date ?? '').localeCompare(b.date ?? ''))
}

export function texteAlerte(m: EnvMsg, etiquette?: string | null): { title: string; body: string; dedupKey: string; href: string } {
  const id = m.messageId ?? `${m.acc}|${m.uid}`
  return {
    title: `E-mail de ${m.fromName || m.fromAddr}`,
    body: [etiquette, m.subject].filter(Boolean).join(' · '),
    dedupKey: `admin_mail:${id}`,
    href: m.messageId ? `/dashboard/admin/mails?m=${encodeURIComponent(m.messageId)}` : '/dashboard/admin/mails',
  }
}

/** Résumé du matin, du lundi au vendredi à 8 h (heure de Paris). Null si rien à faire ou pas l'heure. */
export function momentResume(now = new Date()): string | null {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Paris', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', hourCycle: 'h23', weekday: 'short' }).formatToParts(now).map(x => [x.type, x.value]))
  return p.hour === '08' && !['Sat', 'Sun'].includes(p.weekday) ? `${p.year}-${p.month}-${p.day}` : null
}

export function texteResume(aRepondre: number, aRelancer: number): { title: string; body: string } | null {
  if (!aRepondre && !aRelancer) return null
  const parts = [aRepondre ? `${aRepondre} à répondre` : '', aRelancer ? `${aRelancer} à relancer` : ''].filter(Boolean)
  return { title: `Tes e-mails : ${parts.join(', ')}`, body: 'Tout est classé dans l\'onglet Mails, avec une réponse proposée pour les pros.' }
}
