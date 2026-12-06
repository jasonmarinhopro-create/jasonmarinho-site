import { getServiceClient } from '@/lib/supabase/service'
import { redirect } from 'next/navigation'
import { FOUNDER_QUOTA } from '@/lib/pros/founder-seats'
import { placesFondateurPrises } from '@/lib/pros/offre-serveur'
import { getAuthIdentity } from '@/lib/supabase/auth-user'
import { ficheSansCompte } from '@/lib/pros/fiche-sans-compte'
import FicheEnAttenteRattachement from '@/components/pros/FicheEnAttenteRattachement'
import CreerFichePhotographe from './CreerFichePhotographe'

export const metadata = { title: 'Créer ma fiche photographe' }
export const dynamic = 'force-dynamic'

export default async function Page() {
  const user = await getAuthIdentity()
  if (!user) redirect('/auth/login?as=photographe')

  const admin = getServiceClient()
  // Si une fiche existe déjà pour ce compte (active ou pending), on ne rejoue
  // pas le formulaire d'inscription : redirige direct vers la fiche.
  const { data: existing } = await admin
    .from('photographers')
    .select('id, status, stripe_subscription_id')
    .eq('user_id', user.id)
    .maybeSingle()
  // Fiche déjà enregistrée, même sans paiement : on ne la supprime plus, Ma fiche
  // propose « Finaliser mon paiement » (avant : formulaire à refaire en entier).
  if (existing) redirect('/dashboard/ma-fiche-photographe')
  // Fiche détachée de son compte à cet e-mail : pas de deuxième fiche (lib/pros/fiche-sans-compte.ts)
  if (await ficheSansCompte('photographer', user.email)) return <FicheEnAttenteRattachement />

  // Pré-remplit le nom complet depuis le profile
  const { data: profile } = await admin
    .from('profiles')
    .select('full_name')
    .eq('id', user.id)
    .maybeSingle()

  // Offre des pros (06/12/2026) : places Fondateur restantes (null si le compte échoue)
  const prises = await placesFondateurPrises('photographer')
  const placesRestantes = prises === null ? null : Math.max(0, FOUNDER_QUOTA - prises)

  return (
    <CreerFichePhotographe
      email={user.email ?? ''}
      defaultFullName={profile?.full_name ?? ''}
      placesRestantes={placesRestantes}
    />
  )
}
