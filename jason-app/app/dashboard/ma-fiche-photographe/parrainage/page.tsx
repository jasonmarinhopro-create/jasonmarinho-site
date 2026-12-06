import ProParrainagePage from '@/components/pros/parrainage/ProParrainagePage'

export const metadata = { title: 'Parrainage' }
export const dynamic = 'force-dynamic'

export default function Page({ searchParams }: { searchParams?: { id?: string } }) {
  return <ProParrainagePage metier="photographe" searchParams={searchParams} />
}
