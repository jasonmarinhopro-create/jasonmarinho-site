import CalendrierTabBar from './CalendrierTabBar'

// Onglets Calendrier / Ménage dans le layout (30/11/2026) : ils restent en
// place pendant le changement d'onglet, la pastille glisse au lieu de
// disparaître le temps que la page suivante charge.
export default function CalendrierLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <CalendrierTabBar />
      {children}
    </>
  )
}
