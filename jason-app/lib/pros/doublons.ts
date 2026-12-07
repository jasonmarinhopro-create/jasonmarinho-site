// Jamais deux abonnements pour une même fiche pro (06/12/2026, demande de Jason
// sur le bouton « Débloquer ») :
// 1. à l'ouverture d'un paiement, les autres pages de paiement encore ouvertes
//    pour la fiche sont fermées (deux onglets, double clic) ;
// 2. filet de sécurité au webhook : si deux abonnements vivants existent quand
//    même pour la fiche, le plus ancien est gardé, le nouveau est annulé tout de
//    suite et son paiement remboursé.
import type Stripe from 'stripe'

const VIVANTS = new Set(['active', 'trialing', 'past_due'])

/** Abonnements en trop d'une fiche : tous les vivants sauf le plus ancien */
export function abonnementsEnTrop(subs: Array<{ id: string; created: number; status: string }>): string[] {
  const vivants = [...new Map(subs.filter(s => VIVANTS.has(s.status)).map(s => [s.id, s])).values()]
    .sort((a, b) => a.created - b.created || a.id.localeCompare(b.id))
  return vivants.slice(1).map(s => s.id)
}

/** Ferme les pages de paiement encore ouvertes pour la fiche (sauf `garder`) */
export async function fermerAutresPaiements(stripe: Stripe, customer: string | undefined, metaKey: string, ficheId: string, garder: string): Promise<number> {
  if (!customer) return 0
  const open = await stripe.checkout.sessions.list({ customer, status: 'open', limit: 20 })
  let n = 0
  for (const s of open.data) {
    if (s.id === garder || s.metadata?.[metaKey] !== ficheId) continue
    await stripe.checkout.sessions.expire(s.id).then(() => n++).catch(() => {})
  }
  return n
}

/**
 * Filet de sécurité : `sub` est-il un second abonnement vivant de la fiche ?
 * Si oui, il est annulé et son paiement remboursé ; renvoie true (ne rien appliquer à la fiche).
 * `connus` : abonnement enregistré sur la fiche (la recherche Stripe a jusqu'à une minute de retard).
 */
export async function annulerSiDoublon(stripe: Stripe, metaKey: string, ficheId: string, sub: { id: string }, connus: Array<string | null | undefined>): Promise<boolean> {
  const found = await stripe.subscriptions.search({ query: `metadata['${metaKey}']:'${ficheId}'`, limit: 20 }).then(r => r.data).catch(() => [] as Stripe.Subscription[])
  const ids = new Set(found.map(s => s.id))
  const extra: Stripe.Subscription[] = []
  for (const id of new Set([sub.id, ...connus].filter((x): x is string => !!x && !ids.has(x)))) {
    const s = await stripe.subscriptions.retrieve(id).catch(() => null)
    if (s) extra.push(s)
  }
  const tous: Stripe.Subscription[] = [...found, ...extra]
    .filter(s => s.metadata?.[metaKey] === ficheId || s.id === sub.id || connus.includes(s.id))
  if (!abonnementsEnTrop(tous).includes(sub.id)) return false
  const annule = await stripe.subscriptions.cancel(sub.id, { prorate: false, expand: ['latest_invoice'] })
  const inv = annule.latest_invoice && typeof annule.latest_invoice !== 'string' ? annule.latest_invoice : null
  if (inv?.id && inv.status === 'paid' && inv.amount_paid > 0) {
    const pays = await stripe.invoicePayments.list({ invoice: inv.id, limit: 5 })
    for (const p of pays.data) {
      const pi = p.payment?.payment_intent
      const piId = typeof pi === 'string' ? pi : pi?.id
      if (piId && p.status === 'paid') await stripe.refunds.create({ payment_intent: piId, reason: 'duplicate' }, { idempotencyKey: `doublon-${sub.id}-${piId}` })
    }
  }
  return true
}
