'use client'

// « Messages à envoyer » (08/12/2026, maquette validée par Jason : « c'est
// pas mal, j'aime beaucoup la partie de gauche »). L'app lit les réservations
// et propose chaque jour le message de la séquence à envoyer à chaque
// voyageur, déjà rempli. À gauche la liste par jour, à droite le message
// choisi (copier, « C'est envoyé ») et la séquence, prête dès l'inscription.

import { useMemo, useState, useTransition } from 'react'
import Link from 'next/link'
import { Check, Copy, PencilSimple, ArrowCounterClockwise, Warning, CalendarBlank, House } from '@phosphor-icons/react/dist/ssr'
import { createClient } from '@/lib/supabase/client'
import InlineStyle from '@/components/ui/InlineStyle'
import { cardTitle } from '@/lib/ui/surface'
import {
  MOMENTS, MOMENT_BY_KEY, messagesToSend, groupByDay, enabledMoments, defaultTitleFor, stayStatus, addDays,
  type MessageItem, type MomentKey, type MomentSetting, type StayForMessages,
} from '@/lib/messages/sequence'
import { buildAutoFillMap, momentFillExtras, withGreetingName } from '@/lib/messages/auto-fill'
import type { MessagesLogement } from '@/lib/messages/load'
import { markMessageSent, saveMomentSetting } from './messages-actions'

interface Tpl { id: string; title: string; content: string; corps_en: string | null }
interface Custo { template_id: string; content: string; content_en: string | null }

interface Props {
  today: string
  templates: Tpl[]
  customizations: Custo[]
  hostFullName: string | null
  stays: StayForMessages[]
  logements: MessagesLogement[]
  settings: MomentSetting[]
  sent: string[]
  sentThisMonth: number
  hasCalendar: boolean
  /** Logement choisi dans le menu, null = tous */
  scopeNom?: string | null
  scopeChip?: React.ReactNode
  tablesReady: boolean
}

// 'typed' : trou rempli à la main. Il reste un champ du cadre « À compléter »
// (sinon le champ disparaissait dès la première lettre tapée).
type Seg = { t: 'text'; v: string } | { t: 'fill'; v: string } | { t: 'typed'; v: string; key: string } | { t: 'var'; v: string }

/** Au-delà, le message est long : texte plus serré et cadre de hauteur fixe */
const LONG_MESSAGE = 700

const PRENOM_VAR = /^\[(pr[ée]nom|first name)\]$/i
/** Variables qu'on peut garder une fois pour toutes dans la fiche logement */
const FICHE_VAR = /code|wi-?fi|r[ée]seau|mot de passe|password|heure|time|adresse|address/i
const bare = (v: string) => v.slice(1, -1)
const PLATFORM_LABEL = { airbnb: 'Airbnb', booking: 'Booking', vrbo: 'Vrbo', direct: null } as const

function dayLabel(date: string, today: string): string {
  const d = new Date(date + 'T12:00:00Z')
  const long = d.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'short', timeZone: 'UTC' })
  if (date === today) return `Aujourd’hui · ${long}`
  if (date === addDays(today, 1)) return `Demain · ${long}`
  return long
}

function stayDates(st: StayForMessages): string {
  const f = (d: string, month: boolean) => new Date(d + 'T12:00:00Z').toLocaleDateString('fr-FR', { day: 'numeric', ...(month ? { month: 'short' } : {}), timeZone: 'UTC' })
  const same = st.dateArrivee.slice(0, 7) === st.dateDepart.slice(0, 7)
  return `du ${f(st.dateArrivee, !same)} au ${f(st.dateDepart, true)}`
}

const MOMENT_PILL: Partial<Record<MomentKey, boolean>> = { 'veille-arrivee': true }

export default function MessagesView(p: Props) {
  const [, startTransition] = useTransition()
  const [sent, setSent] = useState(() => new Set(p.sent))
  const [sentCount, setSentCount] = useState(p.sentThisMonth)
  const [settings, setSettings] = useState<MomentSetting[]>(p.settings)
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [lang, setLang] = useState<'fr' | 'en'>('fr')
  const [editing, setEditing] = useState<string | null>(null)
  const [edited, setEdited] = useState('')
  const [typed, setTyped] = useState<Record<string, Record<string, string>>>({})
  const [copied, setCopied] = useState(false)
  const [showAll, setShowAll] = useState(false)
  const [expanded, setExpanded] = useState(false)
  const [notice, setNotice] = useState<{ text: string; undo?: MessageItem } | null>(null)

  const tplByTitle = useMemo(() => new Map(p.templates.map(t => [t.title, t])), [p.templates])
  const tplById = useMemo(() => new Map(p.templates.map(t => [t.id, t])), [p.templates])
  const custoById = useMemo(() => new Map(p.customizations.map(c => [c.template_id, c])), [p.customizations])
  const logementByNom = useMemo(() => new Map(p.logements.map(l => [l.nom.trim().toLowerCase(), l])), [p.logements])

  const moments = enabledMoments(settings)
  const items = useMemo(() => messagesToSend(p.stays, moments, sent, p.today), [p.stays, moments.join(), sent, p.today]) // eslint-disable-line react-hooks/exhaustive-deps
  const groups = groupByDay(items, p.today)
  const todayCount = items.filter(i => i.date <= p.today).length
  const selected = items.find(i => i.id === selectedId) ?? items[0] ?? null

  /** Modèle d'un message : choix de l'hôte pour ce moment, sinon celui de la plateforme */
  function templateFor(it: MessageItem): Tpl | null {
    const chosen = settings.find(s => s.moment === it.moment)?.template_id
    const t = chosen ? tplById.get(chosen) : null
    return t ?? tplByTitle.get(defaultTitleFor(it.moment, it.stay.platform)) ?? tplByTitle.get(MOMENT_BY_KEY[it.moment].titles[0]) ?? null
  }

  function rawText(t: Tpl, l: 'fr' | 'en'): string {
    const c = custoById.get(t.id)
    if (l === 'en') return c?.content_en?.trim() || t.corps_en || c?.content || t.content
    return c?.content ?? t.content
  }

  function segmentsFor(it: MessageItem, l: 'fr' | 'en'): { segs: Seg[]; logement: MessagesLogement | null } {
    const t = templateFor(it)
    const logement = logementByNom.get(it.stay.logementNom.trim().toLowerCase()) ?? null
    if (!t) return { segs: [], logement }
    const map = {
      ...buildAutoFillMap(logement ?? { nom: it.stay.logementNom }, { locataire_prenom: it.stay.prenom, date_arrivee: it.stay.dateArrivee, date_depart: it.stay.dateDepart }, p.hostFullName),
      ...momentFillExtras(logement, MOMENT_BY_KEY[it.moment].from, PLATFORM_LABEL[it.stay.platform]),
    }
    const mine = typed[it.id] ?? {}
    const segs: Seg[] = withGreetingName(rawText(t, l)).split(/(\[[^\]]+\])/).filter(Boolean).map(part => {
      if (!/^\[[^\]]+\]$/.test(part)) return { t: 'text', v: part }
      const auto = map[part.toLowerCase()]
      if (auto) return { t: 'fill', v: auto }
      if (mine[part]?.trim()) return { t: 'typed', v: mine[part].trim(), key: part }
      return { t: 'var', v: part }
    })
    return { segs, logement }
  }

  const textOf = (segs: Seg[]) => segs.map(s => s.v).join('')
  const missingOf = (segs: Seg[]) => [...new Set(segs.filter(s => s.t === 'var').map(s => s.v))]
  /** Champs du cadre « À compléter » : les trous, vides ou déjà tapés */
  const fieldsOf = (segs: Seg[]) => [...new Set(segs.flatMap(s => s.t === 'var' ? [s.v] : s.t === 'typed' ? [s.key] : []))]
  /** Version anglaise disponible pour ce message ? */
  function hasEnglish(it: MessageItem): boolean {
    const t = templateFor(it)
    return !!t && !!(custoById.get(t.id)?.content_en?.trim() || t.corps_en)
  }
  const langFor = (it: MessageItem): 'fr' | 'en' => (lang === 'en' && hasEnglish(it) ? 'en' : 'fr')

  async function copy(it: MessageItem) {
    const t = templateFor(it)
    const text = editing === it.id ? edited : textOf(segmentsFor(it, langFor(it)).segs)
    try { await navigator.clipboard.writeText(text) } catch { return }
    setCopied(true)
    setTimeout(() => setCopied(false), 1800)
    if (t) { try { await createClient().rpc('increment_copy_count', { template_id: t.id }) } catch {} }
  }

  function setSentState(it: MessageItem, value: boolean) {
    setSent(prev => { const n = new Set(prev); if (value) n.add(it.id); else n.delete(it.id); return n })
    setSentCount(c => c + (value ? 1 : -1))
    setNotice(value ? { text: `Message à ${it.stay.prenom ?? 'ton voyageur'} marqué envoyé.`, undo: it } : null)
    if (value && selectedId === it.id) setSelectedId(null)
    setEditing(null)
    setExpanded(false)
    startTransition(async () => {
      const res = await markMessageSent(it.stay.key, it.moment, value)
      if (res.error) {
        setSent(prev => { const n = new Set(prev); if (value) n.delete(it.id); else n.add(it.id); return n })
        setSentCount(c => c - (value ? 1 : -1))
        setNotice({ text: p.tablesReady ? 'Impossible d’enregistrer, réessaie.' : 'Le suivi des envois arrive dans quelques minutes, réessaie bientôt.' })
      }
    })
  }

  function updateMoment(moment: MomentKey, patch: { enabled?: boolean; template_id?: string | null }) {
    const before = settings
    setSettings(prev => {
      const cur = prev.find(s => s.moment === moment) ?? { moment, enabled: true, template_id: null }
      return [...prev.filter(s => s.moment !== moment), { ...cur, ...patch }]
    })
    setEditing(null)
    startTransition(async () => {
      const res = await saveMomentSetting(moment, patch)
      if (res.error) { setSettings(before); setNotice({ text: 'Réglage non enregistré, réessaie.' }) }
    })
  }

  const isEmpty = p.stays.length === 0
  const firstLogement = p.logements[0] ?? null

  return (
    <div style={s.page}>
      <InlineStyle css={CSS} />

      <section className="jm-block ms-intro">
        <div style={{ flex: '1 1 440px', minWidth: 0 }}>
          {p.scopeChip}
          <h1 style={s.title}>
            {isEmpty
              ? p.scopeNom ? <>Rien à envoyer <em style={s.em}>pour {p.scopeNom}</em></> : <>Tes messages arrivent <em style={s.em}>avec tes réservations</em></>
              : todayCount > 0
                ? <>Aujourd&apos;hui, <em style={s.em}>{todayCount} message{todayCount > 1 ? 's' : ''}</em> à envoyer</>
                : <>Rien à envoyer <em style={s.em}>aujourd&apos;hui</em></>}
          </h1>
          <p style={s.desc}>
            {isEmpty
              ? 'Ta séquence est déjà prête. Dès qu’une réservation arrive, le bon message apparaît ici le bon jour, rempli pour ton voyageur.'
              : 'Je lis tes réservations et je te prépare le bon message au bon moment, déjà rempli : prénom, adresse, Wi-Fi, code. Tu copies, tu colles, tu coches.'}
          </p>
        </div>
        {!isEmpty && (
          <div className="jm-strip ms-strip">
            <div><span style={{ ...s.num, color: 'var(--accent-text)' }}>{todayCount}</span><span style={s.numLbl}>aujourd&apos;hui</span></div>
            <div><span style={s.num}>{items.length}</span><span style={s.numLbl}>d&apos;ici 7 jours</span></div>
            <div><span style={s.num}>{Math.max(0, sentCount)}</span><span style={s.numLbl}>envoyés ce mois</span></div>
          </div>
        )}
      </section>

      <div className="ms-cols">
        {/* ── Liste par jour ── */}
        <section className="jm-block ms-list">
          {isEmpty ? (
            <EmptyStart hasCalendar={p.hasCalendar} logement={firstLogement} />
          ) : (
            <>
              <h2 style={cardTitle}>À envoyer</h2>
              <p style={s.sub}>Classés par jour, tirés de tes réservations et de ta séquence.</p>
              {notice && (
                <div style={s.notice} role="status">
                  <Check size={14} weight="bold" color="var(--accent-text)" />
                  <span style={{ flex: 1 }}>{notice.text}</span>
                  {notice.undo && (
                    <button type="button" onClick={() => setSentState(notice.undo!, false)} style={s.linkBtn}>
                      <ArrowCounterClockwise size={12} weight="bold" /> Annuler
                    </button>
                  )}
                </div>
              )}
              {groups.length === 0 && (
                <p style={{ ...s.sub, marginTop: 8 }}>Tout est envoyé pour les 7 prochains jours. Les prochains messages apparaîtront ici le moment venu.</p>
              )}
              {(showAll ? groups : groups.filter(g => g.date <= addDays(p.today, 1))).map(g => (
                <div key={g.date}>
                  <div style={s.day}>{dayLabel(g.date, p.today)}</div>
                  {g.items.map(it => {
                    const on = selected?.id === it.id
                    const { segs } = segmentsFor(it, 'fr')
                    const missing = missingOf(segs).filter(v => !PRENOM_VAR.test(v))
                    const late = it.date < p.today
                    return (
                      <button
                        type="button"
                        key={it.id}
                        className={`ms-row${on ? ' on' : ''}`}
                        onClick={() => { setSelectedId(it.id); setEditing(null); setExpanded(false); if (window.matchMedia('(max-width: 1099px)').matches) document.getElementById('ms-detail')?.scrollIntoView({ behavior: 'smooth', block: 'start' }) }}
                      >
                        <span style={{ ...s.avatar, ...(on ? s.avatarOn : {}) }}>{(it.stay.prenom ?? it.stay.logementNom).trim().charAt(0).toUpperCase()}</span>
                        <span style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 4 }}>
                          <span style={s.rowHead}>
                            <strong style={{ fontSize: 14.5, color: 'var(--text)' }}>{it.stay.prenom ?? 'Voyageur'}</strong>
                            <span style={s.rowMeta}>{it.stay.logementNom} · {it.date <= p.today ? stayStatus(it.stay, p.today) : stayDates(it.stay)}</span>
                            <span style={{ ...s.pill, ...(MOMENT_PILL[it.moment] ? s.pillYellow : {}) }}>{late ? 'En retard · ' : ''}{MOMENT_BY_KEY[it.moment].label}</span>
                          </span>
                          {missing.length > 0 ? (
                            <span style={s.warn}><Warning size={13} weight="fill" style={{ flexShrink: 0 }} /> À compléter : {missing.slice(0, 2).map(bare).join(', ')}{missing.length > 2 ? '…' : ''}</span>
                          ) : (
                            <span style={s.preview}>{textOf(segs).replace(/\s+/g, ' ').trim()}</span>
                          )}
                        </span>
                      </button>
                    )
                  })}
                </div>
              ))}
              {!showAll && groups.some(g => g.date > addDays(p.today, 1)) && (
                <button type="button" onClick={() => setShowAll(true)} style={{ ...s.linkBtn, marginTop: 12 }}>
                  Voir les jours suivants ({groups.filter(g => g.date > addDays(p.today, 1)).reduce((n, g) => n + g.items.length, 0)})
                </button>
              )}
              <div style={s.listFoot}>
                <Check size={15} weight="bold" color="var(--accent-text)" />
                <span style={{ flex: 1 }}>Envoyés ce mois : {Math.max(0, sentCount)}</span>
                <Link href="/dashboard/reservations" style={s.footLink}>Mes réservations</Link>
              </div>
            </>
          )}
        </section>

        {/* ── Message choisi + séquence ── */}
        <div className="ms-side">
          {selected && (() => {
            const t = templateFor(selected)
            const l = langFor(selected)
            const { segs, logement } = segmentsFor(selected, l)
            const missing = fieldsOf(segs)
            const long = textOf(segs).length > LONG_MESSAGE
            const m = MOMENT_BY_KEY[selected.moment]
            const options = m.titles.map((title, i) => ({ t: tplByTitle.get(title), label: m.labels[i] })).filter(o => !!o.t) as Array<{ t: Tpl; label: string }>
            const hasEn = hasEnglish(selected)
            const filledFrom = [logement?.adresse && 'adresse', logement?.code_acces && 'code', (logement?.wifi_nom || logement?.wifi_mdp) && 'Wi-Fi', selected.stay.prenom && 'prénom'].filter(Boolean)
            const isEditing = editing === selected.id
            return (
              <section className="jm-block" id="ms-detail" style={s.detail}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <span style={{ ...s.avatar, ...s.avatarOn, width: 44, height: 44, fontSize: 19 }}>{(selected.stay.prenom ?? selected.stay.logementNom).trim().charAt(0).toUpperCase()}</span>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: 15, fontWeight: 700, color: 'var(--text)' }}>{selected.stay.prenom ?? 'Ton voyageur'}, {m.label.toLowerCase()}</div>
                    <div style={s.rowMeta}>{selected.stay.logementNom} · {stayStatus(selected.stay, p.today)}</div>
                  </div>
                  <div style={s.lang} role="group" aria-label="Langue du message">
                    <button type="button" className={`ms-lang${l === 'fr' ? ' on' : ''}`} onClick={() => { setLang('fr'); setEditing(null) }}>FR</button>
                    <button
                      type="button" className={`ms-lang${l === 'en' ? ' on' : ''}`} disabled={!hasEn}
                      title={hasEn ? 'Version anglaise' : 'Pas encore de version anglaise pour ce message'}
                      onClick={() => { setLang('en'); setEditing(null) }}
                    >EN</button>
                  </div>
                  <button type="button" style={s.linkBtn} onClick={() => { if (isEditing) setEditing(null); else { setEditing(selected.id); setEdited(textOf(segs)) } }}>
                    <PencilSimple size={13} weight="bold" /> {isEditing ? 'Annuler' : 'Modifier'}
                  </button>
                </div>

                {options.length > 1 && (
                  <div style={s.segmented} role="group" aria-label="Version du message">
                    {options.map(o => (
                      <button key={o.t.id} type="button" className={`ms-seg${t?.id === o.t.id ? ' on' : ''}`} onClick={() => { if (t?.id !== o.t.id) updateMoment(selected.moment, { template_id: o.t.id }) }}>
                        {o.label}
                      </button>
                    ))}
                  </div>
                )}

                {isEditing ? (
                  <textarea value={edited} onChange={e => setEdited(e.target.value)} className="ms-edit" style={s.textarea} aria-label="Texte du message" />
                ) : (
                  <div>
                    <div className={`ms-letter${long ? ' long' : ''}${long && !expanded ? ' capped' : ''}`} style={s.letter}>
                      {segs.length === 0 ? 'Ce modèle n’est pas disponible pour le moment.' : segs.map((sg, i) =>
                        sg.t === 'text' ? <span key={i}>{sg.v}</span>
                          : sg.t === 'var' ? <span key={i} style={s.hole}>{sg.v}</span>
                            : <strong key={i} style={s.filled}>{sg.v}</strong>,
                      )}
                    </div>
                    {long && (
                      <button type="button" style={{ ...s.linkBtn, marginTop: 8 }} onClick={() => setExpanded(e => !e)}>
                        {expanded ? 'Réduire le message' : 'Lire tout le message'}
                      </button>
                    )}
                  </div>
                )}

                {!isEditing && missing.length > 0 && (
                  <div style={s.fillBox}>
                    <span style={{ fontSize: 12.5, fontWeight: 700, color: 'var(--text-2)' }}>À compléter avant d&apos;envoyer</span>
                    {missing.map(v => (
                      <label key={v} style={s.fillRow}>
                        <span style={s.fillLbl}>{bare(v)}</span>
                        <input
                          value={typed[selected.id]?.[v] ?? ''}
                          onChange={e => setTyped(prev => ({ ...prev, [selected.id]: { ...(prev[selected.id] ?? {}), [v]: e.target.value } }))}
                          style={s.input}
                        />
                      </label>
                    ))}
                    {logement && missing.some(v => FICHE_VAR.test(v)) && (
                      <Link href={`/dashboard/logements/${logement.id}#modifier-accueil`} style={s.footLink}>Les garder dans la fiche {logement.nom}</Link>
                    )}
                  </div>
                )}

                {!isEditing && filledFrom.length > 0 && (
                  <div style={s.filledNote}>
                    <Check size={15} weight="bold" color="var(--accent-text)" />
                    Rempli tout seul : {filledFrom.join(', ')}
                  </div>
                )}

                <div style={s.actions}>
                  <button type="button" className="ms-copy" onClick={() => copy(selected)}>
                    {copied ? <Check size={16} weight="bold" /> : <Copy size={16} weight="bold" />}
                    {copied ? 'Copié' : 'Copier le message'}
                  </button>
                  <button type="button" className="ms-sent" onClick={() => setSentState(selected, true)}>C&apos;est envoyé</button>
                </div>
              </section>
            )
          })()}

          <section className="jm-block ms-seq" style={s.seq}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
              <h2 style={cardTitle}>Ma séquence</h2>
              <span style={s.ready}>{isEmpty ? 'Déjà prête' : 'Prête dès l’inscription'}</span>
            </div>
            <p style={s.sub}>
              {MOMENTS.length} messages déjà écrits, activés pour toutes tes réservations. Coupe ceux que tu n&apos;envoies pas, réécris-les à ta façon quand tu veux.
            </p>
            <div>
              {MOMENTS.map((m, i) => {
                const on = moments.includes(m.key)
                return (
                  <div key={m.key} style={{ ...s.seqRow, ...(i ? { borderTop: '1px solid var(--line-soft)' } : {}) }}>
                    <span style={s.seqShort}>{m.short}</span>
                    <span style={{ flex: 1, minWidth: 0, color: on ? 'var(--text)' : 'var(--text-3)' }}>{m.label}</span>
                    <button
                      type="button" role="switch" aria-checked={on} aria-label={`${m.label} : ${on ? 'activé' : 'coupé'}`}
                      className={`ms-switch${on ? ' on' : ''}`}
                      onClick={() => updateMoment(m.key, { enabled: !on })}
                    ><span /></button>
                  </div>
                )
              })}
            </div>
            <Link prefetch={false} href="/dashboard/gabarits?vue=modeles" style={{ ...s.footLink, paddingTop: 10, borderTop: '1px solid var(--line-soft)' }}>
              Réécrire un message ou voir les autres modèles
            </Link>
          </section>
        </div>
      </div>
    </div>
  )
}

/** Compte sans réservation proche : les 2 choses à faire, et un exemple */
function EmptyStart({ hasCalendar, logement }: { hasCalendar: boolean; logement: MessagesLogement | null }) {
  const fields: Array<[string, boolean]> = logement ? [
    ['Adresse', !!logement.adresse],
    ['Code d’accès', !!logement.code_acces],
    ['Wi-Fi', !!(logement.wifi_nom && logement.wifi_mdp)],
    ['Heure d’arrivée', !!logement.heure_arrivee],
  ] : []
  const fichePrete = fields.length > 0 && fields.every(([, ok]) => ok)
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <h2 style={cardTitle}>{hasCalendar ? 'Aucune réservation dans les jours qui viennent' : 'Pour commencer : 2 choses'}</h2>

      <div style={s.step}>
        <span style={{ ...s.stepNum, ...(hasCalendar ? s.stepDone : {}) }}>{hasCalendar ? <Check size={14} weight="bold" /> : '1'}</span>
        <div style={s.stepBody}>
          <strong style={{ fontSize: 14.5 }}>{hasCalendar ? 'Ton calendrier est relié' : 'Relie ton calendrier Airbnb ou Booking'}</strong>
          <span style={s.stepText}>
            {hasCalendar
              ? 'Dès qu’une réservation approche, ses messages apparaissent ici. Tu peux aussi en saisir une à la main.'
              : 'L’app voit tes arrivées et tes départs, et sait quand te proposer chaque message.'}
          </span>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {!hasCalendar && (
              <Link prefetch={false} href={logement ? `/dashboard/logements/${logement.id}#calendriers` : '/dashboard/logements?new=1'} className="ms-btn">
                <CalendarBlank size={15} weight="bold" /> Relier mon calendrier
              </Link>
            )}
            <Link href="/dashboard/reservations" className="ms-btn ghost">Ajouter une réservation</Link>
          </div>
        </div>
      </div>

      <div style={{ ...s.step, paddingTop: 14, borderTop: '1px solid var(--line-soft)' }}>
        <span style={{ ...s.stepNum, ...(fichePrete || hasCalendar ? s.stepDone : {}) }}>{fichePrete ? <Check size={14} weight="bold" /> : '2'}</span>
        <div style={s.stepBody}>
          <strong style={{ fontSize: 14.5 }}>{!logement ? 'Ajoute ton logement' : fichePrete ? 'Les infos de ton logement sont prêtes' : 'Complète les infos de ton logement'}</strong>
          <span style={s.stepText}>Elles se mettent toutes seules dans tes messages.</span>
          {logement ? (
            <>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                {fields.map(([label, ok]) => (
                  <span key={label} style={{ ...s.chip, ...(ok ? s.chipOk : s.chipTodo) }}>{label}{ok ? ', fait' : ''}</span>
                ))}
              </div>
              {fields.some(([, ok]) => !ok) && <Link href={`/dashboard/logements/${logement.id}#modifier-accueil`} style={s.footLink}>Compléter ma fiche logement</Link>}
            </>
          ) : (
            <Link prefetch={false} href="/dashboard/logements?new=1" className="ms-btn ghost" style={{ alignSelf: 'flex-start' }}><House size={15} weight="bold" /> Ajouter mon logement</Link>
          )}
        </div>
      </div>

      <div style={{ paddingTop: 14, borderTop: '1px solid var(--line-soft)', display: 'flex', flexDirection: 'column', gap: 8 }}>
        <div style={s.day}>Voici à quoi ça ressemblera</div>
        <div className="ms-row" style={{ opacity: 0.8, cursor: 'default' }} aria-hidden>
          <span style={s.avatar}>C</span>
          <span style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 4 }}>
            <span style={s.rowHead}><strong style={{ fontSize: 14.5 }}>Camille</strong><span style={s.rowMeta}>arrive demain</span><span style={s.pill}>Exemple</span></span>
            <span style={s.preview}>Bonjour Camille, tout est prêt pour demain ! Le code de la boîte à clés…</span>
          </span>
        </div>
      </div>
    </div>
  )
}

const CSS = `
.ms-intro { display: flex; flex-wrap: wrap; align-items: center; gap: 20px 32px; }
.ms-strip { flex: 0 1 420px; grid-template-columns: repeat(3, minmax(0, 1fr)) !important; }
.ms-cols { display: grid; gap: 10px; grid-template-columns: minmax(0, 1fr); align-items: start; }
.ms-side { display: flex; flex-direction: column; gap: 10px; min-width: 0; }
@media (min-width: 1100px) {
  .ms-cols { grid-template-columns: minmax(0, 1.25fr) minmax(0, 1fr); }
  .ms-side { position: sticky; top: calc(var(--header-h, 64px) + 10px); }
}
@media (max-width: 1099px) { .ms-side { display: contents; } #ms-detail { order: -1; } .ms-seq { order: 2; } }
@media (max-width: 900px) { .ms-strip { flex-basis: 100%; } }
.ms-row { display: flex; gap: 12px; width: 100%; text-align: left; padding: 14px; border: 0; border-bottom: 1px solid var(--line-soft); background: none; font: inherit; color: inherit; cursor: pointer; border-radius: 0; transition: background .15s ease; }
.ms-row:hover { background: var(--tile-bg); border-radius: 14px; }
.ms-row.on { background: var(--accent-bg); border-radius: 14px; box-shadow: inset 0 0 0 2px var(--accent-text); border-bottom-color: transparent; }
.ms-seg { flex: 1; min-width: 0; height: 34px; padding: 0 8px; border-radius: 9px; border: 1px solid transparent; background: transparent; font: inherit; font-size: 13px; color: var(--text-3); cursor: pointer; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.ms-lang { height: 28px; min-width: 36px; padding: 0 8px; border-radius: 8px; border: 1px solid transparent; background: transparent; font: inherit; font-size: 12px; font-weight: 700; color: var(--text-3); cursor: pointer; }
.ms-lang.on { background: var(--panel-bg); border: 1px solid var(--line-soft); color: var(--text); box-shadow: 0 1px 2px rgba(0,0,0,.05); }
.ms-lang:disabled { opacity: .4; cursor: not-allowed; }
.ms-letter.long { font-size: 15px !important; line-height: 1.62 !important; }
.ms-letter.capped { max-height: 420px; overflow: auto; overscroll-behavior: contain; -webkit-mask-image: linear-gradient(#000 calc(100% - 56px), transparent); mask-image: linear-gradient(#000 calc(100% - 56px), transparent); padding-bottom: 40px !important; }
.ms-edit { height: 420px; }
@media (max-width: 640px) { .ms-letter.capped { max-height: 360px; } .ms-edit { height: 360px; } }
.ms-seg.on { background: var(--panel-bg); border: 1px solid var(--line-soft); color: var(--text); font-weight: 700; box-shadow: 0 1px 2px rgba(0,0,0,.05); }
.ms-copy { flex: 1; display: inline-flex; align-items: center; justify-content: center; gap: 8px; height: 48px; border-radius: 12px; border: 1px solid var(--accent-text); background: var(--accent-text); color: var(--bg); font: inherit; font-size: 15px; font-weight: 700; cursor: pointer; }
.ms-sent { height: 48px; padding: 0 18px; border-radius: 12px; border: 1px solid var(--border); background: var(--panel-bg); color: var(--accent-text); font: inherit; font-size: 14px; font-weight: 600; cursor: pointer; }
.ms-switch { width: 38px; height: 22px; flex-shrink: 0; border-radius: 999px; border: 0; padding: 0; background: var(--line-soft); position: relative; cursor: pointer; transition: background .15s ease; }
.ms-switch span { position: absolute; top: 3px; left: 3px; width: 16px; height: 16px; border-radius: 50%; background: #fff; box-shadow: 0 1px 2px rgba(0,0,0,.2); transition: transform .15s ease; }
.ms-switch.on { background: var(--accent-text); }
.ms-switch.on span { transform: translateX(16px); }
.ms-btn { display: inline-flex; align-items: center; gap: 6px; height: 40px; padding: 0 16px; border-radius: 11px; background: var(--accent-text); color: var(--bg); border: 1px solid var(--accent-text); font-size: 13.5px; font-weight: 700; text-decoration: none; }
.ms-btn.ghost { background: var(--panel-bg); color: var(--accent-text); border: 1px solid var(--border); font-weight: 600; }
@media (max-width: 640px) { .ms-sent { padding: 0 14px; } }
`

const s: Record<string, React.CSSProperties> = {
  page: { padding: '20px var(--dash-page-px) 48px', width: '100%', display: 'flex', flexDirection: 'column', gap: 10 },
  title: { margin: '0 0 8px', fontFamily: 'var(--font-fraunces), serif', fontWeight: 400, fontSize: 'clamp(26px,3vw,34px)', lineHeight: 1.15, color: 'var(--text)' },
  em: { fontStyle: 'italic', color: 'var(--accent-text)' },
  desc: { margin: 0, fontSize: 14.5, lineHeight: 1.6, color: 'var(--text-2)', maxWidth: 620 },
  num: { fontFamily: 'var(--font-fraunces), serif', fontSize: 26, lineHeight: 1.1, color: 'var(--text)', fontVariantNumeric: 'tabular-nums' },
  numLbl: { fontSize: 12.5, color: 'var(--text-3)' },
  sub: { margin: '4px 0 10px', fontSize: 13, color: 'var(--text-3)', lineHeight: 1.5 },
  day: { fontSize: 12, fontWeight: 700, letterSpacing: '.6px', textTransform: 'uppercase', color: 'var(--text-3)', margin: '14px 0 6px' },
  avatar: { width: 40, height: 40, borderRadius: '50%', background: 'var(--accent-bg-2)', color: 'var(--accent-text)', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'var(--font-fraunces), serif', fontSize: 17, flexShrink: 0 },
  avatarOn: { background: 'var(--accent-text)', color: 'var(--bg)' },
  rowHead: { display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
  rowMeta: { fontSize: 12.5, color: 'var(--text-3)' },
  pill: { marginLeft: 'auto', fontSize: 11.5, fontWeight: 700, padding: '3px 9px', borderRadius: 999, background: 'var(--accent-bg-2)', color: 'var(--accent-text)', whiteSpace: 'nowrap' },
  pillYellow: { background: 'rgba(255,213,107,.28)', color: 'var(--text)' },
  preview: { fontSize: 13, color: 'var(--text-2)', lineHeight: 1.5, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' },
  warn: { display: 'flex', alignItems: 'center', gap: 6, fontSize: 12.5, color: 'var(--ton-ambre-fonce)' },
  notice: { display: 'flex', alignItems: 'center', gap: 8, padding: '10px 12px', borderRadius: 12, background: 'var(--accent-bg)', fontSize: 13, color: 'var(--text-2)', marginBottom: 4 },
  linkBtn: { display: 'inline-flex', alignItems: 'center', gap: 5, background: 'none', border: 'none', padding: 0, cursor: 'pointer', fontFamily: 'inherit', fontSize: 13, fontWeight: 600, color: 'var(--accent-text)' },
  listFoot: { marginTop: 16, paddingTop: 14, borderTop: '1px solid var(--line-soft)', display: 'flex', alignItems: 'center', gap: 10, fontSize: 13, color: 'var(--text-3)' },
  footLink: { fontSize: 13, fontWeight: 600, color: 'var(--accent-text)', textDecoration: 'none' },
  detail: { display: 'flex', flexDirection: 'column', gap: 14, scrollMarginTop: 'calc(var(--header-h, 64px) + 10px)' },
  lang: { display: 'flex', gap: 2, padding: 3, background: 'var(--tile-bg)', borderRadius: 10, flexShrink: 0 },
  segmented: { display: 'flex', gap: 4, padding: 4, background: 'var(--tile-bg)', borderRadius: 12 },
  letter: { fontFamily: 'var(--font-fraunces), serif', fontSize: 16.5, lineHeight: 1.75, color: 'var(--text)', whiteSpace: 'pre-wrap', overflowWrap: 'anywhere', padding: '4px 2px' },
  filled: { fontWeight: 500, color: 'var(--accent-text)', borderBottom: '2px solid #FFD56B' },
  hole: { background: 'rgba(255,213,107,.3)', borderRadius: 5, padding: '0 4px', fontFamily: 'var(--font-outfit), sans-serif', fontSize: 14 },
  textarea: { width: '100%', boxSizing: 'border-box', minHeight: 200, padding: '14px 16px', borderRadius: 12, border: '1px solid var(--border)', background: 'var(--tile-bg)', color: 'var(--text)', fontFamily: 'inherit', fontSize: 14, lineHeight: 1.6, resize: 'vertical', outline: 'none' },
  fillBox: { display: 'flex', flexDirection: 'column', gap: 8, padding: 14, borderRadius: 12, background: 'var(--tile-bg)' },
  fillRow: { display: 'flex', alignItems: 'center', gap: 10 },
  fillLbl: { width: 120, flexShrink: 0, fontSize: 12.5, color: 'var(--text-3)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' },
  input: { flex: 1, minWidth: 0, height: 36, padding: '0 10px', borderRadius: 9, border: '1px solid var(--border)', background: 'var(--panel-bg)', color: 'var(--text)', fontFamily: 'inherit', fontSize: 13.5 },
  filledNote: { display: 'flex', alignItems: 'center', gap: 8, fontSize: 12.5, color: 'var(--text-2)' },
  actions: { display: 'flex', gap: 8, paddingTop: 14, borderTop: '1px solid var(--line-soft)' },
  seq: { display: 'flex', flexDirection: 'column', gap: 6 },
  ready: { fontSize: 11.5, fontWeight: 700, padding: '3px 9px', borderRadius: 999, background: 'rgba(255,213,107,.28)', color: 'var(--text)', whiteSpace: 'nowrap' },
  seqRow: { display: 'flex', alignItems: 'center', gap: 10, padding: '10px 0', fontSize: 13.5 },
  seqShort: { width: 52, flexShrink: 0, fontWeight: 700, color: 'var(--accent-text)' },
  step: { display: 'flex', gap: 14, alignItems: 'flex-start' },
  stepNum: { width: 28, height: 28, borderRadius: '50%', background: 'var(--accent-text)', color: 'var(--bg)', fontSize: 13, fontWeight: 700, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  stepDone: { background: 'var(--accent-bg-2)', color: 'var(--accent-text)' },
  stepBody: { flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 8 },
  stepText: { fontSize: 13, color: 'var(--text-3)', lineHeight: 1.5 },
  chip: { padding: '5px 10px', borderRadius: 999, fontSize: 12.5, fontWeight: 600 },
  chipOk: { background: 'var(--accent-bg-2)', color: 'var(--accent-text)' },
  chipTodo: { background: 'rgba(255,213,107,.28)', color: 'var(--text)' },
}
