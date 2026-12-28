// Le rapport livré au client, aussi affiché dans l'admin avant l'envoi. A4 à l'impression.
import { equipementsOublies, notes, TITRE_MAX, type Brouillon, type Photo, type Reponses } from '@/lib/refonte/regles'
import { Copier } from './Boutons'

/* eslint-disable @next/next/no-img-element */
const Img = ({ src, alt }: { src: string; alt: string }) => (src ? <img src={src} alt={alt} /> : <div className="v" style={{ height: 120 }} />)

export default function Rapport({ prenom, r, photos, b, mot, urls, point }: { prenom: string; r: Reponses; photos: Photo[]; b: Brouillon; mot: string; urls: string[]; point?: string | null }) {
  const n = notes(r, photos, b), oublies = equipementsOublies(r), couv = b.photos[0]
  const titre = b.titres[0] ?? ''
  const etapes: Array<[string, string, string]> = [
    ['La couverture', `Mets la photo ${couv?.n ?? 1} en premier, puis suis le nouvel ordre.`, '6 min'], ['Le titre', `Colle « ${titre} ».`, '1 min'], ['La description', 'Colle chaque paragraphe dans sa rubrique.', '4 min'],
    ['Les légendes', 'Une par photo.', '6 min'], ['Les pièces', 'Range tes photos par pièce, comme indiqué sous chacune.', '3 min'],
    ...(oublies.length ? [['Les équipements', `Coche : ${oublies.join(', ').toLowerCase()}. Tu m’as confirmé que tu les as.`, '2 min'] as [string, string, string]] : []),
    ['L’anglais', 'Ajoute la traduction du titre et de la description.', '3 min'],
  ]
  const minutes = etapes.reduce((t, e) => t + parseInt(e[2]), 0)
  return (
    <>
      <section className="rf-c rf-v rf-pg">
        <p className="rf-k">Refonte d’annonce</p><h1>{prenom}, ton annonce <em>est refaite</em></h1>
        <p>Tout est prêt à copier : titre, description, légendes, ordre des photos, équipements et version anglaise.</p>
        <div className="rf-n"><b>{n.avant.score}</b><span className="f" style={{ fontSize: 30, color: '#FFD56B' }} aria-label="devient">→</span><b className="y">{n.apres.score}</b><p>sur 100 avec le barème de Guidhôte, une fois ces textes en ligne. Airbnb ne publie pas le sien.</p></div>
      </section>
      {point && <section className="rf-c" style={{ background: '#FFF4D2', borderColor: '#FFF4D2' }}><h3>Un mois après, ce que j’ajusterais</h3><p className="rf-tx">{point}</p></section>}
      <section className="rf-c rf-pg">
        <h2>L’essentiel</h2>
        <div className="rf-q"><img src="https://guidhote.fr/signature-jason.jpg" alt="Jason" width={58} height={58} /><div><p className="rf-tx">« {mot} »</p><p className="rf-s">Jason, hôte et fondateur de Guidhôte</p></div></div>
        <div>{n.avant.sections.map((s, i) => { const a = n.apres.sections[i]; return <div className="rf-ba" key={s.id}><span>{s.label}</span><i><span style={{ width: `${a.score / a.max * 100}%`, background: '#FFD56B' }} /><span style={{ width: `${s.score / s.max * 100}%`, background: '#004C3F' }} /></i><b>{s.score === a.score ? '' : `${s.score} → `}{a.score} / {a.max}</b></div> })}</div>
        <h3>Les trois changements qui comptent le plus</h3>
        <div className="rf-3">{b.essentiel.map((e, i) => <div key={i} style={{ background: '#F7F8F4', borderRadius: 16, padding: 16 }}><b style={{ fontWeight: 600 }}>{e.titre}</b><p className="rf-t" style={{ fontSize: 15 }}>{e.texte}</p></div>)}</div>
        <p className="rf-s">Tes avis ne changent pas : aucune refonte ne les améliore, et je ne promets pas plus de réservations.</p>
      </section>
      <section className="rf-c rf-pg rf-br">
        <h2>Avant, <em>après</em></h2>
        <div className="rf-2 k"><div className="rf-av"><Img src={urls[0]} alt="Couverture actuelle" /><div><p className="rf-s">Avant</p><h4>{r.titre}</h4><p className="rf-tx" style={{ fontSize: 'inherit' }}>{r.description.slice(0, 700)}{r.description.length > 700 ? '…' : ''}</p></div></div>
          <div className="rf-av"><Img src={urls[(couv?.n ?? 1) - 1]} alt="Nouvelle couverture" /><div><p className="rf-s">Après</p><h4>{titre}</h4><p className="rf-tx" style={{ fontSize: 'inherit' }}>{b.description.slice(0, 700)}{b.description.length > 700 ? '…' : ''}</p></div></div></div>
      </section>
      <section className="rf-c rf-pg rf-br">
        <h2>Le bon ordre, <em>et une légende chacune</em></h2>
        <div className="rf-ph">{b.photos.map((p, i) => <figure key={p.n}><Img src={urls[p.n - 1]} alt={p.legende} /><span className="rf-no">{i + 1}</span>{i === 0 && <span className="co">Couverture</span>}<figcaption><span>{p.legende}<small>{p.piece} · était en position {p.n}</small></span><Copier petit texte={p.legende} nom={`la légende ${i + 1}`} /></figcaption></figure>)}</div>
        {b.aRefaire.length > 0 && <div style={{ background: '#F7F8F4', borderRadius: 16, padding: 18 }}><h3>À refaire quand tu peux</h3><ul className="rf-t">{b.aRefaire.map((t, i) => <li key={i}>{t}</li>)}</ul></div>}
      </section>
      <section className="rf-c rf-pg rf-br">
        <h2>Tes textes, <em>prêts à coller</em></h2>
        <div>{b.titres.map((t, i) => <div className={`rf-ti${i ? '' : ' on'}`} key={i}><span>{t}</span><small>{i ? '' : 'mon choix · '}{[...t].length} / {TITRE_MAX}</small><Copier petit texte={t} nom={`le titre ${i + 1}`} /></div>)}</div>
        <div className="rf-2"><div><div className="rf-h"><h3>Description</h3><Copier texte={b.description} nom="la description" /></div><p className="rf-tx" style={{ marginTop: 10 }}>{b.description}</p></div>
          <div lang="en"><div className="rf-h"><h3 lang="fr">Version anglaise</h3><Copier texte={b.anglais.texte} nom="le texte anglais" /></div><div style={{ height: 10 }} /><div className="rf-ti on"><span>{b.anglais.titre}</span><Copier petit texte={b.anglais.titre} nom="le titre anglais" /></div><p className="rf-tx">{b.anglais.texte}</p></div></div>
      </section>
      <section className="rf-c rf-v rf-pg rf-br">
        <h2>Environ {minutes} minutes, <em>dans cet ordre</em></h2>
        <p>Sur Airbnb : Annonces, puis ton annonce.</p>
        <div>{etapes.map((e, i) => <div className="rf-et" key={e[0]}><span className="f">{i + 1}</span><div><b>{e[0]}</b><span>{e[1]}</span></div><small>{e[2]}</small></div>)}</div>
        <p style={{ fontSize: 14 }}>L’IA prépare, je relis chaque ligne et j’ajoute mon avis d’hôte. Un détail est faux ? Réponds à mon e-mail dans les 30 jours, je corrige. Ensuite, je relis ton annonce en ligne et je t’écris ce que j’ajusterais.</p>
      </section>
    </>
  )
}
