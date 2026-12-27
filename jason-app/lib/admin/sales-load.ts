// Chargement de la page « Ventes » de l'admin. Appelée après vérification du
// rôle admin : service role pour compter sur tous les comptes. Calcul :
// couts.ts (testé), prix : revenue.ts.
import 'server-only'
import { getServiceClient } from '@/lib/supabase/service'
import { STRIPE_PLANS } from '@/lib/constants/stripe-plans'
import { splitDemo } from '@/lib/pros/demo'
import { hostAnnualPrice, isPaidPro, proAnnualPrice, type ProRow } from './revenue'
import { bilanMois, type Abonnement, type BilanMois, type Cout } from './couts'

export interface VentesData { bilan: BilanMois; hotes: number; pros: number; couts: Cout[]; coutsLisibles: boolean }

const MENSUELS: Array<string | null> = [STRIPE_PLANS.STANDARD_PUBLIC_MONTHLY, STRIPE_PLANS.STANDARD_FOUNDING_MONTHLY]

export async function loadVentes(): Promise<VentesData> {
  const db = getServiceClient()
  const fiches = 'user_id, tier, status, stripe_subscription_status'
  const [std, adm, ph, cl, dep, co] = await Promise.all([
    db.from('profiles').select('id, stripe_price_id').eq('plan', 'standard').neq('role', 'admin').limit(1000),
    db.from('profiles').select('id').eq('role', 'admin').limit(50),
    db.from('photographers').select(fiches).limit(1000),
    db.from('cleaners').select(fiches).limit(1000),
    db.from('depannage_pros').select(fiches).limit(1000),
    db.from('admin_couts').select('id, nom, montant, periode, detail, conseil').order('ordre').order('nom').limit(100),
  ])
  for (const r of [std, adm, ph, cl, dep]) if (r.error) throw new Error(`Lecture des ventes impossible : ${r.error.message}`)
  // Fiches d'exemple des comptes admin écartées (lib/pros/demo.ts)
  const admins = new Set((adm.data ?? []).map(a => a.id as string))
  const payes = [ph, cl, dep].flatMap(r => splitDemo((r.data ?? []) as ProRow[], admins).real).filter(isPaidPro)
  const hotes = (std.data ?? []) as Array<{ stripe_price_id: string | null }>
  const abos: Abonnement[] = [
    ...hotes.map(h => ({ annuel: hostAnnualPrice(h.stripe_price_id), paiements: MENSUELS.includes(h.stripe_price_id ?? '') ? 12 : 1 })),
    ...payes.map(p => ({ annuel: proAnnualPrice(p.tier), paiements: 1 })),
  ]
  const couts = ((co.data ?? []) as Cout[]).map(c => ({ ...c, montant: c.montant === null ? null : Number(c.montant) }))
  return { bilan: bilanMois(abos, couts), hotes: hotes.length, pros: payes.length, couts, coutsLisibles: !co.error }
}
