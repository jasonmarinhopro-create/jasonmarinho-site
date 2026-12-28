// Règles pures des notifications sur le téléphone (Web Push), testées.
// Le texte d'une notification poussée doit tenir sur un écran verrouillé :
// titre et corps raccourcis, lien interne uniquement.

export interface PushPayload {
  title: string
  body: string
  /** Chemin interne ouvert au clic (jamais une URL externe) */
  url: string
  /** Même tag = la nouvelle notification remplace l'ancienne sur l'appareil */
  tag: string
}

/** Ce qui sonne, en trois réglages (page Notifications, 28/12/2026) */
export type GroupePush = 'action' | 'nouvelle' | 'resume'
export interface ReglagesTel { tel_actions: boolean; tel_nouvelles: boolean; tel_resume: boolean }
export const REGLAGES_TEL_DEFAUT: ReglagesTel = { tel_actions: true, tel_nouvelles: true, tel_resume: false }

/** Rappels répétés sans urgence, et ce que l'app a fait toute seule */
const JAMAIS = /^(stripe_incomplet|envoi_auto)$/
const ACTION = /^(message_a_envoyer|caution_a_liberer|contrat_non_signe|sync_failed|demande_recue|arrivee_demain|arrivee_demain_ical|deposit_expired|admin_mail|admin_mail_resume)$/
const RESUME = /^(date_journal|invitation_voyageur|idee_|plafond_)/

/** null : ne sonne jamais */
export function groupePush(type: string): GroupePush | null {
  if (JAMAIS.test(type)) return null
  if (ACTION.test(type)) return 'action'
  if (RESUME.test(type)) return 'resume'
  return 'nouvelle'
}

/** Rien entre 21 h et 8 h (heure de Paris), sauf une urgence */
export const heureCalme = (heure: number) => heure >= 21 || heure < 8

/** Faut-il sonner tout de suite ? Le groupe « résumé » attend toujours le lundi. */
export function doitSonner(type: string, heure: number, r: ReglagesTel, urgent = false): boolean {
  const g = groupePush(type)
  if (!g || g === 'resume') return false
  if (g === 'action' ? !r.tel_actions : !r.tel_nouvelles) return false
  return urgent || !heureCalme(heure)
}

/** Le matin : une seule notification pour ce qui est arrivé pendant la nuit (null : rien) */
export function rattrapageNuit(l: Array<{ type: string; title: string; body: string | null; cta_href: string | null }>, r: ReglagesTel): { title: string; body: string; url: string } | null {
  const v = l.filter(n => { const g = groupePush(n.type); return g === 'action' ? r.tel_actions : g === 'nouvelle' ? r.tel_nouvelles : false })
  if (!v.length) return null
  if (v.length === 1) return { title: v[0].title, body: v[0].body ?? '', url: v[0].cta_href ?? '/dashboard/notifications' }
  return { title: `${v.length} nouvelles cette nuit`, body: `${v.slice(0, 3).map(n => n.title).join(', ')}${v.length > 3 ? ` et ${v.length - 3} de plus` : ''}.`, url: '/dashboard/notifications' }
}

/** Le lundi : le reste, en une fois (null : rien à dire) */
export function resumeLundi(l: Array<{ type: string; title: string }>): { title: string; body: string } | null {
  const v = l.filter(n => groupePush(n.type) === 'resume')
  if (!v.length) return null
  return { title: v.length === 1 ? 'À retenir cette semaine' : `${v.length} choses à retenir cette semaine`, body: `${v.slice(0, 3).map(n => n.title).join(', ')}${v.length > 3 ? ` et ${v.length - 3} de plus` : ''}.` }
}

function cut(s: string, n: number): string {
  const t = s.replace(/\s+/g, ' ').trim()
  return t.length <= n ? t : `${t.slice(0, n - 1).trimEnd()}…`
}

export function pushPayload(input: { title: string; body?: string | null; href?: string | null; type: string; dedupKey: string }): PushPayload {
  const url = input.href && input.href.startsWith('/') && !input.href.startsWith('//') ? input.href : '/dashboard/notifications'
  return {
    title: cut(input.title, 80),
    body: cut(input.body ?? '', 180),
    url,
    tag: cut(input.dedupKey, 64),
  }
}

/** Nom lisible de l'appareil, pour la liste « Tes appareils » */
export function deviceLabel(ua: string | null | undefined): string {
  const u = ua ?? ''
  const os = /iPhone/.test(u) ? 'iPhone' : /iPad/.test(u) ? 'iPad' : /Android/.test(u) ? 'Android'
    : /Macintosh|Mac OS X/.test(u) ? 'Mac' : /Windows/.test(u) ? 'Windows' : /Linux/.test(u) ? 'Linux' : 'Appareil'
  const browser = /Edg\//.test(u) ? 'Edge' : /Firefox\//.test(u) ? 'Firefox' : /Chrome\//.test(u) ? 'Chrome' : /Safari\//.test(u) ? 'Safari' : null
  if (os === 'iPhone' || os === 'iPad') return os
  return browser ? `${browser} sur ${os}` : os
}

/** Statut HTTP du service de push qui signifie « abonnement mort » : à supprimer */
export function isGoneStatus(status: number | undefined): boolean {
  return status === 404 || status === 410
}
