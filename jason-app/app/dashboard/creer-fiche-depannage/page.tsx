import { getServiceClient } from '@/lib/supabase/service'
import { redirect } from 'next/navigation'
import { FOUNDER_QUOTA } from '@/lib/pros/founder-seats'
import { placesFondateurPrises } from '@/lib/pros/offre-serveur'
import { getAuthIdentity } from '@/lib/supabase/auth-user'
import { ficheSansCompte } from '@/lib/pros/fiche-sans-compte'
import FicheEnAttenteRattachement from '@/components/pros/FicheEnAttenteRattachement'
import { METIERS } from '@/lib/pros/metiers'
import CreerFicheDepannage from './CreerFicheDepannage'

export const metadata = { title: 'Créer ma fiche dépannage' }
export const dynamic = 'force-dynamic'

const M = METIERS.depannage

export default async function Page() {
  const user = await getAuthIdentity()
  if (!user) redirect('/auth/login?as=depannage')

  const admin = getServiceClient()
  const { data: existing } = await admin.from(M.table).select('id').eq('user_id', user.id).maybeSingle()
  if (existing) redirect(M.espace)
  // Fiche détachée de son compte à cet e-mail : pas de deuxième fiche (lib/pros/fiche-sans-compte.ts)
  if (await ficheSansCompte('depannage', user.email)) return <FicheEnAttenteRattachement />

  const [{ data: profile }, prises] = await Promise.all([
    admin.from('profiles').select('full_name, role').eq('id', user.id).maybeSingle(),
    placesFondateurPrises('depannage'),
  ])
  // Offre des pros (06/12/2026) : places Fondateur restantes (null si le compte échoue)
  const placesRestantes = prises === null ? null : Math.max(0, FOUNDER_QUOTA - prises)
  // Métier pas encore ouvert : « Bientôt » pour tous, sauf l'admin qui teste
  const bientot = !M.ouvert && profile?.role !== 'admin'

  return <CreerFicheDepannage email={user.email ?? ''} defaultFullName={profile?.full_name ?? ''} placesRestantes={placesRestantes} bientot={bientot} />
}
