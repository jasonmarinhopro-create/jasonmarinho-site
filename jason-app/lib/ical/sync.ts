// Helpers iCal partagés (parser + fetch/upsert)
// Utilisés par /dashboard/calendrier/actions.ts ET /dashboard/logements/actions.ts
// pour relier les URLs iCal stockées sur les logements au système de feeds.

import { untrustedText, UNTRUSTED_ACCEPT_ENCODING } from '@/lib/security/untrusted-fetch'
import type { SupabaseClient } from '@supabase/supabase-js'

const FETCH_TIMEOUT_MS = 12000

export interface ParsedIcalEvent {
  uid: string
  title: string
  startDate: string
  endDate: string | null
  startTime: string | null
  endTime: string | null
  description: string | null
}

function p2(n: number) { return String(n).padStart(2, '0') }

export function parseIcalText(raw: string): ParsedIcalEvent[] {
  const events: ParsedIcalEvent[] = []
  const text = raw
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .replace(/\n[ \t]/g, '') // unfold continuation lines

  let curr: Partial<ParsedIcalEvent> | null = null

  for (const rawLine of text.split('\n')) {
    const line = rawLine.trim()
    if (!line) continue

    if (line === 'BEGIN:VEVENT') { curr = {}; continue }
    if (line === 'END:VEVENT') {
      if (curr?.uid && curr?.title && curr?.startDate) {
        events.push({
          uid: curr.uid,
          title: curr.title,
          startDate: curr.startDate,
          endDate: curr.endDate ?? null,
          startTime: curr.startTime ?? null,
          endTime: curr.endTime ?? null,
          description: curr.description ?? null,
        })
      }
      curr = null
      continue
    }
    if (!curr) continue

    const ci = line.indexOf(':')
    if (ci === -1) continue
    const propFull = line.slice(0, ci)
    const val = line.slice(ci + 1)
    const parts = propFull.split(';')
    const prop = parts[0].toUpperCase()
    const params: Record<string, string> = {}
    for (let i = 1; i < parts.length; i++) {
      const eq = parts[i].indexOf('=')
      if (eq !== -1) params[parts[i].slice(0, eq).toUpperCase()] = parts[i].slice(eq + 1)
    }

    if (prop === 'UID') curr.uid = val
    else if (prop === 'SUMMARY') curr.title = decIcal(val)
    else if (prop === 'DESCRIPTION') curr.description = decIcal(val)
    else if (prop === 'DTSTART') {
      const p = parseIcalDT(val, params)
      curr.startDate = p.date
      curr.startTime = p.time
    } else if (prop === 'DTEND') {
      const p = parseIcalDT(val, params)
      if (!p.time) {
        // All-day DTEND est exclusif : on retire 1 jour pour cohérence affichage
        const [y, m, d] = p.date.split('-').map(Number)
        const prev = new Date(y, m - 1, d - 1)
        curr.endDate = `${prev.getFullYear()}-${p2(prev.getMonth() + 1)}-${p2(prev.getDate())}`
      } else {
        curr.endDate = p.date
      }
      curr.endTime = p.time
    }
  }

  return events
}

function parseIcalDT(val: string, params: Record<string, string>) {
  const isDate = params['VALUE'] === 'DATE' || /^\d{8}$/.test(val)
  if (isDate) {
    const v = val.slice(0, 8)
    return { date: `${v.slice(0, 4)}-${v.slice(4, 6)}-${v.slice(6, 8)}`, time: null }
  }
  const clean = val.replace('Z', '')
  const [datePart, timePart] = clean.split('T')
  return {
    date: `${datePart.slice(0, 4)}-${datePart.slice(4, 6)}-${datePart.slice(6, 8)}`,
    time: timePart ? `${timePart.slice(0, 2)}:${timePart.slice(2, 4)}` : null,
  }
}

function decIcal(s: string): string {
  return s
    .replace(/\\n/gi, '\n')
    .replace(/\\,/g, ',')
    .replace(/\\;/g, ';')
    .replace(/\\\\/g, '\\')
}

// ─── Fetch + parse + upsert dans ical_events ────────────────────────────────
// Retourne le nombre d'événements synchronisés ou un message d'erreur.

export interface SyncResult {
  synced?: number
  error?: string
  /** Calendrier valide mais sans aucune réservation : ce n'est pas un échec */
  empty?: boolean
}

export async function fetchAndUpsertIcalFeed(
  supabase: SupabaseClient,
  feedId: string,
  url: string,
  userId: string,
): Promise<SyncResult> {
  const result = await doSync(supabase, feedId, url, userId)
  // Suivi d'état (migration 20260927_107) : best-effort et séparé de la mise
  // à jour de last_synced, pour ne rien casser si la migration n'est pas
  // encore appliquée. Un flux vide n'est pas compté comme un échec (annonce
  // sans réservation), seules les vraies erreurs (HTTP, délai, base) le sont.
  if (result.synced != null) {
    await supabase.from('ical_feeds')
      .update({ consecutive_failures: 0, last_sync_error: null })
      .eq('id', feedId)
      .then(() => {}, () => {})
  } else if (result.error && result.error !== EMPTY_FEED) {
    await recordSyncFailure(supabase, feedId, result.error)
  }
  return result
}

const EMPTY_FEED = 'Aucun événement dans ce flux iCal'

/** Le texte est-il un calendrier iCal (même vide) et pas une page d'erreur ? */
export function isCalendarText(raw: string): boolean {
  return /^\s*(﻿)?BEGIN:VCALENDAR/i.test(raw) && /END:VCALENDAR\s*$/i.test(raw)
}

async function recordSyncFailure(supabase: SupabaseClient, feedId: string, message: string) {
  try {
    const { data } = await supabase.from('ical_feeds').select('consecutive_failures').eq('id', feedId).maybeSingle()
    const n = ((data as { consecutive_failures?: number } | null)?.consecutive_failures ?? 0) + 1
    await supabase.from('ical_feeds')
      .update({ consecutive_failures: n, last_sync_error: message.slice(0, 300), last_sync_error_at: new Date().toISOString() })
      .eq('id', feedId)
  } catch { /* colonnes absentes (migration non appliquée) : on ignore */ }
}

async function doSync(
  supabase: SupabaseClient,
  feedId: string,
  url: string,
  userId: string,
): Promise<SyncResult> {
  try {
    // webcal:// is identical to https:// — convert so fetch() can handle it
    const fetchUrl = url.replace(/^webcal:\/\//i, 'https://')
    const res = await fetch(fetchUrl, {
      headers: { 'User-Agent': 'JasonMarinho-Calendar/1.0', 'Accept-Encoding': UNTRUSTED_ACCEPT_ENCODING },
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
    })
    if (!res.ok) return { error: `Erreur HTTP ${res.status}` }

    // Adresse saisie par l'hôte : jamais de Brotli (faille Node, untrusted-fetch.ts)
    const text = await untrustedText(res)
    const parsed = parseIcalText(text)
    if (parsed.length === 0) {
      // Calendrier valide mais sans réservation (04/11/2026 : un flux Driing
      // vide, jamais marqué comme lu, était relu toutes les 10 min). On note
      // l'heure de lecture : il est relu à l'heure suivante, comme les autres,
      // et ses réservations futures arrivent par le chemin normal. Un contenu
      // qui n'est pas un calendrier (page d'erreur) n'est pas marqué.
      if (isCalendarText(text)) {
        await supabase.from('ical_feeds').update({ last_synced: new Date().toISOString() }).eq('id', feedId)
        return { error: EMPTY_FEED, empty: true }
      }
      return { error: EMPTY_FEED }
    }

    // Contenu avant la synchro : sert au nettoyage et à repérer les
    // réservations nouvelles, modifiées ou annulées (notifications).
    const { data: existing } = await supabase
      .from('ical_events')
      .select('id, uid, title, description, start_date, end_date')
      .eq('feed_id', feedId)

    const { error: upsertErr } = await supabase
      .from('ical_events')
      .upsert(
        parsed.map(e => ({
          feed_id: feedId,
          user_id: userId,
          uid: e.uid,
          title: e.title,
          start_date: e.startDate,
          end_date: e.endDate,
          start_time: e.startTime,
          end_time: e.endTime,
          description: e.description,
        })),
        { onConflict: 'feed_id,uid' },
      )
    if (upsertErr) return { error: upsertErr.message }

    // Nettoyage : supprime les events qui ne sont plus dans le feed (résa annulée
    // côté plateforme). Sans ça, les fantômes restent dans le calendrier à vie.
    const validUids = new Set(parsed.map(e => e.uid))
    const toDelete = (existing ?? [])
      .filter(e => !validUids.has(e.uid))
      .map(e => e.id)
    if (toDelete.length > 0) {
      await supabase.from('ical_events').delete().in('id', toDelete)
    }

    await supabase
      .from('ical_feeds')
      .update({ last_synced: new Date().toISOString() })
      .eq('id', feedId)

    // Notifications : nouvelle réservation, dates changées, annulation.
    // Best-effort, jamais bloquant pour la synchro.
    if ((existing ?? []).length > 0) {
      try {
        const { notifyIcalChanges } = await import('@/lib/notifications/ical-notify')
        const toRow = (e: { uid: string; title: string | null; description: string | null; start_date: string | null; end_date: string | null }) =>
          ({ uid: e.uid, feed_id: feedId, title: e.title, description: e.description, start_date: e.start_date, end_date: e.end_date })
        const { data: feed } = await supabase.from('ical_feeds').select('name').eq('id', feedId).maybeSingle()
        await notifyIcalChanges(supabase, {
          userId,
          feed: { id: feedId, url, name: (feed as { name?: string | null } | null)?.name ?? null },
          before: (existing ?? []).map(toRow),
          after: parsed.map(e => toRow({ uid: e.uid, title: e.title, description: e.description, start_date: e.startDate, end_date: e.endDate })),
        })
      } catch (e) { console.warn('[ical] notifications', e) }
    }

    return { synced: parsed.length }
  } catch (e: any) {
    if (e?.name === 'TimeoutError' || e?.message?.includes('timeout')) {
      return { error: 'Délai dépassé (12s). Vérifiez l\'URL.' }
    }
    return { error: e?.message ?? 'Erreur de connexion' }
  }
}

// ─── Bridge logement.ical_* → ical_feeds ────────────────────────────────────
// Pour chaque source iCal d'un logement (airbnb, booking, vrbo, autre),
// upsert un feed (par url) et lance la synchro initiale.

export type IcalSource = 'airbnb' | 'booking' | 'vrbo' | 'autre'

const SOURCE_LABEL: Record<IcalSource, string> = {
  airbnb: 'Airbnb',
  booking: 'Booking.com',
  vrbo: 'Vrbo / Abritel',
  autre: 'Calendrier externe',
}

const SOURCE_COLOR: Record<IcalSource, string> = {
  airbnb: '#FF5A5F',  // Rouge Airbnb
  booking: '#003B95', // Bleu Booking
  vrbo: '#FFC72C',    // Jaune Vrbo
  autre: '#6366f1',   // Indigo neutre
}

export interface LogementIcalUrls {
  ical_airbnb?: string | null
  ical_booking?: string | null
  ical_vrbo?: string | null
  ical_autre?: string | null
}

/** Un vrai échec de lecture (un calendrier sans réservation n'en est pas un) */
export interface IcalProblem { source: IcalSource; url: string; message: string }

/**
 * Pour chaque URL iCal présente sur un logement, upsert un feed dans ical_feeds
 * (clé : user_id + url) et lance la sync. À appeler après create/update logement.
 *
 * Best-effort : les erreurs de sync n'empêchent pas la sauvegarde du logement.
 */
export async function syncLogementIcalUrls(
  supabase: SupabaseClient,
  userId: string,
  logementNom: string,
  urls: LogementIcalUrls,
): Promise<{ synced: number; errors: string[]; problems: IcalProblem[] }> {
  const errors: string[] = []
  const problems: IcalProblem[] = []
  let totalSynced = 0

  const sources: Array<{ key: IcalSource; url: string | null | undefined }> = [
    { key: 'airbnb',  url: urls.ical_airbnb },
    { key: 'booking', url: urls.ical_booking },
    { key: 'vrbo',    url: urls.ical_vrbo },
    { key: 'autre',   url: urls.ical_autre },
  ]

  for (const { key, url } of sources) {
    const trimmed = url?.trim()
    if (!trimmed) continue

    // 1) Cherche un feed existant pour ce user + url
    const { data: existing } = await supabase
      .from('ical_feeds')
      .select('id')
      .eq('user_id', userId)
      .eq('url', trimmed)
      .maybeSingle()

    let feedId: string | null = existing?.id ?? null

    // 2) Si absent, on crée
    if (!feedId) {
      const name = `${SOURCE_LABEL[key]} — ${logementNom}`
      const { data: created, error } = await supabase
        .from('ical_feeds')
        .insert({
          user_id: userId,
          name,
          url: trimmed,
          color: SOURCE_COLOR[key],
        })
        .select('id')
        .single()
      if (error || !created) {
        errors.push(`${SOURCE_LABEL[key]} : ${error?.message ?? 'création échouée'}`)
        problems.push({ source: key, url: trimmed, message: "le calendrier n'a pas pu être relié" })
        continue
      }
      feedId = created.id
    }

    // 3) Sync immédiate (feedId est garanti non-null ici)
    if (!feedId) continue
    const result = await fetchAndUpsertIcalFeed(supabase, feedId, trimmed, userId)
    if (result.error) {
      errors.push(`${SOURCE_LABEL[key]} : ${result.error}`)
      if (!result.empty) problems.push({ source: key, url: trimmed, message: result.error === EMPTY_FEED ? "ce lien n'est pas un calendrier" : result.error })
    } else if (result.synced) {
      totalSynced += result.synced
    }
  }

  return { synced: totalSynced, errors, problems }
}

export { SOURCE_LABEL, SOURCE_COLOR }
