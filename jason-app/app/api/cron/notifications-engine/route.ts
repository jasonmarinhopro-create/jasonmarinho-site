// Cron Vercel : tourne le rules-engine pour TOUS les utilisateurs actifs.
// Configuré dans vercel.json (daily 8am UTC).
//
// Sécurité : Vercel signe les requêtes cron avec un header
// `Authorization: Bearer <CRON_SECRET>`. On vérifie ce header sinon 401.

import { NextResponse } from 'next/server'
import { getServiceClient } from '@/lib/supabase/service'
import { runNotificationRules, purgeExpiredNotifications } from '@/lib/notifications/rules'
import { telephoneDuMatin } from '@/lib/notifications/auto'
import { syncStaleFeeds } from '@/lib/ical/background'
import { sendDepositOpenEmails } from '@/lib/contracts/deposit-reminders'
import { purgeOldMenagePhotos } from '@/lib/menage/photo-retention'
import { tachesRefontes } from '@/lib/refonte/serveur'
import { purgeOldProContacts } from '@/lib/pros/contacts-retention'
import { traiterDemandes } from '@/lib/demandes/send'
import { syncPendingLoyers } from '@/lib/stripe/loyer-payment'
import { syncPendingDeposits } from '@/lib/stripe/deposit-payment'
import { syncProSubscriptions } from '@/lib/pros/subscription-sync'
import { syncMemberSubscriptions } from '@/lib/stripe/member-subscription-sync'
import { unansweredQuestions, unansweredDigestEmail, REMIND_MAX_DAYS, type QuestionRow } from '@/lib/chez-nous/unanswered'
import { sendAdminEmail } from '@/lib/email/admin'
import { sendProMonthlyReports } from '@/lib/email/pro-monthly'
import { prepareMonthlyNewsletter } from '@/lib/newsletter/run'
import { parisToday } from '@/lib/stripe/deposit-window'
import { logger } from '@/lib/logger'

export const dynamic = 'force-dynamic'
export const maxDuration = 60  // 60s max (suffisant pour quelques centaines d'utilisateurs)

export async function GET(req: Request) {
  // Vérification du secret cron (Vercel injecte CRON_SECRET dans les env vars
  // si configuré via vercel.json). En dev local, on bypass si pas de secret.
  const expectedSecret = process.env.CRON_SECRET
  if (expectedSecret) {
    const auth = req.headers.get('authorization')
    if (auth !== `Bearer ${expectedSecret}`) {
      return NextResponse.json({ error: 'unauthorized' }, { status: 401 })
    }
  }

  const supabase = getServiceClient()

  // On cible les utilisateurs actifs récemment (visite des 30 derniers jours)
  // pour éviter de tourner les règles pour des comptes dormants. Si
  // `last_seen_actualites_at` est absent, on prend tout de même (fallback).
  const cutoff = new Date(Date.now() - 30 * 24 * 3600 * 1000).toISOString()
  const { data: users, error } = await supabase
    .from('profiles')
    .select('id, last_seen_actualites_at')
    .or(`last_seen_actualites_at.gte.${cutoff},last_seen_actualites_at.is.null`)
    .limit(500)  // garde-fou : si on dépasse 500 actifs, on splitte

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  // Caution : lien envoyé aux voyageurs qui arrivent dans 2 jours (une carte
  // ne reste bloquée que ~7 jours). En premier : c'est l'envoi le plus
  // important du cron, il ne doit pas être privé de temps. Best-effort.
  let depositEmails = 0
  try {
    depositEmails = await sendDepositOpenEmails(supabase, process.env.NEXT_PUBLIC_APP_URL ?? 'https://app.guidhote.fr')
  } catch (e) { console.warn('[cron] deposit reminders failed', e) }

  // Bilan mensuel des pros : du 1er au 7 du mois (heure de Paris, rattrapage
  // de ce qui n'est pas parti), sinon ne fait rien. Récap à Jason ensuite. Budget de 12 s, retiré ce jour-là
  // de celui de la synchro iCal pour rester sous les 60 s.
  let proMonthly = { sent: 0, skipped: 0, failed: 0 }
  const tMonthly = Date.now()
  try {
    proMonthly = await sendProMonthlyReports(supabase, { budgetMs: 12_000 })
  } catch (e) { console.warn('[cron] pro monthly reports failed', e) }
  const monthlyMs = Date.now() - tMonthly

  // Lettre des hôtes : le premier lundi du mois, composée et programmée dans
  // Brevo pour le lendemain 9 h 30, aperçu envoyé à Jason (lib/newsletter)
  let newsletter = 'pas-le-jour'
  try {
    newsletter = (await prepareMonthlyNewsletter(supabase, parisToday())).state
  } catch (e) {
    newsletter = 'erreur'
    logger('cron/newsletter').error('prepare', { msg: String((e as Error).message).slice(0, 300) })
  }

  // Photos de ménage de plus de 90 jours supprimées (stockage Supabase gratuit
  // limité à 1 Go, lib/menage/photo-retention.ts). Par lots, best-effort.
  let menagePhotosPurged = 0
  try {
    menagePhotosPurged = await purgeOldMenagePhotos(supabase)
  } catch (e) { console.warn('[cron] menage photos purge failed', e) }

  // Refontes d'annonce : relance, délais à tenir, photos supprimées après 90 jours
  let refontes = { relances: 0, purges: 0 }
  try { refontes = await tachesRefontes() } catch (e) { console.warn('[cron] refontes', (e as Error).message) }

  // Demandes reçues par les pros de l'annuaire : supprimées 3 ans après
  // (politique de confidentialité, lib/pros/contacts-retention.ts).
  // Loyers commencés mais jamais confirmés par le webhook (04/10/2026) :
  // vérifiés directement chez Stripe une fois par jour
  let loyersSynced = 0
  let depositsSynced = 0
  try {
    loyersSynced = await syncPendingLoyers(supabase)
    depositsSynced = await syncPendingDeposits(supabase)
    // Abonnements des fiches pros et des membres relus chez Stripe. Sur le
    // serveur (pas de limite de 60 s), le temps de tout relire.
    const surVercel = process.env.VERCEL === '1'
    await syncProSubscriptions(supabase, surVercel ? 6000 : 60_000)
    await syncMemberSubscriptions(supabase, surVercel ? 6000 : 60_000)
  } catch { /* best-effort */ }

  // Suivi des e-mails (migration 196) : effacé au bout de 13 mois. Best-effort.
  try {
    const limite = new Date(Date.now() - 400 * 86_400_000)
    await supabase.from('email_events').delete().lt('created_at', limite.toISOString())
    await supabase.from('email_clicks').delete().lt('jour', limite.toISOString().slice(0, 10))
  } catch { /* table absente : rien à purger */ }

  let proContactsPurged = 0
  try {
    proContactsPurged = await purgeOldProContacts(supabase)
  } catch (e) { console.warn('[cron] pro contacts purge failed', e) }

  // Demandes d'hôtes (demande inversée) : 48 h sans réponse des pros sollicités
  // → 3 autres pros ; sans pro dans la zone → pros inscrits depuis (30 jours) ;
  // purge au bout de 12 mois (lib/demandes/send.ts). Best-effort.
  let demandes = { elargies: 0, transmises: 0, sansPro: 0, purgees: 0 }
  try {
    demandes = await traiterDemandes()
  } catch (e) { console.warn('[cron] demandes failed', e) }

  // Synchro iCal de fond AVANT les règles : les alertes (arrivée demain,
  // synchro échouée) portent sur des données fraîches. Budget 25 s sur les 60.
  const icalSync = await syncStaleFeeds(supabase, { staleMinutes: 360, budgetMs: Math.max(10_000, 25_000 - monthlyMs), concurrency: 6 })

  const t0 = Date.now()
  let totalCreated = 0
  let usersProcessed = 0
  // Par paquets de 5 (avant : un hôte après l'autre), en gardant du temps pour la purge
  const ids = (users ?? []).map(u => u.id as string)
  for (let i = 0; i < ids.length && Date.now() - t0 < 25_000; i += 5) {
    const res = await Promise.all(ids.slice(i, i + 5).map(id => runNotificationRules(id)))
    for (const r of res) { totalCreated += r.total; usersProcessed++ }
  }

  // Téléphone : ce qui est arrivé pendant les heures calmes, et le résumé du lundi
  let telephone = 0
  try { telephone = await telephoneDuMatin() } catch (e) { console.warn('[cron] téléphone du matin', e) }

  const purged = await purgeExpiredNotifications()

  // Questions & réponses : rappel à Jason des questions sans réponse depuis
  // 24 h (promesse affichée : réponse sous 48 h). Un email par jour au plus,
  // seulement s'il y en a. Best-effort.
  let unanswered = 0
  try {
    const since = new Date(Date.now() - REMIND_MAX_DAYS * 24 * 3600 * 1000).toISOString()
    const [{ data: posts }, { data: admins }] = await Promise.all([
      supabase.from('chez_nous_posts').select('id, author_id, title, category, reply_count, created_at').eq('reply_count', 0).gte('created_at', since),
      supabase.from('profiles').select('id').eq('role', 'admin'),
    ])
    const due = unansweredQuestions((posts ?? []) as QuestionRow[], new Set((admins ?? []).map(a => a.id as string)))
    unanswered = due.length
    if (due.length > 0) {
      await sendAdminEmail(unansweredDigestEmail(due, process.env.NEXT_PUBLIC_APP_URL ?? 'https://app.guidhote.fr'))
    }
  } catch (e) { console.warn('[cron] unanswered questions digest failed', e) }

  return NextResponse.json({
    ok: true,
    newsletter,
    icalSync,
    usersProcessed,
    notificationsCreated: totalCreated,
    expiredPurged: purged,
    refontes,
    telephone,
    unansweredQuestions: unanswered,
    depositEmails,
    proMonthly,
    menagePhotosPurged,
    proContactsPurged,
    demandes,
    loyersSynced,
    depositsSynced,
    durationMs: Date.now() - t0,
  })
}
