import { redirect } from 'next/navigation'
import { getProfile } from '@/lib/queries/profile'
import { chargerAchat } from '@/lib/investor/charger'
import Previsionnel from './Previsionnel'

export const metadata = { title: 'Estimer un bien, Guidhôte' }
export const dynamic = 'force-dynamic'

export default async function Page() {
  const profile = await getProfile()
  if (!profile?.userId) redirect('/auth/login')
  return <Previsionnel {...await chargerAchat(profile.userId)} />
}
