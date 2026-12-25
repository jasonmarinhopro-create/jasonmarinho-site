'use client'

import { usePathname, useSearchParams } from 'next/navigation'
import { Wallet, Receipt, Bed, CalendarCheck } from '@phosphor-icons/react/dist/ssr'
import HubTabBar from '@/components/layout/HubTabBar'

/**
 * Onglets de /dashboard/finances/*. La période (?periode=) suit l'utilisateur
 * entre Revenus, Journal et Performances. Style commun (HubTabBar, 23/11/2026).
 */
const TABS = [
  { href: '/dashboard/finances/revenus',      label: 'Mon argent',   hint: 'Ce qu’il te reste vraiment',    Icon: Wallet,    periode: true },
  { href: '/dashboard/finances/journal',      label: 'Journal',      hint: 'Recettes et dépenses',          Icon: Receipt,     periode: true },
  { href: '/dashboard/finances/performances', label: 'Mes nuits',    hint: 'Ce qu’une nuit te laisse',      Icon: Bed,         periode: true },
  { href: '/dashboard/finances/fiscalite',    label: 'Mon année',    hint: 'Impôts, dossier, limites',      Icon: CalendarCheck,      periode: false },
]

export default function FinancesTabBar() {
  const pathname = usePathname() ?? ''
  const periode = useSearchParams()?.get('periode')
  return (
    <HubTabBar
      label="Onglets Mes finances"
      tabs={TABS.map(({ href, periode: keep, ...t }) => ({
        ...t,
        href: keep && periode ? `${href}?periode=${periode}` : href,
        prefetch: false,
        active: pathname === href || pathname.startsWith(href + '/'),
      }))}
    />
  )
}
