import { marchesDe, villesComparables } from '@/lib/investor/marche'
import { chargerOutils } from '../_ui/charge'
import Ville from './Ville'

export const metadata = { title: 'Une ville, Outils' }

export default async function Page({ searchParams }: { searchParams: { logement?: string } }) {
  const d = await chargerOutils(searchParams.logement)
  const l = d.logements.find(x => x.id === d.actif) ?? null
  const villes = villesComparables(), mienne = l?.marche ? marchesDe(l.marche.insee) : null
  return <Ville villes={villes} mienne={mienne} pays={l?.pays ?? 'FR'} toi={l && l.an.nuits >= 20 ? { nom: l.nom, ...l.an, menage: l.menage } : null} taille={Math.min(3, l?.chambres ?? 1)} villeToi={l?.ville ?? null} />
}
