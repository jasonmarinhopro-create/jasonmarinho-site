import { getActiveProperty } from '@/lib/queries/active-property'
import { BEAUCOUP } from '@/lib/logements/liste'
import CalendrierTabBar from './CalendrierTabBar'

// Onglets Calendrier / Ménage dans le layout (30/11/2026) : ils restent en
// place pendant le changement d'onglet, la pastille glisse au lieu de
// disparaître le temps que la page suivante charge.
export default async function CalendrierLayout({ children }: { children: React.ReactNode }) {
  const { allProperties } = await getActiveProperty()
  return (
    <>
      <CalendrierTabBar jour={allProperties.length >= BEAUCOUP} />
      {children}
    </>
  )
}
