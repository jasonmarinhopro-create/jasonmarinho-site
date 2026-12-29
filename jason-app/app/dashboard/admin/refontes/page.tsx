import { requireAdmin } from '@/lib/admin/require-admin'
import { adressesPhotos, invitationEnvoyee, lienParrainage, offreActuelle, suivis, toutes, urlCommande } from '@/lib/refonte/serveur'
import { lireBrouillon, lirePhotos, A_CREER, type Reponses } from '@/lib/refonte/regles'
import { enAttente, lireSuivi } from '@/lib/refonte/suivi'
import RefontesView, { type Detail, type Ligne } from './RefontesView'

export const metadata = { title: 'Annonces Airbnb, Admin' }
export const dynamic = 'force-dynamic'

/** Reste vrai après la mise en ligne, quand `lien` devient l'adresse de l'annonce */
const estCreation = (r: { lien: string; reponses: unknown }) => r.lien === A_CREER || (r.reponses as Reponses | null)?.creation === true

export default async function Page({ searchParams }: { searchParams: Promise<{ n?: string }> }) {
  await requireAdmin()
  const [sp, offre, liste, parrainage] = await Promise.all([searchParams, offreActuelle(), toutes().catch(() => null), lienParrainage()])
  const suivi = await suivis((liste ?? []).map(r => r.id))
  const lignes: Ligne[] | null = liste && liste.map(r => ({ id: r.id, numero: r.numero, prenom: r.client.prenom, creation: estCreation(r), demandes: enAttente(suivi.get(r.id) ?? lireSuivi(null)), statut: r.statut, paye_at: r.paye_at!, recu_at: r.recu_at, livre_at: r.livre_at, feu_vert_at: r.feu_vert_at, en_ligne_at: r.en_ligne_at, point_at: r.point_at, retractation_at: r.retractation_at }))
  // Ouverte : celle de l'adresse, sinon la plus ancienne à relire
  const r = liste?.find(x => String(x.numero) === sp.n) ?? [...(liste ?? [])].reverse().find(x => x.statut === 'a_relire' && !x.retractation_at) ?? null
  let detail: Detail | null = null
  if (r) {
    const photos = lirePhotos(r.photos), l = lireBrouillon(r.brouillon, photos.length)
    const [urls, invitation_at] = await Promise.all([adressesPhotos(r), invitationEnvoyee(r.id)])
    detail = { id: r.id, numero: r.numero, statut: r.statut, prenom: r.client.prenom, email: r.client.email, annonce: r.lien === A_CREER ? '' : r.lien, page: urlCommande(r.jeton), prix: r.prix_cents, reponses: r.reponses as Reponses | null, photos, urls, creation: estCreation(r), recu_at: r.recu_at, invitation_at, suivi: suivi.get(r.id) ?? lireSuivi(null), brouillon: l?.b ?? null, coches: (r.coches ?? {}) as Record<string, boolean>, mot: r.mot ?? '', point: r.point, point_at: r.point_at, livre_at: r.livre_at, feu_vert_at: r.feu_vert_at, en_ligne_at: r.en_ligne_at, retractation_at: r.retractation_at }
  }
  return <RefontesView offre={offre} lignes={lignes} depuisAnalyse={(liste ?? []).filter(x => x.source === 'analyse' && x.statut !== 'remboursee').length} detail={detail} parrainage={parrainage} aujourdhui={new Date().toISOString()} key={detail?.id ?? 'vide'} />
}
