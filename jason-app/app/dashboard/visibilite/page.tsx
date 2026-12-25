// Trouver des voyageurs, « Cette semaine » (25/12/2026, maquette validée par Jason)
import { redirect } from 'next/navigation'
import { getProfile } from '@/lib/queries/profile'
import { getActiveProperty } from '@/lib/queries/active-property'
import { MfPage } from '@/components/mf/mf'
import InlineStyle from '@/components/ui/InlineStyle'
import { TV_CSS } from './_ui/tv-css'
import { lireDonnees } from './_ui/donnees'
import Semaine from './_ui/Semaine'

export const metadata = { title: 'Trouver des voyageurs' }
export const dynamic = 'force-dynamic'

export default async function Page() {
  const [profile, active] = await Promise.all([getProfile(), getActiveProperty()])
  if (!profile?.userId) redirect('/login')
  const d = await lireDonnees(profile.userId, active.property?.id ?? null)
  if (!d.logements.some(l => l.id === d.choisi)) d.choisi = null
  return <MfPage><InlineStyle css={TV_CSS} /><Semaine key={d.choisi ?? 'tous'} d={d} /></MfPage>
}
