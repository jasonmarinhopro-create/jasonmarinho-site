// Haut de Ma fiche : plus aucune carte (22/12/2026, Jason : « on se concentre
// sur la fiche »). Le lien, les vues et les statistiques sont sur l'Accueil.
// Reste le badge pour le site du pro, fermé tant qu'on n'arrive pas par
// #badge-site, et l'aperçu réservé à l'admin.
import type { ReactNode } from 'react'
import BadgeSiteCard from '@/components/pros/BadgeSiteCard'
import { badgeMetier } from '@/lib/pros/badge'

export default function FicheOverview({ publicUrl, isActive, displayName, metier, adminSlot }: {
  publicUrl: string | null
  isActive: boolean
  displayName: string
  adminSlot?: ReactNode
  metier: string
}) {
  return (
    <>
      {isActive && publicUrl && badgeMetier(metier) && <BadgeSiteCard metier={badgeMetier(metier)!} ficheUrl={publicUrl} nom={displayName} />}
      {adminSlot && <div style={{ marginBottom: 18 }}>{adminSlot}</div>}
    </>
  )
}
