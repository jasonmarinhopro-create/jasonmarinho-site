// Page de commande du client : réponses, attente, rapport, renonciation. Jeton secret, jamais indexée.
import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { adressesPhotos, enRetard, parJeton, suivis, verifierPaiement } from '@/lib/refonte/serveur'
import { A_CREER, limiteLivraison, limiteRetractation, jourLong, lireBrouillon, lirePhotos, peutRenoncer, type Reponses as R } from '@/lib/refonte/regles'
import { EQUIPEMENTS } from '@/lib/refonte/bareme'
import Cadre from '../Cadre'
import Reponses from './Reponses'
import MonSuivi from './MonSuivi'
import { lireSuivi } from '@/lib/refonte/suivi'
import Rapport from './Rapport'
import { Imprimer, MiseEnLigne, Renoncer } from './Boutons'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'Ma refonte d’annonce · Guidhôte', robots: { index: false, follow: false }, referrer: 'no-referrer' }

export default async function Page({ params }: { params: Promise<{ token: string }> }) {
  let r = await parJeton((await params).token)
  if (!r) notFound()
  r = await verifierPaiement(r)
  const creation = r.lien === A_CREER || (r.reponses as R | null)?.creation === true
  const base = `/refonte/${r.jeton}`, retard = enRetard(r)
  const pied = peutRenoncer(r) || (retard && !r.retractation_at)
    ? <Renoncer jeton={r.jeton} texte={retard ? 'J’ai dépassé le délai que je t’avais promis. Tu peux attendre encore un peu, ou être remboursé en entier.' : `Tu peux changer d’avis jusqu’au ${jourLong(limiteRetractation(r.paye_at!))} inclus, même après la livraison. Je te rembourse tout.`} />
    : null
  const haut = r.facture_num ? <a className="np" href={`${base}/facture`}>Ma facture</a> : null

  if (r.statut === 'attente_paiement') return <Cadre etroit><section className="rf-c"><h1>Ton paiement est <em>en cours de confirmation</em></h1><p className="rf-t">Recharge cette page dans une minute. Tu recevras aussi un e-mail avec ce lien. Ne paie pas une deuxième fois.</p><a className="rf-b" href={base}>Recharger</a></section></Cadre>
  if (r.statut === 'remboursee' || r.retractation_at) return <Cadre etroit droite={haut}><section className="rf-c"><h1>{r.statut === 'remboursee' ? <>Tu es <em>remboursé</em></> : <>Ta demande est <em>enregistrée</em></>}</h1><p className="rf-t">{r.statut === 'remboursee' ? 'Selon ta banque, la somme met quelques jours à apparaître sur ton compte.' : 'Je te rembourse en entier sur la même carte, sous 14 jours au plus tard. Tu as reçu un e-mail qui le confirme.'}</p></section></Cadre>
  const mien = (await suivis([r.id])).get(r.id) ?? lireSuivi(null)
  const suivi = <MonSuivi jeton={r.jeton} creation={creation} etapes={mien.etapes} demandes={mien.demandes.filter(d => d.de === 'client').map(d => ({ id: d.id, texte: d.texte, fait: !!d.fait_at }))} inviter={!r.en_ligne_at && (creation || !!r.feu_vert_at)} />
  if (r.statut === 'attend_client') return <Cadre etroit droite={haut}><section className="rf-c rf-v"><p className="rf-k">Paiement reçu, merci {r.client.prenom}</p><h1>{creation ? 'Cinq' : 'Six'} questions <em>et tes photos</em></h1><p>Compte dix minutes. Plus tu es précis, moins ton annonce ressemblera aux autres.</p></section><Reponses creation={creation} jeton={r.jeton} equipements={EQUIPEMENTS} />{suivi}{pied}</Cadre>

  const photos = lirePhotos(r.photos), l = r.statut === 'livree' ? lireBrouillon(r.brouillon, photos.length) : null
  if (!l) return <Cadre etroit droite={haut}><section className="rf-c rf-v"><p className="rf-k">Commande n° {r.numero}</p><h1>C’est à moi <em>de jouer</em></h1><p>J’ai bien tes réponses et tes {photos.length} photos. Tu reçois ton annonce {creation ? 'prête' : 'refaite'} par e-mail au plus tard le {jourLong(limiteLivraison(r.recu_at ?? r.created_at))}.</p></section>{suivi}{pied}</Cadre>
  return <Cadre droite={<span style={{ display: 'flex', gap: 16, alignItems: 'center' }}>{haut}<Imprimer>Enregistrer en PDF</Imprimer></span>}><Rapport prenom={r.client.prenom} r={r.reponses as R} photos={photos} b={l.b} mot={r.mot ?? ''} urls={await adressesPhotos(r)} point={r.point_at ? r.point : null} /><MiseEnLigne creation={creation} jeton={r.jeton} demande={!!r.feu_vert_at} fait={!!r.en_ligne_at} />{suivi}{pied}</Cadre>
}
