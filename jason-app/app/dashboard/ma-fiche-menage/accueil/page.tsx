import ApercuPro from '@/components/pros/apercu/ApercuPro'
import ProAccueil from '@/components/pros/accueil/ProAccueil'

export const metadata = { title: 'Accueil, Équipe ménage' }
export const dynamic = 'force-dynamic'

export default function Page({ searchParams }: { searchParams?: { id?: string } }) {
  // Vue admin (?id=) : noms et messages masqués
  if (searchParams?.id) return <ApercuPro kind="cleaner" id={searchParams.id} page="accueil" />
  return <ProAccueil kind="cleaner" />
}
