'use client'

// « Aujourd'hui » : départs, ménages, arrivées. Trois cartes de même hauteur sur
// ordinateur, l'une sous l'autre au téléphone (les ménages pressés d'abord).
import { useState, useTransition } from 'react'
import Link from 'next/link'
import { Broom, Check, Lightning, SignIn, SignOut } from '@phosphor-icons/react/dist/ssr'
import InlineStyle from '@/components/ui/InlineStyle'
import { CANAL_LABEL, shiftDay, type Canal } from '@/lib/calendar/stays'
import { journee, type JourMenage, type JourStay } from '@/lib/calendar/journee'
import { normNom } from '@/lib/logements/scope'
import { CANAL_CSS } from '../cal-css'
import { setMenageDone } from '../actions'

export type JourSlot = JourMenage & {
  startTime: string
  endTime: string
  /** Marqué terminé par l'équipe : l'hôte ne le décoche pas d'ici */
  equipe: boolean
}

const h = (t: string | null | undefined) => { const m = /^(\d{1,2})[:h]?(\d{2})?/.exec(t ?? ''); return m ? `${Number(m[1])} h${m[2] && m[2] !== '00' ? ` ${m[2]}` : ''}` : null }

export default function JourView({ today, stays, menages, heures, scopeChip, echec }: {
  today: string
  stays: JourStay[]
  menages: JourSlot[]
  /** Par nom de logement normalisé */
  heures: Record<string, { arrivee: string | null; depart: string | null; adresse: string | null }>
  scopeChip: React.ReactNode
  /** Une lecture a échoué : ne pas annoncer une journée calme */
  echec: boolean
}) {
  const [n, setN] = useState(0)
  const [over, setOver] = useState<Record<string, boolean>>({})
  const [error, setError] = useState('')
  const [, startT] = useTransition()
  const date = shiftDay(today, n)
  const j = journee(stays, menages.map(m => ({ ...m, done: over[m.id] ?? m.done })), date)
  const reste = j.menages.filter(m => !m.done).length
  const presses = j.menages.filter(m => !m.done && m.sameDay).length
  const titre = new Date(date + 'T12:00:00Z').toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' })

  function toggle(m: JourSlot) {
    const done = !m.done
    setError(''); setOver(o => ({ ...o, [m.id]: done }))
    startT(async () => {
      const r = await setMenageDone({ date: m.date, logementName: m.logementName, done, startTime: m.startTime, endTime: m.endTime }).catch(() => ({ ok: false as const, error: "Le ménage n'a pas été enregistré. Réessaie." }))
      if (!r.ok) { setOver(o => ({ ...o, [m.id]: !done })); setError(r.error) }
    })
  }

  const sejour = (s: JourStay & { menage?: 'fait' | 'a-faire' | null }, heure: string | null) => (
    <Link prefetch={false} key={s.key} className="jj-r" href={`/dashboard/calendrier?date=${date}&sejour=${encodeURIComponent(s.key)}`}>
      <span className="jc-x"><b>{s.logement}</b><small>{[/^Réservation /.test(s.who) ? null : s.who, CANAL_LABEL[s.canal as Canal], heure].filter(Boolean).join(' · ')}</small></span>
      {s.menage === 'a-faire' && <span className="jc-tag">Ménage à finir</span>}
      {s.menage === 'fait' && <span className="jj-ok"><Check size={13} weight="bold" />Prêt</span>}
    </Link>
  )
  const de = (s: JourStay) => heures[normNom(s.logement)]
  const carte = (cls: string, icon: React.ReactNode, titreCarte: string, nb: number, vide: string, contenu: React.ReactNode) => (
    <section className={`jm-block jj-c ${cls}`}><h2>{icon}{titreCarte}<em>{nb > 0 ? nb : ''}</em></h2>{nb > 0 ? contenu : <p className="jj-v">{vide}</p>}</section>
  )

  return (
    <div className="jc-vars jj">
      <InlineStyle css={CANAL_CSS + CSS} />
      <section className="jm-block jj-top">
        <div>{scopeChip}<h1>{titre.charAt(0).toUpperCase() + titre.slice(1)}</h1>
          <p>{echec ? 'Une partie des réservations n’a pas pu être lue. Recharge la page.'
            : reste > 0 ? <>{reste} ménage{reste > 1 ? 's' : ''} à faire{presses > 0 && <>, dont <b>{presses} avant une arrivée le jour même</b></>}</>
              : j.menages.length > 0 ? 'Tous les ménages sont faits.' : j.departs.length + j.arrivees.length > 0 ? 'Aucun ménage ce jour-là.' : 'Rien de prévu ce jour-là.'}</p></div>
        <div className="jc-seg" role="group" aria-label="Jour affiché">{([[-1, 'Hier'], [0, "Aujourd'hui"], [1, 'Demain']] as const).map(([k, l]) => <button key={k} type="button" className={n === k ? 'on' : ''} aria-pressed={n === k} onClick={() => setN(k)}>{l}</button>)}</div>
      </section>
      {error && <p className="jc-err" role="alert">{error}</p>}
      <div className="jj-g">
        {carte('d', <SignOut size={18} />, 'Départs', j.departs.length, 'Personne ne part.', j.departs.map(s => sejour(s, h(de(s)?.depart) && `avant ${h(de(s)?.depart)}`)))}
        {carte('m', <Broom size={18} />, 'Ménages', j.menages.length, 'Aucun ménage.', j.menages.map(m => (
          <div className="jj-r" key={m.id}>
            <span className="jc-x"><b>{m.logementName}</b><small>{h(m.startTime)} à {h(m.endTime)}</small>{m.sameDay && !m.done && <span className="jc-tag"><Lightning size={12} weight="fill" />Arrivée le jour même</span>}</span>
            {m.equipe ? <span className="jj-ok"><Check size={13} weight="bold" />Fait par l&apos;équipe</span>
              : <button type="button" className={`jc-ok jj-b${m.done ? ' on' : ''}`} aria-pressed={m.done} aria-label={m.done ? `Ménage fait à ${m.logementName}, annuler` : `Marquer fait le ménage de ${m.logementName}`} onClick={() => toggle(m)}><Check size={16} weight="bold" /></button>}
          </div>
        )))}
        {carte('a', <SignIn size={18} />, 'Arrivées', j.arrivees.length, "Personne n'arrive.", j.arrivees.map(s => sejour(s, h(de(s)?.arrivee) && `dès ${h(de(s)?.arrivee)}`)))}
      </div>
    </div>
  )
}

const CSS = `
.jj{padding:20px var(--dash-page-px) 48px;display:flex;flex-direction:column;gap:10px;color:var(--text);font-size:14px;line-height:1.45}
.jj-top{display:flex;align-items:center;justify-content:space-between;gap:12px 20px;flex-wrap:wrap}
.jj-top h1{margin:0;font:400 clamp(22px,2vw,26px)/1.25 var(--font-fraunces),serif}.jj-top p{margin:4px 0 0;color:var(--text-2)}.jj-top b{font-weight:600;color:var(--jc-amb)}
.jj-g{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}
.jj-c h2{display:flex;align-items:center;gap:8px;margin:0 0 6px;font:600 15px/1.4 var(--font-outfit),sans-serif}.jj-c h2 svg{color:var(--accent-text)}
.jj-c h2 em{margin-left:auto;font:300 28px/1 var(--font-fraunces),serif}
.jj-v{margin:6px 0 0;color:var(--text-3)}
.jj-r{display:flex;align-items:center;gap:10px;padding:10px 0;border-top:1px solid var(--line-soft);color:inherit;text-decoration:none}
.jj-r b{display:block;font-weight:600}.jj-r .jc-tag{margin-top:4px;padding:3px 9px}a.jj-r .jc-tag{margin:0}a.jj-r:hover b{color:var(--accent-text)}
.jj-ok{display:inline-flex;align-items:center;gap:5px;font-size:12.5px;font-weight:600;color:var(--accent-text);white-space:nowrap}
.jj-b{width:40px;height:40px;background:var(--tile-bg)}
@media (max-width:900px){.jj-g{grid-template-columns:minmax(0,1fr)}.jj-g .m{order:-1}.jj-top .jc-seg{width:100%;box-sizing:border-box}.jj-top .jc-seg button{flex:1;padding:9px 6px}}
`
