import ApercuPro from '@/components/pros/apercu/ApercuPro'
import { BillingHubPage } from '@/components/pros/billing/BillingPages'

export const metadata = { title: 'Devis, Dépannage' }
export const dynamic = 'force-dynamic'

export default function Page({ searchParams }: { searchParams?: { id?: string } }) {
  // Vue admin (?id=) : noms et messages masqués
  if (searchParams?.id) return <ApercuPro kind="depannage" id={searchParams.id} page="devis" />
  return <BillingHubPage kind="depannage" />
}
