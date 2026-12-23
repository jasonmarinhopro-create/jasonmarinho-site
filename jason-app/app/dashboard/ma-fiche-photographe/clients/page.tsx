import ApercuPro from '@/components/pros/apercu/ApercuPro'
import ClientsPage from '@/components/pros/clients/ClientsPage'
import { createProClient, updateProClient, deleteProClient, importProClients, proClientRecontacte } from '../actions'

export const metadata = { title: 'Mes clients, Photographe' }
export const dynamic = 'force-dynamic'

export default function Page({ searchParams }: { searchParams?: { id?: string } }) {
  // Vue admin (?id=) : noms et messages masqués
  if (searchParams?.id) return <ApercuPro kind="photographer" id={searchParams.id} page="clients" />
  return <ClientsPage kind="photographer" onCreate={createProClient} onUpdate={updateProClient} onDelete={deleteProClient} onImport={importProClients} onRecontacte={proClientRecontacte} />
}
