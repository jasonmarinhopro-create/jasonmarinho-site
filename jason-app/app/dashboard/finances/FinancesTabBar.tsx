'use client'

import { usePathname, useSearchParams } from 'next/navigation'
import { Wallet, Receipt, Bed, Scales } from '@phosphor-icons/react/dist/ssr'
import HubTabBar from '@/components/layout/HubTabBar'

/**
 * Onglets de /dashboard/finances/*. La période (?periode=) suit l'utilisateur
 * entre Revenus, Journal et Performances. Style commun (HubTabBar, 23/11/2026).
 */
const TABS = [
  { href: '/dashboard/finances/revenus',      label: 'Mon argent',   hint: 'Ce qu’il te reste vraiment',    Icon: Wallet,    periode: true },
  { href: '/dashboard/finances/journal',      label: 'Journal',      hint: 'Recettes et dépenses',          Icon: Receipt,     periode: true },
  { href: '/dashboard/finances/performances', label: 'Remplissage',  hint: 'Tes nuits louées, tes prix',    Icon: Bed,         periode: true },
  { href: '/dashboard/finances/fiscalite',    label: 'Impôts',       hint: 'Combien garder de côté',        Icon: Scales,      periode: false },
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
