'use client'

// Vue « Planning » du Calendrier (23/12/2026) : une ligne par logement, les
// jours en colonnes, rangés par propriétaire. Pour qui gère plusieurs
// logements ; affichée d'office à partir de 5 (la vue Mois ne peut plus garder
// une ligne par logement). 14 jours sur ordinateur, 7 sur téléphone.
import { useMemo } from 'react'
import { Broom, Warning } from '@phosphor-icons/react/dist/ssr'
import { blockedDays, nightsOf } from '@/lib/calendar/blocked-days'
import { planRow, staysByLogement } from '@/lib/calendar/planning'
import { CANAL_LABEL, diffDays, nightsOfStay, shiftDay, type Stay } from '@/lib/calendar/stays'
import { normNom } from '@/lib/logements/scope'
import { chercher, parProprietaire } from '@/lib/logements/liste'
import type { IcalEvent, LogementOption, MenageSlot } from './page'
import { shortDay } from './StayPanel'

const wd = (d: string) => new Date(d + 'T12:00:00Z').toLocaleDateString('fr-FR', { weekday: 'short', timeZone: 'UTC' }).replace('.', '')

export default function PlanningView({ from, days, today, selected, q, logements, stays, slots, blockedEvents, hidden, isDone, needs, onDay, onStay, onFree }: {
  from: string
  days: number
  today: string
  selected: string | null
  /** Recherche en cours, déjà appliquée aux séjours et aux ménages */
  q: string
  logements: LogementOption[]
  stays: Stay[]
  slots: MenageSlot[]
  /** Dates importées, avec le logement de leur flux : jours fermés par l'hôte */
  blockedEvents: Array<IcalEvent & { logement: string | null }>
  hidden: Set<string>
  isDone: (m: MenageSlot) => boolean
  needs: (s: Stay) => boolean
  onDay: (d: string) => void
  onStay: (key: string, d: string) => void
  /** Jour libre touché sur la ligne d'un logement */
  onFree: (logementId: string | null, d: string) => void
}) {
  const cols = Array.from({ length: days }, (_, i) => shiftDay(from, i))
  const last = cols[days - 1]

  const groups = useMemo(() => {
    const byNom = staysByLogement(stays)
    const known = new Set(logements.map(l => normNom(l.nom)))
    // Séjours d'un logement sans fiche, ou d'un calendrier relié à aucun logement
    const extra = Array.from(byNom.entries()).filter(([k]) => !known.has(k))
      .map(([k, l]): LogementOption => ({ id: `sans:${k}`, nom: l[0].logement.trim() || 'Logement non précisé' }))
    const all = [...logements, ...extra]
    const found = new Set(chercher(all, q).map(l => l.id))
    const cleaning = new Set(slots.map(m => normNom(m.logementName)))
    // Une recherche peut viser un voyageur : on garde les logements où il séjourne
    const list = q ? all.filter(l => found.has(l.id) || byNom.has(l.id.startsWith('sans:') ? l.id.slice(5) : normNom(l.nom)) || cleaning.has(normNom(l.nom))) : all
    const shut = new Map<string, IcalEvent[]>()
    for (const e of blockedEvents) { const k = normNom(e.logement); const l = shut.get(k); if (l) l.push(e); else shut.set(k, [e]) }
    return parProprietaire(list).map(g => ({
      proprietaire: g.proprietaire,
      rows: g.logements.map(l => {
        const k = l.id.startsWith('sans:') ? l.id.slice(5) : normNom(l.nom)
        const mine = byNom.get(k) ?? []
        const closed = shut.has(k) ? blockedDays(shut.get(k)!, today, hidden, nightsOf(mine)) : null
        return {
          l, ...planRow(mine, from, days),
          closed: closed ? Array.from({ length: days }, (_, i) => i).filter(i => closed.has(shiftDay(from, i))) : [],
          menages: slots.filter(m => m.date >= from && m.date <= last && normNom(m.logementName) === normNom(l.nom)),
        }
      }),
    }))
  }, [logements, stays, slots, blockedEvents, hidden, q, from, days, last, today])

  const titled = groups.some(g => g.proprietaire)
  const pc = (n: number) => `${(n / days) * 100}%`

  if (groups.length === 0) return <p style={{ color: 'var(--text-2)', margin: '16px 0' }}>Aucun logement ni voyageur ne correspond à « {q} ».</p>

  return (
    <div className="jc-pl">
      <div className="jc-plr jc-ph">
        <span />
        <div className="jc-pd" style={{ gridTemplateColumns: `repeat(${days},minmax(0,1fr))` }}>
          {cols.map(d => (
            <button key={d} type="button" className={`${d === today ? 'now' : ''}${d === selected ? ' sel' : ''}`} onClick={() => onDay(d)} aria-label={`Ouvrir le ${shortDay(d)}`}>{wd(d)}<b>{Number(d.slice(8))}</b></button>
          ))}
        </div>
      </div>
      {groups.map(g => (
        <section key={g.proprietaire ?? '-'} aria-label={g.proprietaire ?? undefined}>
          {titled && <h3 className="jc-pg">{g.proprietaire ?? 'Sans propriétaire indiqué'}<small>{g.rows.length} logement{g.rows.length > 1 ? 's' : ''}</small></h3>}
          {g.rows.map(({ l, bars, rows, conflit, closed, menages }) => {
            // La pastille ménage est posée sur le bord des barres : le nom et le point « à compléter » lui laissent la place
            const net = new Set(menages.map(m => m.date))
            return (
            <div className="jc-plr" key={l.id}>
              <span className="jc-pn1" title={l.nom}>{l.nom}{conflit && <span className="jc-pw" title="Deux séjours en même temps"><Warning size={13} weight="fill" aria-hidden /><i>Deux séjours en même temps</i></span>}</span>
              <div
                className="jc-tr" style={{ height: `calc(${rows} * 30px + 8px)`, backgroundSize: `${100 / days}% 100%` }}
                onClick={e => {
                  const r = e.currentTarget.getBoundingClientRect()
                  onFree(l.id.startsWith('sans:') ? null : l.id, shiftDay(from, Math.max(0, Math.min(days - 1, Math.floor(((e.clientX - r.left) / r.width) * days)))))
                }}
              >
                {today >= from && today <= last && <i className="jc-pt0" style={{ left: pc(diffDays(from, today)), width: pc(1) }} />}
                {closed.map(i => <i key={i} className="jc-px" style={{ left: pc(i), width: pc(1) }} title="Fermé sur Airbnb ou Booking" />)}
                {bars.map(b => {
                  const s = b.stay
                  const nom = s.guestMissing && s.canal !== 'autre' ? CANAL_LABEL[s.canal] : s.who
                  const n = nightsOfStay(s)
                  const hint = [s.who, l.nom, CANAL_LABEL[s.canal], `${shortDay(s.start)} au ${shortDay(s.end)}`, `${n} nuit${n > 1 ? 's' : ''}`].join(', ')
                  return (
                    <button
                      key={s.key} type="button" className={`jc-bar c-${s.canal}${b.openStart ? ' os' : ''}${b.openEnd ? ' oe' : ''}${needs(s) ? ' todo' : ''}${net.has(s.start) ? ' ms' : ''}${net.has(s.end) ? ' me' : ''}`} title={hint} aria-label={hint}
                      style={{ left: `calc(${pc(b.x0)} + ${b.openStart ? 0 : 2}px)`, width: `calc(${pc(b.x1 - b.x0)} - ${(b.openStart ? 0 : 2) + (b.openEnd ? 0 : 2)}px)`, top: 4 + b.row * 30 }}
                      onClick={e => { e.stopPropagation(); onStay(s.key, s.start < from ? from : s.start) }}
                    ><b>{nom}</b></button>
                  )
                })}
                {menages.map(m => (
                  <button
                    key={m.id} type="button" className={`jc-pm${isDone(m) ? ' ok' : m.sameDay ? ' x' : ''}`} style={{ left: pc(diffDays(from, m.date) + 0.5) }}
                    title={isDone(m) ? 'Ménage fait' : m.sameDay ? 'Ménage, avec une arrivée le jour même' : 'Ménage à faire'}
                    aria-label={`${isDone(m) ? 'Ménage fait' : 'Ménage à faire'}, ${l.nom}, ${shortDay(m.date)}`}
                    onClick={e => { e.stopPropagation(); onDay(m.date) }}
                  ><Broom size={11} weight="bold" /></button>
                ))}
              </div>
            </div>
            )
          })}
        </section>
      ))}
    </div>
  )
}

export const PLAN_CSS = `
.jc-pl{margin-top:8px;padding-bottom:10px}
.jc-plr{display:grid;grid-template-columns:168px minmax(0,1fr);align-items:center;border-top:1px solid var(--line-soft)}
.jc-ph{position:sticky;top:0;z-index:6;background:var(--panel-bg);border-top:none;padding-bottom:4px}
.jc-pd{display:grid}.jc-pd button{border:none;background:none;cursor:pointer;padding:4px 0;font-size:12px;line-height:1.25;color:var(--text-3);border-radius:10px}
.jc-pd button:hover{background:var(--accent-bg)}.jc-pd b{display:block;width:26px;margin:1px auto 0;font:400 16px/26px var(--font-fraunces),serif;color:var(--text);border-radius:50%}
.jc-pd .sel b{box-shadow:inset 0 0 0 1.5px var(--accent-text)}.jc-pd .now b{background:#FFD56B;color:#3A2C00}
.jc-pg{display:flex;align-items:baseline;gap:8px;margin:14px 0 6px;font:600 13.5px/1.4 var(--font-outfit),sans-serif;color:var(--text-2)}.jc-pg small{font-weight:400;font-size:12.5px;color:var(--text-3)}
.jc-pn1{font-size:13.5px;font-weight:500;padding-right:10px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.jc-pw{display:flex;align-items:center;gap:4px;font-size:11.5px;color:var(--jc-amb);font-weight:600}.jc-pw i{font-style:normal;overflow:hidden;text-overflow:ellipsis}.jc-pw svg{flex:none}
.jc-tr{position:relative;cursor:pointer;background-image:linear-gradient(90deg,var(--line-soft) 1px,transparent 1px);background-repeat:repeat-x}
.jc-tr:hover{background-color:color-mix(in srgb,var(--accent-text) 4%,transparent)}
.jc-pt0,.jc-px{position:absolute;top:0;bottom:0;pointer-events:none}.jc-pt0{background:rgba(255,213,107,.16)}
.jc-px{background:repeating-linear-gradient(45deg,transparent 0 5px,var(--line-soft) 5px 7px)}
.jc-tr .jc-bar{height:28px;line-height:28px;font-size:12.5px}
.jc-tr .jc-bar.ms:not(.os){padding-left:15px}.jc-tr .jc-bar.me:not(.oe){padding-right:14px}.jc-tr .jc-bar.me.todo:not(.oe){padding-right:26px}.jc-tr .jc-bar.me.todo:not(.oe)::after{right:15px}
.jc-pm{position:absolute;top:8px;z-index:3;width:20px;height:20px;margin-left:-10px;padding:0;border-radius:50%;border:2px solid var(--panel-bg);background:#FFD56B;color:#3A2C00;display:flex;align-items:center;justify-content:center;cursor:pointer}
.jc-pm.x{box-shadow:0 0 0 2px #C98A00}.jc-pm.ok{background:var(--tile-bg);color:var(--accent-text)}
.jc-plnav{display:none}
@media (min-width:901px) and (max-width:1400px){.p3 .jc-mo{display:none}.jc-tb.p3 .jc-seg button{padding:6px 8px}}
@media (max-width:900px){
 .jc-tb.p3{gap:1px}.jc-tb.p3 .jc-seg button{padding:7px;font-size:12.5px}.jc-tb.p3>.jc-rb{width:34px}
 .jc-plr{grid-template-columns:minmax(0,1fr);padding:7px 0 5px}.jc-ph{top:var(--header-h);padding:4px 0}.jc-ph>span{display:none}
 .jc-pn1{display:flex;gap:8px;align-items:center;font-size:13px;padding:0 0 1px}
 .jc-plnav{display:flex;align-items:center;justify-content:space-between;margin-top:8px;font-weight:600}
}
`
