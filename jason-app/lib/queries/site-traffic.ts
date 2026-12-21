// Trafic en direct + canal d'acquisition du site statique (guidhote.fr),
// lu depuis la table site_visits (une ligne par page vue, écrite par
// api/track/visit.js côté site statique). Réservé à l'admin.
import type { SupabaseClient } from '@supabase/supabase-js'
import { allRows } from '@/lib/supabase/all-rows'
import { unstable_cache } from 'next/cache'
import { getServiceClient } from '@/lib/supabase/service'

export type Channel = 'direct' | 'recherche' | 'social' | 'referral'

export const CHANNEL_LABELS: Record<Channel, string> = {
  direct: 'Direct',
  recherche: 'Recherche organique',
  social: 'Réseaux sociaux',
  referral: 'Autres sites',
}

const SEARCH_HOSTS = ['google.', 'bing.', 'yahoo.', 'duckduckgo.', 'qwant.', 'ecosia.']
const SOCIAL_HOSTS = ['facebook.', 'instagram.', 'tiktok.', 'linkedin.', 'twitter.', 'x.com', 't.co', 'pinterest.', 'threads.net', 'reddit.']
const SOCIAL_UTM_SOURCES = ['facebook', 'instagram', 'tiktok', 'linkedin', 'threads', 'twitter', 'x', 'pinterest']

/** Classe une visite en canal d'acquisition à partir du referrer + UTM. */
export function classifyChannel(referrer: string | null, utmSource: string | null, utmMedium: string | null): Channel {
  const src = (utmSource || '').toLowerCase()
  const medium = (utmMedium || '').toLowerCase()
  if (medium === 'social' || SOCIAL_UTM_SOURCES.includes(src)) return 'social'
  if (src) return 'referral' // UTM renseigné mais pas social : campagne trackée (email, pub, partenaire…)

  if (!referrer) return 'direct'
  let host = ''
  try { host = new URL(referrer).hostname.toLowerCase() } catch { return 'direct' }
  if (!host) return 'direct'
  if (SEARCH_HOSTS.some(h => host.includes(h))) return 'recherche'
  if (SOCIAL_HOSTS.some(h => host.includes(h))) return 'social'
  // Referrer sur notre propre domaine = navigation interne, pas un vrai canal externe
  if (host.includes('guidhote.fr')) return 'direct'
  return 'referral'
}

export interface ChannelBreakdown {
  channel: Channel
  count: number
  pct: number
}

/** Sessions distinctes ayant eu au moins une page vue dans les N dernières minutes. */
export async function getLiveVisitorsCount(admin: SupabaseClient, minutes = 5): Promise<number> {
  const since = new Date(Date.now() - minutes * 60 * 1000).toISOString()
  const { rows: data } = await allRows<{ session_id: string }>((from, to) => admin
    .from('site_visits')
    .select('session_id')
    .gte('created_at', since)
    .order('id').range(from, to), 20_000)
  if (!data) return 0
  return new Set(data.map((r: { session_id: string }) => r.session_id)).size
}

/** Répartition des sessions (pas des pages vues) par canal sur les N dernières heures. */
export async function getChannelBreakdown(admin: SupabaseClient, hours = 24): Promise<ChannelBreakdown[]> {
  const since = new Date(Date.now() - hours * 3600 * 1000).toISOString()
  // Ordre chronologique : le premier passage de chaque session donne son canal
  const { rows: data } = await allRows<{ session_id: string; referrer: string | null; utm_source: string | null; utm_medium: string | null }>((from, to) => admin
    .from('site_visits')
    .select('session_id, referrer, utm_source, utm_medium')
    .gte('created_at', since)
    .order('created_at').order('id').range(from, to))
  if (!data || data.length === 0) return []

  // Une session peut avoir plusieurs pages vues avec des referrers différents
  // (ex: arrivée Google puis navigation interne) : on garde le PREMIER
  // referrer vu par session (ordre d'insertion ≈ ordre chronologique côté
  // Supabase par défaut), c'est lui qui reflète le vrai canal d'entrée.
  const firstBySession = new Map<string, { referrer: string | null; utm_source: string | null; utm_medium: string | null }>()
  for (const row of data as Array<{ session_id: string; referrer: string | null; utm_source: string | null; utm_medium: string | null }>) {
    if (!firstBySession.has(row.session_id)) firstBySession.set(row.session_id, row)
  }

  const counts: Record<Channel, number> = { direct: 0, recherche: 0, social: 0, referral: 0 }
  for (const row of firstBySession.values()) {
    counts[classifyChannel(row.referrer, row.utm_source, row.utm_medium)]++
  }
  const total = firstBySession.size
  return (Object.keys(counts) as Channel[])
    .map(channel => ({ channel, count: counts[channel], pct: total > 0 ? Math.round((counts[channel] / total) * 100) : 0 }))
    .sort((a, b) => b.count - a.count)
}

// Acquisition channels change continuously, but the admin chart does not need
// a database scan on every navigation or every live-traffic poll. Cache this
// global aggregate for five minutes; authorization is checked by each caller.
// Ouverture de la Vue d'ensemble (14/11/2026) : la page attendait ce comptage
// en direct (3,7 s lors d'un ralenti de la base). Valeur gardée 30 s, servie
// tout de suite puis recalculée en arrière-plan ; l'écran la rafraîchit
// ensuite lui-même via /api/admin/live-traffic.
export const getCachedLiveVisitors = unstable_cache(
  async () => getLiveVisitorsCount(getServiceClient()),
  ['admin-live-visitors-v1'],
  // 5 min (18/11/2026, avant 30 s) : « en ce moment » reste parlant
  { revalidate: 300 },
)

export const getCachedChannelBreakdown = unstable_cache(
  async () => getChannelBreakdown(getServiceClient(), 24),
  ['admin-channel-breakdown-v1'],
  { revalidate: 1800 },
)

export interface TopPage { path: string; views: number }

/** Pages les plus vues (toutes visites confondues, pas de dédup par session) sur les N dernières heures. */
export async function getTopPages(admin: SupabaseClient, hours = 24 * 7, limit = 8): Promise<TopPage[]> {
  const since = new Date(Date.now() - hours * 3600 * 1000).toISOString()
  const { rows: data } = await allRows<{ path: string }>((from, to) => admin
    .from('site_visits')
    .select('path')
    .gte('created_at', since)
    .order('id').range(from, to))
  if (!data || data.length === 0) return []

  const counts: Record<string, number> = {}
  for (const row of data as Array<{ path: string }>) {
    counts[row.path] = (counts[row.path] || 0) + 1
  }
  return Object.entries(counts)
    .map(([path, views]) => ({ path, views }))
    .sort((a, b) => b.views - a.views)
    .slice(0, limit)
}

export interface AffiliateClicksSummary {
  total: number
  byPartner: Array<{ partner: string; count: number }>
  byPage: Array<{ path: string; count: number }>
}

/** Clics sortants sur les liens affiliés (rel="sponsored") sur les N derniers jours. */
export async function getAffiliateClicks(admin: SupabaseClient, days = 30): Promise<AffiliateClicksSummary> {
  const since = new Date(Date.now() - days * 24 * 3600 * 1000).toISOString()
  const { rows: data } = await allRows<{ partner: string; path: string }>((from, to) => admin
    .from('affiliate_clicks')
    .select('partner, path')
    .gte('created_at', since)
    .order('id').range(from, to))
  const rows = (data ?? []) as Array<{ partner: string; path: string }>
  const partners: Record<string, number> = {}
  const pages: Record<string, number> = {}
  for (const r of rows) {
    partners[r.partner] = (partners[r.partner] || 0) + 1
    pages[r.path] = (pages[r.path] || 0) + 1
  }
  const sortDesc = (o: Record<string, number>) => Object.entries(o).sort((a, b) => b[1] - a[1])
  return {
    total: rows.length,
    byPartner: sortDesc(partners).map(([partner, count]) => ({ partner, count })),
    byPage: sortDesc(pages).slice(0, 6).map(([path, count]) => ({ path, count })),
  }
}

export interface AppErrorGroup {
  /** Clé de regroupement (source + message normalisé), sert à « Réglée » */
  key: string
  message: string
  source: 'client' | 'server'
  count: number
  users: number
  lastAt: string
  path: string | null
}
export interface AppErrorsSummary { total: number; groups: AppErrorGroup[] }

/**
 * Erreurs de l'app (table app_errors) sur les N derniers jours, regroupées
 * par message (chiffres et identifiants neutralisés pour regrouper les
 * variantes d'une même erreur). Renvoie vide si la migration n'est pas
 * appliquée.
 */
// Même erreur, identifiants et nombres près (ids de post, numéros de ligne…)
export function appErrorKey(source: string, message: string): string {
  return `${source}|${message.replace(/[0-9a-f]{8}-[0-9a-f-]{27,}/gi, '<id>').replace(/\d+/g, '<n>')}`
}

export async function getAppErrors(admin: SupabaseClient, days = 7, limit = 8): Promise<AppErrorsSummary> {
  const since = new Date(Date.now() - days * 24 * 3600 * 1000).toISOString()
  const { data, error } = await admin
    .from('app_errors')
    .select('message, source, path, route, user_id, created_at')
    .gte('created_at', since)
    .order('created_at', { ascending: false })
    .limit(5000)
  if (error || !data) return { total: 0, groups: [] }

  const groups = new Map<string, AppErrorGroup & { userSet: Set<string> }>()
  for (const r of data as Array<{ message: string; source: 'client' | 'server'; path: string | null; route: string | null; user_id: string | null; created_at: string }>) {
    const key = appErrorKey(r.source, r.message)
    let g = groups.get(key)
    if (!g) {
      g = { key, message: r.message, source: r.source, count: 0, users: 0, lastAt: r.created_at, path: r.path ?? r.route, userSet: new Set() }
      groups.set(key, g)
    }
    g.count++
    if (r.user_id) g.userSet.add(r.user_id)
  }
  return {
    total: data.length,
    groups: [...groups.values()]
      .map(({ userSet, ...g }) => ({ ...g, users: userSet.size }))
      .sort((a, b) => b.count - a.count)
      .slice(0, limit),
  }
}
