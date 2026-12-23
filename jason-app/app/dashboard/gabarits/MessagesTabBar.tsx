'use client'

import { PaperPlaneTilt, PencilSimple } from '@phosphor-icons/react/dist/ssr'
import HubTabBar from '@/components/layout/HubTabBar'

// Onglets de « Mes messages » (24/12/2026) : ce qui part aujourd'hui, et les
// textes de l'hôte.
export default function MessagesTabBar({ vue }: { vue: 'envoyer' | 'textes' }) {
  return (
    <HubTabBar
      label="Onglets Mes messages"
      tabs={[
        { href: '/dashboard/gabarits', label: 'À envoyer', hint: 'Le bon message, au bon moment', Icon: PaperPlaneTilt, active: vue === 'envoyer' },
        { href: '/dashboard/gabarits?vue=textes', label: 'Mes textes', hint: 'Écris-les une fois', Icon: PencilSimple, active: vue === 'textes' },
      ]}
    />
  )
}
