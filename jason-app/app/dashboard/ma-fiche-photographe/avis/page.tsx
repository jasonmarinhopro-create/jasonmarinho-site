import ProAvisPage from '@/components/pros/avis/ProAvisPage'

export const metadata = { title: 'Mes avis' }
export const dynamic = 'force-dynamic'

export default function Page({ searchParams }: { searchParams?: { id?: string } }) {
  return <ProAvisPage metier="photographe" searchParams={searchParams} />
}
