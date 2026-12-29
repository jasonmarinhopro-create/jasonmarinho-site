'use server'
import { getServiceClient as adminClient } from '@/lib/supabase/service'
import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { stripe } from '@/lib/stripe/client'
import { STRIPE_PLANS, ALL_VALID_PRICE_IDS } from '@/lib/constants/stripe-plans'
import { invalidateProfileCache } from '@/lib/queries/profile'
import { findOrCreateCustomer } from '@/lib/stripe/customer'
import { PAGE_ABONNEMENT } from '@/lib/stripe/page-paiement'

const APP_URL = process.env.NEXT_PUBLIC_APP_URL ?? 'https://app.guidhote.fr'

// POST /api/stripe/subscribe/create
// Body: { priceId: string }
// Crée ou récupère le customer Stripe, puis crée une Checkout Session en mode subscription
export async function POST(request: NextRequest) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Non authentifié.' }, { status: 401 })

  const body = await request.json().catch(() => ({}))
  const { priceId } = body as { priceId?: string }

  if (!priceId || !ALL_VALID_PRICE_IDS.has(priceId)) {
    return NextResponse.json({ error: 'Plan invalide.' }, { status: 400 })
  }

  const db = adminClient()
  const { data: profile } = await db
    .from('profiles')
    .select('full_name, stripe_customer_id, stripe_subscription_id, stripe_subscription_status')
    .eq('id', user.id)
    .single()

  // Bloque si un abonnement est déjà vivant. On ne se limite pas à `active` :
  // un abonnement `trialing` / `past_due` / `unpaid` existe toujours côté
  // Stripe et en créer un second double-prélèverait le client. Les statuts
  // terminaux (`canceled`, `incomplete_expired`) ou `incomplete` (paiement
  // jamais finalisé) laissent au contraire re-souscrire.
  const LIVE_SUB_STATUSES = new Set(['active', 'trialing', 'past_due', 'unpaid'])
  if (
    profile?.stripe_subscription_id &&
    LIVE_SUB_STATUSES.has(profile?.stripe_subscription_status ?? '')
  ) {
    return NextResponse.json({ error: 'Abonnement déjà actif.' }, { status: 400 })
  }

  // Crée ou récupère le customer Stripe
  // Même client Stripe que ses éventuelles fiches pros (une personne = un client)
  let customerId = profile?.stripe_customer_id ?? null
  if (!customerId) {
    customerId = user.email
      ? await findOrCreateCustomer({ email: user.email, name: profile?.full_name, userId: user.id }) ?? null
      : null
    if (!customerId) {
      const customer = await stripe.customers.create({ email: user.email, name: profile?.full_name ?? undefined, metadata: { user_id: user.id } })
      customerId = customer.id
    }
    await db.from('profiles').update({ stripe_customer_id: customerId }).eq('id', user.id)
    invalidateProfileCache(user.id)
  }

  const checkoutSession = await stripe.checkout.sessions.create({
    mode: 'subscription',
    ...PAGE_ABONNEMENT,
    customer: customerId,
    line_items: [{ price: priceId, quantity: 1 }],
    success_url: `${APP_URL}/dashboard/abonnement?subscription=success`,
    cancel_url:  `${APP_URL}/dashboard/abonnement?subscription=cancel`,
    metadata: { user_id: user.id, price_id: priceId },
    subscription_data: { metadata: { user_id: user.id } },
    allow_promotion_codes: false,
    billing_address_collection: 'auto',
    locale: 'fr',
  })

  return NextResponse.json({ url: checkoutSession.url })
}
