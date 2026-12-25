'use client'

import { usePathname } from 'next/navigation'
import { CalendarCheck, MagnifyingGlass, UsersThree } from '@phosphor-icons/react/dist/ssr'
import HubTabBar from '@/components/layout/HubTabBar'

// Trouver des voyageurs : trois onglets (25/12/2026, maquette validée par Jason).
export default function VisibiliteTabBar() {
  const pathname = usePathname() ?? ''
  const on = (href: string) => pathname === href || pathname.startsWith(href + '/')
  return (
    <HubTabBar
      label="Onglets Trouver des voyageurs"
      tabs={[
        { href: '/dashboard/visibilite', label: 'Cette semaine', hint: 'Les nuits à remplir et ton message', Icon: CalendarCheck, active: pathname === '/dashboard/visibilite' },
        { href: '/dashboard/visibilite/facebook', label: 'Groupes', hint: 'Publier là où des voyageurs cherchent', Icon: UsersThree, active: on('/dashboard/visibilite/facebook') },
        { href: '/dashboard/visibilite/google', label: 'Google', hint: 'Ta fiche Google, un point à la fois', Icon: MagnifyingGlass, active: on('/dashboard/visibilite/google') },
      ]}
    />
  )
}
