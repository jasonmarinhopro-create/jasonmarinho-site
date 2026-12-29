// Les blocs de l'espace client : carte verte et chemin, journal daté, documents.
import type { ReactNode } from 'react'
import { House, ChatCircleText, Checks, CreditCard, FileText, GlobeSimple, Images, Lightbulb, MagicWand, PaperPlaneTilt, PencilSimpleLine, ThumbsUp } from '@phosphor-icons/react/dist/ssr'
import { gardeJusquau, journal, quand, situation, type Dates, type Icone } from '@/lib/refonte/espace'
import { jourLong, limiteLivraison } from '@/lib/refonte/regles'
import type { Suivi } from '@/lib/refonte/suivi'
import { parisToday } from '@/lib/stripe/deposit-window'
import Chemin, { CHEMIN_CSS } from '../Chemin'
import { Imprimer } from './Boutons'

const ICONES: Record<Icone, typeof Images> = { paiement: CreditCard, photos: Images, preparer: MagicWand, envoi: PaperPlaneTilt, accord: ThumbsUp, ligne: GlobeSimple, message: ChatCircleText, reponse: Checks, airbnb: House, correction: PencilSimpleLine, conseil: Lightbulb }
const VUS = 6

export const ESPACE_CSS = `${CHEMIN_CSS}
.es-v{padding:clamp(24px,4vw,40px)!important}.es-v h1{font-size:clamp(38px,6vw,62px)!important;line-height:1.02!important;font-weight:300!important;max-width:14em}.es-v .es-p{font-size:17px;max-width:560px;margin-top:14px}.es-k{display:flex;justify-content:space-between;gap:10px 20px;flex-wrap:wrap;font-size:14px;color:rgba(255,255,255,.72)}.es-v .rf-b{margin-top:22px}.rf .es-v .rk-ch{margin-top:44px}
.es-a{height:0;margin-bottom:-18px}.es-g{display:grid;grid-template-columns:minmax(0,1.3fr) minmax(0,1fr);gap:18px;align-items:start}.es-g>div{display:grid;gap:18px;min-width:0}.es-g>div>*{min-width:0}
.es-j{list-style:none;margin:20px 0 0!important;padding:0;position:relative}.es-j li{display:grid;grid-template-columns:38px minmax(0,1fr);gap:14px;padding-bottom:20px;position:relative}.es-j li::before{content:"";position:absolute;left:18px;top:38px;bottom:0;width:2px;background:var(--l)}.es-j li:last-child{padding-bottom:0}.es-j li:last-child::before{display:none}.es-j i{width:38px;height:38px;border-radius:50%;display:grid;place-items:center;background:#EEF2EC;color:var(--g)}.es-j .moi i{background:var(--g);color:var(--y)}.es-j b{font-weight:500;display:block;line-height:1.35;padding-top:2px}.es-j time{font-size:13.5px;color:var(--s)}.es-j li.n b{font-weight:600}
.es-d summary{cursor:pointer;color:var(--g);font-weight:500;font-size:15px;list-style:none;padding:8px 0 0}.es-d summary::-webkit-details-marker{display:none}.es-d[open] summary{display:none}.es-d .es-j{margin-top:20px!important}
.es-ph{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px}.es-ph>*{width:100%;aspect-ratio:1;object-fit:cover;border-radius:14px;background:#E4EAE1;display:block}.es-ph span{display:grid;place-items:center;font:300 24px var(--font-fraunces),serif;color:var(--g);background:var(--yp)}
.es-f{display:flex;gap:12px;align-items:center;padding:13px 0;border-top:1px solid var(--l);text-decoration:none;color:var(--ink)}.es-f:first-of-type{border:0}.es-f svg{color:var(--g);flex-shrink:0}.es-f span{flex:1;min-width:0;font-weight:500}.es-f small{display:block;font-weight:400;color:var(--s);font-size:14px}
@media(max-width:860px){.es-g{grid-template-columns:minmax(0,1fr)}}
@media(max-width:700px){.rf .es-v .rk-ch{margin-top:34px;height:104px}}
`

export function Tete({ prenom, d, s, bouton }: { prenom: string; d: Dates; s: Suivi; bouton?: ReactNode }) {
  const jour = parisToday(), { titre: [a, b], phrase } = situation(d, s, jour), fin = d.recu_at && !d.livre_at ? limiteLivraison(d.recu_at) : null
  return <section className="rf-c rf-v es-v np"><div className="es-k"><span>Bonjour {prenom}</span><span>Commande n° {d.numero}</span></div>
    <h1>{a} <em>{b}</em></h1><p className="es-p">{phrase}</p>{bouton}
    <Chemin d={d} promis={fin && jour <= fin ? `avant le ${jourLong(fin).replace(/ \d{4}$/, '')}` : null} />
  </section>
}

export function Journal({ d, s }: { d: Dates; s: Suivi }) {
  const e = journal(d, s), nouveau = (at: string) => Date.now() - Date.parse(at) < 86400_000
  const liste = (l: typeof e, suite = false) => <ol className="es-j">{l.map((x, i) => { const I = ICONES[x.icone]; return <li key={`${x.at}${i}`} className={`${x.qui === 'moi' ? 'moi' : ''}${!suite && i === 0 && nouveau(x.at) ? ' n' : ''}`}><i><I size={19} /></i><div><b>{x.texte}</b><time dateTime={x.at}>{quand(x.at)}</time></div></li> })}</ol>
  return <section className="rf-c np"><h3>Tout ce qui s’est passé</h3>{liste(e.slice(0, VUS))}{e.length > VUS && <details className="es-d"><summary>Voir le début</summary>{liste(e.slice(VUS), true)}</details>}</section>
}

export function MesPhotos({ urls }: { urls: string[] }) {
  const v = urls.filter(Boolean), plus = v.length - 3
  if (!v.length) return null
  // eslint-disable-next-line @next/next/no-img-element
  return <section className="rf-c np"><h3>Tes photos sont bien arrivées</h3><div className="es-ph">{v.slice(0, plus > 1 ? 3 : 4).map(u => <img key={u} src={u} alt="" />)}{plus > 1 && <span>+{plus}</span>}</div></section>
}

export function Documents({ base, facture, livre, supprimees }: { base: string; facture: boolean; livre: string | null; supprimees: boolean }) {
  if (!facture && !livre) return null
  return <section className="rf-c np"><h3>Tes documents</h3>
    <div>{facture && <a className="es-f" href={`${base}/facture`}><FileText size={24} /><span>Ta facture<small>À ouvrir et à enregistrer</small></span></a>}
      {livre && <div className="es-f"><FileText size={24} /><span>Ton rapport<small>{supprimees ? 'Les photos sont effacées, les textes restent là.' : `Garde-le en PDF : j’efface tes photos et nos échanges après le ${jourLong(gardeJusquau(livre))}.`}</small></span></div>}</div>
    {livre && <Imprimer>Enregistrer en PDF</Imprimer>}
  </section>
}

/** Une fois l'annonce en ligne : le suivi se retrouve aussi dans un compte à la même adresse */
export function Compte() {
  return <section className="rf-c np"><h2>Et maintenant, <em>tes voyageurs</em></h2><p className="rf-t">Avec un compte Guidhôte gratuit, tu suis tes réservations et tes messages au même endroit. Prends la même adresse e-mail : cette commande s’y range toute seule.</p>
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}><a className="rf-b" href="/auth/register">Créer mon compte gratuit</a><a className="rf-b c" href="/dashboard/annonce-airbnb">J’ai déjà un compte</a></div></section>
}
