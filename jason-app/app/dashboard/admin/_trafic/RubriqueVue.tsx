'use client'

import { useMemo, useState } from 'react'
import { ArrowUp, ArrowDown, Check, CaretLeft, CaretRight } from '@phosphor-icons/react/dist/ssr'
import { RUB_NOM, gainDe, rubHref, type Conseil, type Ligne, type Rubrique } from '@/lib/visibility/trafic'
import { matchesText, fmtInt } from '@/lib/visibility/admin-rules'
import type { Duree } from '@/lib/visibility/semaines'
import { BoutonConseil, Nombre, Vers } from './parts'
import Fenetre from './Fenetre'

type Ouvrir = (l: Ligne) => void
const rang = (n: number) => (n === 1 ? '1re' : `${n}e`)
const a = (l: Ligne, t: string) => !!l.tags?.includes(t)

/** Une rubrique : le chiffre et le conseil en haut, une présentation propre au sujet, la recherche en bas. */
export default function RubriqueVue({ r, conseil, duree }: { r: Rubrique; conseil?: Conseil; duree: Duree }) {
  const [vu, setVu] = useState<Ligne | null>(null)
  const Corps = CORPS[r.key]
  return (
    <>
      {vu && <Fenetre l={vu} unite={r.unite} fermer={() => setVu(null)} />}
      <Tete r={r} conseil={conseil} />
      {r.lignes.length > 0 && (Corps ? <Corps r={r} ouvrir={setVu} duree={duree} /> : <Simple r={r} ouvrir={setVu} />)}
    </>
  )
}

function Tete({ r, conseil }: { r: Rubrique; conseil?: Conseil }) {
  const { n, avant, mot } = r.tete
  const g = avant === null ? null : n - avant
  const faits = !conseil && r.faits?.length ? r.faits.slice(0, 4) : null
  return (
    <>
      <section className={`tf-c tf-hero tf-tete ${conseil || faits ? 'tf-5' : 'tf-12 large'}`}>
        <h1>{RUB_NOM[r.key]}</h1>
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

/** Évolution en une pastille */
function Pastille({ l }: { l: Ligne }) {
  const g = gainDe(l)
  if (!g) return null
  return <span className={`tf-fl ${g > 0 ? 'u' : 'b'}`}>{g > 0 ? <ArrowUp size={12} weight="bold" aria-label="en hausse de" /> : <ArrowDown size={12} weight="bold" aria-label="en baisse de" />}{Math.abs(g)}</span>
}

function Bouge({ l, ouvrir }: { l: Ligne[]; ouvrir: Ouvrir }) {
  const utile = l.filter(x => !x.place || (x.poids ?? 0) >= 5)
  const m = utile.filter(x => gainDe(x) > 0).sort((x, y) => gainDe(y) - gainDe(x)), d = utile.filter(x => gainDe(x) < 0).sort((x, y) => gainDe(x) - gainDe(y))
  if (!m.length && !d.length) return null
  const max = Math.min(4, Math.max(2, Math.min(m.length, d.length) + 1))
  const bloc = (titre: string, sens: 'u' | 'b', x: Ligne[], seul: boolean) => x.length > 0 && (
    <section className={`tf-c ${seul ? 'tf-12' : 'tf-6'}`}>
      <h2 className="tf-h"><i className={sens}>{sens === 'u' ? <ArrowUp size={16} weight="bold" /> : <ArrowDown size={16} weight="bold" />}</i>{titre}</h2>
      {x.slice(0, max).map(y => <Rang key={y.id} l={y} ouvrir={ouvrir} />)}
    </section>
  )
  return <>{bloc('Ça monte', 'u', m, !d.length)}{bloc('Ça descend', 'b', d, !m.length)}</>
}

const PAR = 6
/** Tout le reste : fermé au départ, on cherche ou on tourne les pages ; la carte ne s'allonge jamais. */
function Chercher({ r, ouvrir, quoi }: { r: Rubrique; ouvrir: Ouvrir; quoi: string }) {
  const [q, setQ] = useState('')
  const [filtre, setFiltre] = useState(r.filtreDefaut ?? '')
  const [tout, setTout] = useState(false)
  const [p, setP] = useState(0)
  const l = useMemo(() => r.lignes.filter(x => (!filtre || a(x, filtre)) && (!q.trim() || matchesText(q, x.nom, x.sous, ...(x.recherches ?? []).map(y => y.q)))), [r.lignes, filtre, q])
  const montrer = tout || q.trim().length > 0 || filtre !== (r.filtreDefaut ?? '')
  const pages = Math.ceil(l.length / PAR), page = Math.min(p, Math.max(0, pages - 1))
  if (r.lignes.length <= 4) return null
  return (
    <section className="tf-c tf-12">
      <div className="tf-ck">
        <h2 className="tf-h">{quoi}</h2>
        {r.filtres && <select className="tf-in" aria-label="Afficher" value={filtre} onChange={e => { setFiltre(e.target.value); setP(0) }}>{!r.filtreDefaut && <option value="">Toutes</option>}{r.filtres.map(f => <option key={f.key} value={f.key}>{f.label}</option>)}</select>}
        <input className="tf-in" type="search" aria-label={quoi} placeholder="Tape un nom…" value={q} onChange={e => { setQ(e.target.value); setP(0) }} />
        <button type="button" className="tf-ch" aria-expanded={montrer} onClick={() => { if (montrer) { setQ(''); setFiltre(r.filtreDefaut ?? '') } setTout(!montrer); setP(0) }}>{montrer ? 'Refermer' : 'Tout voir'}</button>
      </div>
      {montrer && (l.length === 0 ? <p className="tf-txt">Rien ne correspond.</p> : (
        <>
          <div className="tf-2c">{l.slice(page * PAR, page * PAR + PAR).map(x => <Rang key={x.id} l={x} ouvrir={ouvrir} />)}</div>
          {pages > 1 && (
            <div className="tf-pg">
              <button type="button" className="tf-ch" disabled={page === 0} onClick={() => setP(page - 1)} aria-label="Page d’avant"><CaretLeft size={15} weight="bold" /></button>
              <span>{page + 1} sur {pages}</span>
              <button type="button" className="tf-ch" disabled={page >= pages - 1} onClick={() => setP(page + 1)} aria-label="Page d’après"><CaretRight size={15} weight="bold" /></button>
            </div>
          )}
        </>
      ))}
    </section>
  )
}

type PropsCorps = { r: Rubrique; ouvrir: Ouvrir; duree: Duree }

// ── Visiteurs et inscrits : une bande partagée entre les sources, puis une tuile chacune ──
const TEINTES = ['#004C3F', '#2E8B6A', '#FFD56B', '#8CC9AE', '#D9A441', '#C9D8D0', '#A7B5AE']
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
      <Bouge l={l} ouvrir={ouvrir} />
      <Chercher r={r} ouvrir={ouvrir} quoi="Chercher une recherche" />
    </>
  )
}

// ── Villes : six cartes, avec les pros qui manquent ──
function Villes({ r, ouvrir }: PropsCorps) {
  const v = r.lignes.filter(x => a(x, 'ville'))
  const top = v.filter(x => x.n > 0).slice(0, 6)
  const sans = v.filter(x => a(x, 'sanspro') && x.n > 0 && !top.includes(x)).slice(0, 10)
  return (
    <>
      {top.length > 0 && (
        <Carte titre="Les villes les plus visitées" sous="Coché : un pro est inscrit. Vide : personne pour répondre à un hôte.">
          <div className="tf-tu" style={colonnes(top.length, 3)}>
            {top.map(x => (
              <button type="button" key={x.id} className="tf-ti" onClick={() => ouvrir(x)}>
                <span className="nm">{x.nom}</span>
                <span className="ch"><b>{fmtInt(x.n)}</b><Pastille l={x} /></span>
                <span className="tf-me">{(x.metiers ?? []).filter(m => m.cle !== 'Devenir hôte').map(m => <span key={m.cle} className={m.pro ? 'oui' : ''}>{m.pro && <Check size={11} weight="bold" aria-label="pro inscrit :" />}{m.cle === 'Photographe' ? 'Photo' : m.cle}</span>)}</span>
              </button>
            ))}
          </div>
        </Carte>
      )}
      {sans.length > 0 && <Carte titre="Visitées aussi, sans aucun pro" sous="De bonnes villes où chercher un pro."><div className="tf-pu">{sans.map(x => <button type="button" key={x.id} className="tf-ch" onClick={() => ouvrir(x)}>{x.nom}<b>{x.n}</b></button>)}</div></Carte>}
      <Bouge l={v} ouvrir={ouvrir} />
      <Chercher r={r} ouvrir={ouvrir} quoi="Chercher une ville" />
    </>
  )
}

// ── Pages pros par ville : un tableau villes × métiers, la case se fonce avec les visites ──
function Tableau({ r, ouvrir }: PropsCorps) {
  const M = [['photographe', 'Photo'], ['menage', 'Ménage'], ['depannage', 'Dépannage']] as const
  const villes = useMemo(() => {
    const m = new Map<string, { nom: string; t: number; vues: number; c: Record<string, Ligne> }>()
    for (const l of r.lignes) {
      const nom = l.nom.replace(/^\S+ à /, ''), x = m.get(nom) ?? { nom, t: 0, vues: 0, c: {} }
      x.t += l.n; x.vues += l.poids ?? 0; x.c[M.find(([k]) => a(l, k))![0]] = l
      m.set(nom, x)
    }
    return [...m.values()].sort((p, q) => q.t - p.t || q.vues - p.vues).slice(0, 8)
  }, [r.lignes]) // eslint-disable-line react-hooks/exhaustive-deps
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
      <Bouge l={r.lignes} ouvrir={ouvrir} />
      <Chercher r={r} ouvrir={ouvrir} quoi="Chercher une page" />
    </>
  )
}

// ── Fiches pros : trois colonnes, de la mieux vue à celle qui attend ──
function Fiches({ r, ouvrir }: PropsCorps) {
  const vues = r.lignes.filter(x => x.n > 0), montrees = r.lignes.filter(x => !x.n && (x.poids ?? 0) > 0), non = r.lignes.filter(x => !x.n && !(x.poids ?? 0))
  const cols = ([['Des hôtes les ouvrent', vues], ['Google les montre, personne n’ouvre', montrees], ['Pas encore vues', non]] as Array<[string, Ligne[]]>).filter(([, l]) => l.length)
  return (
    <>
      {cols.map(([t, l]) => <Colonne key={t} titre={t} l={l} ouvrir={ouvrir} large={cols.length === 3 ? 'tf-4' : cols.length === 2 ? 'tf-6' : 'tf-12'} />)}
      {r.lignes.length > 12 && <Chercher r={r} ouvrir={ouvrir} quoi="Chercher un pro" />}
    </>
  )
}
function Colonne({ titre, l, ouvrir, large }: { titre: string; l: Ligne[]; ouvrir: Ouvrir; large: string }) {
  const [plus, setPlus] = useState(false)
  return (
    <section className={`tf-c ${large}`}>
      <h2 className="tf-h">{titre}</h2>
      {l.slice(0, plus ? 12 : 4).map(x => x.n > 0 ? <Rang key={x.id} l={x} ouvrir={ouvrir} /> : <button type="button" key={x.id} className="tf-l" onClick={() => ouvrir(x)}><b>{x.nom}</b><small>{x.sous}</small></button>)}
      {l.length > 4 && !plus && <button type="button" className="tf-more" onClick={() => setPlus(true)}>Et {l.length - 4} de plus</button>}
    </section>
  )
}

// ── Pages et blog : quatre familles, puis ce qui est lu et ce qui dort ──
function Pages({ r, ouvrir, duree }: PropsCorps) {
  const F = [['article', 'Articles'], ['outil', 'Simulateurs et outils'], ['partenaire', 'Partenaires et comparatifs'], ['autre', 'Le reste du site']] as const
  const fam = F.map(([k, nom]) => { const l = r.lignes.filter(x => a(x, k)); return { k, nom, l, n: l.reduce((t, x) => t + x.n, 0), av: l.some(x => x.avant === null) ? null : l.reduce((t, x) => t + (x.avant ?? 0), 0) } }).filter(f => f.n > 0).sort((x, y) => y.n - x.n)
  const dort = r.lignes.filter(x => (x.poids ?? 0) >= 20 && (x.clics ?? 0) / (x.poids ?? 1) < 0.01).sort((x, y) => (y.poids ?? 0) - (x.poids ?? 0)).slice(0, 5)
  const lues = r.lignes.filter(x => x.n > 0 && x.id !== '/').slice(0, 5)
  return (
    <>
      <Carte titre="Ce qu’ils lisent">
        <div className="tf-tu" style={colonnes(fam.length, 4)}>{fam.map(f => (
          <button type="button" key={f.k} className="tf-ti" onClick={() => ouvrir(f.l[0])}>
            <span className="nm">{f.nom}</span>
            <span className="ch"><b>{fmtInt(f.n)}</b><Pastille l={{ id: f.k, nom: '', sous: '', n: f.n, avant: f.av }} /></span>
            <small>lectures. En tête : {f.l[0].nom}</small>
          </button>
        ))}</div>
        <div style={{ marginTop: 14 }}><Vers href={`${rubHref('pages', duree)}&detail=1`} className="tf-ch">Mes deux analyses gratuites</Vers></div>
      </Carte>
      {lues.length > 0 && <Carte large={dort.length ? 'tf-6' : 'tf-12'} titre="Les plus lues" sous="Hors page d’accueil.">{lues.map(x => <Rang key={x.id} l={x} ouvrir={ouvrir} />)}</Carte>}
      {dort.length > 0 && <Carte large={lues.length ? 'tf-6' : 'tf-12'} titre="Montrées, mais pas ouvertes" sous="Google les affiche, on ne clique pas : titre ou place à revoir.">{dort.map(x => <button type="button" key={x.id} className="tf-l" onClick={() => ouvrir(x)}><b>{x.nom}</b><small>{x.clics ? `${x.clics} clic${x.clics > 1 ? 's' : ''}` : 'aucun clic'}</small><span className="tf-n">{fmtInt(x.poids ?? 0)}<em>affichages</em></span></button>)}</Carte>}
      <Bouge l={r.lignes} ouvrir={ouvrir} />
      <Chercher r={r} ouvrir={ouvrir} quoi="Chercher une page" />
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

// ── Partenaires : une tuile par partenaire, puis les pages qui ne rapportent rien ──
function Partenaires({ r, ouvrir, duree }: PropsCorps) {
  const l = r.lignes.filter(x => x.n > 0), partis = r.lignes.filter(x => !x.n)
  const href = `${rubHref('partenaires', duree)}&detail=1`
  return (
    <>
      <Carte titre="Qui reçoit les clics">
        {l.length > 0 && <div className="tf-tu" style={colonnes(Math.min(l.length, 6), 3)}>{l.slice(0, 6).map(x => <button type="button" key={x.id} className="tf-ti" onClick={() => ouvrir(x)}><span className="nm">{x.nom}</span><span className="ch"><b>{fmtInt(x.n)}</b><Pastille l={x} /></span><small>{x.sous}</small></button>)}</div>}
        {partis.length > 0 && <p className="tf-txt" style={{ marginTop: l.length ? 12 : 0 }}>Plus de clic cette fois : {partis.map(x => `${x.nom} (${x.avant} avant)`).join(', ')}.</p>}
        <div style={{ marginTop: 14 }}><Vers href={href} className="tf-cta">Voir les ventes et le détail</Vers></div>
      </Carte>
      {!!r.aide?.length && <Carte titre="Lues, sans aucun clic" sous="Mets le lien partenaire plus haut dans ces pages."><div className="tf-2c">{r.aide.map(x => <Rang key={x.id} l={x} ouvrir={ouvrir} />)}</div></Carte>}
    </>
  )
}

function Simple({ r, ouvrir }: { r: Rubrique; ouvrir: Ouvrir }) {
  const l = r.lignes
  return l.length <= 6
    ? <Carte titre="Le détail"><div className={l.length > 1 ? 'tf-2c' : undefined}>{l.map(x => <Rang key={x.id} l={x} ouvrir={ouvrir} />)}</div></Carte>
    : <Chercher r={r} ouvrir={ouvrir} quoi="Tout le détail" />
}

const CORPS: Partial<Record<Rubrique['key'], (p: PropsCorps) => React.ReactNode>> = {
  visiteurs: Sources, inscrits: Sources, recherches: Etageres, villes: Villes, pagespros: Tableau, fiches: Fiches, pages: Pages, controle: Jauges, partenaires: Partenaires,
}
