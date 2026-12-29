// « Mon annonce Airbnb » (29/12/2026, maquette validée par Jason) : la faire refaire, la faire
// créer ou la corriger soi-même. Une commande passée avec l'e-mail confirmé du compte s'affiche en haut.
import { redirect } from 'next/navigation'
import { getActiveProperty } from '@/lib/queries/active-property'
import { getAuthUser } from '@/lib/supabase/auth-user'
import { logger } from '@/lib/logger'
import { situation, type Dates } from '@/lib/refonte/espace'
import { A_CREER, euros, limiteLivraison, lireLien, lirePhotos, jourLong } from '@/lib/refonte/regles'
import { commandesDe, offreActuelle, suivis } from '@/lib/refonte/serveur'
import { lireSuivi } from '@/lib/refonte/suivi'
import { getServiceClient } from '@/lib/supabase/service'
import { parisToday } from '@/lib/stripe/deposit-window'
import AnnonceView, { type MaCommande } from './AnnonceView'

export const metadata = { title: 'Mon annonce Airbnb' }
export const dynamic = 'force-dynamic'

async function mesCommandes(email: string): Promise<MaCommande[] | null> {
  try {
    const l = await commandesDe(email), s = await suivis(l.map(r => r.id)), jour = parisToday()
    return l.map(r => {
      const creation = r.lien === A_CREER || (r.reponses as { creation?: boolean } | null)?.creation === true, fin = r.recu_at && !r.livre_at ? limiteLivraison(r.recu_at) : null
      const d: Dates = { ...r, creation, paye_at: r.paye_at!, nbPhotos: lirePhotos(r.photos).length, prepare_at: null, invitation_at: null, corrections: [] }
      return { numero: r.numero, page: `/refonte/${r.jeton}`, ...situation(d, s.get(r.id) ?? lireSuivi(null), jour), arretee: r.statut === 'remboursee' || !!r.retractation_at, finie: !!r.en_ligne_at, promis: fin && jour <= fin ? `avant le ${jourLong(fin).replace(/ \d{4}$/, '')}` : null,
        chemin: { statut: r.statut, paye_at: r.paye_at!, recu_at: r.recu_at, livre_at: r.livre_at, feu_vert_at: r.feu_vert_at, en_ligne_at: r.en_ligne_at } }
    })
  } catch (e) { logger('refonte').warn('commandes du membre illisibles', { err: String((e as Error).message) }); return null }
}

export default async function Page() {
  const user = await getAuthUser()
  if (!user) redirect('/auth/login')
  const [active, o, commandes] = await Promise.all([getActiveProperty(), offreActuelle(), user.email && user.email_confirmed_at ? mesCommandes(user.email) : Promise.resolve([])])
  // Annonce du logement choisi à gauche, sinon de son seul logement
  let q = getServiceClient().from('logements').select('lien_airbnb').eq('user_id', user.id)
  if (active.property?.id) q = q.eq('id', active.property.id)
  const { data } = await q.not('lien_airbnb', 'is', null).limit(2)
  const lien = data?.length === 1 ? lireLien(data[0].lien_airbnb) : null
  return <AnnonceView commandes={commandes} lien={lien} offre={{ ouvert: o.ouvert, prix: euros(o.prix), restantes: o.tarif === 'lancement' ? o.restantes : null }} />
}
