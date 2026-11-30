import { Suspense } from 'react'
import FinancesTabBar from './FinancesTabBar'
import ScopeSlot from './_ui/ScopeSlot'
import { getActiveProperty, ALL_PROPERTIES } from '@/lib/queries/active-property'

/**
 * « Mes finances » : onglets dans l'en-tête, choix du logement (plusieurs
 * logements) au-dessus des onglets Journal, Performances et Fiscalité ; sur
 * Revenus, il est dans le premier bloc (version B du 30/11/2026).
 */
export default async function FinancesLayout({ children }: { children: React.ReactNode }) {
  const active = await getActiveProperty()
  const choices = active.allProperties.map(p => ({ id: p.id, nom: p.nom }))
  const activeId = active.propertyId === ALL_PROPERTIES && choices.length === 1 ? choices[0].id : active.propertyId

  return (
    <div>
      {/* 23/11/2026 : onglets en haut à gauche, puis le bandeau (comme
          S'informer et les autres espaces, HubTabBar). */}
      <Suspense fallback={<div style={{ height: 66 }} />}>
        <FinancesTabBar />
      </Suspense>
      {/* Bandeau vert retiré le 30/11/2026 (version B validée par Jason) :
          il répétait les chiffres de la page. */}
      <ScopeSlot choices={choices} activeId={activeId} />
      {children}
    </div>
  )
}
