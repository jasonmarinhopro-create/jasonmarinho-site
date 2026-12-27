import { notFound } from 'next/navigation'
import { getAfficheById } from '@/app/dashboard/outils/affiche/actions'
import { afficheDeDepart, relireAffiche } from '@/lib/affiche/types'
import { getProfile } from '@/lib/queries/profile'
import AfficheSeule from './AfficheSeule'

export const metadata = { title: 'Affiche', robots: { index: false } }

/** L'affiche seule, sans le reste de l'app (visible par son propriétaire, RLS) */
export default async function Page({ params }: { params: { id: string } }) {
  const [a, profile] = await Promise.all([getAfficheById(params.id), getProfile()])
  if (!a) notFound()
  return <AfficheSeule data={relireAffiche(a.data, afficheDeDepart(null))} standard={(profile?.plan ?? 'decouverte') !== 'decouverte'} />
}
