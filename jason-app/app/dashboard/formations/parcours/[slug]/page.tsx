// Ancienne page d'un parcours : ouvre l'onglet Parcours sur celui-ci
import { redirect } from 'next/navigation'

export default function ParcoursSlugPage({ params }: { params: { slug: string } }) {
  redirect(`/dashboard/formations?onglet=parcours&p=${encodeURIComponent(params.slug)}`)
}
