// Chargement de la page « État de santé » de l'admin (05/10/2026). Appelée
// après vérification du rôle admin : service role pour lire toutes les
// lignes. Chaque bloc est indépendant : une source en panne (Stripe, GitHub)
// donne un bloc « indisponible », jamais une page en erreur.
import 'server-only'
import { unstable_cache } from 'next/cache'
import { allRows } from '@/lib/supabase/all-rows'
import { slowPagesCheck } from './slow-pages'
import { vitesseSiteCheck, type MesureVitesse } from './vitesse-reelle'
import { parisMidnight } from '@/lib/outreach/service'
import { getServiceClient } from '@/lib/supabase/service'
import { storageUsage } from '@/lib/pros/fiche-vitrine-server'
import { stripe } from '@/lib/stripe/client'
import { depositActBefore, parisToday } from '@/lib/stripe/deposit-window'
import {
  type HealthCheck, type HealthItem, type HealthLevel, type StripeAccountInfo, type WorkflowRun, type WatchedWorkflow,
  MIGRATION_PROBES, WATCHED_WORKFLOWS, freeQuotaCheck, prospectionHealth, envHealth, isMissingRelation, stripeAccountIssues, workflowHealth, worst,
  nuitsSauvegarde, serverHealthCheck, parseMeminfo, encryptionKeyValid,
} from './health'
import { readFile, statfs } from 'node:fs/promises'
import os from 'node:os'
import tls from 'node:tls'

/** Sur le serveur OVH (pas sur Vercel) */
const SUR_SERVEUR = process.env.VERCEL !== '1'

const REPO = 'jasonmarinhopro-create/jasonmarinho-site'
const fmt = (iso: string) => new Date(`${iso.slice(0, 10)}T12:00:00Z`).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', timeZone: 'UTC' })
const memberHref = (userId: string) => `/dashboard/admin/membres/${userId}`
const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n > 1 ? many : one}`

function unavailable(key: string, title: string, err: unknown): HealthCheck {
  return { key, title, level: 'unknown', summary: `Lecture impossible : ${String((err as Error)?.message ?? err).slice(0, 140)}`, items: [] }
}

// ── Paiements et cautions ────────────────────────────────────────────────

async function paymentsCheck(): Promise<HealthCheck[]> {
  const db = getServiceClient()
  const today = parisToday()
  const since = new Date(Date.now() - 21 * 86400_000).toISOString().slice(0, 10)
  const [loyers, cautions] = await Promise.all([
    db.from('contracts')
      .select('id, user_id, logement_nom, date_arrivee, stripe_payment_status, statut')
      .in('stripe_payment_status', ['pending', 'failed'])
      .not('stripe_payment_checkout_id', 'is', null)
      .neq('statut', 'annule')
      .order('date_arrivee', { ascending: true })
      .limit(200),
    db.from('contracts')
      .select('id, user_id, logement_nom, date_arrivee, date_depart, stripe_deposit_status, statut')
      .in('stripe_deposit_status', ['held', 'expired'])
      .gte('date_depart', since)
      .neq('statut', 'annule')
      .order('date_arrivee', { ascending: true })
      .limit(200),
  ])
  const out: HealthCheck[] = []

  if (loyers.error) out.push(unavailable('loyers', 'Loyers payés en ligne', loyers.error))
  else {
    const rows = loyers.data ?? []
    const failed = rows.filter(r => r.stripe_payment_status === 'failed')
    const late = rows.filter(r => r.stripe_payment_status === 'pending' && r.date_arrivee <= today)
    const waiting = rows.filter(r => r.stripe_payment_status === 'pending' && r.date_arrivee > today)
    const items: HealthItem[] = [
      ...failed.map(r => ({ label: r.logement_nom || 'Logement', detail: `paiement refusé · arrivée ${fmt(r.date_arrivee)}`, href: memberHref(r.user_id), level: 'warn' as const })),
      ...late.map(r => ({ label: r.logement_nom || 'Logement', detail: `pas payé, séjour commencé le ${fmt(r.date_arrivee)}`, href: memberHref(r.user_id), level: 'warn' as const })),
    ]
    out.push({
      key: 'loyers',
      title: 'Loyers payés en ligne',
      level: items.length ? 'warn' : 'ok',
      summary: items.length
        ? `${plural(items.length, 'loyer')} à regarder · ${plural(waiting.length, 'paiement')} commencé${waiting.length > 1 ? 's' : ''} pour un séjour à venir`
        : `Rien d'anormal · ${plural(waiting.length, 'paiement')} commencé${waiting.length > 1 ? 's' : ''} pour un séjour à venir (vérifiés chez Stripe chaque nuit)`,
      items,
      advice: items.length ? 'Un paiement « commencé » est vérifié chez Stripe chaque nuit et à l\'ouverture du contrat. S\'il reste ici, l\'hôte a été payé autrement ou le voyageur n\'a pas payé : à voir avec l\'hôte.' : undefined,
    })
  }

  if (cautions.error) out.push(unavailable('cautions', 'Cautions bloquées', cautions.error))
  else {
    const rows = cautions.data ?? []
    const held = rows.filter(r => r.stripe_deposit_status === 'held')
    const overdue = held.filter(r => depositActBefore(r.date_arrivee) < today)
    const soon = held.filter(r => depositActBefore(r.date_arrivee) === today)
    const expired = rows.filter(r => r.stripe_deposit_status === 'expired')
    const items: HealthItem[] = [
      ...overdue.map(r => ({ label: r.logement_nom || 'Logement', detail: `blocage probablement tombé (décision attendue avant le ${fmt(depositActBefore(r.date_arrivee))})`, href: memberHref(r.user_id), level: 'alert' as const })),
      ...soon.map(r => ({ label: r.logement_nom || 'Logement', detail: 'dernier jour pour libérer ou retenir', href: memberHref(r.user_id), level: 'warn' as const })),
      ...expired.map(r => ({ label: r.logement_nom || 'Logement', detail: `blocage tombé (séjour du ${fmt(r.date_arrivee)} au ${fmt(r.date_depart)})`, href: memberHref(r.user_id), level: 'warn' as const })),
    ]
    out.push({
      key: 'cautions',
      title: 'Cautions bloquées',
      level: worst(items.map(i => i.level ?? 'ok')),
      summary: items.length
        ? `${plural(items.length, 'caution')} à regarder · ${held.length} bloquée${held.length > 1 ? 's' : ''} en ce moment`
        : `${held.length} caution${held.length > 1 ? 's' : ''} bloquée${held.length > 1 ? 's' : ''} en ce moment, toutes dans les temps`,
      items,
      advice: items.length ? 'Une carte reste bloquée environ 7 jours. L\'hôte libère ou retient depuis Contrats & paiements → Cautions ; une caution tombée peut être redemandée jusqu\'au départ.' : undefined,
    })
  }
  return out
}

// ── Comptes Stripe des hôtes ─────────────────────────────────────────────

interface StripeSnapshot {
  accounts: Array<StripeAccountInfo & { userId: string; name: string }>
  errors: Array<{ userId: string; name: string; message: string }>
  webhooks: Array<{ enabled: boolean; events: number; url: string }> | null
  fees30: number | null
}

const loadStripeSnapshot = unstable_cache(async (): Promise<StripeSnapshot> => {
  const db = getServiceClient()
  const { data: hosts } = await db.from('profiles').select('id, full_name, stripe_account_id').not('stripe_account_id', 'is', null).limit(100)
  const accounts: StripeSnapshot['accounts'] = []
  const errors: StripeSnapshot['errors'] = []
  await Promise.all((hosts ?? []).map(async h => {
    const name = (h.full_name as string | null)?.trim() || 'Compte sans nom'
    try {
      const a = await stripe.accounts.retrieve(h.stripe_account_id as string)
      accounts.push({
        userId: h.id, name, id: a.id,
        mcc: a.business_profile?.mcc ?? null,
        chargesEnabled: a.charges_enabled, payoutsEnabled: a.payouts_enabled,
        detailsSubmitted: a.details_submitted,
        currentlyDue: a.requirements?.currently_due?.length ?? 0,
        pastDue: a.requirements?.past_due?.length ?? 0,
        disabledReason: a.requirements?.disabled_reason ?? null,
        feesPayer: a.controller?.fees?.payer ?? null,
      })
    } catch (e) {
      errors.push({ userId: h.id, name, message: (e as Error).message.slice(0, 120) })
    }
  }))
  let webhooks: StripeSnapshot['webhooks'] = null
  try {
    const list = await stripe.webhookEndpoints.list({ limit: 20 })
    webhooks = list.data.map(w => ({ enabled: w.status === 'enabled', events: w.enabled_events.length, url: w.url.replace(/^https?:\/\//, '') }))
  } catch { /* lecture facultative */ }
  let fees30: number | null = null
  try {
    const since = Math.floor(Date.now() / 1000) - 30 * 86400
    const page = await stripe.applicationFees.list({ created: { gte: since }, limit: 100 })
    fees30 = page.data.length
  } catch { /* lecture facultative */ }
  accounts.sort((a, b) => a.name.localeCompare(b.name))
  return { accounts, errors, webhooks, fees30 }
}, ['admin-health-stripe-v1'], { revalidate: 600 })

async function stripeCheck(): Promise<HealthCheck> {
  let snap: StripeSnapshot
  try { snap = await loadStripeSnapshot() } catch (e) { return unavailable('stripe', 'Comptes Stripe des hôtes', e) }
  const items: HealthItem[] = []
  for (const a of snap.accounts) {
    const { level, issues } = stripeAccountIssues(a)
    items.push({ label: a.name, detail: issues.length ? issues.join(' · ') : `prêt (…${a.id.slice(-4)})`, href: memberHref(a.userId), level })
  }
  for (const e of snap.errors) items.push({ label: e.name, detail: `compte illisible : ${e.message}`, href: memberHref(e.userId), level: 'warn' })
  if (snap.webhooks) {
    const off = snap.webhooks.filter(w => !w.enabled)
    items.push({
      label: 'Webhooks Stripe',
      detail: off.length ? `${off.length} désactivé${off.length > 1 ? 's' : ''} par Stripe (${off.map(w => w.url).join(', ')})` : `${snap.webhooks.length} actif${snap.webhooks.length > 1 ? 's' : ''}`,
      level: off.length ? 'alert' : 'ok',
    })
  }
  const bad = items.filter(i => i.level && i.level !== 'ok')
  return {
    key: 'stripe',
    title: 'Comptes Stripe des hôtes',
    level: worst(items.map(i => i.level ?? 'ok')),
    summary: `${plural(snap.accounts.length, 'compte')} relié${snap.accounts.length > 1 ? 's' : ''}${bad.length ? ` · ${plural(bad.length, 'point')} à régler` : ', tous prêts'}${snap.fees30 != null ? ` · ${plural(snap.fees30, 'commission')} sur 30 jours` : ''}`,
    items,
    advice: undefined,
    action: { href: 'https://dashboard.stripe.com/connect/accounts/overview', label: 'Ouvrir Stripe Connect', external: true },
  }
}

// ── Calendriers iCal ─────────────────────────────────────────────────────

async function icalCheck(): Promise<HealthCheck> {
  const db = getServiceClient()
  const [failing, total] = await Promise.all([
    db.from('ical_feeds').select('id, user_id, name, consecutive_failures, last_sync_error_at').gte('consecutive_failures', 3).order('consecutive_failures', { ascending: false }).limit(50),
    db.from('ical_feeds').select('id', { count: 'exact', head: true }),
  ])
  if (failing.error) {
    if (isMissingRelation(failing.error.code)) return { key: 'ical', title: 'Calendriers Airbnb / Booking', level: 'unknown', summary: 'Suivi des échecs indisponible (migration 107 absente).', items: [] }
    return unavailable('ical', 'Calendriers Airbnb / Booking', failing.error)
  }
  const rows = failing.data ?? []
  return {
    key: 'ical',
    title: 'Calendriers Airbnb / Booking',
    level: rows.length ? 'warn' : 'ok',
    summary: rows.length
      ? `${plural(rows.length, 'calendrier')} en échec sur ${total.count ?? '?'} (l'hôte est prévenu par notification)`
      : `${total.count ?? '?'} calendriers reliés, synchros sans échec répété`,
    items: rows.map(r => ({
      label: r.name || 'Calendrier',
      detail: `${r.consecutive_failures} échecs de suite${r.last_sync_error_at ? `, dernier le ${fmt(r.last_sync_error_at)}` : ''}`,
      href: memberHref(r.user_id),
      level: 'warn' as const,
    })),
    advice: rows.length ? 'Souvent un lien iCal régénéré ou une annonce supprimée sur la plateforme : l\'hôte doit recoller le nouveau lien dans la fiche du logement.' : undefined,
  }
}

// ── E-mails et erreurs ───────────────────────────────────────────────────

async function emailsCheck(): Promise<HealthCheck[]> {
  const db = getServiceClient()
  const week = new Date(Date.now() - 7 * 86400_000).toISOString()
  const day = new Date(Date.now() - 86400_000).toISOString()
  const [mailErrors, outreachErr, bounces, errors24, slow24] = await Promise.all([
    db.from('app_errors').select('route, message, created_at').gte('created_at', week).or('route.ilike.email*,message.ilike.*resend*').order('created_at', { ascending: false }).limit(200),
    db.from('outreach_sends').select('id', { count: 'exact', head: true }).eq('status', 'erreur').gte('sent_at', week),
    db.from('outreach_suppressions').select('email_norm', { count: 'exact', head: true }).eq('reason', 'rebond').gte('created_at', week),
    db.from('app_errors').select('id', { count: 'exact', head: true }).gte('created_at', day).neq('route', 'perf'),
    db.from('app_errors').select('id', { count: 'exact', head: true }).gte('created_at', day).eq('route', 'perf'),
  ])
  const out: HealthCheck[] = []

  if (mailErrors.error) out.push(unavailable('emails', 'E-mails', mailErrors.error))
  else {
    const groups = new Map<string, { n: number; last: string }>()
    for (const r of mailErrors.data ?? []) {
      const k = `${r.route} : ${String(r.message).slice(0, 90)}`
      const g = groups.get(k)
      if (g) g.n++
      else groups.set(k, { n: 1, last: r.created_at })
    }
    const items: HealthItem[] = Array.from(groups.entries()).slice(0, 8).map(([k, g]) => ({ label: k, detail: `${g.n} fois, dernière le ${fmt(g.last)}`, level: 'warn' as const }))
    const oErr = outreachErr.count ?? 0
    const oBounce = bounces.count ?? 0
    if (!outreachErr.error && oErr > 0) items.push({ label: 'Prospection', detail: `${plural(oErr, 'envoi')} en erreur sur 7 jours`, href: '/dashboard/admin/prospection', level: oErr > 5 ? 'warn' : 'ok' })
    if (!bounces.error && oBounce > 0) items.push({ label: 'Prospection', detail: `${plural(oBounce, 'adresse')} en rebond sur 7 jours (retirées automatiquement)`, href: '/dashboard/admin/prospection', level: oBounce > 10 ? 'warn' : 'ok' })
    const appMail = groups.size
    out.push({
      key: 'emails',
      title: 'E-mails',
      level: worst(items.map(i => i.level ?? 'ok')),
      summary: appMail ? `${plural(appMail, 'erreur')} d'envoi de l'app sur 7 jours` : 'Aucune erreur d\'envoi de l\'app sur 7 jours',
      items,
    })
  }

  const n24 = errors24.count ?? 0
  const slow = slow24.count ?? 0
  // Les mesures de lenteur (route « perf ») ne sont pas des erreurs : comptées à part.
  out.push({
    key: 'erreurs',
    title: 'Erreurs de l\'app',
    level: errors24.error ? 'unknown' : n24 > 30 ? 'warn' : 'ok',
    summary: errors24.error ? 'Lecture impossible' : n24 ? `${plural(n24, 'erreur')} remontée${n24 > 1 ? 's' : ''} sur 24 h` : 'Aucune erreur remontée sur 24 h',
    items: slow24.error ? [] : [{
      label: 'Pages lentes',
      detail: slow ? `${plural(slow, 'mesure')} de plus de 3 s (téléphone) ou 1,5 s (serveur) sur 24 h` : 'aucune page lente sur 24 h',
      level: slow > 40 ? 'warn' : 'ok',
    }],
    action: { href: '/dashboard/admin#erreurs', label: 'Voir les erreurs' },
  })
  return out
}

// ── Tâches automatiques ──────────────────────────────────────────────────

// Mémoire de 15 min dans le processus, au lieu du cache de données de Next
// (`next.revalidate`) : sur le serveur, ce cache gardait une réponse vieille de
// deux jours quand GitHub refusait la relecture (60 appels par heure sans jeton,
// partagés par l'adresse du serveur). Avec le jeton Actions de l'app, la limite
// passe à 5 000 par heure ; un échec s'affiche au lieu d'une donnée périmée.
const RUNS_TTL_MS = 15 * 60_000
const runsMemo = new Map<string, { at: number; runs: WorkflowRun[] }>()

async function workflowRuns(w: WatchedWorkflow): Promise<WorkflowRun[]> {
  const hit = runsMemo.get(w.path)
  if (hit && Date.now() - hit.at < RUNS_TTL_MS) return hit.runs
  const file = w.path.split('/').pop()
  const token = process.env.GITHUB_DISPATCH_TOKEN
  const r = await fetch(`https://api.github.com/repos/${REPO}/actions/workflows/${file}/runs?per_page=10`, {
    headers: {
      Accept: 'application/vnd.github+json',
      'User-Agent': 'guidhote-admin',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    cache: 'no-store',
    signal: AbortSignal.timeout(6000),
  })
  if (r.status === 404) return []
  if (!r.ok) throw new Error(`GitHub ${r.status}`)
  const json = await r.json() as { workflow_runs?: Array<{ path: string; status: string; conclusion: string | null; created_at: string }> }
  const runs = (json.workflow_runs ?? []).map(x => ({ path: w.path, status: x.status, conclusion: x.conclusion, createdAt: x.created_at }))
  runsMemo.set(w.path, { at: Date.now(), runs })
  return runs
}

async function prospectionCheck(now: Date): Promise<HealthItem> {
  const db = getServiceClient()
  const [{ data, error }, envois] = await Promise.all([
    db.from('outreach_settings').select('last_run_at, paused').eq('id', 1).maybeSingle(),
    db.from('outreach_sends').select('id', { count: 'exact', head: true }).eq('status', 'envoye').gte('sent_at', parisMidnight(parisToday()).toISOString()),
  ])
  if (error) return { label: 'Envois de la prospection', detail: 'lecture impossible', level: 'unknown' }
  return { ...prospectionHealth({ lastRunAt: data?.last_run_at ?? null, envoyesJour: envois.count ?? 0, pause: !!data?.paused }, now), href: '/dashboard/admin/prospection' }
}

async function workflowsCheck(): Promise<HealthCheck> {
  try {
    // Une requête par tâche (10 derniers passages, toutes branches : un passage
    // lancé à la main ou depuis une branche de travail agit aussi sur la vraie
    // base), gardée 15 min en cache : l'API GitHub sans jeton accepte 60 appels par heure.
    const lists = await Promise.all(WATCHED_WORKFLOWS.map(w => workflowRuns(w)))
    const runs = lists.flat()
    const now = new Date()
    const items: HealthItem[] = WATCHED_WORKFLOWS.map(w => ({ ...workflowHealth(w, runs, now), href: `https://github.com/${REPO}/actions/workflows/${w.path.split('/').pop()}` }))
    items.splice(3, 0, await prospectionCheck(now))
    const level = worst(items.map(i => i.level ?? 'ok'))
    return {
      key: 'taches',
      title: 'Tâches automatiques',
      level,
      nuits: nuitsSauvegarde(lists[WATCHED_WORKFLOWS.findIndex(w => w.path.endsWith('/sauvegarde.yml'))] ?? [], now),
      summary: level === 'ok' ? 'Sauvegarde, indexation, actualités et prospection tournent' : 'Une tâche automatique ne tourne plus comme prévu',
      items,
      advice: items.find(i => i.label === 'Sauvegarde de la base' && i.level !== 'ok')
        ? 'Sauvegarde : vérifier que le secret BACKUP_PASSPHRASE existe dans GitHub (Settings → Secrets and variables → Actions).'
        : undefined,
      action: { href: `https://github.com/${REPO}/actions`, label: 'Ouvrir GitHub Actions', external: true },
    }
  } catch (e) {
    return unavailable('taches', 'Tâches automatiques', e)
  }
}

// ── Migrations ───────────────────────────────────────────────────────────

async function migrationsCheck(): Promise<HealthCheck> {
  const db = getServiceClient()
  // Une seule lecture (fonction sante_colonnes_absentes, migration 218) ;
  // repli sonde par sonde tant que la fonction manque ou en cas d'erreur.
  const rpc = await db.rpc('sante_colonnes_absentes' as never, { p: MIGRATION_PROBES.map(p => ({ t: p.table, c: p.column })) } as never)
  const absentes = !rpc.error && Array.isArray(rpc.data) ? new Set(rpc.data as string[]) : null
  const results = absentes
    ? MIGRATION_PROBES.map(p => ({ p, missing: absentes.has(`${p.table}.${p.column}`), error: null as string | null }))
    : await Promise.all(MIGRATION_PROBES.map(async p => {
      const { error } = await db.from(p.table).select(p.column).limit(1)
      return { p, missing: !!error && isMissingRelation(error.code), error: error && !isMissingRelation(error.code) ? error.message : null }
    }))
  const missing = results.filter(r => r.missing)
  const items: HealthItem[] = missing.map(r => ({ label: r.p.file, detail: r.p.what, level: 'warn' as const }))
  for (const r of results.filter(x => x.error)) items.push({ label: r.p.file, detail: `vérification impossible : ${r.error!.slice(0, 80)}`, level: 'unknown' })
  return {
    key: 'migrations',
    title: 'Mises à jour de la base',
    level: missing.length ? 'warn' : 'ok',
    summary: missing.length
      ? `${plural(missing.length, 'mise à jour', 'mises à jour')} pas encore passée${missing.length > 1 ? 's' : ''}`
      : `Les ${MIGRATION_PROBES.length} dernières mises à jour sont passées`,
    items,
    advice: missing.length ? 'Elles passent toutes seules à chaque mise en ligne. S\'il en reste une, ouvre la page « Migrations Supabase », puis « Run workflow ». En attendant, seule la fonction concernée reste masquée.' : undefined,
    action: { href: `https://github.com/${REPO}/actions/workflows/migrations.yml`, label: 'Ouvrir les mises à jour de la base', external: true },
  }
}

// ── Configuration ────────────────────────────────────────────────────────

function configCheck(): HealthCheck {
  const items = envHealth(process.env)
  const upstash = !!(process.env.UPSTASH_REDIS_REST_URL || process.env.UPSTASH_REDIS_REST_KV_REST_API_URL)
  // Sur Vercel, plusieurs copies de l'app tournent : sans Upstash, chacune
  // compte de son côté. Sur le serveur, une seule copie : la mémoire suffit.
  items.push(upstash || SUR_SERVEUR
    ? { label: 'Limiteur de tentatives', detail: upstash ? 'Upstash' : 'en mémoire (une seule copie de l\'app sur le serveur)', level: 'ok' }
    : { label: 'Limiteur de tentatives (Upstash)', detail: 'absent : limite en mémoire seulement', level: 'warn' })
  const cle = process.env.SOCIAL_TOKENS_ENCRYPTION_KEY
  items.push(encryptionKeyValid(cle)
    ? { label: 'Clé de chiffrement Facebook et Google', detail: 'valide', level: 'ok' }
    : { label: 'Clé de chiffrement Facebook et Google', detail: cle ? 'invalide (doit faire 32 octets)' : 'manque SOCIAL_TOKENS_ENCRYPTION_KEY', level: 'alert' })
  items.push({
    label: 'Autorisation étendue des cautions',
    detail: process.env.STRIPE_EXTENDED_AUTH === '1' ? 'activée (STRIPE_EXTENDED_AUTH=1)' : 'désactivée, en attente de la réponse de Stripe',
    level: 'ok',
  })
  const level: HealthLevel = worst(items.map(i => i.level ?? 'ok'))
  const okCount = items.filter(i => i.level === 'ok').length
  return {
    key: 'config',
    title: 'Configuration',
    level,
    summary: level === 'ok'
      ? `Toutes les clés nécessaires sont en place (${okCount} réglages vérifiés)`
      : `Un réglage manque · ${okCount} réglages en place`,
    // Seulement ce qui manque, plus l'état de l'autorisation étendue (en attente de Stripe)
    items: items.filter(i => i.level !== 'ok' || i.label.startsWith('Autorisation étendue')),
    advice: level !== 'ok'
      ? 'Les clés se rangent dans GitHub → Settings → Environments → guidhote, puis relancer le workflow « Mise en ligne ».'
      : undefined,
  }
}

// ── Place des photos ─────────────────────────────────────────────────────

async function quotasCheck(): Promise<HealthCheck> {
  const db = getServiceClient()
  const d = new Date()
  const first = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-01`
  const [rows, views] = await Promise.all([
    storageUsage(),
    db.from('pro_fiche_views_daily').select('views').gte('day', first).limit(20000),
  ])
  const monthViews = views.error ? null : (views.data ?? []).reduce((n, r) => n + ((r as { views: number }).views || 0), 0)
  return freeQuotaCheck(rows, monthViews)
}

// 10/11/2026 (Jason : « cliquer sur État de santé prend beaucoup de temps ») :
// la page lançait 57 lectures d'un coup à chaque ouverture, dont une par
// migration surveillée. Une migration appliquée le reste : le résultat
// « tout est appliqué » est gardé une heure (clé liée au nombre de sondes,
// donc une sonde ajoutée relance la vérification). Tant qu'il en manque une,
// rien n'est gardé.
class MigrationsPending extends Error {
  constructor(public check: HealthCheck) { super('migrations en attente') }
}
const migrationsOkCached = unstable_cache(async () => {
  const check = await migrationsCheck()
  if (check.level !== 'ok') throw new MigrationsPending(check)
  return check
}, ['sante-migrations-ok-v2', String(MIGRATION_PROBES.length)], { revalidate: 3600 })

async function migrationsCheckCached(): Promise<HealthCheck> {
  try {
    return await migrationsOkCached()
  } catch (e) {
    if (e instanceof MigrationsPending) return e.check
    throw e
  }
}

// Page entière gardée 2 minutes : revenir sur l'onglet ne relance rien.
// Au-delà de 10 minutes, on recalcule plutôt que d'afficher un vieil état.
const healthCached = unstable_cache(async () => ({ checks: await loadHealthFresh(), at: Date.now() }), ['sante-page-v3'], { revalidate: 600 })
const HEALTH_MAX_AGE_MS = 10 * 60_000

export async function loadHealth(): Promise<{ checks: HealthCheck[]; at: number }> {
  const cached = await healthCached()
  if (Date.now() - cached.at <= HEALTH_MAX_AGE_MS) return cached
  return { checks: await loadHealthFresh(), at: Date.now() }
}

// Pages lentes : mesures « Serveur lent » des 7 derniers jours (une lecture)
async function slowPagesHealth(): Promise<HealthCheck> {
  const since = new Date(Date.now() - 7 * 86400_000).toISOString()
  const { data, error } = await getServiceClient().from('app_errors').select('message')
    .eq('route', 'perf').eq('source', 'server').gte('created_at', since).limit(3000)
  if (error) throw new Error(error.message)
  return slowPagesCheck(((data ?? []) as Array<{ message: string }>).map(r => r.message))
}

// Vitesse réelle du site vitrine : mesures des visiteurs (nav.js, site_visits.lcp_ms)
async function vitesseSiteHealth(): Promise<HealthCheck> {
  const since = new Date(Date.now() - 7 * 86400_000).toISOString()
  const db = getServiceClient()
  const { rows, error } = await allRows<MesureVitesse>((a, b) => db.from('site_visits').select('path, device, lcp_ms')
    .gte('created_at', since).not('lcp_ms', 'is', null).order('created_at').order('id').range(a, b), 20_000)
  if (error) throw new Error(error.message)
  return vitesseSiteCheck(rows)
}

async function loadHealthFresh(): Promise<HealthCheck[]> {
  const guard = <T,>(key: string, title: string, p: Promise<T>) => p.catch(e => unavailable(key, title, e) as unknown as T)
  const [payments, stripeC, ical, emails, workflows, migrations, quotas, slow, vitesse] = await Promise.all([
    guard('paiements', 'Paiements', paymentsCheck()),
    guard('stripe', 'Comptes Stripe des hôtes', stripeCheck()),
    guard('ical', 'Calendriers Airbnb / Booking', icalCheck()),
    guard('emails', 'E-mails', emailsCheck()),
    guard('taches', 'Tâches automatiques', workflowsCheck()),
    guard('migrations', 'Mises à jour de la base', migrationsCheckCached()),
    guard('quotas', 'Place des photos', quotasCheck()),
    guard('pages-lentes', 'Pages lentes (7 jours)', slowPagesHealth()),
    guard('vitesse-site', 'Vitesse réelle du site (7 jours)', vitesseSiteHealth()),
  ])
  const flat = (x: HealthCheck | HealthCheck[]) => (Array.isArray(x) ? x : [x])
  const serveur = SUR_SERVEUR ? [await guard('serveur', 'Serveur', serverCheck())] : []
  return [...serveur, ...flat(payments), stripeC, ...flat(ical), ...flat(emails), workflows, quotas, slow, vitesse, migrations, configCheck()]
}

// ── Serveur ──────────────────────────────────────────────────────────────
// Dans le conteneur, /proc/meminfo, la charge et la durée d'allumage sont
// celles de la machine ; le disque du conteneur est celui de la machine.

function joursCertificat(host: string): Promise<number | null> {
  return new Promise(resolve => {
    const sock = tls.connect({ host, port: 443, servername: host, timeout: 4000 }, () => {
      const fin = sock.getPeerCertificate()?.valid_to
      sock.end()
      resolve(fin ? Math.floor((new Date(fin).getTime() - Date.now()) / 86_400_000) : null)
    })
    sock.on('error', () => resolve(null))
    sock.on('timeout', () => { sock.destroy(); resolve(null) })
  })
}

async function serverCheck(): Promise<HealthCheck> {
  const [meminfo, disk, certDays] = await Promise.all([
    readFile('/proc/meminfo', 'utf8'),
    statfs('/'),
    joursCertificat(new URL(process.env.NEXT_PUBLIC_APP_URL || 'https://app.guidhote.fr').host),
  ])
  const mem = parseMeminfo(meminfo)
  if (!mem) throw new Error('mémoire illisible')
  return serverHealthCheck({
    memTotal: mem.total,
    memAvailable: mem.available,
    diskTotal: disk.blocks * disk.bsize,
    diskFree: disk.bavail * disk.bsize,
    load1: os.loadavg()[0],
    cpus: os.cpus().length,
    uptimeSec: os.uptime(),
    certDays,
    version: process.env.APP_VERSION?.split(':').pop(),
  })
}
