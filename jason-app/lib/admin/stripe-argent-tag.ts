// Mémoire de « L'argent reçu sur Stripe » (page Ventes) : quels événements du
// webhook la rendent périmée. Sans import, pour rester léger dans le webhook.
export const TAG_STRIPE_ARGENT = 'admin-stripe-argent'
export const changeLArgent = (type: string): boolean =>
  type === 'checkout.session.completed' || type === 'payment_intent.succeeded' || type === 'invoice.payment_failed' || type.startsWith('customer.subscription.')
