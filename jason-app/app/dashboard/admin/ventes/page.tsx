import { Suspense } from 'react'
import { redirect } from 'next/navigation'
import { getProfile } from '@/lib/queries/profile'
import { loadVentes } from '@/lib/admin/sales-load'
import { affiliateEarnings } from '@/lib/admin/overview-hub'
import { getAffilaeOverview } from '@/lib/affiliation/affilae'
import { getPartnerStackOverview } from '@/lib/affiliation/partnerstack'
import { perfTimer } from '@/lib/perf/server-timing'
import VentesView from './VentesView'

export const metadata = { title: 'Ventes, Admin' }
export const dynamic = 'force-dynamic'

export default async function VentesPage() {
  const profile = await getProfile()
  if (!profile) redirect('/auth/login')
  if (profile.role !== 'admin') redirect('/dashboard')

  const t = perfTimer('/dashboard/admin/ventes')
  const data = await loadVentes()
  t.done()
  return <VentesView data={data} partenaires={<Suspense fallback={<><b>…</b><i>gagnés en tout</i></>}><Partenaires /></Suspense>} />
}

// Appels externes gardés 10 min : la page s'affiche sans les attendre
async function Partenaires() {
  const [a, p] = await Promise.all([getAffilaeOverview().catch(() => null), getPartnerStackOverview().catch(() => null)])
  const e = affiliateEarnings(a?.state === 'ok' ? a.summary.totals : null, p?.state === 'ok' ? p.summary.totals : null)
  if (!e) return <><b>?</b><i>illisible pour l’instant</i></>
  const euro = (c: number) => (c / 100).toLocaleString('fr-FR', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 }).replace(/\u202f/g, '\u00a0')
  return <><b>{euro(e.earnedCents)}</b><i>{e.pendingCents ? `gagnés, ${euro(e.pendingCents)} en attente` : 'gagnés en tout'}</i></>
}
