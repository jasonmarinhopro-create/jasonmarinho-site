'use client'

// Parties vivantes de l'Accueil hôte en grille (22/12/2026, Jason : « que la
// souris, on puisse la faire passer sur le calendrier pour avoir des
// informations, pareil pour les prix en bas ») : infobulle au survol, au
// focus clavier et au toucher sur les séjours, les ménages et les mois.

import { useState } from 'react'
import Link from 'next/link'
import type { WeekRow, StayCanal } from '@/lib/home/host-hub'

const CANAL_LABEL: Record<StayCanal, string> = { direct: 'Réservation directe', airbnb: 'Airbnb', booking: 'Booking', autre: 'Autre plateforme' }

function fmtDay(d: string): string {
  return new Date(`${d}T12:00:00Z`).toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' })
}
function nights(a: string, b: string | null): number | null {
  if (!b) return null
  return Math.round((Date.parse(`${b}T12:00:00Z`) - Date.parse(`${a}T12:00:00Z`)) / 86400000)
}

type Tip = { key: string; left: number; row: number; lines: string[] }

export function WeekLanes({ days, rows, today }: { days: string[]; rows: WeekRow[]; today: string }) {
  const [tip, setTip] = useState<Tip | null>(null)
  const show = (t: Tip) => setTip(t)
  const hide = (key: string) => setTip(cur => (cur?.key === key ? null : cur))

  return (
    <div className="hh-gantt" onMouseLeave={() => setTip(null)}>
      <div />
      {days.map(d => {
        const dt = new Date(`${d}T12:00:00Z`)
        return (
          <div key={d} className={`hh-gh${d === today ? ' on' : ''}`}>
            {dt.toLocaleDateString('fr-FR', { weekday: 'short', timeZone: 'UTC' }).replace('.', '')}
            <b>{dt.getUTCDate()}</b>
          </div>
        )
      })}
      {rows.map((r, ri) => (
        <div key={r.logement} style={{ display: 'contents' }}>
          <div className="hh-glog" title={r.logement}>{r.logement}</div>
          <div className="hh-lane">
            {ri === 0 && <span className="hh-todayline" style={{ left: `${(0.5 / days.length) * 100}%` }} aria-hidden />}
            {r.bars.map((b, bi) => {
              const n = nights(b.arrivee, b.depart)
              const lines = [
                b.label,
                `${r.logement} · ${CANAL_LABEL[b.canal]}`,
                `Arrivée ${fmtDay(b.arrivee)}${b.depart ? ` · départ ${fmtDay(b.depart)}` : ''}`,
                ...(n ? [`${n} nuit${n > 1 ? 's' : ''}`] : []),
              ]
              const key = `${r.logement}-${b.id}`
              const t: Tip = { key, left: b.left + b.width / 2, row: ri, lines }
              return (
                <Link key={b.id} href="/dashboard/calendrier" prefetch={false}
                  className={`hh-stay c-${b.canal}${b.openStart ? ' os' : ''}${b.openEnd ? ' oe' : ''}`}
                  style={{ left: `${b.left}%`, width: `${b.width}%`, animationDelay: `${0.55 + ri * 0.08 + bi * 0.06}s` }}
                  aria-label={lines.join(', ')}
                  onMouseEnter={() => show(t)} onFocus={() => show(t)} onBlur={() => hide(key)}
                  onTouchStart={() => show(t)}>
                  <span className="hh-stay-t">{b.width > 9 ? b.label : ''}</span>
                </Link>
              )
            })}
            {r.menages.map(m => {
              const key = `${r.logement}-m-${m.date}`
              const lines = [m.done ? 'Ménage fait' : 'Ménage', `${r.logement}`, `${fmtDay(m.date)}${m.time ? ` · ${m.time.slice(0, 5).replace(':', ' h ')}` : ''}`]
              const t: Tip = { key, left: m.left, row: ri, lines }
              return (
                <Link key={key} href="/dashboard/calendrier/menage" prefetch={false} className={`hh-clean${m.done ? ' done' : ''}`}
                  style={{ left: `${m.left}%` }} aria-label={lines.join(', ')}
                  onMouseEnter={() => show(t)} onFocus={() => show(t)} onBlur={() => hide(key)} onTouchStart={() => show(t)}>
                  M
                </Link>
              )
            })}
            {tip && tip.row === ri && (
              <span className={`hh-tip${tip.left > 62 ? ' r' : ''}`} style={tip.left > 62 ? { right: `${100 - tip.left}%` } : { left: `${tip.left}%` }} role="status">
                <b>{tip.lines[0]}</b>
                {tip.lines.slice(1).map((l, i) => <span key={i}>{l}</span>)}
              </span>
            )}
          </div>
        </div>
      ))}
    </div>
  )
}

export function MonthColumns({ months }: { months: Array<{ label: string; full: string; value: number; upcoming: number; height: number; current: boolean; future: boolean }> }) {
  const [on, setOn] = useState<number | null>(null)
  const eur = (n: number) => `${Math.round(n).toLocaleString('fr-FR')} €`
  return (
    <div className="hh-cols" onMouseLeave={() => setOn(null)}>
      {months.map((m, i) => (
        <button key={m.label} type="button" className={`hh-col${on === i ? ' on' : ''}`}
          onMouseEnter={() => setOn(i)} onFocus={() => setOn(i)} onBlur={() => setOn(cur => (cur === i ? null : cur))} onClick={() => setOn(i)}
          aria-label={`${m.full} : ${eur(m.value)}${m.upcoming > 0 ? `, ${eur(m.upcoming)} à venir` : ''}`}>
          <b className={m.current ? 'cur' : m.future ? 'fut' : undefined} style={{ height: `${Math.max(m.height, m.upcoming > 0 || m.value > 0 ? 4 : 2)}%`, animationDelay: `${0.5 + i * 0.04}s` }} />
          <span>{m.label}</span>
          {on === i && (
            <span className={`hh-ctip${i >= months.length / 2 ? ' r' : ''}`} role="status">
              <strong>{m.full}{m.current ? ', en cours' : ''}</strong>
              <span>{m.value > 0 ? `${eur(m.value)} encaissés` : m.future ? 'Rien encaissé pour l\u2019instant' : 'Aucun revenu'}</span>
              {m.upcoming > 0 && <span>{eur(m.upcoming)} à venir</span>}
            </span>
          )}
        </button>
      ))}
    </div>
  )
}
