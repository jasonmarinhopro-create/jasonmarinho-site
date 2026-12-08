'use client'

import { PaperPlaneTilt, Books } from '@phosphor-icons/react/dist/ssr'
import HubTabBar from '@/components/layout/HubTabBar'

// Onglets de « Mes messages » (08/12/2026) : les messages à envoyer, tirés
// des réservations, puis la bibliothèque complète des modèles.
export default function MessagesTabBar({ vue }: { vue: 'envoyer' | 'modeles' }) {
  return (
    <HubTabBar
      label="Onglets Mes messages"
      tabs={[
        { href: '/dashboard/gabarits', label: 'À envoyer', hint: 'Le bon message, au bon moment', Icon: PaperPlaneTilt, active: vue === 'envoyer' },
        { href: '/dashboard/gabarits?vue=modeles', label: 'Tous les modèles', hint: 'Bibliothèque et tes versions', Icon: Books, active: vue === 'modeles' },
      ]}
    />
  )
}
