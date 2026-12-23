// Page « Mes clients » des trois métiers (serveur) : carnet, devis, demandes et
// avis du pro connecté.
import { redirect } from 'next/navigation'
import ClientsCrm, { type ClientsActions } from '@/components/pros/ClientsCrm'
import { getProOwnerForPage } from '@/lib/pros/billing-server'
import { chargerCarnet } from '@/lib/pros/carnet-server'
import { METIERS, type ProKind } from '@/lib/pros/metiers'
import { getAuthIdentity } from '@/lib/supabase/auth-user'
import { parisToday } from '@/lib/stripe/deposit-window'

export default async function ClientsPage({ kind, ...actions }: { kind: ProKind } & ClientsActions) {
  const m = METIERS[kind]
  if (!(await getAuthIdentity())) redirect(`/auth/login?as=${m.slug}`)
  const owner = await getProOwnerForPage(kind)
  if (!owner) redirect(m.espace)
  const carnet = await chargerCarnet(kind, owner.proId)
  return (
    <div style={{ padding: '20px var(--dash-page-px) 48px', width: '100%' }}>
      <ClientsCrm {...carnet} {...actions} today={parisToday()} metier={m.slug as never} espace={m.espace} signature={owner.displayName} />
    </div>
  )
}
