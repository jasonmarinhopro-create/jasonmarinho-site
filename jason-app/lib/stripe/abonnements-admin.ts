import 'server-only'
// Dates des abonnements pour l'admin (27/12/2026) : prochain renouvellement et
// résiliation programmée, lues chez Stripe en une liste, gardées 10 minutes.
// Lecture seule. Stripe lent ou en panne : rien d'affiché, la page s'ouvre.
import { unstable_cache } from 'next/cache'
import { stripe } from '@/lib/stripe/client'
import { echeanceDe, type Echeance } from './echeance'

const lire = unstable_cache(async (): Promise<Record<string, Echeance>> => {
  const out: Record<string, Echeance> = {}
  let apres: string | undefined
  for (let page = 0; page < 10; page++) {
    const r = await stripe.subscriptions.list({ limit: 100, ...(apres ? { starting_after: apres } : {}) })
    for (const s of r.data) out[s.id] = echeanceDe(s)
    if (!r.has_more || !r.data.length) break
    apres = r.data[r.data.length - 1].id
  }
  return out
}, ['admin-abonnements-echeances-v1'], { revalidate: 600 })

export async function echeancesAbonnements(maxMs = 2500): Promise<Record<string, Echeance>> {
  let t: ReturnType<typeof setTimeout> | undefined
  try {
    return await Promise.race([
      lire().catch(() => ({})),
      new Promise<Record<string, Echeance>>(ok => { t = setTimeout(() => ok({}), maxMs) }),
    ])
  } finally { clearTimeout(t) }
}
