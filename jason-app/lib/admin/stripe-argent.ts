// L'argent de Guidhôte chez Stripe (27/12/2026) : mouvements du compte
// principal et abonnements actifs. SERVER ONLY, lecture seule. Les loyers des
// hôtes vont sur leurs propres comptes : ils n'apparaissent pas ici.
import 'server-only'
import type Stripe from 'stripe'
import { unstable_cache } from 'next/cache'
import { getStripe } from '@/lib/stripe/client'
import { jourParis, mouvements, type Mouvement } from './compta'
import { TAG_STRIPE_ARGENT } from './stripe-argent-tag'

const OPT = { timeout: 8000, maxNetworkRetries: 1 }
export interface AboStripe { userId: string | null; metier: 'photographe' | 'menage' | 'depannage' | 'hote'; prix: number; mensuel: boolean; fin: string; sArrete: boolean; retard: boolean }
export interface ArgentStripe { mvts: Mouvement[]; solde: number; abos: AboStripe[]; /** Jour de la lecture (Paris) */ lu: string }

const metier = (m: Stripe.Metadata): AboStripe['metier'] => m.photographer_id ? 'photographe' : m.cleaner_id ? 'menage' : Object.keys(m).some(k => k.startsWith('depannage')) ? 'depannage' : 'hote'

// Une fois par semaine (Jason, 27/12/2026), et tout de suite après un paiement
// ou un changement d'abonnement (webhook Stripe) ou le bouton « Relire ».
// Lève en cas d'échec : unstable_cache ne garde que les réussites
const lire = unstable_cache(async (): Promise<ArgentStripe> => {
  const s = getStripe()
  const depuis = Math.floor(Date.now() / 1000) - 400 * 86_400
  const [bt, abos, solde] = await Promise.all([
    s.balanceTransactions.list({ limit: 100, created: { gte: depuis } }, OPT).autoPagingToArray({ limit: 5000 }),
    s.subscriptions.list({ limit: 100 }, OPT).autoPagingToArray({ limit: 2000 }),
    s.balance.retrieve({}, OPT),
  ])
  const eur = (l: Stripe.Balance.Available[] | Stripe.Balance.Pending[]) => l.reduce((t, x) => t + (x.currency === 'eur' ? x.amount : 0), 0)
  return {
    lu: jourParis(new Date()),
    mvts: bt.filter(t => t.currency === 'eur').flatMap(mouvements),
    solde: (eur(solde.available) + eur(solde.pending)) / 100,
    abos: abos.filter(a => ['active', 'trialing', 'past_due'].includes(a.status)).map(a => {
      const i = a.items.data[0]
      return {
        userId: a.metadata.user_id ?? null, metier: metier(a.metadata), prix: (i?.price.unit_amount ?? 0) / 100, mensuel: i?.price.recurring?.interval === 'month',
        fin: i ? jourParis(new Date(i.current_period_end * 1000)) : '', sArrete: a.cancel_at_period_end || !!a.cancel_at, retard: a.status === 'past_due',
      }
    }),
  }
}, ['admin-stripe-argent-v2'], { revalidate: 7 * 86_400, tags: [TAG_STRIPE_ARGENT] })

/** null : Stripe ne répond pas, la page l'écrit au lieu d'afficher zéro */
export async function argentStripe(): Promise<ArgentStripe | null> {
  try { return await lire() } catch (e) { console.warn('[ventes] Stripe illisible', e instanceof Error ? e.name : ''); return null }
}

/** Livre des recettes : une ligne par encaissement, avec le nom du client. Jamais envoyé à la page, seulement dans le fichier. */
export async function recettesStripe(an: number): Promise<Array<{ jour: string; client: string; nature: string; reference: string; montant: number; moyen: string }>> {
  const borne = (a: number) => Math.floor(Date.UTC(a, 0, 1) / 1000)
  const bt = await getStripe().balanceTransactions.list({ limit: 100, created: { gte: borne(an) - 7200, lt: borne(an + 1) }, expand: ['data.source'] }, OPT).autoPagingToArray({ limit: 5000 })
  return bt.filter(t => t.currency === 'eur').flatMap(t => mouvements(t).filter(m => m.type === 'recette' && m.jour.startsWith(String(an))).map(m => {
    const src = t.source && typeof t.source === 'object' ? t.source : null
    const ch = src?.object === 'charge' ? src : null
    return {
      jour: m.jour, client: ch?.billing_details.name ?? '', reference: src?.id ?? t.id, montant: m.cents / 100, moyen: ch ? 'Carte (Stripe)' : 'Stripe',
      nature: t.reporting_category === 'charge' ? 'Abonnement' : t.reporting_category === 'platform_earning' ? 'Commission sur un loyer en ligne' : m.cents < 0 ? 'Remboursement' : 'Autre',
    }
  })).sort((a, b) => a.jour.localeCompare(b.jour))
}
