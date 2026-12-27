import { chargerOutils } from '../_ui/charge'
import Taxe from './Taxe'

export const metadata = { title: 'Taxe de séjour, Outils' }

const entier = (v: string | undefined, min: number, max: number) => { const n = Math.round(Number(v)); return v && Number.isFinite(n) && n >= min && n <= max ? n : null }

export default async function Page({ searchParams: s }: { searchParams: { logement?: string; adultes?: string; nuits?: string; prix?: string } }) {
  const d = await chargerOutils(s.logement)
  return <Taxe logements={d.logements} actif={d.actif} adultes={entier(s.adultes, 1, 30)} nuits={entier(s.nuits, 1, 365)} prix={entier(s.prix, 1, 10000)} />
}
