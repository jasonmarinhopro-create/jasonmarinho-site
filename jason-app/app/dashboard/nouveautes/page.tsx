import { redirect } from 'next/navigation'
import { getProfile } from '@/lib/queries/profile'
import { changelogFor } from '@/lib/constants/changelog'
import NouveautesView from './NouveautesView'

export default async function NouveautesPage() {
  const profile = await getProfile()
  if (!profile) redirect('/auth/login')
  return <NouveautesView entries={changelogFor(profile.masquer_annonces_formations)} />
}
