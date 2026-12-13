import 'server-only'
// Abonnements des fiches pros vérifiés chez Stripe (17/10/2026 : une
// photographe a payé, mais sa fiche restait « incomplete » : à la création,
// Stripe envoie l'abonnement « incomplete » puis presque aussitôt « active »,
// et le premier message, traité en dernier, écrasait le bon statut). Le
// webhook relit maintenant l'abonnement chez Stripe ; ce rattrapage relit tous
// les abonnements non résiliés (cron quotidien + ouverture des pages admin).
import type { SupabaseClient } from '@supabase/supabase-js'
import { stripe } from '@/lib/stripe/client'
import { logger } from '@/lib/logger'
import { triggerSiteRebuild } from '@/lib/pros/site-rebuild'
import { applyProSubscription } from '@/lib/pros/activate'
import { METIERS, KINDS } from '@/lib/pros/metiers'

const log = logger('lib/pros/subscription-sync')
const LIVE = new Set(['active', 'trialing'])

export interface ProSubSync { checked: number; fixed: number; nowPaid: number }

/** Relit chez Stripe les abonnements des fiches pros et corrige le statut en base. Ne lève jamais. */
export async function syncProSubscriptions(db: SupabaseClient, budgetMs = 6000): Promise<ProSubSync> {
  const out: ProSubSync = { checked: 0, fixed: 0, nowPaid: 0 }
  const started = Date.now()
  for (const kind of KINDS) {
    const table = METIERS[kind].table
    const { data, error } = await db.from(table)
      .select('id, status, is_public, stripe_subscription_id, stripe_subscription_status')
      .not('stripe_subscription_id', 'is', null)
      .or('stripe_subscription_status.is.null,stripe_subscription_status.not.in.(canceled,incomplete_expired)')
      .limit(100)
    if (error) { log.error('lecture des fiches', { table, err: error.message }); continue }
    // 6 lectures Stripe à la fois (avant : une par une, jusqu'à 3 s d'attente à l'ouverture de l'admin)
    const rows = data ?? []
    for (let i = 0; i < rows.length; i += 6) {
      if (Date.now() - started > budgetMs) break
      await Promise.all(rows.slice(i, i + 6).map(async r => {
        out.checked++
        try {
          const sub = await stripe.subscriptions.retrieve(r.stripe_subscription_id as string)
          const done = await applyProSubscription(db, kind, r.id, {
            id: sub.id, status: sub.status, customer: typeof sub.customer === 'string' ? sub.customer : sub.customer?.id ?? null, origine: sub.metadata?.origine ?? null,
          }, { rebuild: false })
          if (done === 'rien') return
          out.fixed++
          if (done === 'activee' || (LIVE.has(sub.status) && !LIVE.has(r.stripe_subscription_status ?? ''))) out.nowPaid++
        } catch (e) {
          log.error('lecture Stripe', { table, err: e instanceof Error ? e.message : String(e) })
        }
      }))
    }
  }
  if (out.fixed) await triggerSiteRebuild('stripe')
  return out
}

// Sur le serveur OVH, l'app tourne en continu : la relecture Stripe peut
// finir après l'affichage de la page admin (sur Vercel, la fonction serait
// gelée dès la réponse : on attendait donc). Une fois toutes les 10 minutes
// au plus ; le webhook Stripe et le cron quotidien restent la source principale.
let derniereRelecture = 0
export function syncProSubscriptionsSansAttendre(db: SupabaseClient): Promise<unknown> | null {
  if (Date.now() - derniereRelecture < 10 * 60_000) return null
  derniereRelecture = Date.now()
  return syncProSubscriptions(db, 20_000)
}
