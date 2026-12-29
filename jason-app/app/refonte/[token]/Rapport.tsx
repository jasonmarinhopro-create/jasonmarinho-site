// Le rapport livré au client, aussi affiché dans l'admin avant l'envoi. Une section = une page A4 à l'impression.
// L'exemple public (img/refonte/) est ce même composant : node docs/maquettes/refonte-annonce/rapport.cjs
import type { ReactNode } from 'react'
import { ArrowRight, CalendarCheck, Camera, Check, Clock, Envelope, Eye, HouseLine, Key, MagnifyingGlass, MapPin, Plus, Star, Tag, Warning } from '@phosphor-icons/react/dist/ssr'
import { EQUIPEMENTS } from '@/lib/refonte/bareme'
import { equipementsOublies, MAIL_COHOTE, notes, TITRE_MAX, type Brouillon, type Photo, type Reponses } from '@/lib/refonte/regles'
import { changements } from '@/lib/refonte/espace'
import { Copier } from './Boutons'

/* eslint-disable @next/next/no-img-element */
const Img = ({ src, alt }: { src: string; alt: string }) => (src ? <img src={src} alt={alt} /> : <div className="v" />)
const VU_MOBILE = 32
const court = (t: string) => ([...t].length > VU_MOBILE ? `${[...t].slice(0, VU_MOBILE).join('').trimEnd()}…` : t)
const Page = ({ k, titre, intro, children, cls = '' }: { k: string; titre: ReactNode; intro?: ReactNode; children: ReactNode; cls?: string }) => (
  <section className={`rr-p ${cls}`}><p className="rr-k">{k}</p><h2>{titre}</h2>{intro && <p className="rr-i">{intro}</p>}{children}</section>
)
/** « LE LOGEMENT » seul sur sa ligne devient un intertitre */
function Description({ texte }: { texte: string }) {
  return <div className="rr-d">{texte.split(/\n{2,}/).map((p, i) => {
    const [a, ...reste] = p.split('\n'), titre = reste.length > 0 && a === a.toUpperCase()
    return titre ? <div key={i}><b>{a.charAt(0) + a.slice(1).toLowerCase()}</b><p>{reste.join('\n')}</p></div> : <p key={i} className={i ? '' : 'un'}>{p}</p>
  })}</div>
}
const Resultat = ({ img, titre, note, avis, on }: { img: string; titre: string; note: number | null; avis: number | null; on?: boolean }) => (
  <div className={`rr-res${on ? ' on' : ''}`}><Img src={img} alt={on ? 'Nouvelle couverture' : 'Couverture actuelle'} /><div><b>{court(titre)}</b>{note ? <span><Star size={13} weight="fill" /> {String(note).replace('.', ',')} ({avis})</span> : null}</div></div>
)
// Ce qu'Airbnb dit regarder, lu à la source le 29/12/2026 (sources : docs/claude/refonte-annonce.md)
const CRITERES: Array<[typeof Star, string, string, string]> = [
  [Star, 'La qualité', 'Photos, avis, équipements, messages, annulations.', 'Je refais la partie photos et équipements. Les avis et les annulations, c’est ton accueil.'],
  [Eye, 'La popularité', 'Les favoris, les réservations, les messages reçus.', 'Une couverture et un titre clairs donnent envie d’ouvrir. Le reste suit, ou pas : je ne le promets pas.'],
  [Tag, 'Le prix', 'Ton prix total, comparé aux logements proches du même genre.', 'À toi de jouer : compare-toi à trois annonces voisines, une fois par mois.'],
  [MapPin, 'L’emplacement', 'Il pèse beaucoup, et il ne bouge pas.', 'Je l’explique mieux : un lieu connu et un temps à pied, au lieu de « proche du centre ».'],
]

export default function Rapport({ prenom, r, photos, b, mot, urls, point, exemple }: { prenom: string; r: Reponses; photos: Photo[]; b: Brouillon; mot: string; urls: string[]; point?: string | null; exemple?: boolean }) {
  const n = notes(r, photos, b), oublies = equipementsOublies(r), couv = b.photos[0]
  const titre = b.titres[0] ?? '', avant = urls[0], apres = urls[(couv?.n ?? 1) - 1]
  const bande = (i: number) => (b.photos[i] ? <div className="rr-bd"><Img src={urls[b.photos[i].n - 1]} alt={b.photos[i].legende} /><p>{b.photos[i].legende}</p></div> : null)
  const affiches = EQUIPEMENTS.filter(e => r.equipements[e.id] === 'affiche').map(e => e.label), absents = EQUIPEMENTS.filter(e => r.equipements[e.id] === 'non').map(e => e.label)
  const cr = r.creation
  const raisons = <><div className="rr-c j"><h3>Pourquoi cette photo</h3><p>{b.pourquoi.couverture}</p></div><div className="rr-c j"><h3>Pourquoi ces mots d’abord</h3><p>Sur téléphone, le titre est coupé vers {VU_MOBILE} caractères. L’essentiel tient avant la coupure.</p></div></>
  return (
    <div className="rr">
      <section className="rr-p rr-couv">
        <Img src={apres} alt="La nouvelle photo de couverture" />
        <div className="rr-ct"><div className="rr-lo"><img src="/marque/guidhote-logo-blanc.svg" alt="Guidhôte" width={132} height={34} />{exemple && <span>Exemple fictif</span>}</div>
          <h1>{prenom},<br />ton annonce <em>est {cr ? 'prête' : 'refaite'}</em></h1>
          <p>Lis, regarde, dis-moi ce que tu en penses. Si ça te plaît, je mets tout en ligne à ta place.</p>
          <a className="rf-b np" href="#mise-en-ligne">Mets-la en ligne pour moi <ArrowRight size={17} weight="bold" /></a></div>
      </section>

      {point && <section className="rr-p rr-j"><p className="rr-k">Un mois après</p><h2>Ce que j’ajusterais</h2><p className="rf-tx">{point}</p></section>}

      <Page k="L’essentiel" titre={cr ? <>Ce qui compte <em>le plus chez toi</em></> : <>Ce que je changerais <em>en premier</em></>}>
        <blockquote className="rr-q"><img src="https://guidhote.fr/signature-jason.jpg" alt="Jason" width={72} height={72} /><div><p>{mot}</p><cite>Jason, hôte et fondateur de Guidhôte</cite></div></blockquote>
        <div className="rr-3">{b.essentiel.map((e, i) => <div className="rr-c" key={i}><i className="rr-no">{i + 1}</i><h3>{e.titre}</h3><p>{e.texte}</p></div>)}</div>
        <div className="rr-n"><div className="rr-nn">{!cr && <><b>{n.avant.score}</b><ArrowRight size={26} /></>}<b className="y">{n.apres.score}</b><small>sur 100, avec le barème de Guidhôte. Airbnb ne publie pas le sien.</small></div>
          <div>{n.avant.sections.map((s, i) => { const a = n.apres.sections[i]; return <div className="rr-b" key={s.id}><span>{s.label}</span><i><span style={{ width: `${a.score / a.max * 100}%`, background: '#FFD56B' }} />{!cr && <span style={{ width: `${s.score / s.max * 100}%`, background: '#7FB8A6' }} />}</i><b>{a.score} / {a.max}</b></div> })}<p className="rr-s">{cr ? 'Les points des avis viendront avec tes premiers voyageurs.' : <><i style={{ background: '#7FB8A6' }} />avant<i style={{ background: '#FFD56B' }} />gagné. Tes avis, eux, ne changent pas avec des mots.</>}</p></div></div>
      </Page>

      {!exemple && <Page k="Tout ce qui change" titre={cr ? <>Chaque choix, <em>expliqué</em></> : <>Avant, après, <em>et pourquoi</em></>}>
        <div className="rr-av">{changements(r, photos, b).map(l => <article key={l.nom}><h3>{l.nom}</h3><div>{l.avant && <p className="a"><small>Avant</small>{l.avant}</p>}<p className="z"><small>{cr ? 'Mon choix' : 'Après'}</small>{l.apres}</p></div><p className="q">{l.pourquoi} {l.source ? <a href={l.source.url} target="_blank" rel="noopener noreferrer">{l.source.nom}</a> : <span>Mon avis d’hôte</span>}</p></article>)}</div>
      </Page>}

      <Page k="Dans la recherche" titre={<>Ce que le voyageur voit <em>avant de cliquer</em></>} intro="Une photo et quelques mots, au milieu de dizaines d’autres. Beaucoup de voyageurs décident là.">
        <div className="rr-2 k">{!cr && <div><p className="rr-et">Avant</p><Resultat img={avant} titre={r.titre} note={r.note} avis={r.avis} /></div>}<div><p className="rr-et on">{cr ? 'Ta vignette' : 'Après'}</p><Resultat on img={apres} titre={titre} note={r.note} avis={r.avis} /></div>{cr && <div style={{ display: 'grid', gap: 14, alignContent: 'center' }}>{raisons}</div>}</div>
        {!cr && <div className="rr-2">{raisons}</div>}
      </Page>

      <Page k="Ton titre" titre={<>« {titre} »</>} cls="rr-t">
        <p className="rr-cpt">{[...titre].length} caractères sur {TITRE_MAX}</p>
        <div className="rr-c j"><h3>Pourquoi je choisis celui-là</h3><p>{b.pourquoi.titre}</p></div>
        <h3>Quatre autres, si tu préfères</h3>
        <ol className="rr-l">{b.titres.slice(1).map(t => <li key={t}><span>{t}</span><small>{[...t].length}</small></li>)}</ol>
        <p className="rr-s">Airbnb conseille un titre court, une majuscule au premier mot seulement, sans emoji, sans symbole et sans mots tout en majuscules.</p>
        {bande(Math.min(5, b.photos.length - 1))}
      </Page>

      <Page k="Ta description" titre={<>Pour qui, où, <em>et ce que ça change</em></>}>
        <div className="rr-de"><Description texte={b.description} /><aside><div className="rr-c j"><h3>Mon parti pris</h3><p>{b.pourquoi.description}</p></div><div className="rr-c"><h3>Rien d’inventé</h3><p>Chaque détail vient de tes réponses ou de tes photos. Un mot est faux ? Dis-le-moi, je corrige.</p></div><div className="rr-c"><h3>Et les étrangers ?</h3><p>Airbnb traduit tout seul ton annonce dans la langue du voyageur. Des phrases simples et précises se traduisent mieux.</p></div></aside></div>
      </Page>

      <Page k="Tes photos" titre={<>Une visite, <em>dans le bon ordre</em></>} intro="On entre par la plus belle pièce, puis on avance comme en vrai. Chaque légende dit ce que la photo ne montre pas.">
        <div className="rr-ph">{b.photos.map((p, i) => <figure key={p.n} className={i ? '' : 'un'}><Img src={urls[p.n - 1]} alt={p.legende} /><i className="rr-no">{i + 1}</i>{i === 0 && <span className="co">Couverture</span>}<figcaption>{p.legende}<small>{p.piece}{!cr && p.n !== i + 1 ? `, était en ${p.n}${p.n === 1 ? 're' : 'e'} place` : ''}</small></figcaption></figure>)}</div>
      </Page>

      {b.aRefaire.length > 0 && <Page k="Tes photos" titre={<>À reprendre <em>quand tu peux</em></>} intro="Ton annonce peut partir sans. Mais c’est là que tu as le plus à gagner ensuite.">
        <ul className="rr-ck">{b.aRefaire.map((t, i) => <li key={i}><i /><span>{t}</span></li>)}</ul>
        <h3>Trois gestes qui changent une photo</h3>
        <div className="rr-3">{([[Camera, 'À l’horizontale', 'Téléphone couché, à hauteur de poitrine, sans pencher vers le haut ni le bas.'], [Clock, 'Au bon moment', 'Quand la pièce est la plus claire. Volets ouverts, lampes allumées, pas de flash.'], [HouseLine, 'Pièce rangée', 'Une vue large, puis un détail. Rien qui traîne, lit fait, abattant fermé.']] as const).map(([I, t, x]) => <div className="rr-c" key={t}><I size={26} color="#004C3F" /><h3>{t}</h3><p>{x}</p></div>)}</div>
      </Page>}

      <Page k="Tes équipements" titre={cr ? <>{oublies.length} cases <em>à cocher</em></> : oublies.length ? <>{oublies.length} case{oublies.length > 1 ? 's' : ''} <em>que tu avais oubliée{oublies.length > 1 ? 's' : ''}</em></> : <>Rien d’oublié, <em>bravo</em></>} intro="Les voyageurs filtrent par équipement. Une case vide, et ton annonce sort de leur recherche, même si tu as tout sur place.">
        {oublies.length > 0 && <div className="rr-eq on">{oublies.map(e => <span key={e}><Plus size={17} weight="bold" />{e}</span>)}</div>}
        {affiches.length > 0 && <><h3>Déjà cochés</h3><div className="rr-eq">{affiches.map(e => <span key={e}><Check size={16} weight="bold" />{e}</span>)}</div></>}
        {absents.length > 0 && <><h3>Tu ne les as pas</h3><div className="rr-eq no">{absents.map(e => <span key={e}>{e}</span>)}</div>{r.equipements[EQUIPEMENTS.find(e => /fum/i.test(e.label))?.id ?? ''] === 'non' && <div className="rr-c al"><Warning size={26} /><div><h3>Le détecteur de fumée passe avant tout</h3><p>Il est obligatoire dans chaque logement en France. Installe-le, puis coche la case. Source : service-public.gouv.fr, F19950.</p></div></div>}</>}
      </Page>

      <Page k="Tes règles de la maison" titre={b.regles.length ? <>Airbnb les vérifie <em>jusqu’en mars 2027</em></> : <>Tes règles <em>passent bien</em></>} intro="Depuis le 20 novembre 2026, les règles doivent rester raisonnables. Si l’une ne passe pas, Airbnb te laisse au moins 20 jours pour la corriger.">
        {b.regles.length > 0 && <div className="rr-rg">{b.regles.map((g, i) => <div key={i}><p>{g.avant}</p><ArrowRight size={20} /><p>{g.apres}</p></div>)}</div>}
        <div className="rr-2"><div className="rr-c"><h3>Tu ne peux plus demander</h3><ul><li>De laver et ranger la vaisselle</li><li>De défaire les lits ou lancer une lessive</li><li>D’emporter les poubelles hors du logement</li><li>De ne pas utiliser un équipement affiché</li></ul></div><div className="rr-c j"><h3>Tu peux encore demander</h3><ul><li>De laisser la vaisselle dans l’évier</li><li>De rassembler les serviettes utilisées</li><li>De trier dans les poubelles de la maison</li><li>D’éteindre la climatisation en partant</li></ul></div></div>
        <p className="rr-s">Les amendes et pénalités écrites par l’hôte ne passent plus, sauf exceptions. Source : Airbnb, « Important changes to house rules », mis à jour le 3 novembre 2026.</p>
      </Page>

      <Page k="Prêt pour 2027" titre={<>Ce qu’Airbnb regarde, <em>et qui s’en occupe</em></>} intro="Airbnb cite quatre critères principaux pour classer les logements. La liste complète reste secrète, et personne ne peut payer pour monter.">
        <div className="rr-cr">{CRITERES.map(([I, t, quoi, qui]) => <div key={t}><span className="ic"><I size={24} /></span><div><h3>{t}</h3><p>{quoi}</p></div><p className="q">{qui}</p></div>)}</div>
        <div className="rr-2"><div className="rr-c j"><h3><MagnifyingGlass size={19} /> La recherche change</h3><p>Airbnb a annoncé fin septembre 2026 une recherche avec ses propres mots, d’abord aux États-Unis. Des équipements bien cochés et des détails précis t’y préparent.</p></div><div className="rr-c j"><h3><CalendarCheck size={19} /> Ta routine du mois</h3><p>Répondre en moins de 24 heures, tenir ton calendrier à jour, éviter d’annuler, relire ta note de propreté.</p></div></div>
        <p className="rr-s">Sources : centre d’aide Airbnb, article 39, et page « Fonctionnement du site ».</p>
      </Page>

      <section className="rr-p rr-fin"><p className="rr-k">Et maintenant</p><h2>Tu dis oui, <em>je m’occupe du reste</em></h2><p className="rr-i">Rien à copier. Tu ne me donnes jamais ton mot de passe.</p>
        <ol>{([[Check, 'Tu valides', 'Un clic sur « C’est bon pour moi ». Une correction avant ? Réponds à mon e-mail.'], [Envelope, 'Tu m’invites comme co-hôte', `${cr ? 'D’abord, tu crées l’annonce avec ton adresse, tu la publies et tu bloques le calendrier. Puis sur' : 'Sur'} Airbnb : Annonces, ton annonce, Co-hôtes. Mon adresse : ${MAIL_COHOTE}. Choisis « Accès complet ».`], [HouseLine, 'Je mets tout en ligne', 'Titre, description, photos, légendes, équipements, règles. Sous 3 jours ouvrés. Ni tes prix, ni ton calendrier, ni tes messages.'], [Key, 'Tu retires mon accès', 'Je te préviens par e-mail dès que c’est fini. Un clic, et je ne vois plus rien.'], [CalendarCheck, 'Je reviens 30 jours après', 'Je relis ton annonce en ligne et je t’écris ce que j’ajusterais. C’est compris.']] as const).map(([I, t, x]) => <li key={t}><span className="ic"><I size={24} /></span><div><h3>{t}</h3><p>{x}</p></div></li>)}</ol>
        <p className="rr-s">L’IA prépare, je relis chaque ligne et j’ajoute mon avis d’hôte. Une annonce claire aide le voyageur à choisir. Elle ne promet pas de réservations.</p>
      </section>

      <details className="rf-c np"><summary>Tu préfères tout copier toi-même ?</summary>
        <div className="rf-h"><h3>Titre</h3><Copier texte={titre} nom="le titre" /></div><p>{titre}</p>
        <div className="rf-h"><h3>Description</h3><Copier texte={b.description} nom="la description" /></div><p className="rf-tx">{b.description}</p>
        <h3>Légendes, dans le nouvel ordre</h3>{b.photos.map((p, i) => <div className="rf-h" key={p.n}><span>{i + 1}. {p.legende}</span><Copier petit texte={p.legende} nom={`la légende ${i + 1}`} /></div>)}
        {b.regles.length > 0 && <><h3>Règles de la maison</h3>{b.regles.map((g, i) => <div className="rf-h" key={i}><span>{g.apres}</span><Copier petit texte={g.apres} nom={`la règle ${i + 1}`} /></div>)}</>}
      </details>
    </div>
  )
}
