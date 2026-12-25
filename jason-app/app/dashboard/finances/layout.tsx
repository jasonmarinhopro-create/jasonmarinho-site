import { Suspense } from 'react'
import FinancesTabBar from './FinancesTabBar'

/**
 * « Mes finances » : onglets dans l'en-tête. Le logement affiché est dit en
 * haut de chaque onglet (ScopeChip, 25/12/2026), comme dans le reste de l'app.
 */
export default function FinancesLayout({ children }: { children: React.ReactNode }) {
  return (
    <div>
      <Suspense fallback={null}>
        <FinancesTabBar />
      </Suspense>
      {children}
    </div>
  )
}
