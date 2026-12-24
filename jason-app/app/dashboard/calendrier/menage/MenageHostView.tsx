'use client'

import { useMemo, useState, useTransition } from 'react'
import Link from 'next/link'
import { Broom, Camera, Check, Copy, FilePdf, Lightning, LinkSimple, MapPin, Warning } from '@phosphor-icons/react/dist/ssr'
import { useConfirm } from '@/components/ui/ConfirmDialog'
import InlineStyle from '@/components/ui/InlineStyle'
import { CANAL_CSS } from '../cal-css'
import { setMenageDone, generateMenageToken } from '../actions'

export type HostMenageSlot = {
  id: string
  date: string
  startTime: string
  endTime: string
  logementName: string
  adresse: string | null
  notes: string | null
  sameDay: boolean
  voyageurSortant: string | null
  voyageurEntrant: string | null
  fraisMenage: number | null
  /** by = nom de l'équipe (null : coché par l'hôte lui-même) */
  done: { by: string | null; completionId: string | null; photos: number } | null
}

export type HostTeam = { name: string; active: boolean }

function addDays(iso: string, n: number) {
  const d = new Date(iso + 'T12:00:00')
  d.setDate(d.getDate() + n)
  return d.toISOString().slice(0, 10)
}

function dayLabel(date: string, today: string) {
  if (date === today) return "Aujourd'hui"
  if (date === addDays(today, 1)) return 'Demain'
  if (date === addDays(today, -1)) return 'Hier'
  const s = new Date(date + 'T12:00:00').toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })
  return s.charAt(0).toUpperCase() + s.slice(1)
}

export default function MenageHostView({ slots, scopeNom, connected, scopeChip, teams, menageToken, appUrl, today }: {
  slots: HostMenageSlot[]
  /** Logement choisi dans le menu, null = tous */
  scopeNom: string | null
  /** Un calendrier est déjà relié (à ce logement s'il y en a un de choisi) */
  connected: boolean
  scopeChip: React.ReactNode
  teams: HostTeam[]
  /** Code du lien de l'équipe (pas celui de l'export du calendrier) */
  menageToken: string | null
  appUrl: string
  today: string
}) {
  // État « fait » optimiste (coché par l'hôte), rollback si erreur serveur.
  const [overrides, setOverrides] = useState<Record<string, boolean>>({})
  const [token, setToken] = useState(menageToken)
  const [copied, setCopied] = useState(false)
  const [error, setError] = useState('')
  const [, startTransition] = useTransition()
  const { confirm, dialog } = useConfirm()

  const isDone = (s: HostMenageSlot) => overrides[s.id] ?? !!s.done

  // Hier : seulement les ménages restés « à faire » (oubli à vérifier).
  const visible = useMemo(
    () => slots.filter(s => s.date >= today || !s.done),
    [slots, today],
  )
  const groups = useMemo(() => {
    const m = new Map<string, HostMenageSlot[]>()
    for (const s of visible) {
      if (!m.has(s.date)) m.set(s.date, [])
      m.get(s.date)!.push(s)
    }
    return Array.from(m.entries())
  }, [visible])

  const weekEnd = addDays(today, 6)
  const week = slots.filter(s => s.date >= today && s.date <= weekEnd)
  const tight = week.filter(s => s.sameDay).length
  const activeTeams = teams.filter(t => t.active)

  const shareUrl = token ? `${appUrl}/api/calendar/menage-feed?token=${token}` : null

  function toggle(s: HostMenageSlot) {
    const next = !isDone(s)
    setError('')
    setOverrides(o => ({ ...o, [s.id]: next }))
    startTransition(async () => {
      const res = await setMenageDone({ date: s.date, logementName: s.logementName, done: next, startTime: s.startTime, endTime: s.endTime })
      if (!res.ok) {
        setOverrides(o => ({ ...o, [s.id]: !next }))
        setError(res.error)
      }
    })
  }

  async function copyLink() {
    if (!shareUrl) return
    try {
      await navigator.clipboard.writeText(shareUrl)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch { /* presse-papiers indisponible */ }
  }

  async function generate() {
    setError('')
    if (token && !(await confirm({ message: "L'ancien lien ne montrera plus tes ménages. Pense à envoyer le nouveau à ton équipe. En créer un nouveau ?", confirmLabel: 'Créer un nouveau lien' }))) return
    startTransition(async () => {
      const res = await generateMenageToken()
      if ('token' in res && res.token) setToken(res.token)
      else setError(('error' in res && res.error) || 'Impossible de générer le lien')
    })
  }

  return (
    <div className="jc-vars mh">
      {dialog}
      <InlineStyle css={CANAL_CSS + CSS} />
      <section className="jm-block">
        {scopeChip && <div className="mh-chip">{scopeChip}</div>}
        <div className="mh-top">
          <h1>{week.length > 0 ? `${week.length} ménage${week.length > 1 ? 's' : ''} en 7 jours` : 'Aucun ménage dans les 7 jours'}{tight > 0 && <>, dont <em>{tight} avec une arrivée le jour même</em></>}</h1>
          <div className="mh-acts">
            {shareUrl ? (
              <button type="button" onClick={copyLink} className="jc-cta g">{copied ? <><Check size={15} weight="bold" />Lien copié</> : <><Copy size={15} weight="bold" />Copier le lien de l&apos;équipe</>}</button>
            ) : (
              <button type="button" onClick={generate} className="jc-cta g"><LinkSimple size={15} weight="bold" />Créer le lien de l&apos;équipe</button>
            )}
            <Link prefetch={false} href="/dashboard/calendrier?menage=1" className="jc-cta l"><FilePdf size={15} weight="bold" />PDF, WhatsApp, horaires</Link>
          </div>
        </div>
        <p className="mh-sub">
          {activeTeams.length > 0 && <><b>{activeTeams.map(t => t.name).join(', ')}</b> {activeTeams.length > 1 ? 'suivent' : 'suit'} ce planning. </>}
          {shareUrl
            ? "Envoie ce lien à ton équipe : elle l'ajoute à son agenda, ou le colle dans son espace Guidhôte gratuit pour marquer «\u00a0terminé\u00a0» et t'envoyer les photos."
            : "Chaque ménage s'ajoute tout seul après un départ. Un lien privé suffit à ton équipe pour suivre le planning."}
          {scopeNom && shareUrl && ' Ce lien contient tous tes logements, pas seulement celui affiché.'}
          {shareUrl && <> <button type="button" className="mh-new" onClick={generate}>Créer un nouveau lien</button></>}
        </p>
        {error && <p className="jc-err" role="alert" style={{ marginTop: 10 }}>{error}</p>}
      </section>

      <section className="jm-block">
        {groups.length === 0 ? (
          <div className="mh-empty">
            <Broom size={26} color="var(--accent-text)" />
            <b>Aucun ménage dans les 2 prochaines semaines{scopeNom && ` pour ${scopeNom}`}</b>
            <span>Un ménage apparaît ici dès qu&apos;un départ est prévu.{!connected && <> Connecte {scopeNom ? 'son' : 'ton'} calendrier Airbnb ou Booking pour qu&apos;il se crée tout seul.</>}</span>
            {!connected && <Link prefetch={false} href="/dashboard/calendrier?connect=1" className="jc-cta l">{scopeNom ? 'Connecter un calendrier' : 'Connecter mon calendrier'}</Link>}
          </div>
        ) : groups.map(([date, list]) => (
          <div className="mh-day" key={date}>
            <span className={`jc-dt${date === today ? ' now' : ''}`} title={dayLabel(date, today)}>{part(date, { weekday: 'short' })}<b>{Number(date.slice(8))}</b>{part(date, { month: 'short' })}</span>
            <div>
              {list.map(slot => {
                const done = isDone(slot)
                const late = !done && slot.date < today
                return (
                  <div className="mh-row" key={slot.id}>
                    <span className="mh-h">{hour(slot.startTime)} à {hour(slot.endTime)}</span>
                    <span className="mh-l"><b>{slot.logementName}</b>
                      {slot.adresse && <a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(slot.adresse)}`} target="_blank" rel="noopener noreferrer"><MapPin size={12} />{slot.adresse}</a>}
                      {slot.notes && <small>{slot.notes}</small>}
                    </span>
                    <span className="mh-w">
                      {[slot.voyageurSortant && `${slot.voyageurSortant} part`, slot.voyageurEntrant && `${slot.voyageurEntrant} arrive`].filter(Boolean).join(', ')}
                      {slot.sameDay && !done && <span className="jc-tag"><Lightning size={12} weight="fill" />Arrivée le jour même</span>}
                      {late && <span className="jc-tag"><Warning size={12} weight="fill" />Pas marqué fait</span>}
                    </span>
                    {slot.done?.completionId && overrides[slot.id] !== false ? (
                      <Link href={`/dashboard/menages/${slot.done.completionId}`} className="jc-cta y mh-do"><Check size={14} weight="bold" /><span>Fait par {slot.done.by}</span>{slot.done.photos > 0 && <><Camera size={14} weight="fill" />{slot.done.photos}</>}</Link>
                    ) : (
                      <button type="button" onClick={() => toggle(slot)} className={`jc-cta ${done ? 'y' : 'l'} mh-do`} aria-pressed={done}><Check size={14} weight="bold" />{done ? 'Fait' : 'Marquer fait'}</button>
                    )}
                  </div>
                )
              })}
            </div>
          </div>
        ))}
      </section>
    </div>
  )
}

const part = (d: string, o: Intl.DateTimeFormatOptions) => new Date(d + 'T12:00:00Z').toLocaleDateString('fr-FR', { ...o, timeZone: 'UTC' })
const hour = (t: string) => { const [h, m] = t.split(':'); return `${Number(h)} h${m && m !== '00' ? ` ${m}` : ''}` }

// Sur téléphone, la phrase puis les deux boutons, chacun sur sa ligne
// (23/12/2026, Jason : « les boutons tout en haut à droite, c'est cassé »).
const CSS = `
.mh-chip:has(.lg-chip){margin-bottom:12px;display:flex}@media (min-width:901px){.mh-chip:has(.lg-chip.all){display:none}}
.mh{padding:20px var(--dash-page-px) 48px;display:flex;flex-direction:column;gap:10px;color:var(--text);font-size:14px;line-height:1.5}
.mh-top{display:flex;align-items:center;gap:12px 20px;flex-wrap:wrap}
.mh-top h1{flex:1 1 320px;min-width:0;margin:0;font:400 clamp(22px,2vw,26px)/1.25 var(--font-fraunces),serif;letter-spacing:-.2px}
.mh-top em{font-style:italic;color:var(--accent-text)}
.mh-acts{display:flex;gap:8px;flex-wrap:wrap}
.mh-sub{margin:10px 0 0;color:var(--text-2);max-width:820px}.mh-sub b{color:var(--text);font-weight:600}
.mh-new{border:none;background:none;padding:0;font:inherit;color:var(--accent-text);text-decoration:underline;cursor:pointer}
.mh-day{display:grid;grid-template-columns:50px minmax(0,1fr);gap:16px;padding:14px 0;border-top:1px solid var(--line-soft)}
.mh-day:first-child{border-top:none;padding-top:0}.mh-day:last-child{padding-bottom:0}
.mh-row{display:grid;grid-template-columns:104px minmax(0,1.2fr) minmax(0,1.1fr) minmax(130px,230px);gap:6px 16px;align-items:center;padding:8px 0}
.mh-row+.mh-row{border-top:1px solid var(--line-soft)}
.mh-h{color:var(--text-2);font-size:13.5px}.mh-l{overflow-wrap:anywhere}.mh-l b{display:block;font-weight:600}
.mh-l a{display:inline-flex;gap:4px;align-items:center;font-size:12.5px;color:var(--text-3);text-decoration:none}.mh-l a:hover{text-decoration:underline}.mh-l a svg{flex:none}
.mh-l small{display:block;font-size:12.5px;color:var(--text-3)}
.mh-w{color:var(--text-2);font-size:13.5px;display:flex;flex-wrap:wrap;gap:5px 10px;align-items:center}.mh-w .jc-tag{padding:3px 9px}
.mh-do{justify-self:end;padding:9px 14px;min-width:0}.mh-do span{overflow:hidden;text-overflow:ellipsis;max-width:200px}
.mh-empty{display:flex;flex-direction:column;align-items:center;text-align:center;gap:8px;padding:28px 12px;color:var(--text-2)}.mh-empty b{color:var(--text);font-weight:600}.mh-empty span{max-width:460px;margin-bottom:6px}
@media (max-width:900px){
 .mh-top h1{flex:1 1 100%}
 .mh-acts{width:100%;flex-direction:column}.mh-acts .jc-cta{width:100%;box-sizing:border-box;white-space:normal;text-align:center}
 .mh-day{gap:12px}
 .mh-row{grid-template-columns:minmax(0,1fr);gap:4px;padding:12px 0}.mh-row:first-child{padding-top:0}
 .mh-do{justify-self:start;margin-top:6px}
}
`
