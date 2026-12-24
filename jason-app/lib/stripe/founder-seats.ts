import { getServiceClient } from '@/lib/supabase/service'
import { STRIPE_PLANS } from '@/lib/constants/stripe-plans'
import { FOUNDER_TOTAL_SEATS } from '@/lib/constants/founder'

/** Places restantes au tarif fondateur, lues dans la base (abonnés en cours) */
export async function getFounderRemaining(): Promise<number> {
  try {
    const { count } = await getServiceClient()
      .from('profiles')
      .select('id', { count: 'exact', head: true })
      .in('stripe_price_id', [STRIPE_PLANS.STANDARD_FOUNDING_MONTHLY, STRIPE_PLANS.STANDARD_FOUNDING_YEARLY].filter(Boolean) as string[])
      .in('stripe_subscription_status', ['active', 'trialing'])
    return Math.max(0, FOUNDER_TOTAL_SEATS - (count ?? 0))
  } catch {
    return FOUNDER_TOTAL_SEATS // ne bloque jamais la page
  }
}
