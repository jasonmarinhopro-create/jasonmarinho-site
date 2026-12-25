import { redirect } from 'next/navigation'
import { getProfile } from '@/lib/queries/profile'
import { chargerAchat } from '@/lib/investor/charger'
import { marchesDe, villesComparables } from '@/lib/investor/marche'
import Villes from './Villes'

export const metadata = { title: 'Comparer les villes, Guidhôte' }
export const dynamic = 'force-dynamic'

export default async function Page() {
  const profile = await getProfile()
  if (!profile?.userId) redirect('/auth/login')
  const { situation, biens, indisponible } = await chargerAchat(profile.userId)
  const vise = (biens.find(b => b.bien.vise) ?? biens[0])?.bien
  const mienne = vise?.code_insee ? marchesDe(vise.code_insee) : null
  return <Villes villes={villesComparables()} mienne={mienne?.[0].prixM2 ? mienne : null} situation={situation} tailleDepart={vise ? Math.min(3, vise.chambres) : 1} indisponible={indisponible} />
}
