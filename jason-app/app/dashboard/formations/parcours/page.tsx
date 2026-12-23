// Ancienne page Parcours : l'onglet Parcours de l'espace Formations
import { redirect } from 'next/navigation'

export default function ParcoursPage() {
  redirect('/dashboard/formations?onglet=parcours')
}
