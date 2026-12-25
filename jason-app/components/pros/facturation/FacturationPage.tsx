// Page « Facturation » des pros (refonte du 25/12/2026, maquette validée par
// Jason). L'app fait les devis ; les factures se font dans une plateforme
// agréée (Tiime, Indy, celle du comptable ou l'outil du pro).
import { redirect } from 'next/navigation'
import { getAuthIdentity } from '@/lib/supabase/auth-user'
import { FISCAL_PARAMS_2026 } from '@/lib/lcd/fiscal-params'
import { EMPTY_PROFILE } from '@/lib/pros/billing'
import { getProOwnerForPage, loadBillingProfile, loadDevisAcceptes } from '@/lib/pros/billing-server'
import { METIERS, type ProKind } from '@/lib/pros/metiers'
import { parisToday } from '@/lib/stripe/deposit-window'
import AutresBesoins from './AutresBesoins'
import FacturationView from './FacturationView'

export default async function FacturationPage({ kind }: { kind: ProKind }) {
  const user = await getAuthIdentity()
  if (!user) redirect(`/auth/login?as=${METIERS[kind].slug}`)
  const owner = await getProOwnerForPage(kind)
  const [{ profile }, { devis, suivi }] = owner
    ? await Promise.all([loadBillingProfile(kind, owner), loadDevisAcceptes(kind, owner)])
    : [{ profile: EMPTY_PROFILE }, { devis: [], suivi: false }]
  return (
    <FacturationView
      autres={<AutresBesoins />}
      kind={kind} devisInitiaux={devis} suivi={suivi} jour={parisToday()}
      outil={{ a: profile.has_invoicing_tool, nom: profile.invoicing_tool }}
      tva={profile.vat_mode === 'tva'} societe={profile.legal_form === 'societe'}
      seuils={{ tva: FISCAL_PARAMS_2026.tva.seuilServices, micro: FISCAL_PARAMS_2026.microBic.classe.plafond }}
    />
  )
}
