// Plus d'onglet Parcours (22/12/2026) : l'ancienne adresse mène à toutes les formations
import { redirect } from 'next/navigation'

export default function ParcoursPage() {
  redirect('/dashboard/formations?onglet=catalogue')
}
