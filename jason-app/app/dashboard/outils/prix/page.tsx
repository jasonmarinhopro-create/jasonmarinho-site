import { chargerOutils, netDeDepart } from '../_ui/charge'
import Prix from './Prix'

export const metadata = { title: 'Mes prix, Outils' }

export default async function Page({ searchParams }: { searchParams: { logement?: string } }) {
  const d = await chargerOutils(searchParams.logement)
  return <Prix logements={d.logements.map(l => ({ ...l, depart: netDeDepart(l, d.taux.airbnb) }))} actif={d.actif} taux={d.taux} />
}
