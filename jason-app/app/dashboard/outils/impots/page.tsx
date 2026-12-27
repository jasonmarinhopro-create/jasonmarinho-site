import { chargerOutils } from '../_ui/charge'
import Impots from './Impots'

export const metadata = { title: 'Impôts, Outils' }

export default async function Page() {
  const d = await chargerOutils()
  return <Impots connu={d.impot} portugal={d.portugal} classe={d.logements.some(l => l.etoiles > 0 || l.chambreHotes)} />
}
