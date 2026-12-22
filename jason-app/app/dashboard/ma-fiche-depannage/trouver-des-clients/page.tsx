import ApercuPro from '@/components/pros/apercu/ApercuPro'
import TrouverClientsPage from '@/components/pros/TrouverClientsPage'

export const metadata = { title: 'Trouver des clients, Dépannage' }
export const dynamic = 'force-dynamic'

export default function Page({ searchParams }: { searchParams?: { id?: string } }) {
  // Vue admin (?id=) : noms et messages masqués
  if (searchParams?.id) return <ApercuPro kind="depannage" id={searchParams.id} page="trouver-des-clients" />
  return <TrouverClientsPage kind="depannage" />
}
