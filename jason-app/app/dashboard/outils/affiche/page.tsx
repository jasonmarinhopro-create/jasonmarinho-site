import { createClient } from '@/lib/supabase/server'
import { afficheDeDepart, relireAffiche } from '@/lib/affiche/types'
import { chargerOutils } from '../_ui/charge'
import AfficheEtQr from './AfficheEtQr'
import { listQrRedirects } from './actions'

export const metadata = { title: 'Affiche et QR code, Outils' }

export default async function Page({ searchParams }: { searchParams: { logement?: string } }) {
  const d = await chargerOutils(searchParams.logement)
  const supabase = await createClient()
  const [{ data }, liens] = await Promise.all([
    supabase.from('affiches').select('id, logement_id, data').eq('user_id', d.userId).order('updated_at', { ascending: false }),
    listQrRedirects(),
  ])
  const logements = d.logements.map(l => {
    const garde = (data ?? []).find(a => a.logement_id === l.id), depart = afficheDeDepart(l.affiche)
    return { ...l.affiche, afficheId: (garde?.id as string | undefined) ?? null, data: garde ? relireAffiche(garde.data, depart) : depart }
  })
  return <AfficheEtQr logements={logements} actif={d.actif} standard={d.plan !== 'decouverte'} liens={liens} />
}
