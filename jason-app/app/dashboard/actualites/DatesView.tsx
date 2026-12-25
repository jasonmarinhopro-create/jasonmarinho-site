'use client'

// « Dates à retenir » (24/12/2026, maquette validée par Jason : « très très bien
// fait ») : la prochaine en grand, les suivantes à déplier, « C'est fait ».
import { useState } from 'react'
import { ArrowUpRight, Bell, CaretDown, CaretUp, Check, Lightbulb, Warning } from '@phosphor-icons/react/dist/ssr'
import { siteDe, type DateRetenue } from '@/lib/actualites/journal'

export type Etat = 'fait' | 'ecarte' | 'non' | null
const VISIBLES = 5
const jourDe = (j: string) => { const d = new Date(`${j}T12:00:00Z`); return { n: d.getUTCDate() === 1 ? '1er' : String(d.getUTCDate()), court: d.toLocaleDateString('fr-FR', { timeZone: 'UTC', month: 'short' }), long: d.toLocaleDateString('fr-FR', { timeZone: 'UTC', month: 'long' }) } }
const dans = (n: number) => (n === 0 ? 'aujourd’hui' : n === 1 ? 'demain' : n > 60 ? `dans ${Math.round(n / 30.4)}\u00a0mois` : `dans ${n}\u00a0jours`)

export default function DatesView({ dates, urssaf, etats, rappel, onEtat, onRappel }: {
  /** Pros : au mois ou au trimestre, pour ne montrer que leurs dates */
  urssaf?: { trimestre: boolean; onChange: (trimestre: boolean) => void }
  dates: DateRetenue[]; etats: Map<string, Etat>; rappel: boolean; onEtat: (d: DateRetenue, etat: Etat) => void; onRappel: () => void
}) {
  const [ouverte, setOuverte] = useState<string | null>(null)
  const [voirFaites, setVoirFaites] = useState(false)
  const reste = dates.filter(d => !etats.get(d.cle))
  const faites = dates.filter(d => etats.get(d.cle) === 'fait')
  const [une, ...suite] = reste.slice(0, VISIBLES)

  const pourquoi = (d: DateRetenue) => (
    <div className="jd-w">
      {d.detail.pourquoi && <div><Lightbulb size={18} weight="bold" /><span><b>Pourquoi : </b>{d.detail.pourquoi}</span></div>}
      {d.detail.risque && <div><Warning size={18} weight="bold" /><span><b>Si tu l&apos;oublies : </b>{d.detail.risque}</span></div>}
      {d.detail.aide && <div><Check size={18} weight="bold" /><span><b>Pour t&apos;aider : </b>{d.detail.aide}</span></div>}
    </div>
  )
  const liens = (d: DateRetenue) => (
    <>
      {d.actu ? <a className="jo-l" href={`#actu-${d.actu}`}>Lire la nouvelle</a> : d.source && <a className="jo-l" href={d.source} target="_blank" rel="noopener noreferrer">{siteDe(d.source)} <ArrowUpRight size={13} weight="bold" /></a>}
      <button type="button" className="jo-l" onClick={() => onEtat(d, 'ecarte')}>Pas pour moi</button>
    </>
  )
  const ligne = (d: DateRetenue, fait = false) => {
    const j = jourDe(d.date), on = ouverte === d.cle
    const basculer = () => setOuverte(on ? null : d.cle)
    return (
      <li key={d.cle} className={fait ? 'fait' : undefined}>
        <div className="jd-l">
          <button type="button" className="jd-c" aria-label={`${fait ? 'Remettre à faire' : 'C’est fait'} : ${d.texte}`} aria-pressed={fait} onClick={() => onEtat(d, fait ? null : 'fait')}><i><Check size={15} weight="bold" /></i></button>
          <span className="jo-j"><i>{j.n}</i>{j.court}</span>
          <button type="button" className="jd-t" aria-expanded={on} onClick={basculer}>
            <span><b>{d.texte}</b>{d.qui && <small>{d.qui}</small>}</span>
            <em>{!fait && <span>{dans(d.jours)}</span>}{on ? <CaretUp size={14} weight="bold" /> : <CaretDown size={14} weight="bold" />}</em>
          </button>
        </div>
        {on && <div className="jd-m">{pourquoi(d)}{!fait && <div className="jd-a">{liens(d)}</div>}</div>}
      </li>
    )
  }

  return (
    <section className="jr-c jd" id="dates">
      <div className="jd-h"><h2>Dates à retenir</h2>
        {faites.length > 0 && <button type="button" className="jo-l" aria-expanded={voirFaites} onClick={() => setVoirFaites(v => !v)}><Check size={15} weight="bold" />{faites.length} {faites.length > 1 ? 'faites' : 'faite'}{voirFaites ? <CaretUp size={13} weight="bold" /> : <CaretDown size={13} weight="bold" />}</button>}
      </div>
      {urssaf && (
        <div className="jd-u"><span id="jd-urssaf">Tu déclares à l&apos;Urssaf</span><div role="group" aria-labelledby="jd-urssaf">
          {[false, true].map(t => <button key={String(t)} type="button" className={urssaf.trimestre === t ? 'on' : undefined} aria-pressed={urssaf.trimestre === t} onClick={() => urssaf.trimestre !== t && urssaf.onChange(t)}>{t ? 'chaque trimestre' : 'chaque mois'}</button>)}
        </div></div>
      )}
      {voirFaites && faites.length > 0 && <ul style={{ marginBottom: 16 }}>{faites.map(d => ligne(d, true))}</ul>}
      {une ? (
        <div className={suite.length ? 'jd-2' : undefined}>
          <div className="jr-hero jd-1">
            <div className="jd-n">{une.jours > 0 && <b>{une.jours}</b>}<span>{une.jours === 0 ? 'C’est aujourd’hui' : une.jours === 1 ? 'jour avant' : 'jours avant'}<br />le {jourDe(une.date).n} {jourDe(une.date).long}</span></div>
            <div><h3>{une.texte}</h3>{une.qui && <p>{une.qui}</p>}</div>
            {pourquoi(une)}
            <div className="jd-a"><button type="button" className="jc-cta y" onClick={() => onEtat(une, 'fait')}><Check size={16} weight="bold" />C&apos;est fait</button>{liens(une)}</div>
          </div>
          {suite.length > 0 && <ul>{suite.map(d => ligne(d))}</ul>}
        </div>
      ) : <p className="jd-0"><b>Tu es à jour</b>La prochaine date arrivera ici toute{'\u00a0'}seule.</p>}
      <div className="jd-r"><span id="jd-rappel"><Bell size={17} weight="bold" />Me prévenir 7{'\u00a0'}jours avant chaque{'\u00a0'}date</span><button type="button" role="switch" aria-checked={rappel} aria-labelledby="jd-rappel" onClick={onRappel} /></div>
    </section>
  )
}
