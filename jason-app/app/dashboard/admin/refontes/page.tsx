import { requireAdmin } from '@/lib/admin/require-admin'
import { adressesPhotos, datesInvitation, lienParrainage, offreActuelle, suivis, toutes, urlCommande, type Refonte } from '@/lib/refonte/serveur'
import { etapes, lireBrouillon, lirePhotos, A_CREER, type Reponses } from '@/lib/refonte/regles'
import { lireSuivi, peutRelancer, prochaineAction, retard, type Etat } from '@/lib/refonte/suivi'
import { parisToday } from '@/lib/stripe/deposit-window'
import RefontesView from './RefontesView'
import type { Detail, Ligne } from './types'

export const metadata = { title: 'Annonces Airbnb, Admin' }
export const dynamic = 'force-dynamic'

/** Reste vrai après la mise en ligne, quand `lien` devient l'adresse de l'annonce */
const estCreation = (r: { lien: string; reponses: unknown }) => r.lien === A_CREER || (r.reponses as Reponses | null)?.creation === true

export default async function Page({ searchParams }: { searchParams: Promise<{ n?: string }> }) {
  await requireAdmin()
  const [sp, offre, liste, parrainage] = await Promise.all([searchParams, offreActuelle(), toutes().catch(() => null), lienParrainage()])
  const [suivi, invitations] = await Promise.all([suivis((liste ?? []).map(r => r.id)), datesInvitation()]), jour = parisToday()
  const situation = (r: Refonte) => {
    const s = suivi.get(r.id) ?? { ...lireSuivi(null), telephone: null }, e: Etat = { ...r, paye_at: r.paye_at!, creation: estCreation(r), invitation_at: invitations.get(r.id) ?? null }
    return { s, e, action: prochaineAction(e, s, jour), retard: retard(e, s, jour) }
  }
  const lignes: Ligne[] | null = liste && liste.map(r => { const x = situation(r); return { id: r.id, numero: r.numero, prenom: r.client.prenom, creation: x.e.creation, statut: r.statut, recu_at: r.recu_at, livre_at: r.livre_at, action: x.action, retard: x.retard, pas: etapes(x.e).map(p => p.fait) } })
  // Sans numéro dans l'adresse : la vue d'ensemble
  const r = liste?.find(x => String(x.numero) === sp.n) ?? null
  let detail: Detail | null = null
  if (r) {
    const photos = lirePhotos(r.photos), l = lireBrouillon(r.brouillon, photos.length)
    const x = situation(r), urls = await adressesPhotos(r)
    detail = { id: r.id, numero: r.numero, statut: r.statut, prenom: r.client.prenom, email: r.client.email, annonce: r.lien === A_CREER ? '' : r.lien, page: urlCommande(r.jeton), prix: r.prix_cents, reponses: r.reponses as Reponses | null, photos, urls, creation: x.e.creation, paye_at: r.paye_at!, recu_at: r.recu_at, invitation_at: x.e.invitation_at, suivi: x.s, telephone: x.s.telephone, relancable: peutRelancer(x.e, x.s, jour), action: x.action, retard: x.retard, brouillon: l?.b ?? null, coches: (r.coches ?? {}) as Record<string, boolean>, mot: r.mot ?? '', point: r.point, point_at: r.point_at, livre_at: r.livre_at, feu_vert_at: r.feu_vert_at, en_ligne_at: r.en_ligne_at, retractation_at: r.retractation_at }
  }
  return <RefontesView offre={offre} lignes={lignes} depuisAnalyse={(liste ?? []).filter(x => x.source === 'analyse' && x.statut !== 'remboursee').length} detail={detail} parrainage={parrainage} aujourdhui={new Date().toISOString()} key={detail?.id ?? 'vide'} />
}
