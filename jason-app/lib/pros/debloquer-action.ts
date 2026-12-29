'use server'
// Bouton « Débloquer » des demandes verrouillées (offre des pros, 06/12/2026) :
// une fiche gratuite prend l'abonnement Standard (79,98 € TTC par an). Le
// webhook Stripe (lib/pros/activate.ts) passe la fiche en Standard et débloque
// ses demandes de moins de 30 jours non fermées (debloquer_demandes).
import { getServiceClient } from '@/lib/supabase/service'
import { getAuthUser } from '@/lib/supabase/auth-user'
import { stripe } from '@/lib/stripe/client'
import { fermerAutresPaiements } from '@/lib/pros/doublons'
import { checkoutCustomer } from '@/lib/stripe/customer'
import { logger } from '@/lib/logger'
import { METIERS, isProKind } from './metiers'
import { remiseFilleul } from '@/lib/parrainage/serveur'
import { PAGE_ABONNEMENT } from '@/lib/stripe/page-paiement'

const log = logger('pros/debloquer')
const APP_URL = 'https://app.guidhote.fr'

export async function debloquerDemandes(kind: string): Promise<{ checkoutUrl?: string; info?: string; error?: string }> {
  if (!isProKind(kind)) return { error: 'Métier inconnu.' }
  const m = METIERS[kind]
  const user = await getAuthUser()
  if (!user) return { error: 'Connecte-toi pour débloquer tes demandes.' }
  const priceId = process.env[m.stripeStandard] || ''
  if (!priceId) {
    log.error('price_id Standard manquant', { kind })
    return { error: 'Paiement indisponible pour le moment. Écris à contact@guidhote.fr.' }
  }
  const db = getServiceClient()
  const { data: fiche } = await db.from(m.table).select('id, email, tier, status, user_id').eq('user_id', user.id).maybeSingle()
  if (!fiche) return { error: 'Aucune fiche rattachée à ce compte.' }
  if (fiche.tier !== 'gratuit') return { info: 'Ton abonnement est déjà en place : tes demandes arrivent en entier.' }
  if (fiche.status !== 'active') return { error: 'Ta fiche n’est pas active. Écris à contact@guidhote.fr.' }

  // Jamais deux abonnements : un paiement déjà fait dont le webhook n'est pas encore arrivé
  try {
    const found = await stripe.subscriptions.search({ query: `metadata['${m.idColumn}']:'${fiche.id}'`, limit: 5 })
    if (found.data.some(s => s.status === 'active' || s.status === 'trialing')) {
      return { info: 'Ton paiement est bien reçu : tes demandes se débloquent dans quelques minutes.' }
    }
  } catch (e) {
    log.warn('recherche des abonnements indisponible', e)
  }

  const metadata = { [m.idColumn]: fiche.id as string, tier: 'standard', origine: 'gratuit', user_id: user.id }
  // Filleul d'un parrain (06/12/2026) : 20 % sur sa première année Standard (pas de code promo en plus)
  const coupon = await remiseFilleul(kind, fiche.id as string)
  try {
    const client = await checkoutCustomer({ email: (fiche.email as string) || user.email, userId: user.id })
    // Double clic ou deux onglets : la même page de paiement (clé d'idempotence d'une minute)
    const session = await stripe.checkout.sessions.create({
      mode: 'subscription',
      ...PAGE_ABONNEMENT,
      ...client,
      line_items: [{ price: priceId, quantity: 1 }],
      success_url: `${APP_URL}${m.espace}/demandes?debloque=1`,
      cancel_url: `${APP_URL}${m.espace}/demandes`,
      locale: 'fr',
      ...(coupon ? { discounts: [{ coupon }] } : { allow_promotion_codes: true }),
      metadata,
      subscription_data: { metadata },
    }, { idempotencyKey: `paiement-pro-${fiche.id as string}-${priceId}${coupon ? '-' + coupon : ''}-${Math.floor(Date.now() / 60_000)}` })
    // Une seule page de paiement ouverte par fiche : les autres sont fermées
    await fermerAutresPaiements(stripe, 'customer' in client ? client.customer : undefined, m.idColumn, fiche.id as string, session.id).catch(e => log.warn('fermeture des autres paiements', e))
    if (!session.url) return { error: 'Stripe n’a pas renvoyé de page de paiement. Réessaie.' }
    return { checkoutUrl: session.url }
  } catch (e) {
    log.error('création du paiement', e)
    return { error: 'Impossible d’ouvrir le paiement Stripe. Réessaie ou écris à contact@guidhote.fr.' }
  }
}
