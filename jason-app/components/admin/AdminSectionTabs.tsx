'use client'

import { usePathname } from 'next/navigation'
import { ShieldCheck, ChatCircleText, UsersThree, Briefcase, PaperPlaneTilt, EnvelopeSimple } from '@phosphor-icons/react/dist/ssr'
import HubTabBar from '@/components/layout/HubTabBar'

/**
 * Onglets des pages admin regroupées (18/11/2026, maquette validée par Jason) :
 * une entrée du menu = un sujet, les pages du sujet en onglets. Affichés
 * seulement sur les pages d'entrée (pas sur une fiche membre ou une fiche pro).
 * Trafic & SEO : son propre accueil en cartes (admin/_trafic/Accueil.tsx, 27/12/2026).
 * Pros : une seule page à onglets par métier (/dashboard/admin/pros, 24/11/2026).
 */
type Tab = { href: string; label: string; court?: string; hint: string; Icon: typeof ShieldCheck }
const SECTIONS: Array<{ label: string; tabs: Tab[] }> = [
  {
    label: 'QG demandes',
    tabs: [
      { href: '/dashboard/admin/qg', label: 'QG', hint: 'Demandes à traiter', Icon: ShieldCheck },
      { href: '/dashboard/admin/suivi', label: 'Résultats et avis', hint: 'Les hôtes trouvent-ils leur pro ?', Icon: ChatCircleText },
    ],
  },
  {
    label: 'Hôtes',
    tabs: [
      { href: '/dashboard/admin/membres', label: 'Hôtes', hint: 'Tous les comptes hôtes', Icon: UsersThree },
      { href: '/dashboard/admin/investisseurs', label: 'Investisseurs', hint: 'Comptes investisseurs', Icon: Briefcase },
    ],
  },
  {
    label: 'Prospection',
    tabs: [
      { href: '/dashboard/admin/prospection', label: 'Ma prospection', hint: 'E-mails envoyés aux pros', Icon: PaperPlaneTilt },
      { href: '/dashboard/admin/prospection/emails', label: 'E-mails de la plateforme', court: 'E-mails', hint: 'Les e-mails envoyés aux membres', Icon: EnvelopeSimple },
    ],
  },
]

export default function AdminSectionTabs() {
  const pathname = usePathname() ?? ''
  const section = SECTIONS.find(s => s.tabs.some(t => t.href === pathname))
  if (!section) return null
  return <HubTabBar label={section.label} tabs={section.tabs.map(t => ({ ...t, active: t.href === pathname }))} />
}
