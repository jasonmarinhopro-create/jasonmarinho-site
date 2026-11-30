import { redirect, notFound } from 'next/navigation'
import { getProfile } from '@/lib/queries/profile'
import { loadMemberProfile } from '@/lib/admin/member-profile'
import { loadMemberActivity } from '@/lib/admin/activity-load'
import { loadMemberHost } from '@/lib/admin/member-host-load'
import { describeAcquisition } from '@/lib/acquisition/rules'
import MembreDetailUI from './MembreDetailUI'
import { perfTimer } from '@/lib/perf/server-timing'
import { Suspense } from 'react'
import MemberProStats, { MemberProStatsSkeleton } from './MemberProStats'

export const metadata = { title: 'Fiche membre, Jason Marinho' }

export default async function MembreDetailPage({ params }: { params: { id: string } }) {
  // getProfile : session et profil déjà lus par le layout (dédupliqués)
  const timer = perfTimer('page /dashboard/admin/membres/[id]')
  const me = await getProfile()
  if (!me) redirect('/auth/login')
  if (me.role !== 'admin') redirect('/dashboard')
  if (!/^[0-9a-f-]{36}$/i.test(params.id)) notFound()

  timer.mark('session')
  const [result, activityMap, hostData] = await Promise.all([
    loadMemberProfile(params.id),
    loadMemberActivity([params.id]).catch(() => null),
    loadMemberHost(params.id).catch(() => null),
  ])
  timer.mark('fiche membre')
  timer.done()

  if ('error' in result) notFound()

  // Normalize Supabase join result: formation relation comes as array from generic client
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const formations = (result.formations ?? []).map((f: any) => ({
    ...f,
    formation: Array.isArray(f.formation) ? (f.formation[0] ?? null) : f.formation,
  }))

  // Statistiques des fiches pros diffusées à part : Google (jusqu'à 10 s) ne retarde pas la fiche
  const proStats = Object.fromEntries(result.pros.map(r => [r.id, (
    <Suspense key={r.id} fallback={<MemberProStatsSkeleton />}>
      <MemberProStats pro={r} />
    </Suspense>
  )]))

  return (
    <>
      <div style={{ padding: '20px var(--dash-page-px) 48px', width: '100%' }}>
        <MembreDetailUI
          profile={result.profile}
          formations={formations}
          stats={result.stats}
          community={result.community}
          audits={result.audits}
          investorProjects={result.investorProjects}
          pros={result.pros}
          host={result.host}
          proStats={proStats}
          activity={activityMap?.get(params.id) ?? { lastSeenAt: null, lastAction: null }}
          hostUsage={hostData?.usage ?? null}
          provenance={hostData?.acquisition ? describeAcquisition(hostData.acquisition) : null}
          newsletter={hostData?.newsletter ?? false}
        />
      </div>
    </>
  )
}
