// Calculs de l'accueil Réseaux sociaux (22/12/2026, refonte demandée par
// Jason : « que je comprenne que c'est bien programmé, qu'il n'y a pas de
// bug, et que je puisse voir des stats »).

import { creneauxManquants, texteManquant } from '@/lib/social/calendrier'

export interface HubTarget { platform: string; status: string; error?: string | null; published_at?: string | null }
export interface HubPost { id: string; status: string; scheduled_at: string | null; updated_at?: string | null; platforms: string[]; targets: HubTarget[] }
export interface HubAccount { platform: string; status: string; display_name: string | null; token_expires_at: string | null }

export interface HealthIssue { level: 'error' | 'warn'; text: string }
export interface Health { ok: boolean; issues: HealthIssue[]; scheduled: number; until: string | null }

const LABEL: Record<string, string> = { facebook: 'Facebook', instagram: 'Instagram', linkedin: 'LinkedIn', threads: 'Threads', facebook_story: 'les stories Facebook', instagram_story: 'les stories Instagram' }

/**
 * État de la page : publications en échec des 3 derniers jours, publication
 * bloquée, accès expiré ou bientôt expiré, réseau non connecté, créneau du
 * calendrier sans publication (calendrier.ts : un samedi vide est normal, et
 * le post du lendemain n'est attendu qu'après le dépôt de la routine).
 */
export function socialHealth(posts: HubPost[], accounts: HubAccount[], required: string[], now: Date): Health {
  const issues: HealthIssue[] = []
  const t = now.getTime()
  const recent = posts.filter(p => p.scheduled_at && t - new Date(p.scheduled_at).getTime() < 3 * 86_400_000 && new Date(p.scheduled_at).getTime() <= t)
  const failed = new Map<string, number>()
  for (const p of recent) for (const x of p.targets) if (x.status === 'failed') failed.set(x.platform, (failed.get(x.platform) ?? 0) + 1)
  for (const [pl, n] of failed) issues.push({ level: 'error', text: `${n} publication${n > 1 ? 's' : ''} en échec sur ${LABEL[pl] ?? pl} ces 3 derniers jours` })
  const reprises = new Set(recent.filter(p => p.status === 'scheduled').flatMap(p => p.targets.filter(x => x.status === 'pending' && x.error).map(x => x.platform)))
  for (const pl of reprises) issues.push({ level: 'warn', text: `Envoi refusé sur ${LABEL[pl] ?? pl} : nouvel essai automatique en cours` })
  const stuck = posts.filter(p => p.status === 'publishing' && p.updated_at && t - new Date(p.updated_at).getTime() > 30 * 60_000).length
  if (stuck) issues.push({ level: 'error', text: `${stuck} publication${stuck > 1 ? 's' : ''} bloquée${stuck > 1 ? 's' : ''} en cours d’envoi` })
  for (const pl of required) {
    const acc = accounts.find(a => a.platform === pl && a.status === 'active')
    if (!acc) { issues.push({ level: 'warn', text: `${LABEL[pl] ?? pl} n’est pas connecté` }); continue }
    if (!acc.token_expires_at) continue
    const days = Math.floor((new Date(acc.token_expires_at).getTime() - t) / 86_400_000)
    if (days < 0) issues.push({ level: 'error', text: `L’accès ${LABEL[pl] ?? pl} a expiré : reconnecte le compte` })
    else if (days < 10) issues.push({ level: 'warn', text: `L’accès ${LABEL[pl] ?? pl} expire dans ${days} jour${days > 1 ? 's' : ''} : reconnecte le compte` })
  }
  const future = posts.filter(p => p.status === 'scheduled' && p.scheduled_at && new Date(p.scheduled_at).getTime() > t)
    .map(p => p.scheduled_at!).sort()
  for (const c of creneauxManquants(posts, now)) issues.push({ level: 'warn', text: texteManquant(c, now) })
  return { ok: !issues.some(i => i.level === 'error') && issues.length === 0, issues, scheduled: future.length, until: future.at(-1) ?? null }
}

/** Décisions et besoins du rapport du dimanche (sections « Décisions » et « besoin de Jason »). */
export function parseReport(md: string): { decisions: string[]; besoins: string[] } {
  const sections = md.split(/\n(?=##\s)/)
  const items = (re: RegExp) => {
    const sec = sections.find(s => re.test(s.split('\n')[0]))
    if (!sec) return []
    const out: string[] = []
    for (const line of sec.split('\n').slice(1)) {
      const m = /^\s*(?:-|\d+\.)\s+(.*)$/.exec(line)
      if (m) out.push(m[1].trim())
      else if (line.trim() && out.length && /^\s{2,}\S/.test(line)) out[out.length - 1] += ` ${line.trim()}`
      else if (line.trim() && !out.length && !/^\|/.test(line)) out.push(line.trim())
    }
    return out.map(x => x.replace(/\*\*|`/g, '')).filter(x => !/^rien\b/i.test(x)).slice(0, 4)
  }
  return { decisions: items(/décision/i), besoins: items(/besoin/i) }
}

/** Lundi 00:00 (heure locale de l'objet Date) de la semaine de d. */
export function mondayOf(d: Date): Date {
  const x = new Date(d)
  x.setHours(0, 0, 0, 0)
  x.setDate(x.getDate() - ((x.getDay() + 6) % 7))
  return x
}

export interface PinPlan { slug: string; day: string; accroche: string; sous: string; projected?: boolean }

/**
 * Épingles Pinterest : celles du calendrier (diffusées ou du jour), puis la
 * suite de la liste projetée sur les jours ouvrés suivants (une par jour).
 * Projection seulement : un nouvel article du blog passe devant.
 */
export function planPins(cal: Record<string, string>, ordre: Array<{ slug: string; accroche: string; sous: string }>, exclus: Record<string, string>, today: string, horizon = 30): PinPlan[] {
  const by = new Map(ordre.map(a => [a.slug, a]))
  const known = Object.entries(cal).map(([slug, day]) => ({ slug, day, accroche: by.get(slug)?.accroche ?? slug.replace(/-/g, ' '), sous: by.get(slug)?.sous ?? '' }))
    .sort((a, b) => a.day.localeCompare(b.day))
  const rest = ordre.filter(o => !cal[o.slug] && !exclus[o.slug]).slice(0, horizon)
  const last = known.reduce((m, p) => (p.day > m ? p.day : m), '')
  const d = new Date(`${last && last >= today ? last : today}T12:00:00Z`)
  if (!(last && last >= today)) d.setUTCDate(d.getUTCDate() - 1) // aujourd'hui sans épingle : la prochaine peut être aujourd'hui
  const out: PinPlan[] = [...known]
  for (const o of rest) {
    do d.setUTCDate(d.getUTCDate() + 1); while (d.getUTCDay() === 0 || d.getUTCDay() === 6)
    out.push({ slug: o.slug, day: d.toISOString().slice(0, 10), accroche: o.accroche, sous: o.sous, projected: true })
  }
  return out
}
