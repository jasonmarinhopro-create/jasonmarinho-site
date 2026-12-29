// Page de commande du client : réponses, attente, rapport, renonciation. Jeton secret, jamais indexée.
import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { ArrowDown } from '@phosphor-icons/react/dist/ssr'
import InlineStyle from '@/components/ui/InlineStyle'
import { quand, type Dates } from '@/lib/refonte/espace'
import { adressesPhotos, enRetard, invitationEnvoyee, parJeton, suivis, traces, verifierPaiement } from '@/lib/refonte/serveur'
import { A_CREER, limiteRetractation, jourLong, lireBrouillon, lirePhotos, peutRenoncer, PHOTOS_MAX, type Reponses as R } from '@/lib/refonte/regles'
import { EQUIPEMENTS } from '@/lib/refonte/bareme'
import Cadre from '../Cadre'
import Reponses from './Reponses'
import MonSuivi from './MonSuivi'
import { lireSuivi } from '@/lib/refonte/suivi'
import Rapport from './Rapport'
import { MiseEnLigne, Renoncer } from './Boutons'
import { Compte, Documents, ESPACE_CSS, Journal, MesPhotos, Tete } from './Espace'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'Ma commande · Guidhôte', robots: { index: false, follow: false }, referrer: 'no-referrer' }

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
  const [tous, vus, invitation_at] = await Promise.all([suivis([r.id]), traces(r.id), invitationEnvoyee(r.id)])
  const mien = tous.get(r.id) ?? lireSuivi(null), photos = lirePhotos(r.photos), l = r.statut === 'livree' ? lireBrouillon(r.brouillon, photos.length) : null
  const d: Dates = { ...r, ...vus, invitation_at, creation, paye_at: r.paye_at!, nbPhotos: photos.length }
  const suivi = <MonSuivi jeton={r.jeton} creation={creation} etapes={mien.etapes} place={['a_preparer', 'a_relire'].includes(r.statut) ? PHOTOS_MAX - photos.length : 0} demandes={mien.demandes.filter(x => x.de !== 'jason').map(x => ({ jason: x.de === 'remarque', id: x.id, texte: x.texte, at: quand(x.at), fait: !!x.fait_at, reponse: x.reponse }))} inviter={!r.en_ligne_at && (creation || !!r.feu_vert_at)} />
  const urls = await adressesPhotos(r)
  const bouton = r.statut === 'attend_client' ? <a className="rf-b" href="#reponses">Répondre<ArrowDown size={17} weight="bold" /></a> : l && !r.feu_vert_at ? <a className="rf-b" href="#rapport">Voir mon annonce<ArrowDown size={17} weight="bold" /></a> : r.en_ligne_at && r.lien !== A_CREER ? <a className="rf-b" href={r.lien} target="_blank" rel="noopener noreferrer">Voir mon annonce sur Airbnb</a> : null
  const docs = <Documents base={base} facture={!!r.facture_num} livre={l ? r.livre_at : null} supprimees={!!r.photos_supprimees_at} />
  return <Cadre>
    <InlineStyle css={ESPACE_CSS} />
    <Tete prenom={r.client.prenom} d={d} s={mien} bouton={bouton} />
    {r.statut === 'attend_client' && <div id="reponses"><Reponses creation={creation} jeton={r.jeton} equipements={EQUIPEMENTS} /></div>}
    <div className="es-g np">
      <div>{suivi}{l ? docs : <MesPhotos urls={urls} />}</div>
      <div><Journal d={d} s={mien} />{!l && docs}</div>
    </div>
    {l && <><span id="rapport" className="np es-a" /><Rapport prenom={r.client.prenom} r={r.reponses as R} photos={photos} b={l.b} mot={r.mot ?? ''} urls={urls} point={r.point_at ? r.point : null} /><MiseEnLigne creation={creation} jeton={r.jeton} demande={!!r.feu_vert_at} fait={!!r.en_ligne_at} /></>}
    {r.en_ligne_at && <Compte />}
    {pied}
  </Cadre>
}
