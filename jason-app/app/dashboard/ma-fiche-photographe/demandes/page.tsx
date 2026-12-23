import { getProOwnerForPage } from '@/lib/pros/billing-server'
import ApercuPro from '@/components/pros/apercu/ApercuPro'
import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { getAuthIdentity } from '@/lib/supabase/auth-user'
import DemandesRecues from '@/components/pros/DemandesRecues'
import { chargerDemandesRecues } from '@/lib/pros/demandes-recues'
import { debloquerDemandes } from '@/lib/pros/debloquer-action'
import { updateContactStatus, updateContactNotes, deleteContact, addClientFromContact } from '../actions'

export const metadata = { title: 'Demandes reçues, Photographe' }
export const dynamic = 'force-dynamic'

export default async function Page({ searchParams }: { searchParams?: { id?: string; debloque?: string } }) {
  // Vue admin (?id=) : noms et messages masqués
  if (searchParams?.id) return <ApercuPro kind="photographer" id={searchParams.id} page="demandes" />
  const user = await getAuthIdentity()
  if (!user) redirect('/auth/login?as=photographe')

  // Client utilisateur : la RLS (migrations 062 et 069) limite déjà la lecture
  // à la fiche, aux demandes et au carnet du pro connecté.
  const admin = await createClient()
  const { data: photographer } = await admin
    .from('photographers')
    .select('id, status, is_public')
    .eq('user_id', user.id)
    .maybeSingle()

  if (!photographer) redirect('/dashboard/ma-fiche-photographe')

  // Aperçus verrouillés compris (offre des pros, 06/12/2026)
  const [{ contacts, gratuit }, owner] = await Promise.all([chargerDemandesRecues(admin, 'photographer', photographer.id), getProOwnerForPage('photographer')])

  return (
    <div style={{ padding: '20px var(--dash-page-px) 48px', width: '100%' }}>
      <DemandesRecues
        contacts={contacts}
        gratuit={gratuit}
        onDebloquer={debloquerDemandes.bind(null, 'photographer')}
        debloque={searchParams?.debloque === '1'}
        onUpdateStatus={updateContactStatus}
        onUpdateNotes={updateContactNotes}
        onDelete={deleteContact}
        onAddToClients={addClientFromContact}
        signature={owner?.displayName ?? ''}
        espace="/dashboard/ma-fiche-photographe"
        enLigne={photographer.status === 'active' && photographer.is_public !== false}
        quoteBase="/dashboard/ma-fiche-photographe/devis"
      />
    </div>
  )
}
