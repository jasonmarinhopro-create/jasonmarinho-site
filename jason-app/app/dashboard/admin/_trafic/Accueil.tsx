'use client'

import { useContext, useState } from 'react'
import { ArrowRight } from '@phosphor-icons/react/dist/ssr'
import { RUB_NOM, classement, rubHref, villesParMetier, type Chiffre, type Ligne, type Mouvement, type RubKey, type TraficData } from '@/lib/visibility/trafic'
import { fmtInt } from '@/lib/visibility/admin-rules'
import { AllerCtx, BoutonConseil, Nombre, Pastille, TEINTES, ToutVaBien, Vers } from './parts'
import Fenetre from './Fenetre'

const MOTS: Partial<Record<RubKey, [string, string, string]>> = {
  inscrits: ['inscrit', 'inscrits', 'Aucun inscrit'], pagespros: ['demande à un pro', 'demandes à un pro', 'Aucune demande'], partenaires: ['clic partenaire', 'clics partenaires', 'Aucun clic partenaire'],
}
const comparer = (c: Pick<Chiffre, 'n' | 'avant'>) => {
  if (c.n === null || c.avant === null) return ''
  const g = c.n - c.avant
  return g > 0 ? `${fmtInt(g)} de plus` : g < 0 ? `${fmtInt(-g)} de moins` : 'pareil qu’avant'
}

/**
 * Accueil de Trafic & SEO (27/12/2026, maquette validée par Jason) : une carte
 * par rubrique, avec l'essentiel dedans. Même esprit que l'accueil de l'admin,
 * mais ses styles sont à part : ne pas les partager, celui de l'admin ne bouge pas.
 */
export default function Accueil({ d, direct }: { d: TraficData; direct?: React.ReactNode }) {
  const { quand, durees } = useContext(AllerCtx)
  const [vu, setVu] = useState<{ l: Ligne; unite: string } | null>(null)
  const ouvrir = (m: Mouvement) => { const r = d.rubriques[m.rub]; setVu({ l: r?.lignes.find(x => x.id === m.id) ?? m, unite: r?.unite ?? '' }) }
  const h = (k: RubKey) => rubHref(k, d.duree), R = d.rubriques
  const [gens, ...autres] = d.chiffres
  const max = Math.max(3, Math.min(4, Math.min(d.monte.length, d.descend.length) + 1))
  const sources = (R.visiteurs?.lignes ?? []).filter(x => x.n > 0)
  const parts = sources.length > 5 ? [...sources.slice(0, 4), { id: 'reste', nom: 'Le reste', n: sources.slice(4).reduce((t, x) => t + x.n, 0) }] : sources
  const rech = (R.recherches?.lignes ?? []).filter(x => !x.tags?.includes('marque'))
  const suivies = (R.controle?.lignes ?? []).reduce((t, x) => t + (x.poids ?? 0), 0), dedans = R.controle?.tete.n ?? 0
  return (
    <>
      {vu && <Fenetre l={vu.l} unite={vu.unite} fermer={() => setVu(null)} />}

      <section className="tf-c tf-hero tf-ho tf-6">
        <div className="tf-hh"><span>{quand}</span>{durees}</div>
        <h1>{gens.n ? <><em>{fmtInt(gens.n)}</em> visiteur{gens.n > 1 ? 's' : ''}</> : gens.n === null ? 'Visiteurs : pas de réponse' : 'Personne n’est venu'}
          {gens.n !== null && gens.avant !== null && <span>{comparer(gens)} que {d.duree === 'mois' ? 'les 4 semaines d’avant' : 'la semaine d’avant'}</span>}</h1>
        <div>
          <div className="tf-hs">{autres.map(c => <Vers key={c.key} href={h(c.key)}>{c.n ? <b>{fmtInt(c.n)}</b> : null}<span>{c.n === null ? 'Pas de réponse' : MOTS[c.key]![c.n > 1 ? 1 : c.n ? 0 : 2]}</span><small>{comparer(c)}</small></Vers>)}</div>
          <Vers href={h('direct')} className="tf-dir"><i />{direct ?? 'En direct'}<ArrowRight size={13} weight="bold" /></Vers>
        </div>
      </section>

      <AFaire d={d} />

      <Carte k="visiteurs" titre="D’où ils viennent" d={d}>
        {parts.length > 0 ? <>
          <div className="tf-ba" aria-hidden="true">{parts.map((x, i) => <i key={x.id} style={{ flexGrow: x.n, background: TEINTES[i] }} />)}</div>
          <ul className="tf-le">{parts.map((x, i) => <li key={x.id}><i style={{ background: TEINTES[i] }} /><span>{x.nom}</span><b>{fmtInt(x.n)}</b></li>)}</ul>
        </> : <p className="tf-txt">Aucune visite mesurée.</p>}
      </Carte>

      <section className="tf-c tf-6 tf-mv">
        <Bouge titre="Ça monte" l={d.monte.slice(0, max)} ouvrir={ouvrir} vide="Rien n’a vraiment monté." />
        <Bouge titre="Ça descend" l={d.descend.slice(0, max)} ouvrir={ouvrir} vide="Rien n’a vraiment baissé." />
      </section>

      <Carte k="pages" d={d}><Top d={d} k="pages" n={6} vide="Aucune page lue." /></Carte>
      <Carte k="villes" d={d}><Top d={d} k="villes" n={6} vide="Aucune ville visitée." /></Carte>

      <Carte k="recherches" d={d}>
        <div className="tf-gd">{fmtInt(R.recherches?.tete.n ?? 0)}<small>où Google te montre</small></div>
        <div className="tf-tr">{([['en 1re page', rech.filter(x => x.n <= 10)], ['presque', rech.filter(x => x.n > 10 && x.n <= 20)], ['encore loin', rech.filter(x => x.n > 20)]] as Array<[string, Ligne[]]>).map(([t, l]) => <span key={t}><b>{fmtInt(l.length)}</b>{t}</span>)}</div>
      </Carte>
      <Carte k="fiches" d={d}><Top d={d} k="fiches" n={3} vide="Aucune fiche ouverte cette fois." /></Carte>
      <Carte k="controle" d={d}>
        <div className="tf-gd">{fmtInt(dedans)}<small>sur {fmtInt(suivies)}</small></div>
        <div className="tf-jg"><u style={{ width: `${suivies ? (dedans / suivies) * 100 : 0}%` }} /></div>
        <p className="tf-txt">{suivies > dedans ? `${fmtInt(suivies - dedans)} n’y sont pas encore` : 'Elles y sont toutes'}</p>
      </Carte>
      <Carte k="partenaires" d={d}><Top d={d} k="partenaires" n={3} vide="Aucun clic cette fois." /></Carte>

      <Carte k="pagespros" d={d} large><Metiers l={R.pagespros?.lignes ?? []} /></Carte>
      <section className="tf-c tf-6 tf-pt">
        <h2 className="tf-lb">Ce que je partage</h2>
        <div className="tf-ps">{(['groupes', 'messages', 'liens', 'newsletter'] as RubKey[]).map(k => {
          const t = R[k]?.tete
          return <Vers key={k} href={h(k)}><span>{RUB_NOM[k]}</span>{t?.n ? <span><b>{fmtInt(t.n)}</b><small>{k === 'liens' ? 'clic' : 'visiteur'}{t.n > 1 ? 's' : ''}<Pastille l={t} texte /></small></span> : <small>{!t ? 'pas de réponse' : k === 'liens' ? 'aucun clic' : 'personne'}{t?.avant ? `, ${fmtInt(t.avant)} avant` : ''}</small>}</Vers>
        })}</div>
      </section>
    </>
  )
}

/** Une carte = une rubrique : on touche n'importe où pour l'ouvrir */
function Carte({ k, titre, d, large, children }: { k: RubKey; titre?: string; d: TraficData; large?: boolean; children: React.ReactNode }) {
  const nom = titre ?? RUB_NOM[k]
  return (
    <Vers href={rubHref(k, d.duree)} className={`tf-c tf-ca ${large ? 'tf-6' : 'tf-3'}`}>
      <h2 className="tf-lb">{nom}<i><ArrowRight size={13} weight="bold" aria-hidden="true" /></i></h2>
      {d.rubriques[k] ? children : <p className="tf-txt">Pas de réponse pour l’instant.</p>}
    </Vers>
  )
}

/** Une chose à la fois, la plus utile d'abord */
function AFaire({ d }: { d: TraficData }) {
  const [i, setI] = useState(0)
  const l = d.conseils, c = l[i % Math.max(1, l.length)]
  if (!c) return <section className="tf-c tf-3 tf-fa1 tf-bien"><h2 className="tf-lb">À faire{d.conseilsFaits.length > 0 && <Vers href={rubHref('conseils', d.duree)}>Voir</Vers>}</h2><div className="mi"><ToutVaBien d={d} /></div></section>
  return (
    <section className="tf-c tf-3 tf-fa1">
      <h2 className="tf-lb">À faire{l.length > 1 && <Vers href={rubHref('conseils', d.duree)}>Voir les {l.length}</Vers>}</h2>
      <div aria-live="polite"><p className="tf-ft">{c.titre}</p><p>{c.texte}</p></div>
      <div className="act"><BoutonConseil c={c} />{l.length > 1 && <button type="button" className="tf-au" onClick={() => setI(i + 1)}>Une autre idée</button>}</div>
    </section>
  )
}

function Bouge({ titre, l, ouvrir, vide }: { titre: string; l: Mouvement[]; ouvrir: (m: Mouvement) => void; vide: string }) {
  return (
    <div>
      <h2 className="tf-h">{titre}</h2>
      {l.length ? l.map(x => <button type="button" key={`${x.rub}-${x.id}`} onClick={() => ouvrir(x)} className="tf-l"><b>{x.nom}</b><small>{x.type}</small><Nombre l={x} /></button>) : <p className="tf-txt">{vide}</p>}
    </div>
  )
}

function Top({ d, k, n, vide }: { d: TraficData; k: RubKey; n: number; vide: string }) {
  const r = d.rubriques[k]!
  const l = classement(r, r.filtreDefaut ?? '', 'tout').filter(x => x.n > 0).slice(0, n)
  if (!l.length) return <p className="tf-txt">{vide}</p>
  return <ol className="tf-tp">{l.map((x, i) => <li key={x.id}><i>{i + 1}</i><span>{x.nom}</span><Pastille l={x} texte /><b>{fmtInt(x.n)}</b></li>)}</ol>
}

function Metiers({ l }: { l: Ligne[] }) {
  const v = villesParMetier(l, 4), M = [['photographe', 'Photo'], ['menage', 'Ménage'], ['depannage', 'Dépannage']]
  const max = Math.max(1, ...v.flatMap(x => Object.values(x.c).map(y => y.n)))
  if (!v.length) return <p className="tf-txt">Aucune page vue.</p>
  return (
    <div className="tf-mt">
      <span />{M.map(([k, n]) => <em key={k}>{n}</em>)}
      {v.map(x => [<span key={x.nom}>{x.nom}</span>, ...M.map(([k, n]) => {
        const q = x.c[k]?.n ?? 0
        return <u key={x.nom + k} title={`${n} à ${x.nom}`} style={{ background: `color-mix(in srgb, #2E9B74 ${q ? 14 + Math.round((q / max) * 40) : 0}%, var(--tile-bg))` }}>{q || ''}</u>
      })])}
    </div>
  )
}
