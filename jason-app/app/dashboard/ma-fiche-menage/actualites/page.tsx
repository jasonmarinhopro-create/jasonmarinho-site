import ApercuPro from '@/components/pros/apercu/ApercuPro'
import ActualitesScreen from '@/components/actualites/ActualitesScreen'

export const metadata = { title: 'Actualités ménage, Guidhôte' }
export const dynamic = 'force-dynamic'

export default function Page({ searchParams }: { searchParams?: { id?: string } }) {
  // Vue admin (?id=) : noms et messages masqués
  if (searchParams?.id) return <ApercuPro kind="cleaner" id={searchParams.id} page="actualites" />
  return <ActualitesScreen audience="menage" />
}
