import { redirect } from 'next/navigation'
import { getProfile } from '@/lib/queries/profile'
import { loadHealth } from '@/lib/admin/health-load'
import { perfTimer } from '@/lib/perf/server-timing'
import SanteView from './SanteView'

export const metadata = { title: 'État de santé, Admin' }
export const dynamic = 'force-dynamic'

export default async function SantePage() {
  const profile = await getProfile()
  if (!profile) redirect('/auth/login')
  if (profile.role !== 'admin') redirect('/dashboard')

  const t = perfTimer('/dashboard/admin/sante')
  const { checks, at } = await loadHealth()
  t.done()

  const checkedAt = new Date(at).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Paris' })
  // Même marge que les autres pages admin (Vue d'ensemble, Membres)
  return (
    <div style={{ padding: '20px var(--dash-page-px) 48px', width: '100%' }}>
      <SanteView checks={checks} checkedAt={checkedAt} />
    </div>
  )
}
