import ApercuPro from '@/components/pros/apercu/ApercuPro'
import { BillingHubPage } from '@/components/pros/billing/BillingPages'

export const metadata = { title: 'Devis, Photographe' }
export const dynamic = 'force-dynamic'

export default function Page({ searchParams }: { searchParams?: { id?: string } }) {
  // Vue admin (?id=) : noms et messages masqués
  if (searchParams?.id) return <ApercuPro kind="photographer" id={searchParams.id} page="devis" />
  return <BillingHubPage kind="photographer" />
}
