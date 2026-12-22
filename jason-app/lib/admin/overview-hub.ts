// Vue d'ensemble de l'admin (22/12/2026, maquette 4 validée par Jason : « là
// on est plutôt bien »). Une carte par rubrique de l'admin, de tailles
// variées : ce fichier prépare ce que chaque carte affiche. Pur et testé.

import { parisDayOf } from '@/lib/time/paris-day'
import { partnerInfo } from '@/lib/visibility/partners'
import type { HealthCheck, HealthLevel } from './health'

const nf = (n: number) => n.toLocaleString('fr-FR')

/** Évolution d'une semaine sur l'autre, en mots courts */
export function trendText(cur: number, prev: number): string {
  if (!prev) return cur ? 'nouveau cette semaine' : 'aucune visite'
  const p = Math.round(((cur - prev) / prev) * 100)
  if (Math.abs(p) < 5) return 'stable'
  return `${p > 0 ? '+' : '−'}${Math.abs(p)} % vs 7 jours d'avant`
}

/** Initiales des derniers inscrits (jamais le nom complet sur la carte) */
export function initials(names: string[], max = 4): string[] {
  return names.slice(0, max).map(n => (n.trim().match(/\p{L}|\d/u)?.[0] ?? '?').toUpperCase())
}

const DAY_SHORT = ['dim', 'lun', 'mar', 'mer', 'jeu', 'ven', 'sam']

/** Les 7 derniers jours (heure de Paris), aujourd'hui en dernier */
export function lastSevenDays(now: Date): Array<{ day: string; short: string; num: number }> {
  const out: Array<{ day: string; short: string; num: number }> = []
  // Midi UTC du jour de Paris : compter en jours entiers, sans souci d'heure d'été
  const base = Date.parse(`${parisDayOf(now)}T12:00:00Z`)
  for (let i = 6; i >= 0; i--) {
    const d = new Date(base - i * 86_400_000)
    out.push({ day: d.toISOString().slice(0, 10), short: DAY_SHORT[d.getUTCDay()], num: d.getUTCDate() })
  }
  return out
}

export interface SocialDay { day: string; short: string; num: number; done: number; failed: number; today: boolean }

/** Publications des 7 derniers jours, jour par jour */
export function socialWeek(posts: Array<{ scheduled_at: string | null; status: string }>, now: Date): SocialDay[] {
  const days = lastSevenDays(now)
  const today = days[days.length - 1].day
  return days.map(d => {
    const mine = posts.filter(p => p.scheduled_at && parisDayOf(p.scheduled_at) === d.day)
    return {
      ...d,
      done: mine.filter(p => p.status === 'done' || p.status === 'partial').length,
      failed: mine.filter(p => p.status === 'failed' || p.status === 'partial').length,
      today: d.day === today,
    }
  })
}

/** Inscrits dont on ne connaît pas l'origine (canal « Sans origine ») */
export function unknownOrigin(sources: Array<{ key: string; count: number }>): { unknown: number; total: number; known: Array<{ key: string; count: number }> } {
  const total = sources.reduce((s, x) => s + x.count, 0)
  // « Accès direct » compté aussi (22/12/2026) : on sait la première page,
  // pas d'où la personne venait ; « Sans origine » = rien du tout
  const isUnknown = (k: string) => k === 'sans' || k === 'direct'
  const unknown = sources.filter(x => isUnknown(x.key)).reduce((s, x) => s + x.count, 0)
  return { unknown, total, known: sources.filter(x => !isUnknown(x.key)) }
}

/** Les partenaires les plus cliqués sur 30 jours, avec leur nom lisible */
export function topPartners(byPartner: Array<{ partner: string; count: number }>, max = 3): Array<{ name: string; count: number }> {
  const merged = new Map<string, number>()
  for (const p of byPartner) {
    if (!p.partner) continue
    const name = partnerInfo(p.partner).name
    merged.set(name, (merged.get(name) ?? 0) + p.count)
  }
  return [...merged.entries()].map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, 'fr')).slice(0, max)
}

/** Une case par vérification de la page État de santé */
export function healthTiles(checks: HealthCheck[]): { tiles: HealthLevel[]; ok: number; total: number; label: string } {
  const tiles = checks.map(c => c.level)
  const ok = tiles.filter(l => l === 'ok').length
  const alerts = tiles.filter(l => l === 'alert').length
  const warns = tiles.filter(l => l === 'warn').length
  const label = alerts ? `${alerts} à régler` : warns ? `${warns} à surveiller` : 'Tout fonctionne'
  return { tiles, ok, total: tiles.length, label }
}

/** Ce qui attend Jason (QG) : seulement ce qui n'est pas à zéro */
export function pendingItems(p: { driing: number; reports: number; suggestions: number; demandes: number }): Array<{ n: number; text: string }> {
  const items = [
    { n: p.demandes, one: 'demande d’hôte à traiter', many: 'demandes d’hôtes à traiter' },
    { n: p.driing, one: 'demande Driing à valider', many: 'demandes Driing à valider' },
    { n: p.reports, one: 'signalement à valider', many: 'signalements à valider' },
    { n: p.suggestions, one: 'suggestion reçue', many: 'suggestions reçues' },
  ]
  return items.filter(i => i.n > 0).map(i => ({ n: i.n, text: `${nf(i.n)} ${i.n > 1 ? i.many : i.one}` }))
}

/** Part d'une valeur, bornée à 0-100 */
export function pct(n: number, total: number): number {
  return total > 0 ? Math.max(0, Math.min(100, Math.round((n / total) * 100))) : 0
}
