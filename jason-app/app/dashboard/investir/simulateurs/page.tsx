import { redirect } from 'next/navigation'
import { getProfile } from '@/lib/queries/profile'
import { chargerAchat } from '@/lib/investor/charger'
import ApresImpot from './ApresImpot'

export const metadata = { title: 'Rentabilité et fiscalité, Guidhôte' }
export const dynamic = 'force-dynamic'

export default async function Page() {
  const profile = await getProfile()
  if (!profile?.userId) redirect('/auth/login')
  return <ApresImpot {...await chargerAchat(profile.userId)} />
}
