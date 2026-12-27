import { prixAffiche, simulerImpot } from '@/lib/lcd/outils'
import { anneeVille } from '@/lib/investor/apres-frais'
import { villeSeule } from '@/lib/investor/formats'
import { marcheDe } from '@/lib/investor/marche'
import { taxeADemander } from '@/lib/lcd/taxe-communes'
import { tarifDeDepart } from '@/lib/lcd/taxe-depart'
import { chargerOutils, netDeDepart } from './_ui/charge'
import OutilsView, { type OutilsData } from './OutilsView'

export const metadata = { title: 'Outils' }

/**
 * « Outils » (piste A, validée par Jason le 26/12/2026) : cinq questions, une
 * page chacune, la réponse déjà là quand l'app la connaît. Les anciennes
 * adresses (simulateurs, calculateurs, outils-impression) y renvoient.
 */
export default async function OutilsHubPage() {
  const d = await chargerOutils()
  const l = d.logements.find(x => x.id === d.actif) ?? null
  const net = netDeDepart(l, d.taux.airbnb), airbnb = l ? prixAffiche(net.net, d.taux.airbnb) : 0
  const nuit = l?.marche?.nuit ?? null, t = tarifDeDepart(l)
  const prixNuit = Math.round(l?.prix.direct ?? (l && l.an.nuits > 0 ? l.an.brut / l.an.nuits : l?.nuitMoyenne ?? nuit?.prix ?? 100))
  const pour = (nuits: number) => t.tarif > 0 ? taxeADemander({ classe: t.classe, tarif: t.tarif, plus: t.plus, prixNuit, adultes: 2, enfants: 0, nuits }).total : 0
  // La ville de l'hôte à côté de deux ou trois autres, au même nombre de pièces
  const chambres = Math.min(3, l?.chambres ?? 1), mien = l?.marche?.insee ?? null
  const villes = [mien, ...['75056', '64122', '69123', '06088'].filter(x => x !== mien)].slice(0, 4)
    .flatMap(x => { const m = marcheDe(x, chambres), a = m && anneeVille(m); return a ? [{ nom: villeSeule(a.nom), reste: Math.round(a.reste / 100) * 100, toi: x === mien }] : [] })
    .sort((a, b) => b.reste - a.reste)
  const vue: OutilsData = {
    impot: d.impot ? { ca: d.impot.ca, base: d.impot.base, social: simulerImpot({ ca: d.impot.ca, classe: d.impot.classe, tmi: 0, base: d.impot.base }).tauxSocial, annee: d.impot.annee } : null,
    prix: l && net.d !== 'vide' && net.d !== 'marche' && nuit ? { toi: airbnb, ville: nuit.prix, nomVille: l.marche!.nom, booking: prixAffiche(net.net, d.taux.booking), direct: net.net } : null,
    taxe: { total: pour(3), autres: [1, 2, 7].map(n => ({ n, total: pour(n) })), detail: t.d === 'plafond' ? `au plus, pour 2 adultes et 3 nuits à ${prixNuit} €` : t.classe ? 'pour 2 adultes et 3 nuits' : `pour 2 adultes et 3 nuits à ${prixNuit} €`, etranger: !!l && l.pays !== 'FR' },
    logement: l?.nom ?? null, villes, taille: ['studio', '2 pièces', '3 pièces', '4 pièces'][chambres], plusieurs: d.logements.length > 1,
  }
  return <OutilsView d={vue} />
}
