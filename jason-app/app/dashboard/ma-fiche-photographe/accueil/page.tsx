import ApercuPro from '@/components/pros/apercu/ApercuPro'
import ProAccueil from '@/components/pros/accueil/ProAccueil'

export const metadata = { title: 'Accueil, Photographe' }
export const dynamic = 'force-dynamic'

export default function Page({ searchParams }: { searchParams?: { id?: string } }) {
  // Vue admin (?id=) : noms et messages masqués
  if (searchParams?.id) return <ApercuPro kind="photographer" id={searchParams.id} page="accueil" />
  return <ProAccueil kind="photographer" />
}
