// Prospection : opérations en base (service role, appelées par le cron et
// les actions admin après vérification du rôle). Voir engine.ts pour les
// règles pures et mailer.ts pour l'envoi.

import 'server-only'
import type { SupabaseClient } from '@supabase/supabase-js'
import { parisToday } from '@/lib/stripe/deposit-window'
import { logger } from '@/lib/logger'
import { allRows } from '@/lib/supabase/all-rows'
import {
  afterSend, complianceFooter, guessFirstName, isoWeekday, renderTemplate, replySubject, scheduleStep,
  textToHtml, buttonsToText, DEFAULT_SIGNATURE, SIGNATURE_PHOTO_URL, normalizeTag, emailSiteMatch, FORMAL_AUDIENCES, LEGACY_DEFAULT_SIGNATURE, CLOSED_STAGES, normalizeMessageId, uniqueProDomains, isFormalText, type Audience, type Source, type Stage,
} from './engine'
import { elementValide, LIMITE_REPONSES, PLUS_TARD, type ProFile } from './file'
import { estRappel, type EchangeRow } from './echanges'
import { isPermanentAddressError, outreachConfig, scanInbox, sendOutreachMail } from './mailer'
import { PLAYBOOK } from './playbook'
import { checkSpf } from './spf'
import { checkMx, type MxVerdict } from './mx'
import { classifyError, clampCeiling, decideWarmup, pushLog, WARMUP, type WarmupDecision, type WarmupLogEntry, type WarmupStats } from './warmup'
import { shortenProspectionLinks } from '@/lib/acquisition/rules'
import { entretenirFiches, fichesDesContacts, programmerExpiration } from '@/lib/revendication/fiches-contacts'
import { ficheVars, isRevendicationSequence } from '@/lib/revendication/rules'

/** Liens courts suivis dans les e-mails envoyés à partir de ce moment (aperçu fidèle des anciens) */
const SHORT_LINKS_SINCE = '2026-10-11T00:00:00Z'

const log = logger('outreach')
type Db = SupabaseClient<any, 'public', any>

export const APP_URL = process.env.NEXT_PUBLIC_APP_URL ?? 'https://app.guidhote.fr'

export interface Settings {
  daily_cap: number
  send_days: number[]
  paused: boolean
  signature: string | null
  /** Photo dans la signature (migration 116, vraie par défaut) */
  signature_photo: boolean
  last_imap_check: string | null
  last_run_at: string | null
  last_run_summary: string | null
  /** Montée en charge (migration 135) : false si les colonnes manquent */
  warmup_supported: boolean
  warmup_enabled: boolean
  warmup_ceiling: number
  warmup_checked_on: string | null
  warmup_last_change: string | null
  warmup_last_cut: string | null
  warmup_log: WarmupLogEntry[]
}

export async function loadSettings(db: Db): Promise<Settings> {
  // Ligne unique : `*` tolère les colonnes ajoutées après coup (signature_photo, migration 116)
  const { data } = await db.from('outreach_settings').select('*').eq('id', 1).maybeSingle()
  return {
    daily_cap: data?.daily_cap ?? 25,
    send_days: data?.send_days ?? [1, 2, 3, 4, 5],
    paused: data?.paused ?? false,
    signature: data?.signature && data.signature.trim() !== LEGACY_DEFAULT_SIGNATURE ? data.signature : null,
    signature_photo: data?.signature_photo ?? true,
    last_imap_check: data?.last_imap_check ?? null,
    last_run_at: data?.last_run_at ?? null,
    last_run_summary: data?.last_run_summary ?? null,
    warmup_supported: !!data && 'warmup_enabled' in data,
    warmup_enabled: data?.warmup_enabled ?? false,
    warmup_ceiling: clampCeiling(data?.warmup_ceiling),
    warmup_checked_on: data?.warmup_checked_on ?? null,
    warmup_last_change: data?.warmup_last_change ?? null,
    warmup_last_cut: data?.warmup_last_cut ?? null,
    warmup_log: Array.isArray(data?.warmup_log) ? data.warmup_log : [],
  }
}

// ─── Montée en charge ──────────────────────────────────────────────────────

/** Signaux des 7 derniers jours (nombres seulement, rien de personnel). */
export async function warmupStats(db: Db, today: string): Promise<WarmupStats> {
  const since = new Date(Date.now() - WARMUP.windowDays * 86400_000).toISOString()
  const since3 = new Date(Date.now() - 4 * 86400_000).toISOString()
  const [{ count: sent }, errs, supp, { count: replies }, recent] = await Promise.all([
    db.from('outreach_sends').select('id', { count: 'exact', head: true }).eq('status', 'envoye').gte('sent_at', since),
    db.from('outreach_sends').select('error').eq('status', 'erreur').gte('sent_at', since).limit(1000),
    db.from('outreach_suppressions').select('reason').gte('created_at', since).limit(1000),
    db.from('outreach_contacts').select('id', { count: 'exact', head: true }).gte('replied_at', since),
    db.from('outreach_sends').select('sent_at').eq('status', 'envoye').gte('sent_at', since3).limit(1000),
  ])
  return warmupStatsFrom({
    sent: sent ?? 0,
    errors: (errs.data ?? []).map(r => r.error as string | null),
    reasons: (supp.data ?? []).map(r => r.reason as string),
    replies: replies ?? 0,
    recent: (recent.data ?? []).map(r => r.sent_at as string),
  }, today)
}

/** Signaux de la montée en charge à partir des lignes brutes (aussi fournies par outreach_admin_data). */
export function warmupStatsFrom(raw: { sent: number; errors: Array<string | null>; reasons: string[]; replies: number; recent: string[] }, today: string): WarmupStats {
  let blocks = 0, otherErrors = 0
  for (const e of raw.errors) {
    const k = classifyError(e)
    // Adresse inconnue : déjà comptée en rebond (suppression « rebond »)
    if (k === 'blocage') blocks++
    else if (k === 'autre') otherErrors++
  }
  const reasons = raw.reasons
  const perDay = new Map<string, number>()
  for (const at of raw.recent) {
    const d = parisToday(new Date(at))
    if (d !== today) perDay.set(d, (perDay.get(d) ?? 0) + 1)
  }
  return {
    sent: raw.sent,
    bounces: reasons.filter(r => r === 'rebond').length,
    unsubscribes: reasons.filter(r => r === 'desinscrit').length,
    complaints: reasons.filter(r => r === 'plainte').length,
    blocks, otherErrors,
    replies: raw.replies,
    busiestDay: Math.max(0, ...Array.from(perDay.values())),
  }
}

/**
 * Une décision par jour d'envoi, avant les envois : monte, garde ou baisse le
 * plafond (règles de warmup.ts). Rien si la migration 135 manque ou si la
 * montée en charge est coupée dans les Réglages.
 */
export async function applyWarmup(db: Db, settings: Settings, today: string): Promise<WarmupDecision | null> {
  if (!settings.warmup_supported || !settings.warmup_enabled || settings.warmup_checked_on === today) return null
  const stats = await warmupStats(db, today)
  const d = decideWarmup({
    cap: settings.daily_cap, ceiling: settings.warmup_ceiling, stats, today,
    lastChange: settings.warmup_last_change, lastCut: settings.warmup_last_cut,
  })
  const entry: WarmupLogEntry = { date: today, level: d.level, action: d.action, from: settings.daily_cap, to: d.cap, reasons: d.reasons, stats }
  const { error } = await db.from('outreach_settings').update({
    daily_cap: d.cap,
    warmup_checked_on: today,
    ...(d.action !== 'garder' ? { warmup_last_change: today } : {}),
    ...(d.action === 'baisser' ? { warmup_last_cut: today } : {}),
    warmup_log: pushLog(settings.warmup_log, entry),
    updated_at: new Date().toISOString(),
  }).eq('id', 1)
  if (error) { log.error('montée en charge', error); return null }
  settings.daily_cap = d.cap
  settings.warmup_checked_on = today
  return d
}


/**
 * Ancienne adresse de la photo de signature (compteur d'ouvertures anonyme).
 * Plus utilisée pour les nouveaux envois depuis le 20/11/2026 : la mesure
 * d'ouverture fait baisser les réponses (Hunter : 4,4 % contre 7,4 % sans) et
 * comptait surtout des robots (166 « ouvertures » pour 159 e-mails ménage).
 * La route /api/outreach/o reste pour les e-mails déjà partis.
 */
export function openTrackingUrl(sendId: string): string {
  return `${APP_URL}/api/outreach/o/${sendId}`
}

export function unsubscribeUrls(token: string) {
  return {
    page: `${APP_URL}/desinscription/${token}`,
    oneClick: `${APP_URL}/api/outreach/unsubscribe?t=${token}`,
  }
}

// ─── Opposition ─────────────────────────────────────────────────────────────

export async function suppress(db: Db, email: string, reason: 'desinscrit' | 'rebond' | 'plainte' | 'manuel') {
  const norm = email.trim().toLowerCase()
  if (!norm) return
  await db.from('outreach_suppressions').upsert({ email_norm: norm, reason }, { onConflict: 'email_norm', ignoreDuplicates: true })
  const { data: contacts } = await db.from('outreach_contacts').select('id').eq('email_norm', norm)
  const ids = (contacts ?? []).map(c => c.id)
  if (ids.length) await setStage(db, ids, reason === 'rebond' ? 'invalide' : 'desinscrit')
}

// ─── Inscriptions dans une séquence ────────────────────────────────────────

/** Inscrit des contacts dans une séquence (ignore sans e-mail, opposés, étapes fermées, déjà inscrits). */
export async function enroll(db: Db, sequenceId: string, contactIds: string[], opts: { today?: string } = {}): Promise<number> {
  if (!contactIds.length) return 0
  const today = opts.today ?? parisToday()
  const settings = await loadSettings(db)
  const { data: steps } = await db.from('outreach_steps').select('delay_days, position').eq('sequence_id', sequenceId).order('position')
  if (!steps?.length) return 0
  const { data: contacts } = await db.from('outreach_contacts').select('id, email_norm, stage').in('id', contactIds)
  const emails = (contacts ?? []).map(c => c.email_norm).filter(Boolean) as string[]
  const { data: supp } = emails.length ? await db.from('outreach_suppressions').select('email_norm').in('email_norm', emails) : { data: [] }
  const blocked = new Set((supp ?? []).map(s => s.email_norm))
  const eligible = (contacts ?? []).filter(c => c.email_norm && !blocked.has(c.email_norm) && !CLOSED_STAGES.includes(c.stage) && c.stage !== 'a_repondu' && c.stage !== 'a_trouver')
  if (!eligible.length) return 0
  const next = scheduleStep(today, steps[0].delay_days, settings.send_days)
  const rows = eligible.map(c => ({ sequence_id: sequenceId, contact_id: c.id, status: 'en_cours', next_step: 0, next_send_on: next, loop_count: 0 }))
  const { data, error } = await db.from('outreach_enrollments').upsert(rows, { onConflict: 'sequence_id,contact_id', ignoreDuplicates: true }).select('id')
  if (error) { log.error('enroll', error); return 0 }
  return data?.length ?? 0
}

/** Arrête les parcours en cours d'un ou plusieurs contacts. */
export async function stopEnrollments(db: Db, contactIds: string[], reason: string, onlyStopOnReply = false) {
  if (!contactIds.length) return
  const q = db.from('outreach_enrollments').select('id, sequence_id, outreach_sequences(stop_on_reply)').in('contact_id', contactIds).eq('status', 'en_cours')
  const { data } = await q
  const ids = (data ?? [])
    .filter((e: any) => !onlyStopOnReply || (Array.isArray(e.outreach_sequences) ? e.outreach_sequences[0]?.stop_on_reply : e.outreach_sequences?.stop_on_reply) !== false)
    .map((e: any) => e.id)
  if (ids.length) await db.from('outreach_enrollments').update({ status: 'arretee', stop_reason: reason, updated_at: new Date().toISOString() }).in('id', ids)
}

/**
 * Change l'étape du pipeline : arrête ce qui doit l'être puis démarre les
 * séquences actives déclenchées par cette étape.
 */
export async function setStage(db: Db, contactIds: string[], stage: Stage, extra: Record<string, unknown> = {}): Promise<string[]> {
  if (!contactIds.length) return []
  await db.from('outreach_contacts').update({ stage, updated_at: new Date().toISOString(), ...extra }).in('id', contactIds)
  if (stage === 'a_repondu') await stopEnrollments(db, contactIds, 'reponse', true)
  else if (['desinscrit', 'invalide', 'pas_interesse', 'interesse', 'inscrit', 'client'].includes(stage)) await stopEnrollments(db, contactIds, stage)
  // Séquences déclenchées par cette étape, pour l'audience de chaque contact
  const { data: seqs } = await db.from('outreach_sequences').select('id, nom, audience').eq('trigger', 'etape').eq('trigger_stage', stage).eq('enabled', true)
  return enrollByAudience(db, seqs ?? [], contactIds)
}

/** Inscrit chaque contact dans les séquences de son audience ; renvoie le nom des séquences où au moins un contact est entré. */
async function enrollByAudience(db: Db, seqs: Array<{ id: string; nom: string; audience: string }>, contactIds: string[]): Promise<string[]> {
  if (!seqs.length) return []
  const { data: contacts } = await db.from('outreach_contacts').select('id, audience').in('id', contactIds)
  const started: string[] = []
  for (const s of seqs) {
    const ids = (contacts ?? []).filter(c => c.audience === s.audience).map(c => c.id)
    if (ids.length && (await enroll(db, s.id, ids)) > 0) started.push(s.nom)
  }
  return started
}

/**
 * Étiquettes ajoutées à des contacts : lance les séquences actives déclenchées
 * par l'une d'elles (`trigger = 'etiquette'`, migration 116).
 */
export async function onTagsAdded(db: Db, contactIds: string[], tags: string[]): Promise<string[]> {
  if (!contactIds.length || !tags.length) return []
  const { data: seqs, error } = await db.from('outreach_sequences').select('id, nom, audience, trigger_tag').eq('trigger', 'etiquette').eq('enabled', true)
  if (error) return []
  const wanted = new Set(tags.map(normalizeTag))
  return enrollByAudience(db, (seqs ?? []).filter(s => s.trigger_tag && wanted.has(normalizeTag(s.trigger_tag))), contactIds)
}

// ─── Passage du cron ────────────────────────────────────────────────────────

export interface RunSummary {
  configured: boolean
  replies: number
  bounces: number
  signups: number
  autoEnrolled: number
  sent: number
  errors: number
  skipped?: string
  /** Envois encore dus quand le temps du passage est écoulé : relancer un passage */
  more?: boolean
  /** Décision de la montée en charge du jour (premier passage seulement) */
  warmup?: string
}

/**
 * Écart entre deux envois. Les boîtes mutualisées limitent le débit
 * (Hostinger Business Email : 10 e-mails par minute, 100 par jour sur
 * l'offre gratuite) : 6,5 à 8,5 s garde toujours sous 10 par minute.
 */
/** Date lointaine posée sur une étape pendant son envoi (verrou entre passages simultanés) */
const CLAIM_DATE = '2999-12-31'

export const SEND_GAP_MS = 6_500
const SEND_GAP_JITTER_MS = 2_000

const OPEN_FOR_SIGNUP: Stage[] = ['a_trouver', 'a_contacter', 'contacte', 'a_repondu', 'interesse', 'pas_interesse']

/** Contacts devenus inscrits ou clients (fiche photographe / ménage, compte hôte). */
async function syncSignups(db: Db): Promise<number> {
  let changed = 0
  const tables: Array<{ audience: Audience; table: 'photographers' | 'cleaners' | 'depannage_pros' }> = [
    { audience: 'photographe', table: 'photographers' },
    { audience: 'menage', table: 'cleaners' },
    { audience: 'depannage', table: 'depannage_pros' },
  ]
  for (const t of tables) {
    const { rows: contacts } = await allRows<{ id: string; email_norm: string | null; stage: string }>((from, to) => db.from('outreach_contacts').select('id, email_norm, stage').eq('audience', t.audience).in('stage', [...OPEN_FOR_SIGNUP, 'inscrit']).not('email_norm', 'is', null).order('id').range(from, to), 20_000)
    if (!contacts?.length) continue
    const emails = contacts.map(c => c.email_norm as string)
    const found = new Map<string, string>()
    for (let i = 0; i < emails.length; i += 200) {
      const { data } = await db.from(t.table).select('email, status').in('email', emails.slice(i, i + 200))
      for (const r of data ?? []) found.set(String(r.email).toLowerCase(), r.status)
    }
    const toClient = contacts.filter(c => found.get(c.email_norm as string) === 'active' && c.stage !== 'client').map(c => c.id)
    const toInscrit = contacts.filter(c => found.has(c.email_norm as string) && found.get(c.email_norm as string) !== 'active' && c.stage !== 'inscrit').map(c => c.id)
    if (toClient.length) await setStage(db, toClient, 'client')
    if (toInscrit.length) await setStage(db, toInscrit, 'inscrit')
    changed += toClient.length + toInscrit.length
  }
  // Hôtes : compte créé (profiles.email), abonnement Standard = client
  const { rows: hosts } = await allRows<{ id: string; email_norm: string | null; stage: string }>((from, to) => db.from('outreach_contacts').select('id, email_norm, stage').eq('audience', 'hote').in('stage', [...OPEN_FOR_SIGNUP, 'inscrit']).not('email_norm', 'is', null).order('id').range(from, to), 20_000)
  if (hosts?.length) {
    const emails = hosts.map(c => c.email_norm as string)
    const plans = new Map<string, string>()
    for (let i = 0; i < emails.length; i += 200) {
      const { data } = await db.from('profiles').select('email, plan').in('email', emails.slice(i, i + 200))
      for (const r of data ?? []) if (r.email) plans.set(String(r.email).toLowerCase(), r.plan ?? 'decouverte')
    }
    const toClient = hosts.filter(c => plans.has(c.email_norm as string) && plans.get(c.email_norm as string) !== 'decouverte' && c.stage !== 'client').map(c => c.id)
    const toInscrit = hosts.filter(c => plans.get(c.email_norm as string) === 'decouverte' && c.stage !== 'inscrit').map(c => c.id)
    if (toClient.length) await setStage(db, toClient, 'client')
    if (toInscrit.length) await setStage(db, toInscrit, 'inscrit')
    changed += toClient.length + toInscrit.length
  }
  return changed
}

/** Séquences « automatiques » : contacts « À contacter » jamais contactés. */
/**
 * Séquences « nouveau contact » : les contacts « À contacter » jamais écrits
 * entrent, mais seulement autant que le plafond du jour peut en absorber
 * (plafond moins les envois déjà dus). Sinon des centaines de premiers
 * e-mails s'empilent et les relances (J+3, J+7) partent avec des semaines
 * de retard.
 */
async function autoEnroll(db: Db, today: string, dailyCap: number): Promise<number> {
  const { data: seqs } = await db.from('outreach_sequences').select('id, audience').eq('trigger', 'nouveau_contact').eq('enabled', true)
  if (!seqs?.length) return 0
  const { count: due } = await db.from('outreach_enrollments').select('id', { count: 'exact', head: true }).eq('status', 'en_cours').lte('next_send_on', today)
  let room = Math.max(0, dailyCap - (due ?? 0))
  if (!room) return 0
  // Part égale entre les séquences (photographes, ménage…), le reste au suivant
  const share = Math.max(1, Math.ceil(room / seqs.length))
  let n = 0
  for (const s of seqs) {
    if (room <= 0) break
    const { data: contacts } = await db.from('outreach_contacts').select('id, email_norm, site_web').eq('audience', s.audience).eq('stage', 'a_contacter').is('last_contacted_at', null).not('email_norm', 'is', null).order('created_at').limit(300)
    // Adresse sur un autre domaine que le site du pro (webmaster, ancien domaine) :
    // 23 % de rebonds mesurés, jamais de réponse. Elle reste dans la liste, sans
    // entrer toute seule dans une séquence (Jason peut l'y mettre à la main).
    const ids = (contacts ?? []).filter(c => emailSiteMatch(c.email_norm as string, c.site_web) !== 'autre').map(c => c.id)
    if (!ids.length) continue
    const { data: busy } = await db.from('outreach_enrollments').select('contact_id').in('contact_id', ids)
    const busySet = new Set((busy ?? []).map(b => b.contact_id))
    const take = ids.filter(id => !busySet.has(id)).slice(0, Math.min(share, room))
    const added = await enroll(db, s.id, take, { today })
    n += added
    room -= added
  }
  return n
}

/** Journal des échanges (migration 227), pour les statistiques. Sans la table : rien, l'envoi et la lecture continuent. */
export async function noterEchanges(db: Db, rows: EchangeRow[]): Promise<void> {
  if (!rows.length) return
  await db.from('outreach_echanges').upsert(rows, { onConflict: 'contact_id,sens,at', ignoreDuplicates: true })
}

/** Jason a répondu ailleurs que dans l'app (Gmail) : dernière réponse et journal du contact. */
export async function noterMaReponse(db: Db, emails: string[], at: Date): Promise<void> {
  const list = Array.from(new Set(emails.map(e => e.toLowerCase()))).slice(0, 20)
  if (!list.length) return
  const iso = at.toISOString()
  const { data } = await db.from('outreach_contacts').select('id, stage, my_reply_at, last_reply_at, replied_at').in('email_norm', list)
  for (const c of data ?? []) {
    await noterEchanges(db, [{ contact_id: c.id, sens: 'envoye', at: iso }])
    if (c.my_reply_at && new Date(c.my_reply_at) >= at) continue
    const rappel = estRappel(c) && ['a_repondu', 'interesse'].includes(c.stage)
    await db.from('outreach_contacts').update({ my_reply_at: iso, ...(rappel ? { rappel_at: iso } : {}) }).eq('id', c.id)
  }
}

export interface InboxResult { replies: number; optOuts: number; notInterested: number; texts?: number; mine?: number; sentScanned?: number | null; bounces: number; scanned: number; matchedBy: Record<'adresse' | 'fil' | 'domaine', number>; unmatched: number; folders: string[] }

/**
 * Réponses et rebonds. `sinceDays` relit une fenêtre plus large (workflow
 * Prospection, op « boite ») ; sinon depuis la dernière lecture moins 36 h.
 */
export async function handleInbox(db: Db, settings: Settings, opts: { sinceDays?: number } = {}): Promise<InboxResult> {
  const empty: InboxResult = { replies: 0, optOuts: 0, notInterested: 0, bounces: 0, scanned: 0, matchedBy: { adresse: 0, fil: 0, domaine: 0 }, unmatched: 0, folders: [] }
  const cfg = outreachConfig()
  if (!cfg) return empty
  // Contacts à surveiller : ceux qu'on a déjà contactés
  const { rows: contacted } = await allRows<{ id: string; email_norm: string | null; stage: string; my_reply_at?: string | null }>((from, to) => db.from('outreach_contacts').select('id, email_norm, stage, my_reply_at').not('last_contacted_at', 'is', null).not('email_norm', 'is', null).order('id').range(from, to), 20_000)
  const byEmail = new Map((contacted ?? []).map(c => [c.email_norm as string, c]))
  // Fil de discussion : nos Message-ID des 90 derniers jours → contact
  const idByContact = new Map((contacted ?? []).map(c => [c.id as string, c.email_norm as string]))
  const since90 = new Date(Date.now() - 90 * 86400_000).toISOString()
  const { rows: sends } = await allRows<{ contact_id: string; message_id: string }>((from, to) => db.from('outreach_sends').select('contact_id, message_id')
    .not('message_id', 'is', null).gte('sent_at', since90).order('id').range(from, to), 30_000)
  const byThread = new Map<string, string>()
  for (const r of (sends ?? []) as Array<{ contact_id: string; message_id: string }>) {
    const email = idByContact.get(r.contact_id)
    if (email && r.message_id) byThread.set(normalizeMessageId(r.message_id), email)
  }
  const since = opts.sinceDays
    ? new Date(Date.now() - opts.sinceDays * 86400_000)
    : settings.last_imap_check
      ? new Date(Math.max(new Date(settings.last_imap_check).getTime() - 36 * 3600_000, Date.now() - 10 * 86400_000))
      : new Date(Date.now() - 3 * 86400_000)
  const scan = await scanInbox(cfg, since, new Set(byEmail.keys()), { byThread, byDomain: uniqueProDomains(byEmail.keys()), ...(opts.sinceDays ? { max: 1500, maxTexts: 150 } : {}) })
  let replies = 0, optOuts = 0, notInterested = 0
  for (const [email, when] of Array.from(scan.replies.entries())) {
    const c = byEmail.get(email)
    if (!c || ['desinscrit', 'invalide'].includes(c.stage)) continue
    const kind = scan.kinds.get(email) ?? 'reponse'
    // Déjà en discussion (26/12/2026) : un « stop » compte toujours, et un nouveau
    // message d'un pro « Intéressé » coupe ses relances automatiques
    if (kind !== 'stop' && ['a_repondu', 'interesse', 'inscrit', 'client', 'pas_interesse'].includes(c.stage)) {
      if (c.stage === 'interesse' && (!c.my_reply_at || when > new Date(c.my_reply_at))) await setStage(db, [c.id], 'a_repondu')
      continue
    }
    if (kind === 'stop' && ['inscrit', 'client'].includes(c.stage)) continue
    if (kind === 'stop') {
      // « Stop » : opposition gardée pour toujours (liste d'opposition, CNIL), comme le lien de désinscription
      await db.from('outreach_contacts').update({ replied_at: when.toISOString() }).eq('id', c.id)
      await suppress(db, email, 'desinscrit')
      optOuts++
      continue
    }
    await setStage(db, [c.id], kind === 'non' ? 'pas_interesse' : 'a_repondu', { replied_at: when.toISOString() })
    if (kind === 'non') notInterested++
    else replies++
  }
  // Texte de la dernière réponse (22/12/2026), pour savoir quoi répondre : gardé
  // même si le contact a déjà avancé dans le chemin. Colonnes de la migration 221 :
  // sans elles, l'écriture échoue sans rien casser.
  // Qui a écrit en dernier (22/12/2026) : la dernière réponse du contact et la dernière
  // réponse de Jason (dossier Envoyés). Colonnes des migrations 221 et 222 : sans elles,
  // l'écriture échoue sans rien casser.
  let texts = 0, mineFound = 0
  const emailsToWrite = new Set([...Array.from(scan.texts.keys()), ...Array.from(scan.lastIn.keys()), ...Array.from(scan.mine.keys())])
  for (const email of Array.from(emailsToWrite)) {
    const c = byEmail.get(email)
    if (!c) continue
    const t = scan.texts.get(email), last = scan.lastIn.get(email), m = scan.mine.get(email)
    const patch: Record<string, unknown> = {}
    if (t) { patch.reply_excerpt = t.text; patch.reply_subject = t.subject || null }
    if (last) { patch.last_reply_at = last.at.toISOString(); patch.last_reply_message_id = last.messageId }
    if (m) patch.my_reply_at = m.toISOString()
    let { error } = await db.from('outreach_contacts').update(patch).eq('id', c.id)
    if (error && t) ({ error } = await db.from('outreach_contacts').update({ reply_excerpt: t.text, reply_subject: t.subject || null }).eq('id', c.id))
    if (error) break
    if (t) texts++
    if (m) mineFound++
  }
  await noterEchanges(db, scan.echanges.flatMap(e => { const c = byEmail.get(e.email); return c ? [{ contact_id: c.id, sens: e.sens, at: e.at.toISOString() }] : [] }))
  for (const email of scan.bounces) await suppress(db, email, 'rebond')
  await db.from('outreach_settings').update({ last_imap_check: new Date().toISOString() }).eq('id', 1)
  return { replies, optOuts, notInterested, texts, mine: mineFound, sentScanned: scan.sentScanned, bounces: scan.bounces.length, scanned: scan.scanned, matchedBy: scan.matchedBy, unmatched: scan.unmatched, folders: scan.folders }
}

/**
 * Un passage complet : réponses et rebonds, inscriptions détectées,
 * inscriptions automatiques, puis envois dus dans la limite du plafond
 * quotidien et du temps disponible.
 */
export async function runOutreach(db: Db, opts: { budgetMs?: number; force?: boolean; sendOnly?: boolean } = {}): Promise<RunSummary> {
  const started = Date.now()
  const budget = opts.budgetMs ?? 45_000
  const cfg = outreachConfig()
  const settings = await loadSettings(db)
  const today = parisToday()
  const summary: RunSummary = { configured: !!cfg, replies: 0, bounces: 0, signups: 0, autoEnrolled: 0, sent: 0, errors: 0 }

  // Étapes restées réservées par un passage interrompu (délai Vercel) : de nouveau dues
  await db.from('outreach_enrollments').update({ next_send_on: today }).eq('status', 'en_cours').eq('next_send_on', CLAIM_DATE)
    .lt('updated_at', new Date(Date.now() - 15 * 60_000).toISOString())

  // Passage de relance (suite d'un passage à court de temps) : envois seulement
  if (!opts.sendOnly) {
    try {
      const inbox = await handleInbox(db, settings)
      summary.replies = inbox.replies
      summary.bounces = inbox.bounces
    } catch (e) { log.error('lecture de la boîte', e) }
    try { summary.signups = await syncSignups(db) } catch (e) { log.error('inscriptions', e) }
    try { await entretenirFiches(db) } catch (e) { log.error('fiches non revendiquées', e) }
    try { const { entretenirLiens } = await import('./liens-auto'); await entretenirLiens(db, settings.send_days) } catch (e) { log.error('liens', e) }
    // Montée en charge : une fois par jour d'envoi, après la lecture des rebonds
    if (settings.send_days.includes(isoWeekday(today))) {
      try {
        const w = await applyWarmup(db, settings, today)
        if (w) summary.warmup = `${w.action === 'monter' ? 'Plafond monté' : w.action === 'baisser' ? 'Plafond baissé' : 'Plafond gardé'} : ${w.cap}`
      } catch (e) { log.error('montée en charge', e) }
    }
    try { summary.autoEnrolled = await autoEnroll(db, today, settings.daily_cap) } catch (e) { log.error('inscription auto', e) }
  }

  if (!cfg) summary.skipped = 'Boîte d\'envoi non configurée'
  else if (settings.paused) summary.skipped = 'Envois en pause'
  else if (!opts.force && !settings.send_days.includes(isoWeekday(today))) summary.skipped = 'Pas un jour d\'envoi'
  else {
    // Garde-fou : pas d'envoi tant que le SPF du domaine n'autorise pas le serveur d'envoi
    const spf = await checkSpf(cfg.fromEmail, cfg.smtpHost)
    if (!spf.ok) summary.skipped = `Envois retenus : le SPF de ${spf.domain} n'autorise pas ${cfg.smtpHost} (DNS à corriger)`
    else await sendDue(db, settings, today, started, budget, summary)
  }

  const text = [
    `${summary.sent} envoyé${summary.sent > 1 ? 's' : ''}`,
    summary.errors ? `${summary.errors} erreur${summary.errors > 1 ? 's' : ''}` : '',
    summary.replies ? `${summary.replies} réponse${summary.replies > 1 ? 's' : ''}` : '',
    summary.bounces ? `${summary.bounces} rebond${summary.bounces > 1 ? 's' : ''}` : '',
    summary.signups ? `${summary.signups} inscription${summary.signups > 1 ? 's' : ''}` : '',
    summary.warmup ?? '',
    summary.skipped ?? '',
  ].filter(Boolean).join(' · ')
  const label = `${opts.sendOnly ? 'Suite du passage : ' : ''}${text}${summary.more ? ' · la suite part dans la foulée' : ''}`
  await db.from('outreach_settings').update({ last_run_at: new Date().toISOString(), last_run_summary: label }).eq('id', 1)
  return summary
}

/** Minuit à Paris pour la date `today` (heure d'été ou d'hiver). */
export function parisMidnight(today: string): Date {
  for (const off of ['+02:00', '+01:00']) {
    const t = new Date(`${today}T00:00:00${off}`)
    if (parisToday(t) === today && parisToday(new Date(t.getTime() - 1)) !== today) return t
  }
  return new Date(`${today}T00:00:00Z`)
}

type DueRow = {
  id: string; sequence_id: string; contact_id: string; next_step: number; loop_count: number
  thread_message_id: string | null; thread_subject: string | null
}

async function sendDue(db: Db, settings: Settings, today: string, started: number, budget: number, summary: RunSummary) {
  const cfg = outreachConfig()!
  const dayStart = parisMidnight(today).toISOString()
  const { count: sentToday } = await db.from('outreach_sends').select('id', { count: 'exact', head: true }).eq('status', 'envoye').gte('sent_at', dayStart)
  let remaining = Math.max(0, settings.daily_cap - (sentToday ?? 0))
  if (!remaining) { summary.skipped = 'Plafond du jour atteint'; return }

  const { data: seqs } = await db.from('outreach_sequences').select('id, enabled, repeat_after_days, max_repeats, then_sequence_id, end_stage, playbook_key')
  const seqMap = new Map((seqs ?? []).map(s => [s.id, s]))
  const enabledIds = (seqs ?? []).filter(s => s.enabled).map(s => s.id)
  if (!enabledIds.length) { summary.skipped = 'Aucune séquence active'; return }

  // Fiches à revendiquer d'abord (15/12/2026, Jason : « passe-les en priorité, les autres attendront ») :
  // leurs e-mails prennent le plafond du jour en premier, la prospection prend les places restantes.
  const prioIds = (seqs ?? []).filter(x => x.enabled && isRevendicationSequence(x.playbook_key)).map(x => x.id)
  const autresIds = enabledIds.filter(id => !prioIds.includes(id))
  const cols = 'id, sequence_id, contact_id, next_step, loop_count, thread_message_id, thread_subject'
  const dueDe = async (ids: string[], n: number) => ids.length && n > 0
    ? ((await db.from('outreach_enrollments').select(cols).eq('status', 'en_cours').lte('next_send_on', today).in('sequence_id', ids)
      .order('next_send_on').order('created_at').limit(n)).data ?? [])
    : []
  const duePrio = await dueDe(prioIds, remaining * 2)
  const due = [...duePrio, ...(await dueDe(autresIds, remaining * 2 - duePrio.length))]
  if (!due.length) return

  const stepsCache = new Map<string, Array<{ position: number; delay_days: number; subject: string; body: string; same_thread: boolean }>>()
  const contactIds = Array.from(new Set(due.map(d => d.contact_id)))
  const { data: contacts } = await db.from('outreach_contacts').select('id, email, email_norm, prenom, nom, entreprise, ville, source, stage, audience, unsubscribe_token').in('id', contactIds)
  const contactMap = new Map((contacts ?? []).map(c => [c.id, c]))
  const emails = (contacts ?? []).map(c => c.email_norm).filter(Boolean) as string[]
  const { data: supp } = emails.length ? await db.from('outreach_suppressions').select('email_norm').in('email_norm', emails) : { data: [] }
  const blocked = new Set((supp ?? []).map(s => s.email_norm))
  const { data: prior } = await db.from('outreach_sends').select('contact_id').in('contact_id', contactIds).eq('status', 'envoye')
  const alreadyWritten = new Set((prior ?? []).map(p => p.contact_id))
  // Fiches non revendiquées (14/12/2026) : liens de l'e-mail, et plus de relance
  // une fois la fiche retirée ou revendiquée
  const fiches = await fichesDesContacts(db, contactIds)
  const signature = settings.signature?.trim() || DEFAULT_SIGNATURE
  const photo = settings.signature_photo ? SIGNATURE_PHOTO_URL : null
  const mxCache = new Map<string, MxVerdict>()

  let attempts = 0
  for (const e of due as DueRow[]) {
    if (remaining <= 0) break
    const c = contactMap.get(e.contact_id)
    if (!c || !c.email || blocked.has(c.email_norm) || CLOSED_STAGES.includes(c.stage) || c.stage === 'a_repondu') {
      await db.from('outreach_enrollments').update({ status: 'arretee', stop_reason: 'contact', updated_at: new Date().toISOString() }).eq('id', e.id)
      continue
    }
    if (!stepsCache.has(e.sequence_id)) {
      const { data: st } = await db.from('outreach_steps').select('position, delay_days, subject, body, same_thread').eq('sequence_id', e.sequence_id).order('position')
      stepsCache.set(e.sequence_id, st ?? [])
    }
    const steps = stepsCache.get(e.sequence_id)!
    const step = steps[e.next_step]
    const seq = seqMap.get(e.sequence_id)
    if (!step || !seq) {
      await db.from('outreach_enrollments').update({ status: 'terminee', updated_at: new Date().toISOString() }).eq('id', e.id)
      // Séquence raccourcie après coup (20/11/2026 : 4 e-mails → 3) : fin normale,
      // avec l'enchaînement (relance de saison) et l'étape de fin
      if (seq && !step && e.next_step >= steps.length && steps.length) {
        if (seq.then_sequence_id) await enroll(db, seq.then_sequence_id, [c.id], { today })
        if (seq.end_stage && ['a_contacter', 'contacte'].includes(c.stage)) await setStage(db, [c.id], seq.end_stage as Stage)
      }
      continue
    }
    // Premier e-mail à ce contact : le domaine doit recevoir du courrier (MX).
    // Sinon l'adresse est marquée invalide sans rien envoyer (pas compté en rebond).
    if (!alreadyWritten.has(c.id) && (await checkMx(c.email, mxCache)) === 'sans_mx') {
      await setStage(db, [c.id], 'invalide')
      continue
    }

    const fiche = fiches.get(c.id)
    if (isRevendicationSequence(seq.playbook_key) && fiche?.statut !== 'visible') {
      await db.from('outreach_enrollments').update({ status: 'arretee', stop_reason: fiche ? `fiche_${fiche.statut}` : 'fiche', updated_at: new Date().toISOString() }).eq('id', e.id)
      continue
    }
    const vars = { prenom: guessFirstName(c.prenom, c.nom), nom: c.nom, entreprise: c.entreprise, ville: c.ville, ...ficheVars(fiche) }
    const inThread = step.same_thread && !!e.thread_message_id && e.next_step > 0
    const baseSubject = renderTemplate(step.subject, vars)
    const subject = inThread ? replySubject(e.thread_subject || baseSubject) : baseSubject
    const urls = unsubscribeUrls(c.unsubscribe_token)
    const footer = complianceFooter({ source: c.source as Source, firstMessage: !alreadyWritten.has(c.id), unsubscribeUrl: urls.page, formal: FORMAL_AUDIENCES.includes(c.audience as Audience) })
    const bodyText = shortenProspectionLinks(renderTemplate(step.body, vars).trim())
    const text = `${buttonsToText(bodyText)}\n\n${signature}`
    if (Date.now() - started + 5_000 > budget) { summary.more = true; break }
    // Verrou : un autre passage (relance, bouton, cron, workflow) a pu lire la même file.
    // 1. un e-mail déjà parti pour cette étape de ce parcours n'est jamais renvoyé ;
    // 2. l'étape est « réservée » (date repoussée) avant l'envoi, seulement si
    //    personne ne l'a prise entre-temps.
    const { count: already } = await db.from('outreach_sends').select('id', { count: 'exact', head: true })
      .eq('enrollment_id', e.id).eq('step_position', e.next_step).eq('status', 'envoye').gte('sent_at', new Date(Date.now() - 20 * 3600_000).toISOString())
    if (already) continue
    const { data: claimed } = await db.from('outreach_enrollments').update({ next_send_on: CLAIM_DATE, updated_at: new Date().toISOString() })
      .eq('id', e.id).eq('status', 'en_cours').eq('next_step', e.next_step).lte('next_send_on', today).select('id')
    if (!claimed?.length) continue
    // Rythme humain et limite de débit de la boîte : pause avant chaque envoi
    // sauf le premier. La pause ne compte que les vrais envois (avant : elle
    // s'appliquait aussi aux étapes déjà prises par un autre passage, qui
    // finissait à 0 envoi, 01/10/2026). Plus le temps : l'étape est rendue.
    const gap = attempts ? SEND_GAP_MS + Math.floor(Math.random() * SEND_GAP_JITTER_MS) : 0
    if (Date.now() - started + gap + 5_000 > budget) {
      await db.from('outreach_enrollments').update({ next_send_on: today }).eq('id', e.id).eq('next_send_on', CLAIM_DATE)
      summary.more = true
      break
    }
    if (gap) await new Promise(r => setTimeout(r, gap))
    attempts++
    try {
      const { messageId } = await sendOutreachMail(cfg, {
        to: c.email, subject, text: `${text}\n\n--\n${footer}`, html: textToHtml(bodyText, footer, signature, photo),
        inReplyTo: inThread ? e.thread_message_id : null, unsubscribeUrl: urls.page, oneClickUrl: urls.oneClick,
      })
      await db.from('outreach_sends').insert({ enrollment_id: e.id, contact_id: c.id, sequence_id: e.sequence_id, step_position: e.next_step, email: c.email, subject, message_id: messageId, status: 'envoye' })
      // Fiche non revendiquée : retrait automatique 14 jours après le premier e-mail (annoncé dans l'e-mail)
      if (isRevendicationSequence(seq.playbook_key) && e.next_step === 0) await programmerExpiration(db, c.id).catch(() => {})
      alreadyWritten.add(c.id)
      summary.sent++
      remaining--

      const delays = steps.map(s => s.delay_days)
      const next = afterSend(e.next_step, delays, seq, e.loop_count, today, settings.send_days)
      const threadFields = inThread ? {} : { thread_message_id: messageId, thread_subject: subject }
      if (next.kind === 'next') {
        await db.from('outreach_enrollments').update({ next_step: next.next_step, next_send_on: next.next_send_on, ...threadFields, updated_at: new Date().toISOString() }).eq('id', e.id)
      } else if (next.kind === 'loop') {
        await db.from('outreach_enrollments').update({ next_step: 0, next_send_on: next.next_send_on, loop_count: next.loop_count, thread_message_id: null, thread_subject: null, updated_at: new Date().toISOString() }).eq('id', e.id)
      } else {
        await db.from('outreach_enrollments').update({ status: 'terminee', next_send_on: null, ...threadFields, updated_at: new Date().toISOString() }).eq('id', e.id)
        if (next.chain_to) await enroll(db, next.chain_to, [c.id], { today })
        if (next.end_stage && ['a_contacter', 'contacte'].includes(c.stage)) await setStage(db, [c.id], next.end_stage)
      }
      await db.from('outreach_contacts').update({
        last_contacted_at: new Date().toISOString(),
        ...(c.stage === 'a_contacter' ? { stage: 'contacte' } : {}),
        updated_at: new Date().toISOString(),
      }).eq('id', c.id)
      c.stage = c.stage === 'a_contacter' ? 'contacte' : c.stage
    } catch (err) {
      summary.errors++
      // Envoi raté : l'étape redevient due (elle était réservée)
      await db.from('outreach_enrollments').update({ next_send_on: today }).eq('id', e.id).eq('next_send_on', CLAIM_DATE)
      const message = err instanceof Error ? err.message.slice(0, 300) : 'Erreur inconnue'
      await db.from('outreach_sends').insert({ enrollment_id: e.id, contact_id: c.id, sequence_id: e.sequence_id, step_position: e.next_step, email: c.email, subject, status: 'erreur', error: message })
      if (isPermanentAddressError(err)) await suppress(db, c.email, 'rebond')
      else log.warn('envoi', { message })
    }
  }
}

/** Envoi d'essai d'une étape à la boîte de Jason (variables d'exemple). */
export async function sendTest(stepSubject: string, stepBody: string, settings: Settings): Promise<{ ok: boolean; error?: string; to?: string }> {
  const formal = isFormalText(stepBody)
  const cfg = outreachConfig()
  if (!cfg) return { ok: false, error: 'Boîte d\'envoi non configurée (variables OUTREACH_SMTP_*).' }
  const vars = { prenom: 'Marie', nom: 'Dupont', entreprise: 'Studio Lumière', ville: 'Lyon', ...ficheVars({ nom: 'Studio Lumière', claim_token: '00000000-0000-0000-0000-000000000000' }) }
  const urls = unsubscribeUrls('00000000-0000-0000-0000-000000000000')
  const footer = complianceFooter({ source: 'google', firstMessage: true, unsubscribeUrl: urls.page, formal })
  const signature = settings.signature?.trim() || DEFAULT_SIGNATURE
  const bodyText = shortenProspectionLinks(renderTemplate(stepBody, vars).trim())
  const text = `${buttonsToText(bodyText)}\n\n${signature}`
  try {
    await sendOutreachMail(cfg, {
      to: cfg.fromEmail, subject: `[Essai] ${renderTemplate(stepSubject, vars)}`,
      text: `${text}\n\n--\n${footer}`, html: textToHtml(bodyText, footer, signature, settings.signature_photo ? SIGNATURE_PHOTO_URL : null), unsubscribeUrl: urls.page, oneClickUrl: urls.oneClick,
    })
    return { ok: true, to: cfg.fromEmail }
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message.slice(0, 200) : 'Envoi impossible' }
  }
}

/**
 * E-mail tel qu'il est parti (onglet Envois de l'admin) : reconstruit à partir
 * de l'étape de la séquence et de la fiche du contact, avec la même mise en
 * forme que l'envoi. `edited` : le texte de l'étape a changé depuis l'envoi.
 */
export async function renderSentEmail(db: Db, sendId: string): Promise<{ to: string; subject: string; sent_at: string; html: string; text: string; edited: boolean } | null> {
  const { data: send } = await db.from('outreach_sends').select('id, contact_id, sequence_id, step_position, email, subject, sent_at').eq('id', sendId).maybeSingle()
  if (!send) return null
  const [{ data: c }, { data: step }, settings] = await Promise.all([
    db.from('outreach_contacts').select('prenom, nom, entreprise, ville, source, audience, unsubscribe_token').eq('id', send.contact_id).maybeSingle(),
    db.from('outreach_steps').select('body, updated_at').eq('sequence_id', send.sequence_id).eq('position', send.step_position).maybeSingle(),
    loadSettings(db),
  ])
  if (!step) return { to: send.email, subject: send.subject, sent_at: send.sent_at, html: '', text: '(étape supprimée depuis l\'envoi)', edited: true }
  const { count: before } = await db.from('outreach_sends').select('id', { count: 'exact', head: true }).eq('contact_id', send.contact_id).eq('status', 'envoye').lt('sent_at', send.sent_at)
  const fiche = (await fichesDesContacts(db, [send.contact_id])).get(send.contact_id)
  const vars = { prenom: guessFirstName(c?.prenom ?? null, c?.nom ?? null), nom: c?.nom ?? null, entreprise: c?.entreprise ?? null, ville: c?.ville ?? null, ...ficheVars(fiche) }
  const urls = unsubscribeUrls(c?.unsubscribe_token ?? '00000000-0000-0000-0000-000000000000')
  const footer = complianceFooter({ source: (c?.source ?? 'manuel') as Source, firstMessage: !before, unsubscribeUrl: urls.page, formal: FORMAL_AUDIENCES.includes(c?.audience as Audience) })
  const signature = settings.signature?.trim() || DEFAULT_SIGNATURE
  const rendered = renderTemplate(step.body, vars).trim()
  const bodyText = send.sent_at >= SHORT_LINKS_SINCE ? shortenProspectionLinks(rendered) : rendered
  return {
    to: send.email, subject: send.subject, sent_at: send.sent_at,
    html: textToHtml(bodyText, footer, signature, settings.signature_photo ? SIGNATURE_PHOTO_URL : null),
    text: `${buttonsToText(bodyText)}\n\n${signature}\n\n--\n${footer}`,
    edited: !!step.updated_at && new Date(step.updated_at).getTime() > new Date(send.sent_at).getTime(),
  }
}

// ─── Séquences proposées ────────────────────────────────────────────────────

/** Installe les séquences de playbook.ts qui manquent (en pause), puis relie les enchaînements. Renvoie le nombre ajouté. */
export async function installPlaybookSequences(db: Db): Promise<number> {
  const { data: existing } = await db.from('outreach_sequences').select('id, playbook_key')
  const byKey = new Map((existing ?? []).filter(s => s.playbook_key).map(s => [s.playbook_key as string, s.id as string]))
  let added = 0
  for (const [i, p] of PLAYBOOK.entries()) {
    if (byKey.has(p.key)) continue
    const { data: seq, error } = await db.from('outreach_sequences').insert({
      nom: p.nom, audience: p.audience, description: p.description, trigger: p.trigger, trigger_stage: p.trigger_stage ?? null,
      enabled: false, stop_on_reply: p.stop_on_reply ?? true, repeat_after_days: p.repeat_after_days ?? null,
      max_repeats: p.max_repeats ?? 0, end_stage: p.end_stage ?? null, playbook_key: p.key, position: i,
    }).select('id').single()
    if (error || !seq) throw new Error(error?.message ?? 'Création impossible')
    byKey.set(p.key, seq.id)
    await db.from('outreach_steps').insert(p.steps.map((st, j) => ({
      sequence_id: seq.id, position: j, delay_days: st.delay_days, subject: st.subject, body: st.body, same_thread: st.same_thread ?? j > 0,
    })))
    added++
  }
  for (const p of PLAYBOOK) {
    if (p.then_key && byKey.get(p.key) && byKey.get(p.then_key)) {
      await db.from('outreach_sequences').update({ then_sequence_id: byKey.get(p.then_key) }).eq('id', byKey.get(p.key)!).is('then_sequence_id', null)
    }
  }
  return added
}

/**
 * Recopie les textes du playbook dans les séquences déjà installées (même
 * `playbook_key`) : objet, texte, délai et « même fil » de chaque e-mail,
 * e-mails en trop supprimés (un parcours arrivé au-delà se termine
 * normalement, avec son enchaînement : voir sendDue). Ne touche ni au nom, ni
 * au déclencheur, ni à l'état actif / en pause. Op `sync_playbook`.
 */
export async function syncPlaybookSequences(db: Db): Promise<{ sequences: number; emails_modifies: number; emails_ajoutes: number; emails_retires: number }> {
  const { data: seqs, error } = await db.from('outreach_sequences').select('id, playbook_key').not('playbook_key', 'is', null)
  if (error) throw new Error(error.message)
  const out = { sequences: 0, emails_modifies: 0, emails_ajoutes: 0, emails_retires: 0 }
  for (const seq of seqs ?? []) {
    const p = PLAYBOOK.find(x => x.key === seq.playbook_key)
    if (!p) continue
    out.sequences++
    await db.from('outreach_sequences').update({ description: p.description, updated_at: new Date().toISOString() }).eq('id', seq.id)
    const { data: steps } = await db.from('outreach_steps').select('id, position, delay_days, subject, body, same_thread').eq('sequence_id', seq.id).order('position')
    const byPos = new Map((steps ?? []).map(st => [st.position as number, st]))
    for (const [j, st] of p.steps.entries()) {
      const row = { delay_days: st.delay_days, subject: st.subject, body: st.body, same_thread: st.same_thread ?? j > 0 }
      const cur = byPos.get(j)
      if (!cur) {
        const { error: e } = await db.from('outreach_steps').insert({ sequence_id: seq.id, position: j, ...row })
        if (!e) out.emails_ajoutes++
      } else if (cur.delay_days !== row.delay_days || cur.subject !== row.subject || cur.body !== row.body || cur.same_thread !== row.same_thread) {
        const { error: e } = await db.from('outreach_steps').update({ ...row, updated_at: new Date().toISOString() }).eq('id', cur.id)
        if (!e) out.emails_modifies++
      }
    }
    const extra = (steps ?? []).filter(st => (st.position as number) >= p.steps.length).map(st => st.id)
    if (extra.length) {
      const { error: e } = await db.from('outreach_steps').delete().in('id', extra)
      if (!e) out.emails_retires += extra.length
    }
  }
  return out
}

/**
 * Rappel écrit par Jason depuis « Réponses à traiter » (22/12/2026) : envoyé de la boîte
 * de prospection dans le fil de la dernière réponse du contact, après relecture et clic
 * de Jason. Limite à part (LIMITE_REPONSES, 26/12/2026) : le plafond du jour ne bloque plus
 * ses réponses, la boîte reste sous ses 100 e-mails par jour. `vu` : dernier message connu
 * à l'écran ; s'il a bougé (il a réécrit, ou la réponse est déjà partie), rien n'est envoyé.
 * `suivi` : passe le pro en « Intéressé », ce qui lance ses relances automatiques.
 */
export async function sendManualReply(db: Db, contactId: string, subject: string, body: string, opts: { vu?: { lui: string | null; moi: string | null }; suivi?: boolean } = {}): Promise<{ suivi: boolean }> {
  const cfg = outreachConfig()
  if (!cfg) throw new Error('Boîte d\'envoi non configurée.')
  const text = body.trim()
  if (text.length < 20) throw new Error('Le message est trop court.')
  const { data: c, error } = await db.from('outreach_contacts').select('id, email, email_norm, stage, source, audience, unsubscribe_token, last_reply_message_id, my_reply_at, last_reply_at, replied_at').eq('id', contactId).maybeSingle()
  if (error || !c) throw new Error(error?.message ?? 'Contact introuvable.')
  if (!c.email || ['desinscrit', 'invalide'].includes(c.stage)) throw new Error('Ce contact ne doit plus recevoir d\'e-mail.')
  const { data: supp } = await db.from('outreach_suppressions').select('email_norm').eq('email_norm', c.email_norm).limit(1)
  if (supp?.length) throw new Error('Ce contact s\'est désinscrit.')
  if (opts.vu) {
    const t = (x: string | null | undefined) => (x ? new Date(x).getTime() : 0)
    if (t(c.my_reply_at) > t(opts.vu.moi)) throw new Error('Une réponse lui est déjà partie. Rien n\'a été renvoyé.')
    if (t(c.last_reply_at ?? c.replied_at) > t(opts.vu.lui)) throw new Error('Il vient de réécrire. Rien n\'est parti : recharge la page pour lire son nouveau message.')
  }
  const settings = await loadSettings(db)
  const dayStart = parisMidnight(parisToday()).toISOString()
  const { count } = await db.from('outreach_sends').select('id', { count: 'exact', head: true }).eq('status', 'envoye').gte('sent_at', dayStart)
  if ((count ?? 0) >= LIMITE_REPONSES) throw new Error(`Limite de la boîte atteinte (${LIMITE_REPONSES} e-mails aujourd'hui) : reprends demain, rien n'est perdu.`)
  const signature = settings.signature?.trim() || DEFAULT_SIGNATURE
  const photo = settings.signature_photo ? SIGNATURE_PHOTO_URL : null
  const urls = unsubscribeUrls(c.unsubscribe_token)
  const footer = complianceFooter({ source: c.source as Source, firstMessage: false, unsubscribeUrl: urls.page, formal: FORMAL_AUDIENCES.includes(c.audience as Audience) })
  const subj = subject.trim().slice(0, 200) || 'Suite à votre message'
  // Réservé avant l'envoi : deux clics ou deux écrans n'envoient jamais deux fois
  const now = new Date().toISOString()
  let prise = db.from('outreach_contacts').update({ my_reply_at: now }).eq('id', c.id)
  prise = c.my_reply_at ? prise.eq('my_reply_at', c.my_reply_at) : prise.is('my_reply_at', null)
  const { data: pris, error: ePrise } = await prise.select('id')
  if (ePrise) throw new Error(ePrise.message)
  if (!pris?.length) throw new Error('Une réponse lui est déjà partie. Rien n\'a été renvoyé.')
  const { messageId } = await sendOutreachMail(cfg, {
    to: c.email, subject: subj, text: `${text}\n\n${signature}\n\n--\n${footer}`, html: textToHtml(text, footer, signature, photo),
    inReplyTo: c.last_reply_message_id ?? null, unsubscribeUrl: urls.page, oneClickUrl: urls.oneClick,
  }).catch(async e => {
    // Pas parti : la place est rendue, la réponse reste à faire
    await db.from('outreach_contacts').update({ my_reply_at: c.my_reply_at }).eq('id', c.id).eq('my_reply_at', now)
    throw e
  })
  await db.from('outreach_sends').insert({ contact_id: c.id, email: c.email, subject: subj, message_id: messageId, status: 'envoye' })
  await db.from('outreach_contacts').update({ my_reply_at: now, ...(estRappel(c) ? { rappel_at: now } : {}), last_contacted_at: now, updated_at: now }).eq('id', c.id)
  await db.from('outreach_contacts').update({ next_action: null, next_action_on: null }).eq('id', c.id).eq('next_action', PLUS_TARD)
  await noterEchanges(db, [{ contact_id: c.id, sens: 'envoye', at: now }])
  if (!opts.suivi || c.stage !== 'a_repondu') return { suivi: false }
  // Séquence déjà suivie ou en pause : il reste « A répondu », avec un rappel à relire plus tard
  const lancees = await setStage(db, [c.id], 'interesse')
  if (!lancees.length) await setStage(db, [c.id], 'a_repondu')
  return { suivi: lancees.length > 0 }
}

/**
 * Envoie les réponses et rappels validés d'avance (`proposition.valide`), quelques-uns par
 * appel et espacés, puis classe ceux qui ont une suite. Mêmes garde-fous que le clic de
 * Jason (sendManualReply). `essai` : compte sans rien faire. Nombres seulement.
 */
export async function envoyerValides(db: Db, opts: { essai?: boolean; lot?: number; pauseMs?: number } = {}): Promise<{ a_envoyer: number; a_classer: number; envoyes: number; classes: number; erreurs: string[]; reste: number }> {
  const { data, error } = await db.from('outreach_contacts')
    .select('id, audience, email, prenom, ville, stage, next_action_on, replied_at, last_reply_at, my_reply_at, rappel_at, reply_excerpt, reply_subject, proposition')
    .in('stage', ['a_repondu', 'interesse']).not('proposition', 'is', null).limit(1000)
  if (error) throw new Error(error.message)
  const today = parisToday()
  const file = ((data ?? []) as ProFile[]).flatMap(c => { const e = elementValide(c, today); return e ? [{ c, e }] : [] })
  const out = { a_envoyer: file.filter(x => x.e.action !== 'classer').length, a_classer: file.filter(x => x.e.puis).length, envoyes: 0, classes: 0, erreurs: [] as string[], reste: file.length }
  if (opts.essai) return out
  for (const { c, e } of file.slice(0, opts.lot ?? 3)) {
    try {
      if (e.action !== 'classer') {
        if (out.envoyes) await new Promise(r => setTimeout(r, opts.pauseMs ?? 8000))
        await sendManualReply(db, c.id, e.objet, e.texte, { vu: { lui: c.last_reply_at ?? c.replied_at, moi: c.my_reply_at ?? null } })
        out.envoyes++
      }
      if (e.puis === 'desinscrit' && c.email) await suppress(db, c.email, 'manuel')
      else if (e.puis) await setStage(db, [c.id], e.puis)
      if (e.puis) out.classes++
      out.reste--
    } catch (err) {
      // Jamais d'adresse dans la réponse : les journaux du workflow sont publics
      out.erreurs.push((err instanceof Error ? err.message : 'erreur').replace(/\S+@\S+/g, '[adresse]').slice(0, 160))
    }
  }
  return out
}
