'use client'

import { usePathname } from 'next/navigation'
import { CalendarBlank, Broom, Sun } from '@phosphor-icons/react/dist/ssr'
import HubTabBar from '@/components/layout/HubTabBar'

// Onglets Calendrier / Ménage (sept. 2026). Le planning ménage était caché
// derrière l'icône balai de la barre d'outils du calendrier : c'est pourtant
// une tâche quotidienne (Hospitable et Superhote en font un écran à part).
// Style commun des onglets (HubTabBar, 23/11/2026).
// Réservations ajouté le 29/11/2026 (étape 3 de la barre du bas sur téléphone,
// validée par Jason), retiré le 29/11/2026 au soir (Jason : la vue Liste du
// calendrier reprend déjà les réservations). La page /dashboard/reservations
// reste (montants, filtres, création) : « + Nouvelle réservation » et Plus.
// Aujourd'hui (23/12/2026) : à partir de 5 logements seulement. En dessous, le
// panneau du jour du calendrier et l'Accueil disent déjà tout.
export default function CalendrierTabBar({ jour }: { jour: boolean }) {
  const pathname = usePathname() ?? ''
  return (
    <HubTabBar
      label="Onglets Calendrier"
      tabs={[
        ...(jour ? [{ href: '/dashboard/calendrier/jour', label: "Aujourd'hui", hint: 'Départs, ménages et arrivées du jour', Icon: Sun, active: pathname.startsWith('/dashboard/calendrier/jour') }] : []),
        { href: '/dashboard/calendrier', label: 'Calendrier', hint: 'Séjours, ménages et rendez-vous', Icon: CalendarBlank, active: pathname === '/dashboard/calendrier' },
        { href: '/dashboard/calendrier/menage', label: 'Ménage', hint: 'Le planning de tes ménages', Icon: Broom, active: pathname.startsWith('/dashboard/calendrier/menage') },
      ]}
    />
  )
}
