import ApercuPro from '@/components/pros/apercu/ApercuPro'
import JournalPro from '@/components/actualites/JournalPro'

export const metadata = { title: 'Actualités photo & vidéo, Guidhôte' }
export const dynamic = 'force-dynamic'

export default function Page({ searchParams }: { searchParams?: { id?: string } }) {
  // Vue admin (?id=) : noms et messages masqués
  if (searchParams?.id) return <ApercuPro kind="photographer" id={searchParams.id} page="actualites" />
  return <JournalPro metier="photographe" />
}
