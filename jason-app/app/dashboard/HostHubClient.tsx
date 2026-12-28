'use client'

// Parties vivantes de l'Accueil hôte en grille (22/12/2026, Jason : « que la
// souris, on puisse la faire passer sur le calendrier pour avoir des
// informations, pareil pour les prix en bas ») : infobulle au survol, au
// focus clavier et au toucher sur les séjours, les ménages et les mois.

import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import Link from 'next/link'
import dynamic from 'next/dynamic'
import { PencilSimple, Plus, CalendarBlank, Copy, Check, FloppyDisk, ArrowUpRight } from '@phosphor-icons/react/dist/ssr'
import { nuitPrise, type WeekRow, type StayCanal } from '@/lib/home/host-hub'
import type { VoyageurOption } from './logements/[id]/QuickSejourModal'
import { saveFacebookPost } from './communaute/actions'

const QuickSejourModal = dynamic(() => import('./logements/[id]/QuickSejourModal'), { ssr: false })

export type QuickAdd = { logements: Array<{ id: string; nom: string }>; voyageurs: VoyageurOption[] }

const CANAL_LABEL: Record<StayCanal, string> = { direct: 'Réservation directe', airbnb: 'Airbnb', booking: 'Booking', autre: 'Autre plateforme' }

function fmtDay(d: string): string {
  return new Date(`${d}T12:00:00Z`).toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' })
}
function nights(a: string, b: string | null): number | null {
  if (!b) return null
  return Math.round((Date.parse(`${b}T12:00:00Z`) - Date.parse(`${a}T12:00:00Z`)) / 86400000)
}

type Tip = { key: string; left: number; row: number; lines: string[] }

export function WeekLanes({ days, rows, today, add }: { days: string[]; rows: WeekRow[]; today: string; add?: QuickAdd }) {
  const [tip, setTip] = useState<Tip | null>(null)
  const [menu, setMenu] = useState<{ row: number; i: number; logement: string; date: string } | null>(null)
  const [form, setForm] = useState<{ logement: string; date: string } | null>(null)

  useEffect(() => {
    if (!menu) return
    const close = (e: Event) => {
      if (e.type === 'keydown' && (e as KeyboardEvent).key !== 'Escape') return
      if (e.type === 'pointerdown' && (e.target as HTMLElement).closest('.hh-menu, .hh-day')) return
      setMenu(null)
    }
    document.addEventListener('pointerdown', close)
    document.addEventListener('keydown', close)
    return () => { document.removeEventListener('pointerdown', close); document.removeEventListener('keydown', close) }
  }, [menu])

  const nextDay = (d: string) => {
    const x = new Date(`${d}T12:00:00Z`)
    x.setUTCDate(x.getUTCDate() + 1)
    return x.toISOString().slice(0, 10)
  }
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
            {/* Nuit déjà réservée : pas de « + », le séjour s'ouvre au clic (28/12/2026) */}
            {add && days.map((d, i) => nuitPrise(r.bars, d) ? null : (
              <button key={d} type="button" className={`hh-day${menu?.row === ri && menu.i === i ? ' on' : ''}`}
                style={{ left: `${(i / days.length) * 100}%`, width: `${100 / days.length}%` }}
                aria-label={`${r.logement}, ${fmtDay(d)} : ajouter ou modifier`}
                onClick={() => { setTip(null); setMenu({ row: ri, i, logement: r.logement, date: d }) }}>
                <Plus size={13} weight="bold" />
              </button>
            ))}
            {menu && menu.row === ri && (
              <span className={`hh-menu${menu.i >= days.length / 2 ? ' r' : ''}`} role="menu"
                style={menu.i >= days.length / 2 ? { right: `${100 - ((menu.i + 1) / days.length) * 100}%` } : { left: `${(menu.i / days.length) * 100}%` }}>
                <strong>{fmtDay(menu.date)}</strong>
                {add?.logements.some(l => l.nom === menu.logement) && (
                  <button type="button" role="menuitem" onClick={() => { setForm({ logement: menu.logement, date: menu.date }); setMenu(null) }}>
                    <Plus size={14} weight="bold" /> Ajouter une réservation
                  </button>
                )}
                <Link role="menuitem" href={`/dashboard/calendrier?date=${menu.date}`} prefetch={false}>
                  <CalendarBlank size={14} weight="bold" /> Ouvrir le calendrier à ce jour
                </Link>
              </span>
            )}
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
                <Link key={b.id} href={`/dashboard/calendrier?date=${b.arrivee}`} prefetch={false}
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
      {form && add && createPortal(
        <QuickSejourModal
          logements={add.logements}
          voyageurs={add.voyageurs}
          defaults={{ logementNom: form.logement, dateArrivee: form.date, dateDepart: nextDay(form.date) }}
          onClose={() => setForm(null)}
          onSaved={() => setForm(null)}
        />, document.body)}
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

export type PostLogement = {
  lien?: string | null
  id: string
  nom: string
  /** Texte de départ : post enregistré, sinon le premier modèle */
  text: string
  postId: string | null
  /** Périodes libres connues, déjà écrites (« du 3 au 7 janvier ») */
  free: string[]
}

/** Texte à publier dans les groupes, modifiable et copiable depuis l'Accueil */
export function PostEditor({ author, logements, groups, empty }: { author: string; logements: PostLogement[]; groups: Array<{ name: string; url: string }>; empty?: boolean }) {
  const [started, setStarted] = useState(!empty)
  const [editing, setEditing] = useState(false)
  const [sel, setSel] = useState(0)
  const [drafts, setDrafts] = useState<Record<string, string>>({})
  const [ids, setIds] = useState<Record<string, string>>({})
  const [copied, setCopied] = useState(false)
  const [saved, setSaved] = useState<'' | 'ok' | 'saving' | 'error'>('')
  const l = logements[sel]
  const text = drafts[l.id] ?? l.text
  const set = (v: string) => { setDrafts(d => ({ ...d, [l.id]: v })); setSaved('') }

  async function copy() {
    try {
      await navigator.clipboard.writeText(text)
      setCopied(true)
      setTimeout(() => setCopied(false), 2500)
    } catch {}
  }
  async function save() {
    if (!text.trim()) return
    setSaved('saving')
    const res = await saveFacebookPost({ postId: ids[l.id] ?? l.postId, logementId: l.id || null, title: 'Mes dates libres', content: text })
    if (res.error) { setSaved('error'); return }
    const created = (res as { postId?: string | null }).postId
    if (created) setIds(m => ({ ...m, [l.id]: created }))
    setSaved('ok')
  }

  const hasLink = !!l.lien && text.includes(l.lien)
  const chips = (
    <div className="hh-free">
      <span>Ajoute :</span>
      {l.free.map(f => (
        <button key={f} type="button" onClick={() => set(`${text.trimEnd()}\nDisponible ${f}.`)}><Plus size={11} weight="bold" /> {f}</button>
      ))}
      {l.lien && !hasLink && (
        <button type="button" onClick={() => set(text.includes('[LIEN_ANNONCE_DRIING]') ? text.replace(/\[LIEN_ANNONCE_DRIING\]/g, l.lien!) : `${text.trimEnd()}\nRéserver en direct : ${l.lien}`)}><Plus size={11} weight="bold" /> Le lien de mon annonce</button>
      )}
      {!l.lien && (
        <Link href={l.id ? `/dashboard/logements/${l.id}` : '/dashboard/logements'} prefetch={false}><Plus size={11} weight="bold" /> Le lien de mon annonce</Link>
      )}
    </div>
  )
  const saveButton = (
    <button type="button" className="hh-cta l" onClick={save} disabled={saved === 'saving'}>
      <FloppyDisk size={14} weight="bold" />{saved === 'ok' ? 'Enregistré' : saved === 'saving' ? 'Enregistrement…' : saved === 'error' ? 'Réessayer' : 'Enregistrer'}
    </button>
  )

  if (!started) {
    return (
      <div className="hh-post">
        <div className="hh-compose" aria-hidden><div className="hh-who"><span className="hh-av">{author.charAt(0).toUpperCase()}</span><div><b>{author}</b><small>Ta future publication</small></div></div><div className="hh-fb ghost"><i /><i /><i /></div></div>
        <div className="hh-actions">
          <button type="button" className="hh-cta g" onClick={() => setStarted(true)}><Plus size={14} weight="bold" /> Créer mon message Facebook</button>
        </div>
      </div>
    )
  }

  return (
    <div className="hh-post">
      {logements.length > 1 && (
        <div className="hh-tabs">
          {logements.map((x, i) => (
            <button key={x.id} type="button" aria-pressed={i === sel} className={i === sel ? 'on' : undefined} onClick={() => { setSel(i); setSaved('') }}>{x.nom}</button>
          ))}
        </div>
      )}
      <div className="hh-compose">
        <div className="hh-who"><span className="hh-av">{author.charAt(0).toUpperCase()}</span><div><b>{author}</b><small>Ton message, prêt à coller</small></div></div>
        <button type="button" className="hh-fb" onClick={() => setEditing(true)} aria-label="Modifier le texte"><span>{text}</span></button>
        {l.lien && (
          <a className="hh-preview" href={l.lien} target="_blank" rel="noopener noreferrer">
            <i />
            <span><b>{l.nom}</b>{l.lien.replace(/^https?:\/\/(www\.)?/i, '').split(/[/?#]/)[0]}</span>
          </a>
        )}
      </div>
      {chips}
      {!l.lien && (
        <p className="hh-small">Pas encore de page de réservation ? <a href="https://www.driing.co/?utm_source=guidhote.fr&utm_medium=app&utm_campaign=accueil" target="_blank" rel="noopener noreferrer">Crée la tienne sur Driing</a> (je suis co-fondateur).</p>
      )}
      {text.includes('[') && <p className="hh-small">Remplace les passages entre crochets par tes informations.</p>}
      <div className="hh-actions">
        <button type="button" className="hh-cta g" onClick={copy}>{copied ? <Check size={14} weight="bold" /> : <Copy size={14} weight="bold" />}{copied ? 'Copié' : 'Copier le message'}</button>
        <button type="button" className="hh-cta l" onClick={() => setEditing(true)}><PencilSimple size={14} weight="bold" /> Modifier</button>
        {text !== l.text && !editing && saveButton}
      </div>
      {editing && createPortal(
        <div className="hh-modal" onClick={() => setEditing(false)}>
          <div role="dialog" aria-modal="true" aria-label="Modifier mon texte" onClick={e => e.stopPropagation()} onKeyDown={e => { if (e.key === 'Escape') setEditing(false) }}>
            <h3>Mon texte</h3>
            <textarea className="hh-area" value={text} onChange={e => set(e.target.value)} rows={11} autoFocus aria-label="Texte à publier dans les groupes" />
            {chips}
            <div className="hh-actions">
              <button type="button" className="hh-cta g" onClick={async () => { await save(); setEditing(false) }} disabled={saved === 'saving'}><FloppyDisk size={14} weight="bold" />{saved === 'saving' ? 'Enregistrement…' : 'Enregistrer'}</button>
              <button type="button" className="hh-cta l" onClick={() => setEditing(false)}>Fermer</button>
            </div>
          </div>
        </div>,
        document.body
      )}
      {groups.length > 0 && (
        <div className="hh-groups">
          <span>Puis colle-le dans :</span>
          {groups.map(g => (
            <a key={g.url} href={g.url} target="_blank" rel="noopener noreferrer">{g.name} <ArrowUpRight size={12} weight="bold" /></a>
          ))}
        </div>
      )}
    </div>
  )
}
