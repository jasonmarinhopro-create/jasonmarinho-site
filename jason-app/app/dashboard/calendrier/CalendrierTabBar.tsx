'use client'

import { usePathname } from 'next/navigation'
import { CalendarBlank, ListChecks, Broom } from '@phosphor-icons/react/dist/ssr'
import HubTabBar from '@/components/layout/HubTabBar'

// Onglets Calendrier / Ménage (sept. 2026). Le planning ménage était caché
// derrière l'icône balai de la barre d'outils du calendrier : c'est pourtant
// une tâche quotidienne (Hospitable et Superhote en font un écran à part).
// Style commun des onglets (HubTabBar, 23/11/2026).
// Réservations ajouté le 29/11/2026 (étape 3 de la barre du bas sur téléphone,
// validée par Jason) : la page garde son adresse /dashboard/reservations.
export default function CalendrierTabBar() {
  const pathname = usePathname() ?? ''
  return (
    <HubTabBar
      label="Onglets Calendrier"
      tabs={[
        { href: '/dashboard/calendrier', label: 'Calendrier', hint: 'Séjours, ménages et rendez-vous', Icon: CalendarBlank, active: pathname === '/dashboard/calendrier' },
        { href: '/dashboard/reservations', label: 'Réservations', hint: 'Toutes tes réservations en liste', Icon: ListChecks, active: pathname.startsWith('/dashboard/reservations') },
        { href: '/dashboard/calendrier/menage', label: 'Ménage', hint: 'Le planning de tes ménages', Icon: Broom, active: pathname.startsWith('/dashboard/calendrier/menage') },
      ]}
    />
  )
}
