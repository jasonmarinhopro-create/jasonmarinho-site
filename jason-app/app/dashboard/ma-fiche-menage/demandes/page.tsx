import ApercuPro from '@/components/pros/apercu/ApercuPro'
import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { getAuthIdentity } from '@/lib/supabase/auth-user'
import DemandesRecues from '@/components/pros/DemandesRecues'
import { chargerDemandesRecues } from '@/lib/pros/demandes-recues'
import { debloquerDemandes } from '@/lib/pros/debloquer-action'
import { updateContactStatus, updateContactNotes, deleteContact, addClientFromContact } from '../actions'

export const metadata = { title: 'Demandes reçues, Équipe ménage' }
export const dynamic = 'force-dynamic'

export default async function Page({ searchParams }: { searchParams?: { id?: string; debloque?: string } }) {
  // Vue admin (?id=) : noms et messages masqués
  if (searchParams?.id) return <ApercuPro kind="cleaner" id={searchParams.id} page="demandes" />
  const user = await getAuthIdentity()
  if (!user) redirect('/auth/login?as=menage')

  // Client utilisateur : la RLS (migrations 062 et 069) limite déjà la lecture
  // à la fiche, aux demandes et au carnet du pro connecté.
  const admin = await createClient()
  const { data: cleaner } = await admin
    .from('cleaners')
    .select('id, full_name, pseudo')
    .eq('user_id', user.id)
    .maybeSingle()

  if (!cleaner) redirect('/dashboard/ma-fiche-menage')

  // Aperçus verrouillés compris (offre des pros, 06/12/2026)
  const { contacts, gratuit } = await chargerDemandesRecues(admin, 'cleaner', cleaner.id)

  return (
    <div style={{ padding: '20px var(--dash-page-px) 48px', width: '100%' }}>
      <DemandesRecues
        contacts={contacts}
        gratuit={gratuit}
        onDebloquer={debloquerDemandes.bind(null, 'cleaner')}
        debloque={searchParams?.debloque === '1'}
        onUpdateStatus={updateContactStatus}
        onUpdateNotes={updateContactNotes}
        onDelete={deleteContact}
        onAddToClients={addClientFromContact}
        metier="équipe"
        quoteBase="/dashboard/ma-fiche-menage/devis"
        standalone
      />
    </div>
  )
}
