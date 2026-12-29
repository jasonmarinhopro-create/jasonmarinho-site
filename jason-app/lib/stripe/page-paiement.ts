// Réglages communs des pages de paiement d'abonnement (29/12/2026). Images et descriptions : sur les produits Stripe.
// Pros : la case « code promotionnel » reste (Jason, 29/12/2026, pour une future promo), même si elle réduit l'image à une vignette sur ordinateur.
import type Stripe from 'stripe'

export const PAGE_ABONNEMENT = {
  // Link ouvrait la page sur « Confirmez votre identité », avant même de montrer ce qu'on achète
  wallet_options: { link: { display: 'never' } },
  custom_text: { submit: { message: 'Tu peux résilier à tout moment depuis ton espace, sans frais. Une question ? contact@guidhote.fr' } },
} satisfies Partial<Stripe.Checkout.SessionCreateParams>
