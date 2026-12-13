import ActualitesScreen from '@/components/actualites/ActualitesScreen'

export const metadata = { title: 'Actualités ménage, Guidhôte' }
export const dynamic = 'force-dynamic'

export default function Page() {
  return <ActualitesScreen audience="menage" />
}
