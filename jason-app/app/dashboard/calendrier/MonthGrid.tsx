'use client'

// Grille d'un mois (23/12/2026) : cases arrondies sans trait, une ligne par
// logement, barres du milieu du jour d'arrivée au milieu du jour de départ.
// Aucun séjour n'est caché : la semaine s'agrandit si besoin.
import { memo } from 'react'
import { Broom, Check } from '@phosphor-icons/react/dist/ssr'
import { layoutWeek, type BarItem, type Canal } from '@/lib/calendar/stays'
import { buildCalendarDays, DAYS_FR, MONTHS_FR } from './calendrier-shared'

export interface GridItem extends BarItem {
  title: string
  sub: string
  tone: Canal | 'rdv' | 'tache' | 'menage'
  /** Il reste quelque chose à faire : point jaune */
  todo: boolean
  past: boolean
  hint: string
  open: { stay: string } | { day: string }
}

interface Props {
  year: number
  month: number
  /** Dessine les jours voisins (vue 1 mois sur ordinateur), sinon cases vides */
  around: boolean
  today: string
  selected: string | null
  range: { start: string; end: string } | null
  blocked: Set<string>
  items: GridItem[]
  /** Tous les logements affichés : le nom du logement est écrit même sur une barre courte */
  both: boolean
  menages: Map<string, boolean>
  onDay: (date: string) => void
  onBar: (item: GridItem, e: React.MouseEvent) => void
}

const longDay = (d: string) => new Date(d + 'T12:00:00Z').toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' })

function MonthGrid({ year, month, around, today, selected, range, blocked, items, both, menages, onDay, onBar }: Props) {
  const cells = buildCalendarDays(year, month)
  const weeks = Array.from({ length: cells.length / 7 }, (_, i) => cells.slice(i * 7, i * 7 + 7))
  return (
    <section className="jc-mo" aria-label={`${MONTHS_FR[month]} ${year}`}>
      <h3>{MONTHS_FR[month]} {year}</h3>
      <div className="jc-dow" aria-hidden>{DAYS_FR.map(d => <span key={d}>{d}</span>)}</div>
      {weeks.map(week => {
        const shown = around ? week : week.filter(c => c.inMonth)
        const { bars, rows } = layoutWeek(items, week[0].date, shown[0].date, shown[shown.length - 1].date)
        return (
          <div key={week[0].date} className="jc-wk" style={{ minHeight: `calc(var(--bt) + ${Math.max(1, rows)} * var(--lh) + 5px)` }}>
            {week.map(({ date, day, inMonth }) => {
              if (!inMonth && !around) return <span key={date} aria-hidden />
              const men = menages.get(date)
              const inRange = !!range && date >= range.start && date <= range.end
              const cls = ['jc-cell', !inMonth && 'off', inMonth && date < today && 'past', date === today && 'now', blocked.has(date) && 'shut', inRange ? 'rng' : date === selected && 'sel']
              return (
                <button
                  key={date} type="button" data-date={date} className={cls.filter(Boolean).join(' ')}
                  aria-label={`${longDay(date)}${men === undefined ? '' : men ? ', ménage fait' : ', ménage prévu'}${blocked.has(date) ? ', jour fermé' : ''}`}
                  onClick={() => onDay(date)}
                >
                  <b>{day}</b>
                  {men !== undefined && <span className={`jc-men${men ? ' ok' : ''}`} title={men ? 'Ménage fait' : 'Ménage'}>{men ? <Check size={14} weight="bold" /> : <Broom size={14} />}</span>}
                </button>
              )
            })}
            {bars.map(({ item, x0, x1, row, openStart, openEnd }) => {
              const w = x1 - x0
              return (
                <button
                  key={item.key} type="button" title={item.hint} aria-label={item.hint}
                  className={`jc-bar c-${item.tone}${item.past ? ' past' : ''}${openStart ? ' os' : ''}${openEnd ? ' oe' : ''}${item.todo && w >= 0.8 ? ' todo' : ''}${item.sub ? ' hs' : ''}`}
                  style={{
                    left: `calc((100% + var(--cg)) * ${x0 / 7} + 2px)`,
                    width: `calc((100% + var(--cg)) * ${w / 7} - var(--cg) - 4px)`,
                    top: `calc(var(--bt) + ${row} * var(--lh))`,
                  }}
                  onClick={e => onBar(item, e)}
                >
                  {w >= 0.8 && <><b>{item.title}</b>{(both || w >= 2.3) && item.sub && <small>{item.sub}</small>}</>}
                </button>
              )
            })}
          </div>
        )
      })}
    </section>
  )
}

export default memo(MonthGrid)
