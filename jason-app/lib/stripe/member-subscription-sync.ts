import 'server-only'
// Abonnements des membres relus chez Stripe chaque nuit (13/12/2026, demande
// de Jason : « c'est vraiment important de relire les abonnements sur Stripe »).
// Le webhook reste la source principale ; ce rattrapage corrige un message
// perdu (webhook en panne, changement de domaine). Prudent : il ne retire
// l'accès que pour un abonnement résilié chez Stripe, il le donne à un
// abonnement actif, et pour le reste ne recopie que le statut.
import type { SupabaseClient } from '@supabase/supabase-js'
import { stripe } from '@/lib/stripe/client'
import { logger } from '@/lib/logger'
import { invalidateProfileCache } from '@/lib/queries/profile'
import { decideMemberFix, type MemberRow } from './member-subscription-rules'

const log = logger('lib/stripe/member-subscription-sync')

export interface MemberSubSync { checked: number; fixed: number; errors: number }

export async function syncMemberSubscriptions(db: SupabaseClient, budgetMs = 10_000): Promise<MemberSubSync> {
  const out: MemberSubSync = { checked: 0, fixed: 0, errors: 0 }
  const started = Date.now()
  const { data, error } = await db.from('profiles')
    .select('id, plan, stripe_subscription_id, stripe_subscription_status, stripe_price_id')
    .not('stripe_subscription_id', 'is', null)
    .limit(1000)
  if (error) { log.error('lecture des profils', { err: error.message }); out.errors++; return out }
  const rows = (data ?? []) as MemberRow[]
  for (let i = 0; i < rows.length; i += 6) {
    if (Date.now() - started > budgetMs) break
    await Promise.all(rows.slice(i, i + 6).map(async r => {
      out.checked++
      try {
        const sub = await stripe.subscriptions.retrieve(r.stripe_subscription_id as string)
        const fix = decideMemberFix(r, { status: sub.status, priceId: sub.items.data[0]?.price?.id ?? '' })
        if (!fix) return
        const { error: upErr } = await db.from('profiles').update(fix).eq('id', r.id).eq('stripe_subscription_id', r.stripe_subscription_id as string)
        if (upErr) { out.errors++; return }
        out.fixed++
        invalidateProfileCache(r.id)
      } catch (e) {
        // Abonnement introuvable chez Stripe : on ne touche à rien, on le signale
        out.errors++
        log.error('lecture Stripe', { err: e instanceof Error ? e.message : String(e) })
      }
    }))
  }
  if (out.fixed || out.errors) log.warn('abonnements des membres', { ...out })
  return out
}
