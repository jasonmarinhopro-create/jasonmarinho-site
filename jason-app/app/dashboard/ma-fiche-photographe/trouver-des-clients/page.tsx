import ApercuPro from '@/components/pros/apercu/ApercuPro'
import TrouverClientsPage from '@/components/pros/TrouverClientsPage'

export const metadata = { title: 'Trouver des clients, Photographe' }
export const dynamic = 'force-dynamic'

export default function Page({ searchParams }: { searchParams?: { id?: string } }) {
  // Vue admin (?id=) : noms et messages masqués
  if (searchParams?.id) return <ApercuPro kind="photographer" id={searchParams.id} page="trouver-des-clients" />
  return <TrouverClientsPage kind="photographer" />
}
