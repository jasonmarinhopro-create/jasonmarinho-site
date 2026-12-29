import Link from 'next/link'
import { ArrowRight, Check, MagicWand, PencilSimpleLine, PlusCircle } from '@phosphor-icons/react/dist/ssr'
import InlineStyle from '@/components/ui/InlineStyle'
import { HH_CSS } from '@/app/dashboard/hub-css'
import Chemin, { CHEMIN_CSS } from '@/app/refonte/Chemin'
import type { etapes } from '@/lib/refonte/regles'

export interface MaCommande { numero: number; page: string; titre: [string, string]; phrase: string; arretee: boolean; finie: boolean; promis: string | null; chemin: Parameters<typeof etapes>[0] }
const SITE = 'https://guidhote.fr/services'

const CSS = `
.an{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;padding:20px var(--dash-page-px) 48px;align-items:stretch}.an>*{min-width:0}.an .w{grid-column:1/-1}
.an .hh-hero{min-height:0;padding:30px}.an .hh-hero .hh-date{margin:0}.an .an-i{display:flex;flex-wrap:wrap;gap:14px 20px;align-items:center}.an .hh-cta{min-height:46px;box-sizing:border-box;padding:0 22px;font-size:14.5px;margin-top:0}.an .an-l{color:rgba(255,255,255,.82);font-size:14px;text-underline-offset:3px}
.an .o{display:flex;flex-direction:column;padding:26px}.an .an-ic{width:56px;height:56px;border-radius:18px;background:var(--accent-bg);color:var(--accent-text);display:grid;place-items:center}
.an h2{font:400 24px/1.2 var(--font-fraunces),serif;margin:18px 0 8px;color:var(--text)}.an .o p{margin:0;color:var(--text-2);font-size:15px;line-height:1.55}.an ul{list-style:none;padding:0;margin:16px 0 22px;display:grid;gap:8px;font-size:14.5px;color:var(--text-2)}.an li{display:flex;gap:9px;align-items:flex-start;line-height:1.45}.an li svg{color:var(--accent-text);flex-shrink:0;margin-top:3px}
.an .an-px{margin-top:auto;padding-bottom:16px}.an .an-px b{font:300 30px/1.1 var(--font-fraunces),serif;color:var(--text);display:block}.an .an-px small{font-size:13.5px;color:var(--text-3)}.an .an-b{display:flex;flex-wrap:wrap;gap:8px}
.an .an-r{display:flex;align-items:center;gap:14px;padding:14px 16px;border-radius:16px;background:var(--tile-bg);color:var(--text);text-decoration:none;margin-top:10px;font-weight:500}.an .an-r span{flex:1;min-width:0}.an .an-r small{display:block;font-weight:400;font-size:13.5px;color:var(--text-2)}.an .an-e{font-size:14px;color:var(--text-3);padding:4px 6px}.an .an-e a{color:var(--accent-text)}
@media(max-width:900px){.an{grid-template-columns:minmax(0,1fr)}.an .hh-hero{padding:24px 20px}.an .hh-hero .hh-h1{font-size:36px}}
`
const Points = ({ l }: { l: string[] }) => <ul>{l.map(x => <li key={x}><Check size={15} weight="bold" />{x}</li>)}</ul>

export default function AnnonceView({ commandes, lien, offre }: { commandes: MaCommande[] | null; lien: string | null; offre: { ouvert: boolean; prix: string; restantes: number | null } }) {
  const actives = (commandes ?? []).filter(c => !c.arretee), une = actives.find(c => !c.finie) ?? actives[0], autres = (commandes ?? []).filter(c => c !== une)
  const prix = offre.ouvert ? <p className="an-px"><b>{offre.prix}</b><small>une seule fois{offre.restantes !== null && `, ${offre.restantes} place${offre.restantes > 1 ? 's' : ''} à ce prix`}</small></p> : <p className="an-px"><small>Pas de place pour le moment.</small></p>
  const boutons = (creation: boolean) => <div className="an-b">{offre.ouvert && <a className={`hh-cta ${une ? 'l' : 'g'}`} href={`/refonte/commander?de=app${creation ? '&quoi=creation' : lien ? `&lien=${encodeURIComponent(lien)}` : ''}`}>Commander</a>}<a className="hh-cta l" href={`${SITE}/${creation ? 'creation' : 'refonte'}-annonce-airbnb`} target="_blank" rel="noopener">Voir un exemple</a></div>
  return <div className="an"><InlineStyle css={HH_CSS + CHEMIN_CSS + CSS} />
    {une ? <section className="hh-c hh-hero w"><div className="hh-hero-top"><p className="hh-date">Ta commande n° {une.numero}</p><h1 className="hh-h1">{une.titre[0]} <em>{une.titre[1]}</em></h1><p className="hh-lead">{une.phrase}</p></div>
      <Chemin d={une.chemin} promis={une.promis} />
      <div className="hh-hero-bottom an-i"><a className="hh-cta y" href={une.page}>Ouvrir mon suivi <ArrowRight size={15} weight="bold" /></a></div></section>
      : <section className="hh-c hh-hero w"><div className="hh-hero-top"><h1 className="hh-h1">Une annonce <em>qui donne envie</em></h1><p className="hh-lead">Le voyageur voit une photo et quelques mots avant de choisir. Je m’occupe des tiens, ou je te montre quoi corriger.</p></div>
        <div className="hh-hero-bottom an-i"><a className="hh-cta y" href={`${SITE}/analyse-annonce-airbnb`} target="_blank" rel="noopener">Noter mon annonce, c’est gratuit <ArrowRight size={15} weight="bold" /></a></div></section>}
    {commandes === null && <p className="w an-e" role="status">Ton suivi ne s’affiche pas pour l’instant. Recharge la page, ou ouvre le lien reçu par e-mail.</p>}
    {!!autres.length && <section className="hh-c w"><h2 style={{ margin: 0 }}>Tes autres commandes</h2>{autres.map(c => <a key={c.numero} className="an-r" href={c.page}><span>Commande n° {c.numero}<small>{c.arretee ? 'Arrêtée' : `${c.titre[0]} ${c.titre[1]}`}</small></span><ArrowRight size={16} /></a>)}</section>}
    <section className="hh-c o"><span className="an-ic"><MagicWand size={28} /></span><h2>Je la refais pour toi</h2><p>Ton annonce existe déjà, mais elle ne donne pas envie.</p><Points l={['Titre, textes, photos et légendes revus', 'Chaque changement expliqué', 'Mise en ligne comprise']} />{prix}{boutons(false)}</section>
    <section className="hh-c o"><span className="an-ic"><PlusCircle size={28} /></span><h2>Je la crée pour toi</h2><p>Tu débutes sur Airbnb et tu ne sais pas par où commencer.</p><Points l={['Je pars de tes photos et de tes réponses', 'Un guide en images pour ouvrir ton compte', 'Mise en ligne comprise']} />{prix}{boutons(true)}</section>
    <section className="hh-c o"><span className="an-ic"><PencilSimpleLine size={28} /></span><h2>Tu la fais toi-même</h2><p>Tu as envie de t’y mettre, je te dis par quoi commencer.</p><Points l={['Ta note sur 100', 'Ce qu’il faut changer en premier', 'La formation pour aller plus loin']} /><p className="an-px"><b>Gratuit</b><small>la note de ton annonce</small></p><div className="an-b"><a className="hh-cta g" href={`${SITE}/analyse-annonce-airbnb`} target="_blank" rel="noopener">Noter mon annonce</a><Link className="hh-cta l" prefetch={false} href="/dashboard/formations/optimiser-annonce-airbnb">La formation</Link></div></section>
    {!une && commandes !== null && <p className="w an-e">Tu as commandé avec une autre adresse e-mail ? <a href="/refonte/retrouver">Retrouve ta commande ici</a>.</p>}
  </div>
}
