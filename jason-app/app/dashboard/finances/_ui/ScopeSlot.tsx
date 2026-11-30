'use client'

import { usePathname } from 'next/navigation'
import ScopeBar from './ScopeBar'

// Choix du logement pour les onglets Journal, Performances et Fiscalité
// (30/11/2026) : sur Revenus, il est dans le premier bloc de la page.
export default function ScopeSlot({ choices, activeId }: { choices: Array<{ id: string; nom: string }>; activeId: string }) {
  const pathname = usePathname() ?? ''
  if (choices.length <= 1 || pathname.startsWith('/dashboard/finances/revenus')) return null
  return (
    <div style={{ padding: '20px var(--dash-page-px) 0' }}>
      <ScopeBar choices={choices} activeId={activeId} />
    </div>
  )
}
