'use client'

// Vue « Liste » du Calendrier : les jours qui bougent, l'un après l'autre
// (arrivées, départs, ménages, rendez-vous), puis les derniers jours passés.
import { Broom, Clock, SignIn, SignOut } from '@phosphor-icons/react/dist/ssr'
import { CANAL_LABEL, nightsOfStay, type Stay } from '@/lib/calendar/stays'
import { eventIsFor } from '@/lib/logements/scope'
import { DateTile, euros, hour } from './StayPanel'
import type { CalEvent } from './calendrier-shared'
import type { MenageSlot } from './page'

export default function ListView({ stays, slots, events, today, isDone, nomOf, onStay, onDay }: {
  stays: Stay[]
  slots: MenageSlot[]
  events: CalEvent[]
  today: string
  isDone: (slot: MenageSlot) => boolean
  nomOf: (e: CalEvent) => string | null
  onStay: (key: string, date: string) => void
  onDay: (date: string) => void
}) {
  const days = new Map<string, React.ReactNode[]>()
  const add = (d: string, node: React.ReactNode) => { const l = days.get(d); if (l) l.push(node); else days.set(d, [node]) }
  const line = (key: string, icon: React.ReactNode, main: string, sub: string, onClick: () => void) => (
    <button key={key} type="button" className="jc-ai" onClick={onClick}>{icon}<span className="jc-x">{main} <small>{sub}</small></span></button>
  )
  const sorted = [...stays].sort((a, b) => a.start.localeCompare(b.start))
  for (const s of sorted) add(s.end, line(`${s.key}-d`, <SignOut size={17} />, `${s.who}${s.guestMissing ? ', départ' : ' part'}`, `${s.logement} · ${CANAL_LABEL[s.canal]}`, () => onStay(s.key, s.end)))
  for (const m of slots) add(m.date, line(m.id, <Broom size={17} />, isDone(m) ? 'Ménage fait' : 'Ménage', `${m.logementName} · ${hour(m.startTime)} à ${hour(m.endTime)}`, () => onDay(m.date)))
  for (const s of sorted) {
    const n = nightsOfStay(s)
    add(s.start, line(`${s.key}-a`, <SignIn size={17} />, `${s.who}${s.guestMissing ? ', arrivée' : ' arrive'}`, [s.logement, CANAL_LABEL[s.canal], `${n} nuit${n > 1 ? 's' : ''}`, s.montant != null && euros(s.montant)].filter(Boolean).join(' · '), () => onStay(s.key, s.start)))
  }
  for (const e of events) {
    if (e.category === 'menage' && slots.some(m => m.manualEventId === e.id || (m.date === e.date && eventIsFor(e, { id: m.logementId, nom: m.logementName })))) continue
    add(e.date, line(e.id, <Clock size={17} />, e.title, [e.category !== 'menage' && nomOf(e), e.start_time && hour(e.start_time), e.category === 'rdv' ? 'Rendez-vous' : e.category === 'menage' ? 'Ménage' : 'Tâche'].filter(Boolean).join(' · '), () => onDay(e.date)))
  }

  const keys = Array.from(days.keys()).sort()
  const next = keys.filter(d => d >= today).slice(0, 60)
  const past = keys.filter(d => d < today).slice(-15).reverse()
  const row = (d: string) => <div className={`jc-ad${d < today ? ' past' : ''}`} key={d}><DateTile date={d} now={d === today} /><div>{days.get(d)}</div></div>

  return (
    <div className="jc-ag">
      {next.length > 0 ? next.map(row) : <p style={{ color: 'var(--text-2)', margin: '12px 0' }}>Rien de prévu. Change les filtres ou ajoute une réservation.</p>}
      {past.length > 0 && <><h3>Récemment</h3>{past.map(row)}</>}
    </div>
  )
}
