'use client'

import { useContext, useMemo, useState } from 'react'
import { ArrowUp, ArrowDown, Check, CaretLeft, CaretRight } from '@phosphor-icons/react/dist/ssr'
import { RUB_NOM, classement, gainDe, rubHref, villesParMetier, type Conseil, type Ligne, type Rubrique, type SensClassement } from '@/lib/visibility/trafic'
import { matchesText, fmtInt } from '@/lib/visibility/admin-rules'
import type { Duree } from '@/lib/visibility/semaines'
import { AllerCtx, BoutonConseil, Nombre, Pastille, TEINTES, Vers } from './parts'
import Fenetre from './Fenetre'

type Ouvrir = (l: Ligne) => void
const rang = (n: number) => (n === 1 ? '1re' : `${n}e`)
const a = (l: Ligne, t: string) => !!l.tags?.includes(t)

/** Une rubrique : le chiffre et le conseil en haut, le classement, puis ce qui est propre au sujet. */
export default function RubriqueVue({ r, conseil, duree }: { r: Rubrique; conseil?: Conseil; duree: Duree }) {
  const [vu, setVu] = useState<Ligne | null>(null)
  const Corps = CORPS[r.key]
  return (
    <>
      {vu && <Fenetre l={vu} unite={r.unite} fermer={() => setVu(null)} />}
      <Tete r={r} conseil={conseil} />
      {r.lignes.length > 0 && (Corps ? <Corps r={r} ouvrir={setVu} duree={duree} /> : <Classement r={r} ouvrir={setVu} />)}
    </>
  )
}

function Tete({ r, conseil }: { r: Rubrique; conseil?: Conseil }) {
  const { n, avant, mot } = r.tete
  const { quand } = useContext(AllerCtx)
  const g = avant === null ? null : n - avant
  const faits = !conseil && r.faits?.length ? r.faits.slice(0, 4) : null
  return (
    <>
      <section className={`tf-c tf-hero tf-tete ${conseil || faits ? 'tf-5' : 'tf-12 large'}`}>
        <h1>{RUB_NOM[r.key]}{r.key !== 'controle' && <small>{quand}</small>}</h1>
        {n > 0 ? <><b>{fmtInt(n)}</b><p>{mot}</p></> : <p className="rien">{r.phrase}</p>}
        {g !== null && (n > 0 || g !== 0) && <span className="tf-ev">{g > 0 ? <ArrowUp size={14} weight="bold" /> : g < 0 ? <ArrowDown size={14} weight="bold" /> : null}{g === 0 ? 'Pareil qu’avant' : `${fmtInt(Math.abs(g))} de ${g > 0 ? 'plus' : 'moins'}, c’était ${fmtInt(avant!)}`}</span>}
      </section>
      {conseil && <section className="tf-c tf-7 tf-tc"><h2>{conseil.titre}</h2><p>{conseil.texte}</p><BoutonConseil c={conseil} /></section>}
      {faits && <div className="tf-fx tf-7">{faits.map(f => <div key={f.t} className="tf-c"><b>{f.b}</b><span>{f.t}</span></div>)}</div>}
    </>
  )
}

function Carte({ titre, sous, large = 'tf-12', children }: { titre: string; sous?: string; large?: string; children: React.ReactNode }) {
  return <section className={`tf-c ${large}`}><h2 className="tf-h" style={sous ? { marginBottom: 2 } : undefined}>{titre}</h2>{sous && <p className="tf-txt" style={{ marginBottom: 10 }}>{sous}</p>}{children}</section>
}

function Rang({ l, ouvrir, sous }: { l: Ligne; ouvrir: Ouvrir; sous?: string }) {
  return <button type="button" className="tf-l" onClick={() => ouvrir(l)}><b>{l.nom}</b><small>{sous ?? l.sous}</small><Nombre l={l} /></button>
}

/** Autant de colonnes que de tuiles, sans case vide */
const colonnes = (n: number, max: number) => ({ '--tf-col': n === 4 && max === 3 ? 2 : Math.max(1, Math.min(n, max)) }) as React.CSSProperties

const PAR = 10
const SENS: Array<[SensClassement, string]> = [['tout', 'Tout'], ['monte', 'Ça monte'], ['descend', 'Ça descend']]
/** Le classement : dix lignes à la fois, ce qui monte, ce qui descend, un type, un nom. */
function Classement({ r, ouvrir, titre = 'Classement', bas }: { r: Rubrique; ouvrir: Ouvrir; titre?: string; bas?: React.ReactNode }) {
  const [q, setQ] = useState('')
  const [filtre, setFiltre] = useState(r.filtreDefaut ?? '')
  const [sens, setSens] = useState<SensClassement>('tout')
  const [p, setP] = useState(0)
  const rangees = useMemo(() => classement(r, filtre, sens).map((l, i) => ({ l, i: i + 1 })), [r, filtre, sens])
  const l = q.trim() ? rangees.filter(({ l: x }) => matchesText(q, x.nom, x.sous, ...(x.recherches ?? []).map(y => y.q)))
    // Le nom d'abord, puis ce qui correspond seulement par une recherche Google
    .sort((x, y) => Number(matchesText(q, y.l.nom)) - Number(matchesText(q, x.l.nom))) : rangees
  const max = Math.max(1, ...rangees.map(x => x.l.n))
  const pages = Math.ceil(l.length / PAR), page = Math.min(p, Math.max(0, pages - 1)), vues = l.slice(page * PAR, page * PAR + PAR)
  const long = r.lignes.length > 5, bouge = r.lignes.some(x => gainDe(x) !== 0)
  return (
    <section className="tf-c tf-12">
      <div className="tf-ck">
        <h2 className="tf-h">{titre}</h2>
        {bouge && <div className="tf-se" role="group" aria-label="Montrer">{SENS.map(([k, t]) => <button type="button" key={k} aria-pressed={sens === k} className={`tf-ch${sens === k ? ' on' : ''}`} onClick={() => { setSens(k); setP(0) }}>{t}</button>)}</div>}
        {long && r.filtres && <select className="tf-in" aria-label="Afficher" value={filtre} onChange={e => { setFiltre(e.target.value); setP(0) }}>{!r.filtreDefaut && <option value="">Tous les types</option>}{r.filtres.map(f => <option key={f.key} value={f.key}>{f.label}</option>)}</select>}
        {long && <input className="tf-in" type="search" aria-label="Chercher dans le classement" placeholder="Chercher…" value={q} onChange={e => { setQ(e.target.value); setP(0) }} />}
      </div>
      {!l.length ? <p className="tf-txt">{q.trim() || filtre ? 'Rien ne correspond.' : sens === 'monte' ? 'Rien n’a monté.' : 'Rien n’a baissé.'}</p> : (
        <ol className={`tf-cl${vues.length === 1 ? ' un' : ''}`} style={{ '--tf-r': Math.ceil(vues.length / 2) } as React.CSSProperties}>
          {vues.map(({ l: x, i }) => (
            <li key={x.id}><button type="button" onClick={() => ouvrir(x)}>
              <i className={i === 1 && sens === 'tout' ? 'p' : undefined}>{i}</i>
              <span className="nm">{x.nom}{x.metiers ? <Metiers l={x} /> : <small>{x.sous}</small>}</span>
              <Nombre l={x} />
              {!x.place && x.n > 0 && <u style={{ width: `${(x.n / max) * 100}%` }} />}
            </button></li>
          ))}
        </ol>
      )}
      {pages > 1 && (
        <div className="tf-pg">
          <button type="button" className="tf-ch" disabled={page === 0} onClick={() => setP(page - 1)} aria-label="Page d’avant"><CaretLeft size={15} weight="bold" /></button>
          <span>{page + 1} sur {pages}</span>
          <button type="button" className="tf-ch" disabled={page >= pages - 1} onClick={() => setP(page + 1)} aria-label="Page d’après"><CaretRight size={15} weight="bold" /></button>
        </div>
      )}
      {bas && <div style={{ marginTop: 14 }}>{bas}</div>}
    </section>
  )
}

/** Coché : un pro est inscrit dans cette ville. Vide : personne pour répondre à un hôte. */
function Metiers({ l }: { l: Ligne }) {
  return <span className="tf-me">{(l.metiers ?? []).filter(m => m.cle !== 'Devenir hôte').map(m => <span key={m.cle} className={m.pro ? 'oui' : ''}>{m.pro && <Check size={11} weight="bold" aria-label="pro inscrit :" />}{m.cle === 'Photographe' ? 'Photo' : m.cle}</span>)}</span>
}

type PropsCorps = { r: Rubrique; ouvrir: Ouvrir; duree: Duree }

// ── Visiteurs et inscrits : une bande partagée entre les sources, puis une tuile chacune ──
function Sources({ r, ouvrir }: PropsCorps) {
  const l = r.lignes.filter(x => x.n > 0), total = l.reduce((t, x) => t + x.n, 0), partis = r.lignes.filter(x => !x.n && x.avant)
  if (!total) return null
  return (
    <>
      <Carte titre="D’où ils viennent">
        <div className="tf-ba" aria-hidden="true">{l.map((x, i) => <i key={x.id} style={{ flexGrow: x.n, background: TEINTES[i % TEINTES.length] }} />)}</div>
        <div className="tf-tu" style={colonnes(l.length, 3)}>
          {l.map((x, i) => (
            <button type="button" key={x.id} className="tf-ti" onClick={() => ouvrir(x)}>
              <span className="nm"><i style={{ background: TEINTES[i % TEINTES.length] }} />{x.nom}</span>
              <span className="ch"><b>{fmtInt(x.n)}</b><Pastille l={x} /></span>
              <small>{Math.round((x.n / total) * 100)} % du total. {x.sous === 'aucun résultat' ? 'Aucun résultat mesuré.' : `${x.sous.charAt(0).toUpperCase()}${x.sous.slice(1)}.`}</small>
            </button>
          ))}
        </div>
        {partis.length > 0 && <p className="tf-txt" style={{ marginTop: 12 }}>Plus personne cette fois : {partis.map(x => `${x.nom} (${x.avant} avant)`).join(', ')}.</p>}
      </Carte>
    </>
  )
}

// ── Recherches : trois étagères, selon la place dans Google ──
function Etageres({ r, ouvrir }: PropsCorps) {
  const l = r.lignes.filter(x => !a(x, 'marque'))
  const et: Array<[string, string, Ligne[]]> = [
    ['En première page', 'places 1 à 10, là où les gens cliquent', l.filter(x => x.n <= 10)],
    ['Presque', 'places 11 à 20, un petit effort suffit', l.filter(x => x.n > 10 && x.n <= 20)],
    ['Encore loin', 'après la 20e place', l.filter(x => x.n > 20)],
  ]
  return (
    <>
      {et.map(([titre, sous, x]) => (
        <section key={titre} className="tf-c tf-4 tf-et">
          <h2 className="tf-h">{titre}<b>{fmtInt(x.length)}</b></h2>
          <p className="tf-txt">{sous}</p>
          {x.sort((p, q) => (q.clics ?? 0) - (p.clics ?? 0) || (q.poids ?? 0) - (p.poids ?? 0)).slice(0, 4).map(y => (
            <button type="button" key={y.id} className="tf-re" onClick={() => ouvrir(y)}><i>{rang(y.n)}</i><span>{y.nom}<small>vue {fmtInt(y.poids ?? 0)} fois{y.clics ? `, ${fmtInt(y.clics)} clic${y.clics > 1 ? 's' : ''}` : ''}</small></span></button>
          ))}
          {!x.length && <p className="tf-txt" style={{ marginTop: 10 }}>Aucune pour l’instant.</p>}
        </section>
      ))}
      <Classement r={r} ouvrir={ouvrir} />
    </>
  )
}

// ── Villes : le classement avec les pros qui manquent ──
function Villes({ r, ouvrir }: PropsCorps) {
  const sans = r.lignes.filter(x => a(x, 'ville') && a(x, 'sanspro') && x.n > 0).slice(0, 10)
  return (
    <>
      <Classement r={r} ouvrir={ouvrir} />
      {sans.length > 0 && <Carte titre="Visitées, sans aucun pro" sous="De bonnes villes où chercher un pro."><div className="tf-pu">{sans.map(x => <button type="button" key={x.id} className="tf-ch" onClick={() => ouvrir(x)}>{x.nom}<b>{x.n}</b></button>)}</div></Carte>}
    </>
  )
}

const METIERS = [['photographe', 'Photo'], ['menage', 'Ménage'], ['depannage', 'Dépannage']] as const
// ── Pages pros par ville : un tableau villes × métiers, la case se fonce avec les visites ──
function Tableau({ r, ouvrir }: PropsCorps) {
  const M = METIERS
  const villes = useMemo(() => villesParMetier(r.lignes, 8), [r.lignes])
  const max = Math.max(1, ...villes.flatMap(x => Object.values(x.c).map(l => l.n)))
  return (
    <>
      <Carte titre="Ville par ville, métier par métier" sous="Le chiffre : les visiteurs. Plus la case est foncée, plus elle est vue. Coché : un pro y est inscrit.">
        <table className="tf-tb">
          <thead><tr><th scope="col">Ville</th>{M.map(([k, n]) => <th key={k} scope="col">{n}</th>)}</tr></thead>
          <tbody>{villes.map(x => (
            <tr key={x.nom}><th scope="row">{x.nom}</th>{M.map(([k, n]) => {
              const l = x.c[k]
              return <td key={k}>{l ? <button type="button" onClick={() => ouvrir(l)} aria-label={`${n} à ${x.nom}, ${l.n} visiteurs`} style={{ background: `color-mix(in srgb, #2E9B74 ${l.n ? 14 + Math.round((l.n / max) * 40) : 0}%, var(--tile-bg))` }}>{l.n || '–'}{!a(l, 'sanspro') && <Check size={13} weight="bold" aria-label="pro inscrit" />}</button> : <span aria-label="pas encore vue" />}</td>
            })}</tr>
          ))}</tbody>
        </table>
      </Carte>
      <Classement r={r} ouvrir={ouvrir} />
    </>
  )
}

// ── Fiches pros : le classement des fiches ouvertes, puis celles qui attendent ──
function Fiches({ r, ouvrir }: PropsCorps) {
  const ouvertes = r.lignes.filter(x => x.n > 0)
  const montrees = r.lignes.filter(x => !x.n && (x.poids ?? 0) > 0), non = r.lignes.filter(x => !x.n && !(x.poids ?? 0))
  const cols = ([['Google les montre, personne n’ouvre', montrees], ['Pas encore vues', non]] as Array<[string, Ligne[]]>).filter(([, l]) => l.length)
  return (
    <>
      {ouvertes.length > 0 && <Classement r={{ ...r, lignes: ouvertes, filtres: r.filtres?.filter(f => f.key !== 'jamais' && f.key !== 'horsligne') }} ouvrir={ouvrir} titre="Celles que les hôtes ouvrent" />}
      {cols.map(([t, l]) => <Colonne key={t} titre={t} l={l} ouvrir={ouvrir} large={cols.length === 2 ? 'tf-6' : 'tf-12'} />)}
    </>
  )
}
function Colonne({ titre, l, ouvrir, large }: { titre: string; l: Ligne[]; ouvrir: Ouvrir; large: string }) {
  const [plus, setPlus] = useState(false)
  return (
    <section className={`tf-c ${large}`}>
      <h2 className="tf-h">{titre}</h2>
      <div className={large === 'tf-12' && l.length > 1 ? 'tf-2c' : undefined}>{l.slice(0, plus ? 12 : 4).map(x => <button type="button" key={x.id} className="tf-l" onClick={() => ouvrir(x)}><b>{x.nom}</b><small>{x.sous}</small></button>)}</div>
      {l.length > 4 && !plus && <button type="button" className="tf-more" onClick={() => setPlus(true)}>Et {l.length - 4} de plus</button>}
    </section>
  )
}

// ── Pages et blog : le classement, puis les familles et ce qui dort ──
function Pages({ r, ouvrir, duree }: PropsCorps) {
  const F = [['article', 'Articles'], ['outil', 'Simulateurs et outils'], ['partenaire', 'Partenaires et comparatifs'], ['autre', 'Le reste du site']] as const
  const fam = F.map(([k, nom]) => { const l = r.lignes.filter(x => a(x, k)); return { k, nom, l, n: l.reduce((t, x) => t + x.n, 0), av: l.some(x => x.avant === null) ? null : l.reduce((t, x) => t + (x.avant ?? 0), 0) } }).filter(f => f.n > 0).sort((x, y) => y.n - x.n)
  const dort = r.lignes.filter(x => (x.poids ?? 0) >= 20 && (x.clics ?? 0) / (x.poids ?? 1) < 0.01).sort((x, y) => (y.poids ?? 0) - (x.poids ?? 0)).slice(0, 5)
  return (
    <>
      <Classement r={r} ouvrir={ouvrir} />
      <Carte titre="Ce qu’ils lisent, par famille">
        <div className="tf-tu" style={colonnes(fam.length, 4)}>{fam.map(f => (
          <button type="button" key={f.k} className="tf-ti" onClick={() => ouvrir(f.l[0])}>
            <span className="nm">{f.nom}</span>
            <span className="ch"><b>{fmtInt(f.n)}</b><Pastille l={{ n: f.n, avant: f.av }} /></span>
            <small>lectures. En tête : {f.l[0].nom}</small>
          </button>
        ))}</div>
        <div style={{ marginTop: 14 }}><Vers href={`${rubHref('pages', duree)}&detail=1`} className="tf-ch">Mes deux analyses gratuites</Vers></div>
      </Carte>
      {dort.length > 0 && <Carte titre="Montrées, mais pas ouvertes" sous="Google les affiche, on ne clique pas : titre ou place à revoir."><div className="tf-2c">{dort.map(x => <button type="button" key={x.id} className="tf-l" onClick={() => ouvrir(x)}><b>{x.nom}</b><small>{x.clics ? `${x.clics} clic${x.clics > 1 ? 's' : ''}` : 'aucun clic'}</small><span className="tf-n">{fmtInt(x.poids ?? 0)}<em>affichages</em></span></button>)}</div></Carte>}
    </>
  )
}

// ── Pages dans Google : une jauge par famille ──
function Jauges({ r }: PropsCorps) {
  return (
    <Carte titre="Famille par famille">
      <div className="tf-2c">{r.lignes.map(x => {
        const t = x.poids ?? 0
        return <div key={x.id} className="tf-ja"><span>{x.nom}<b>{fmtInt(x.n)} sur {fmtInt(t)}</b></span><i><u style={{ width: `${t ? (x.n / t) * 100 : 0}%` }} /></i></div>
      })}</div>
    </Carte>
  )
}

// ── Partenaires : le classement, puis les pages qui ne rapportent rien ──
function Partenaires({ r, ouvrir, duree }: PropsCorps) {
  return (
    <>
      <Classement r={r} ouvrir={ouvrir} titre="Qui reçoit les clics" bas={<Vers href={`${rubHref('partenaires', duree)}&detail=1`} className="tf-cta">Voir les ventes et le détail</Vers>} />
      {!!r.aide?.length && <Carte titre="Lues, sans aucun clic" sous="Mets le lien partenaire plus haut dans ces pages."><div className="tf-2c">{r.aide.map(x => <Rang key={x.id} l={x} ouvrir={ouvrir} />)}</div></Carte>}
    </>
  )
}

const CORPS: Partial<Record<Rubrique['key'], (p: PropsCorps) => React.ReactNode>> = {
  visiteurs: Sources, inscrits: Sources, recherches: Etageres, villes: Villes, pagespros: Tableau, fiches: Fiches, pages: Pages, controle: Jauges, partenaires: Partenaires,
}
