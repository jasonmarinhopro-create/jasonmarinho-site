'use client'

// Panneau de droite du Calendrier : le jour choisi, un séjour, son suivi.
import { useState } from 'react'
import Link from 'next/link'
import { eventIsFor } from '@/lib/logements/scope'
import {
  Broom, CalendarBlank, CaretLeft, CaretRight, ChatText, Check, Clock, FileText, House, PencilSimple, Plus, Trash, User, UserPlus, X,
} from '@phosphor-icons/react/dist/ssr'
import { CalendarInput } from '@/components/ui/CalendarInput'
import { CANAL_LABEL, diffDays, nightsOfStay, type NextMove, type Stay, type StayTodo } from '@/lib/calendar/stays'
import { CHECKLIST_ITEMS, CHECKLIST_TO_GABARIT, type CalEvent } from './calendrier-shared'
import type { MenageSlot } from './page'
import type { FormCat } from './EventForm'

const day = (d: string, o: Intl.DateTimeFormatOptions) => new Date(d + 'T12:00:00Z').toLocaleDateString('fr-FR', { ...o, timeZone: 'UTC' })
export const shortDay = (d: string) => day(d, { weekday: 'short', day: 'numeric', month: 'short' })
export const longDay = (d: string) => { const t = day(d, { weekday: 'long', day: 'numeric', month: 'long' }); return t.charAt(0).toUpperCase() + t.slice(1) }
export const hour = (t: string) => { const [h, m] = t.split(':'); return `${Number(h)} h${m && m !== '00' ? ` ${m}` : ''}` }
export const euros = (n: number) => `${n.toLocaleString('fr-FR', { minimumFractionDigits: Number.isInteger(n) ? 0 : 2, maximumFractionDigits: 2 })} €`
const plural = (n: number, w: string) => `${n} ${w}${n > 1 ? 's' : ''}`

export function DateTile({ date, now }: { date: string; now?: boolean }) {
  return <span className={`jc-dt${now ? ' now' : ''}`}>{day(date, { weekday: 'short' })}<b>{Number(date.slice(8))}</b>{day(date, { month: 'short' })}</span>
}

export function PanelHead({ title, sub, onBack, onClose, children }: { title: string; sub?: string; onBack?: () => void; onClose: () => void; children?: React.ReactNode }) {
  return (
    <div className="jc-pt">
      {onBack && <button type="button" className="jc-rb" style={{ marginLeft: -8 }} onClick={onBack} aria-label="Retour au jour"><CaretLeft size={16} weight="bold" /></button>}
      <div className="jc-x"><h3>{title}</h3>{sub && <small>{sub}</small>}</div>
      {children}
      <button type="button" className="jc-rb jc-close" onClick={onClose} aria-label="Fermer"><X size={16} weight="bold" /></button>
    </div>
  )
}

export function Connect({ nom, onHide, onAdd, onConnect }: { nom?: string; onHide: () => void; onAdd: () => void; onConnect: () => void }) {
  return (
    <div className="jc-go">
      <button type="button" className="jc-rb cl" onClick={onHide} aria-label="Masquer cette présentation" title="Masquer"><X size={16} weight="bold" /></button>
      <div className="jc-bub" aria-hidden><span><House size={22} /></span><em /><span><CalendarBlank size={22} /></span></div>
      <h4>{nom ? <>Rien encore pour {nom}</> : <>Tes séjours s&apos;affichent tout seuls</>}</h4>
      <p>Colle le lien de ton calendrier Airbnb ou Booking. Le ménage se planifie après chaque départ.</p>
      <button type="button" className="jc-cta g" onClick={onConnect}>{nom ? 'Connecter un calendrier' : 'Connecter mon calendrier'}</button>
      <button type="button" className="txt" onClick={onAdd}>ou ajouter une réservation à la main</button>
    </div>
  )
}

function MenageRow({ label, slot, done, detail, onToggle, children }: { label: string; slot: MenageSlot; done: boolean; detail?: boolean; onToggle: () => void; children?: React.ReactNode }) {
  return (
    <div className="jc-row">
      <span className="jc-ic"><Broom size={16} /></span>
      <span className="jc-x">
        {label}
        <small>{detail ? `${shortDay(slot.date)} · ` : ''}{hour(slot.startTime)} à {hour(slot.endTime)}{slot.sameDay && !done ? ' · arrivée le jour même' : ''}</small>
        {detail && slot.adresse && <small>{slot.adresse}</small>}
        {detail && slot.contactNom && <small>{slot.contactNom}{slot.contactTel && <> · <a href={`tel:${slot.contactTel.replace(/\s/g, '')}`} style={{ color: 'inherit' }}>{slot.contactTel}</a></>}</small>}
        {detail && slot.notes && <small>{slot.notes.replace(/^\[FAIT\]\s*·?\s*/, '')}</small>}
      </span>
      {children}
      <button type="button" className={`jc-ok${done ? ' on' : ''}`} aria-pressed={done} onClick={onToggle} title={done ? 'Ménage fait (clique pour annuler)' : 'Marquer le ménage fait'} aria-label={done ? 'Ménage fait, annuler' : 'Marquer le ménage fait'}><Check size={15} weight="bold" /></button>
    </div>
  )
}

function TodoRows({ todos, logementId, onDone }: { todos: StayTodo[]; logementId: string | null; onDone: (key: string) => void }) {
  return <>{todos.map(t => {
    const tpl = CHECKLIST_TO_GABARIT[t.key]
    return (
      <div className="jc-row" key={t.key}>
        <span className="jc-ic w"><FileText size={16} /></span>
        <span className="jc-x">{t.label}</span>
        {tpl && <Link prefetch={false} className="jc-ok" href={`/dashboard/gabarits?cat=${tpl.cat}${logementId ? `&logement=${logementId}` : ''}`} title={`Mes messages : ${tpl.label}`} aria-label={`Mes messages : ${tpl.label}`}><ChatText size={15} weight="bold" /></Link>}
        <button type="button" className="jc-ok" onClick={() => onDone(t.key)} title="Marquer fait" aria-label={`Marquer fait : ${t.label}`}><Check size={15} weight="bold" /></button>
      </div>
    )
  })}</>
}

export interface PanelData {
  today: string
  todosOf: (s: Stay) => StayTodo[]
  isDone: (slot: MenageSlot) => boolean
  logementId: (name: string) => string | null
  onStay: (key: string) => void
  onTodo: (s: Stay, key: string) => void
  onMenage: (slot: MenageSlot, done: boolean) => void
  /** Logement d'un RDV ou d'une tâche, à écrire quand tous sont affichés */
  nomOf: (e: CalEvent) => string | null
  noms: string[]
}

const sameLogement = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase()

export function DayBody({ date, stays, slots, events, next, onAdd, onPick, onEdit, onDelete, empty, ...p }: PanelData & {
  date: string
  stays: Stay[]
  slots: MenageSlot[]
  events: CalEvent[]
  next: NextMove[]
  onAdd: (cat: FormCat) => void
  /** Téléphone : choisir le dernier jour en le touchant sur le calendrier */
  onPick?: () => void
  onEdit: (e: CalEvent) => void
  onDelete: (e: CalEvent) => void
  /** Compte neuf : présentation de la connexion au lieu de « Rien de prévu » */
  empty?: React.ReactNode
}) {
  const leaving = stays.filter(s => s.end === date)
  const arriving = stays.filter(s => s.start === date && s.end !== date)
  const inside = stays.filter(s => s.start < date && s.end > date)
  const daySlots = slots.filter(m => m.date === date)
  const taken = new Set<string>()
  const eventOf = (m: MenageSlot) => events.find(e => e.id === m.manualEventId)
  // Modifiable seulement s'il porte plus que la marque « fait »
  const tools = (e: CalEvent | undefined, force = false) => e && !e.id.startsWith('tmp-') && (force || (e.description ?? '').replace(/^\[FAIT\]\s*·?\s*/, '')) ? (
    <>
      <button type="button" className="jc-ok" onClick={() => onEdit(e)} aria-label={`Modifier ${e.title}`} title="Modifier"><PencilSimple size={15} /></button>
      <button type="button" className="jc-ok" onClick={() => onDelete(e)} aria-label={`Supprimer ${e.title}`} title="Supprimer"><Trash size={15} /></button>
    </>
  ) : null
  const menage = (m: MenageSlot, label: string, force = false) => (
    <MenageRow key={m.id} label={label} slot={m} done={p.isDone(m)} onToggle={() => p.onMenage(m, !p.isDone(m))}>{tools(eventOf(m), force)}</MenageRow>
  )
  const head = (s: Stay, verb: string, sub: string) => (
    <button type="button" className="jc-hdr" onClick={() => p.onStay(s.key)}>
      <i className={`c-${s.canal}`} aria-hidden /><span className="jc-x">{s.who}{verb}<small>{[s.logement, sub].filter(Boolean).join(' · ')}</small></span><CaretRight size={14} />
    </button>
  )
  const todos = (s: Stay) => (
    <>
      <TodoRows todos={p.todosOf(s)} logementId={p.logementId(s.logement)} onDone={k => p.onTodo(s, k)} />
      {s.guestMissing && s.end >= p.today && (
        <div className="jc-row"><span className="jc-ic w"><UserPlus size={16} /></span><span className="jc-x">Voyageur à ajouter</span><button type="button" className="jc-b" onClick={() => p.onStay(s.key)}>Compléter</button></div>
      )}
    </>
  )
  const name = (s: Stay, v: string) => (s.guestMissing ? `, ${v === 'part' ? 'départ' : v === 'arrive' ? 'arrivée' : v}` : ` ${v}`)

  const cards = [
    ...leaving.map(s => {
      const m = daySlots.find(x => !taken.has(x.id) && sameLogement(x.logementName, s.logement))
      if (m) taken.add(m.id)
      return <div className="jc-ev" key={s.key}>{head(s, name(s, 'part'), CANAL_LABEL[s.canal])}{m && menage(m, 'Ménage')}{todos(s)}</div>
    }),
    ...arriving.map(s => <div className="jc-ev" key={s.key}>{head(s, name(s, 'arrive'), plural(nightsOfStay(s), 'nuit'))}{todos(s)}</div>),
    ...inside.map(s => <div className="jc-ev" key={s.key}>{head(s, name(s, 'sur place'), `jusqu'au ${shortDay(s.end)}`)}</div>),
    ...daySlots.filter(m => !taken.has(m.id)).map(m => <div className="jc-ev" key={m.id}>{menage(m, m.logementName ? `Ménage · ${m.logementName}` : 'Ménage', true)}</div>),
    ...events.filter(e => e.date <= date && (e.end_date ?? e.date) >= date)
      // Un ménage déjà montré par son créneau n'apparaît pas deux fois
      .filter(e => e.category !== 'menage' || !daySlots.some(m => m.manualEventId === e.id || eventIsFor(e, { id: m.logementId, nom: m.logementName }, p.noms)))
      .map(e => (
        <div className="jc-ev" key={e.id}><div className="jc-row">
          <span className={`jc-ic${e.category === 'rdv' ? ' w' : ''}`}>{e.category === 'menage' ? <Broom size={16} /> : <Clock size={16} />}</span>
          <span className="jc-x">{e.title}
            <small>{[e.category !== 'menage' && p.nomOf(e), e.start_time && `${hour(e.start_time)}${e.end_time ? ` à ${hour(e.end_time)}` : ''}`, e.end_date && e.end_date !== e.date && `${shortDay(e.date)} au ${shortDay(e.end_date)}`, e.category === 'rdv' ? 'Rendez-vous' : e.category === 'menage' ? 'Ménage' : e.category === 'note' ? 'Note' : 'Tâche'].filter(Boolean).join(' · ')}</small>
            {e.description && <small>{e.description.replace(/^\[FAIT\]\s*·?\s*/, '')}</small>}
          </span>
          {tools(e, true)}
        </div></div>
      )),
  ]

  return (
    <div className="jc-pb">
      {cards.length > 0 ? cards : empty ?? (
        <div>
          <span style={{ color: 'var(--text-2)' }}>Rien de prévu ce jour.</span>
          <div className="jc-quick4">
            {([['sejour', 'Réservation'], ['menage', 'Ménage'], ['rdv', 'RDV'], ['tache', 'Tâche']] as const).map(([k, l]) => (
              <button key={k} type="button" className="jc-chip" onClick={() => onAdd(k)}><Plus size={12} weight="bold" />{l}</button>
            ))}
          </div>
          {onPick && <button type="button" className="jc-lnk" style={{ marginTop: 8, minHeight: 44 }} onClick={onPick}>Choisir plusieurs jours</button>}
        </div>
      )}
      {next.length > 0 && (
        <div>
          <div className="jc-lab">Ensuite</div>
          {next.map(m => (
            <button type="button" className="jc-nr" key={`${m.stay.key}-${m.type}`} onClick={() => p.onStay(m.stay.key)}>
              <span className="jc-dt">{day(m.date, { weekday: 'short' })}<b>{Number(m.date.slice(8))}</b></span>
              <span className="jc-x">{m.stay.who}{name(m.stay, m.type)}<small>{m.stay.logement}</small></span>
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

export interface StayEdit { date_arrivee: string; date_depart: string; logement: string; montant: number | null }

function EditStay({ stay, logements, onSave, onCancel }: { stay: Stay; logements: string[]; onSave: (v: StayEdit) => Promise<string | null>; onCancel: () => void }) {
  const [v, setV] = useState({ a: stay.start, d: stay.end, l: stay.logement, m: stay.montant == null ? '' : String(stay.montant) })
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState<string | null>(null)
  const bad = v.d < v.a
  return (
    <form style={{ display: 'flex', flexDirection: 'column', gap: 12 }} onSubmit={async e => {
      e.preventDefault()
      if (bad || busy) return
      setBusy(true); setErr(null)
      const r = await onSave({ date_arrivee: v.a, date_depart: v.d, logement: v.l, montant: v.m.trim() === '' || Number.isNaN(Number(v.m)) ? null : Number(v.m) })
      setBusy(false)
      if (r) setErr(r); else onCancel()
    }}>
      <div className="jc-two">
        <div className="jc-f">Arrivée<CalendarInput value={v.a} onChange={a => setV({ ...v, a })} ariaLabel="Arrivée" /></div>
        <div className="jc-f">Départ<CalendarInput value={v.d} min={v.a || undefined} onChange={d => setV({ ...v, d })} ariaLabel="Départ" /></div>
      </div>
      <label className="jc-f">Logement
        {logements.length > 0 ? (
          <select className="jc-in" value={v.l} onChange={e => setV({ ...v, l: e.target.value })}>
            {!logements.includes(v.l) && v.l && <option value={v.l}>{v.l}</option>}
            {logements.map(n => <option key={n} value={n}>{n}</option>)}
          </select>
        ) : <input className="jc-in" value={v.l} onChange={e => setV({ ...v, l: e.target.value })} />}
      </label>
      <label className="jc-f">Montant total en euros<input className="jc-in" type="number" min={0} step="0.01" inputMode="decimal" value={v.m} onChange={e => setV({ ...v, m: e.target.value })} /></label>
      {(bad || err) && <p className="jc-err" role="alert">{bad ? "Le départ doit être après l'arrivée." : err}</p>}
      <div className="jc-acts" style={{ flexWrap: 'nowrap' }}>
        <button type="button" className="jc-cta l" onClick={onCancel}>Annuler</button>
        <button type="submit" className="jc-cta g" style={{ flex: 1 }} disabled={bad || busy}>{busy ? 'Enregistrement…' : 'Enregistrer'}</button>
      </div>
    </form>
  )
}

export function StayBody({ stay, slots, checklist, logements, error, onComplete, onSuivi, onSave, onDelete, ...p }: PanelData & {
  stay: Stay
  slots: MenageSlot[]
  checklist: Record<string, boolean>
  logements: string[]
  error: string | null
  onComplete: () => void
  onSuivi: () => void
  onSave: (v: StayEdit) => Promise<string | null>
  onDelete: () => void
}) {
  const [edit, setEdit] = useState(false)
  const n = nightsOfStay(stay)
  const passed = Math.max(0, Math.min(n, diffDays(stay.start, p.today)))
  const at = (f: (m: MenageSlot) => boolean) => slots.find(m => sameLogement(m.logementName, stay.logement) && f(m))
  const before = at(m => m.prochainCheckIn === stay.start && m.date <= stay.start)
  const after = at(m => m.date === stay.end)
  const todos = p.todosOf(stay)
  const lid = p.logementId(stay.logement)
  const checked = CHECKLIST_ITEMS.filter(i => checklist[i.key]).length

  return (
    <div className="jc-pb">
      <div className="jc-stay">
        <span><small>Arrivée</small><b>{shortDay(stay.start)}</b></span>
        <span style={{ textAlign: 'center' }}><small>{plural(n, 'nuit')}</small><span className="jc-pr" style={{ display: 'block' }}><i style={{ width: `${n ? (passed / n) * 100 : 0}%` }} /></span></span>
        <span style={{ textAlign: 'right' }}><small>Départ</small><b>{shortDay(stay.end)}</b></span>
      </div>
      {error && <p className="jc-err" role="alert">{error}</p>}
      {edit ? <EditStay stay={stay} logements={logements} onSave={onSave} onCancel={() => setEdit(false)} /> : (
        <>
          {stay.guestMissing ? (
            <>
              <div className="jc-warn">{stay.canal === 'autre' ? 'Ce calendrier' : CANAL_LABEL[stay.canal]} ne transmet que les dates. Ajoute le voyageur (sa nationalité sert à la déclaration) et le montant.</div>
              <button type="button" className="jc-cta g" onClick={onComplete}><Plus size={14} weight="bold" />Compléter la réservation</button>
            </>
          ) : (
            <>
              <div className="jc-acts">
                {stay.voyageurId && <Link className="jc-cta l" href={`/dashboard/voyageurs/${stay.voyageurId}`}><User size={15} weight="bold" />Fiche voyageur</Link>}
                <Link prefetch={false} className="jc-cta l" href={`/dashboard/gabarits${lid ? `?logement=${lid}` : ''}`}><ChatText size={15} weight="bold" />Mes messages</Link>
              </div>
              <div className="jc-two">
                <div className="jc-tl"><small>Montant</small><b>{stay.montant == null ? 'Inconnu' : euros(stay.montant)}</b></div>
                <div className="jc-tl"><small>Par nuit</small><b>{stay.montant != null && n > 0 ? euros(Math.round(stay.montant / n)) : 'Inconnu'}</b></div>
              </div>
            </>
          )}
          {(todos.length > 0 || before || after) && (
            <div className="jc-ev">
              <TodoRows todos={todos} logementId={lid} onDone={k => p.onTodo(stay, k)} />
              {before && <MenageRow detail label="Ménage avant l'arrivée" slot={before} done={p.isDone(before)} onToggle={() => p.onMenage(before, !p.isDone(before))} />}
              {after && <MenageRow detail label="Ménage après le départ" slot={after} done={p.isDone(after)} onToggle={() => p.onMenage(after, !p.isDone(after))} />}
            </div>
          )}
          {stay.kind === 'contract' && (
            <div className="jc-ev"><div className="jc-row"><span className="jc-ic"><FileText size={16} /></span><span className="jc-x">Suivi du séjour<small>contrat, solde, caution : {checked} sur {CHECKLIST_ITEMS.length}</small></span><button type="button" className="jc-b" onClick={onSuivi}>Ouvrir</button></div></div>
          )}
          {stay.kind === 'sejour' && (
            <div className="jc-acts" style={{ gap: 18 }}>
              <button type="button" className="jc-lnk" onClick={() => setEdit(true)}><PencilSimple size={15} />Modifier</button>
              <button type="button" className="jc-lnk del" onClick={onDelete}><Trash size={15} />Supprimer</button>
            </div>
          )}
        </>
      )}
    </div>
  )
}

const PHASES = [{ k: 'avant', l: "Avant l'arrivée" }, { k: 'pendant', l: 'Pendant le séjour' }, { k: 'apres', l: 'Après le départ' }] as const

export function SuiviBody({ checklist, onToggle, onPhase }: {
  checklist: Record<string, boolean>
  onToggle: (key: string) => void
  onPhase: (phase: 'avant' | 'pendant' | 'apres', all: boolean) => void
}) {
  const done = CHECKLIST_ITEMS.filter(i => checklist[i.key]).length
  return (
    <div className="jc-pb">
      <div><span className="jc-lab">{done} sur {CHECKLIST_ITEMS.length} points cochés</span><div className="jc-pr"><i style={{ width: `${(done / CHECKLIST_ITEMS.length) * 100}%` }} /></div></div>
      {PHASES.map(({ k, l }) => {
        const items = CHECKLIST_ITEMS.filter(i => i.phase === k)
        const all = items.every(i => checklist[i.key])
        return (
          <div key={k}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <span className="jc-lab">{l}</span>
              <button type="button" className="jc-lnk" onClick={() => onPhase(k, !all)}>{all ? 'Tout décocher' : 'Tout cocher'}</button>
            </div>
            {items.map(i => {
              const on = !!checklist[i.key]
              return <button key={i.key} type="button" className="jc-ai" style={{ padding: '8px 0' }} aria-pressed={on} onClick={() => onToggle(i.key)}><span className={`jc-ck${on ? ' on' : ''}`}><Check size={12} weight="bold" style={{ color: 'inherit' }} /></span><span className="jc-x" style={on ? { color: 'var(--text-3)' } : undefined}>{i.label}</span></button>
            })}
          </div>
        )
      })}
    </div>
  )
}

