'use client'

// Accueil d'Admin > Réseaux sociaux (22/12/2026, refonte demandée par Jason :
// « clair, lisible, que je comprenne que c'est bien programmé, qu'il n'y a pas
// de bug et que je puisse voir des stats »). De haut en bas : l'état (tout
// fonctionne, ou ce qui ne va pas), une carte par réseau avec ses chiffres
// (clic : le détail du réseau), les publications du jour, la suite de la
// semaine et le rapport du dimanche. Règle des blocs (docs/claude/conventions.md).

import { useEffect, useState } from 'react'
import Image from 'next/image'
import { ArrowSquareOut, CaretRight, CheckCircle, WarningCircle, XCircle, FilmStrip, Images, ImageSquare, FileText, ClockCountdown, Trophy } from '@phosphor-icons/react/dist/ssr'
import InlineStyle from '@/components/ui/InlineStyle'
import { postFormat, coverOf, kindOf, estGuide, dejaSorti, type PostFormat, type PostKind } from '@/lib/social/autopilot'
import { socialHealth, parseReport, mondayOf } from '@/lib/social/hub'
import type { CompteStat } from '@/lib/social/pinterest'
import type { PinRow, VideoRow } from '@/lib/social/cm-docs'
import { PAGES, PLATFORM_META, SPACES, SPACE_ORDER, networkOf, type Network, type Space } from './constants'
import type { SocialPostRow, SocialAccountRow } from './SocialAdmin'
import PostPreview, { PinPreview } from './PostPreview'

export interface SocialCommentRow {
  id: string
  platform: 'facebook' | 'instagram' | 'linkedin' | 'threads'
  text: string
  reply_text: string | null
  reply_status: 'nouveau' | 'a_envoyer' | 'envoye' | 'ignore' | 'echec'
  reply_error: string | null
  created_at: string
  replied_at: string | null
}
export interface VisitRow { source: string; campaign: string; at: string }

const FORMAT_META: Record<PostFormat, { label: string; Icon: typeof FilmStrip }> = {
  reel: { label: 'Reel', Icon: FilmStrip },
  carrousel: { label: 'Carrousel', Icon: Images },
  photo: { label: 'Photo', Icon: ImageSquare },
  texte: { label: 'Texte', Icon: FileText },
}

// Créneaux tenus par le community manager (heure de Paris, data/social/CONSIGNES.md), 0 = dimanche
const SLOTS: Array<{ kind: PostKind; days: number[]; hour: string; label: string }> = [
  { kind: 'threads', days: [1, 2, 3, 4, 5], hour: '08:30', label: 'Threads' },
  { kind: 'linkedin', days: [2, 3, 4], hour: '09:00', label: 'LinkedIn' },
  { kind: 'stories', days: [2, 4], hour: '12:00', label: 'Stories' },
  { kind: 'meta', days: [0, 1, 3, 5], hour: '18:00', label: 'Facebook et Instagram' },
]

export const parisDay = (d: Date) => d.toLocaleDateString('fr-CA', { timeZone: 'Europe/Paris' }) // AAAA-MM-JJ
const parisTime = (iso: string) => new Date(iso).toLocaleTimeString('fr-FR', { timeZone: 'Europe/Paris', hour: '2-digit', minute: '2-digit' })
const hourLabel = (hhmm: string) => { const [h, m] = hhmm.split(':'); return `${Number(h)} h${m && m !== '00' ? ` ${m}` : ''}` }
const cap = (x: string) => x.charAt(0).toUpperCase() + x.slice(1)
const firstLine = (b: string) => (b.split('\n').find(l => l.trim()) ?? '').replace(/^Stories\s*:\s*/, '').split(' / ')[0]
const PIN_IMG = (slug: string) => `https://guidhote.fr/img/pinterest/${slug}.jpg`

const isFeed = (p: SocialPostRow) => kindOf(p) !== 'stories'

/** Rendu sobre d'un Markdown simple (titres, puces, paragraphes), sans HTML injecté. */
export function MiniMd({ text }: { text: string }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
      {text.split('\n').map((line, i) => {
        const l = line.trimEnd()
        if (!l.trim()) return null
        if (/^#{1,3}\s/.test(l)) return <strong key={i} style={{ fontSize: 14, fontWeight: 700, marginTop: 8, color: 'var(--text)' }}>{l.replace(/^#+\s/, '')}</strong>
        if (/^\|/.test(l)) return null
        const bullet = /^\s*(-|\d+\.)\s/.test(l)
        return <p key={i} style={{ margin: 0, fontSize: 13, lineHeight: 1.6, color: 'var(--text-2)', paddingLeft: bullet ? 14 : 0, position: 'relative' }}>
          {bullet && <span style={{ position: 'absolute', left: 2, color: 'var(--accent-text)' }}>·</span>}
          {l.replace(/^\s*(-|\d+\.)\s/, '').replace(/\*\*|`/g, '')}
        </p>
      })}
    </div>
  )
}

export function SpaceIcons({ space, size = 34 }: { space: Space; size?: number }) {
  return (
    <span style={{ display: 'inline-flex', flexShrink: 0 }}>
      {SPACES[space].icons.map((p, i) => {
        const m = PLATFORM_META[p]
        return (
          <span key={p} style={{ width: size, height: size, borderRadius: size * 0.3, display: 'grid', placeItems: 'center', background: m.color, color: '#fff', marginLeft: i ? -size * 0.35 : 0, border: i ? '2px solid var(--panel-bg)' : 'none' }}>
            <m.Icon size={size * 0.55} weight="fill" />
          </span>
        )
      })}
    </span>
  )
}

/** Chiffres d'un espace : publications de la semaine, réactions et commentaires sur 30 jours, visites du site. */
export function spaceFigures(space: Space, posts: SocialPostRow[], comments: SocialCommentRow[], visits: VisitRow[], pins: PinRow[], now: Date) {
  const cfg = SPACES[space]
  const monthAgo = now.getTime() - 30 * 86_400_000
  const monday = mondayOf(now).getTime()
  const today = parisDay(now)
  const v30 = visits.filter(v => cfg.utm.includes(v.source)).length
  if (space === 'pinterest') {
    const out = pins.filter(p => p.day <= today && !p.projected)
    return { week: out.filter(p => new Date(`${p.day}T12:00:00`).getTime() >= monday).length, reactions: null, views: null, comments: null, answered: true, visits: v30, total: out.length, planned: pins.length - out.length }
  }
  const pub = posts.flatMap(p => p.targets.map(t => ({ p, t })))
    .filter(x => (cfg.networks as string[]).includes(x.t.platform) && x.t.status === 'published' && dejaSorti(x.t.published_at, now.getTime()))
  const feedWeek = new Set(pub.filter(x => isFeed(x.p) && new Date(x.t.published_at!).getTime() >= monday).map(x => x.p.id))
  const recent = pub.filter(x => new Date(x.t.published_at!).getTime() > monthAgo)
  const coms = comments.filter(c => (cfg.networks as string[]).includes(c.platform) && new Date(c.created_at).getTime() > monthAgo)
  return {
    week: feedWeek.size,
    reactions: recent.reduce((n, x) => n + (x.t.like_count ?? 0), 0),
    views: recent.reduce((n, x) => n + (x.t.view_count ?? 0), 0),
    comments: coms.length,
    answered: coms.every(c => c.reply_status === 'envoye' || c.reply_status === 'ignore'),
    visits: v30, total: null as number | null, planned: null as number | null,
  }
}

export default function SocialHome({ posts, comments, accounts, report, visits, pins, videos, pinTotals = null, onOpen }: {
  posts: SocialPostRow[]
  comments: SocialCommentRow[]
  accounts: SocialAccountRow[]
  report: { date: string; text: string } | null
  visits: VisitRow[]
  pins: PinRow[]
  videos: VideoRow[]
  pinTotals?: CompteStat | null
  onOpen: (s: Space) => void
}) {
  // Dates et heures de Paris : calculées dans le navigateur seulement (sinon écart serveur / client)
  const [now, setNow] = useState<Date | null>(null)
  const [fullReport, setFullReport] = useState(false)
  const [preview, setPreview] = useState<SocialPostRow | null>(null)
  const [pinPreview, setPinPreview] = useState<PinRow | null>(null)
  useEffect(() => { setNow(new Date()) }, [])

  const health = now ? socialHealth(posts, accounts, ['facebook', 'instagram', 'threads', 'linkedin'], now) : null
  const level = !health ? 'ok' : health.issues.some(i => i.level === 'error') ? 'error' : health.issues.length ? 'warn' : 'ok'
  const today = now ? parisDay(now) : ''
  const todayPosts = posts.filter(p => p.scheduled_at && parisDay(new Date(p.scheduled_at)) === today && p.status !== 'draft')
    .sort((a, b) => a.scheduled_at!.localeCompare(b.scheduled_at!))
  const todayPin = pins.find(p => p.day === today)
  // Guides YouTube du programme pas encore envoyés à la chaîne
  const guides = videos.filter(v => v.date && !v.youtube_id && v.etat !== 'attente' && v.date >= today).sort((a, b) => a.date!.localeCompare(b.date!))
  const horizon = now ? parisDay(new Date(now.getTime() + 6 * 86_400_000)) : ''
  const guideApres = now ? guides.find(v => v.date! > horizon) : undefined
  const days = now ? Array.from({ length: 6 }, (_, i) => new Date(now.getTime() + (i + 1) * 86_400_000)) : []
  const scheduled = posts.filter(p => p.status === 'scheduled' && p.scheduled_at)

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <InlineStyle css={CSS} />
      {preview && <PostPreview post={preview} onClose={() => setPreview(null)} />}
      {pinPreview && <PinPreview pin={pinPreview} onClose={() => setPinPreview(null)} />}

      <section className="jm-block sh-head">
        <div style={{ minWidth: 0, flex: '1 1 320px' }}>
          <h1 style={st.h1}>Réseaux sociaux</h1>
          <p style={st.sub}>{now ? cap(now.toLocaleDateString('fr-FR', { timeZone: 'Europe/Paris', weekday: 'long', day: 'numeric', month: 'long' })) : '\u00A0'}</p>
        </div>
        <div className={`sh-state ${level}`}>
          {level === 'ok' ? <CheckCircle size={22} weight="fill" /> : level === 'warn' ? <WarningCircle size={22} weight="fill" /> : <XCircle size={22} weight="fill" />}
          <div style={{ minWidth: 0 }}>
            <strong>{level === 'ok' ? 'Tout fonctionne' : level === 'warn' ? 'À regarder' : 'Un problème à régler'}</strong>
            {health && (level === 'ok'
              ? <span>{health.scheduled} publication{health.scheduled > 1 ? 's' : ''} programmée{health.scheduled > 1 ? 's' : ''}{health.until ? ` jusqu’au ${new Date(health.until).toLocaleDateString('fr-FR', { timeZone: 'Europe/Paris', day: 'numeric', month: 'long' })}` : ''} · aucune erreur</span>
              : <ul>{health.issues.map((i, k) => <li key={k}>{i.text}</li>)}</ul>)}
          </div>
        </div>
        <nav className="sh-pages" aria-label="Mes pages">
          <span style={st.small}>Mes pages</span>
          {Object.entries(PAGES).map(([p, url]) => {
            const m = PLATFORM_META[p]
            return <a key={p} href={url} target="_blank" rel="noopener noreferrer" className="sh-page"><m.Icon size={16} weight="fill" style={{ color: m.color }} />{m.label}<ArrowSquareOut size={12} style={{ color: 'var(--text-3)' }} /></a>
          })}
        </nav>
      </section>

      <section className="sh-cards">
        {SPACE_ORDER.map(space => {
          const cfg = SPACES[space]
          const f = now ? spaceFigures(space, posts, comments, visits, pins, now) : null
          const accs = accounts.filter(a => a.status === 'active' && (cfg.networks as string[]).includes(a.platform))
          const exp = accs.map(a => a.token_expires_at).filter((x): x is string => !!x).sort()[0]
          const days = exp && now ? Math.floor((new Date(exp).getTime() - now.getTime()) / 86_400_000) : null
          const missing = cfg.networks.filter(n => !accs.some(a => a.platform === n))
          const status = space === 'pinterest' ? { cls: 'ok', text: 'Flux RSS branché' }
            : space === 'youtube' ? { cls: 'ok', text: 'Connecté par Make' }
            : missing.length === cfg.networks.length ? { cls: 'off', text: 'Non connecté' }
            : missing.length ? { cls: 'warn', text: `${PLATFORM_META[missing[0]].label} non connecté` }
            : days !== null && days < 10 ? { cls: 'warn', text: days < 0 ? 'Accès expiré' : `Accès : ${days} jour${days > 1 ? 's' : ''}` }
            : { cls: 'ok', text: 'Connecté' }
          const week = f?.week ?? 0
          return (
            <button key={space} type="button" className="sh-card" onClick={() => onOpen(space)}>
              <div className="sh-card-top">
                <SpaceIcons space={space} />
                <div style={{ minWidth: 0, flex: 1, textAlign: 'left' }}>
                  <div style={st.cardTitle}>{cfg.label}</div>
                  <div style={st.small}>{cfg.short}</div>
                </div>
                <CaretRight size={16} style={{ color: 'var(--text-3)', flexShrink: 0 }} />
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                <span className={`sh-pill ${status.cls}`}>{status.text}</span>
                <span style={st.small}>{week} / {cfg.perWeek} cette semaine</span>
              </div>
              <div className="sh-prog"><i style={{ width: `${Math.min(100, (week / cfg.perWeek) * 100)}%` }} /></div>
              <div className="sh-kpis">
                {space === 'pinterest' ? <>
                  <div><small>Épingles diffusées</small><b>{f?.total ?? '–'}</b>{f ? <em>{f.planned} à venir</em> : null}</div>
                  {pinTotals ? <div><small>Vues 30&nbsp;j</small><b>{pinTotals.vues.toLocaleString('fr-FR')}</b></div> : <div><small>Vues</small><b className="soft">à connecter</b></div>}
                </> : <>
                  {space === 'youtube'
                    ? <div><small>Vues 30 j</small><b>{f?.views ?? '–'}</b></div>
                    : <div><small>Réactions 30 j</small><b>{f?.reactions ?? '–'}</b></div>}
                  <div><small>Commentaires 30&nbsp;j</small><b>{f?.comments ?? '–'}</b>{f && (f.comments ?? 0) > 0 && f.answered && <em>tous traités</em>}</div>
                </>}
                <div><small>Cette semaine</small><b>{week} / {cfg.perWeek}</b></div>
                <div><small>Visites du site 30&nbsp;j</small><b>{f?.visits ?? '–'}</b></div>
              </div>
            </button>
          )
        })}
      </section>

      <section className="jm-block" style={st.col}>
        <div style={st.headRow}><h2 style={st.title}>Aujourd’hui</h2><span style={st.small}>heure de Paris</span></div>
        {!now ? <p style={st.empty}>Chargement…</p> : todayPosts.length === 0 && !todayPin ? <p style={st.empty}>Rien de prévu aujourd’hui.</p> : (
          <div className="sh-today">
            {todayPosts.map(p => <TodayCard key={p.id} post={p} onOpen={() => setPreview(p)} />)}
            {todayPin && (
              <button type="button" className="sh-tc sh-click" onClick={() => setPinPreview(todayPin)} title="Voir l’épingle">
                <div className="sh-tc-im">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={PIN_IMG(todayPin.slug)} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'top' }} />
                  <span className={`sh-pill ${todayPin.projected ? 'off' : 'ok'} sh-tc-badge`}>{todayPin.projected ? 'Prévue ce matin' : 'Dans le flux Pinterest'}</span>
                </div>
                <div className="sh-tc-bd"><div style={st.itemTitle}>{todayPin.accroche}</div><Nets list={['pinterest']} sub="Épingle" /></div>
              </button>
            )}
          </div>
        )}
      </section>

      <section className="jm-block" style={st.col}>
        <h2 style={st.title}>La suite de la semaine</h2>
        {!now ? <p style={st.empty}>Chargement…</p> : (
          <ol className="sh-days">
            {days.map((d, i) => {
              const key = parisDay(d)
              const dow = new Date(`${key}T12:00:00Z`).getUTCDay()
              const items = scheduled.filter(p => parisDay(new Date(p.scheduled_at!)) === key).sort((a, b) => a.scheduled_at!.localeCompare(b.scheduled_at!))
              const free = SLOTS.filter(sl => sl.days.includes(dow) && !items.some(p => kindOf(p) === sl.kind))
              const pin = pins.find(p => p.day === key)
              const guide = guides.find(v => v.date === key)
              return (
                <li key={key} className="sh-day">
                  <div className="sh-date">
                    <span className="sh-dow">{i === 0 ? 'Demain' : d.toLocaleDateString('fr-FR', { timeZone: 'Europe/Paris', weekday: 'long' })}</span>
                    <span style={st.small}>{d.toLocaleDateString('fr-FR', { timeZone: 'Europe/Paris', day: 'numeric', month: 'short' })}</span>
                  </div>
                  <div className="sh-items">
                    {items.map(p => <AgendaItem key={p.id} post={p} onOpen={() => setPreview(p)} />)}
                    {pin && (
                      <button type="button" className="sh-item sh-click" onClick={() => setPinPreview(pin)} title="Voir l’épingle">
                        <span className="sh-time">matin</span>
                        <span className="sh-thumb">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={PIN_IMG(pin.slug)} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'top' }} />
                        </span>
                        <div style={{ flex: 1, minWidth: 0 }}><div style={st.itemTitle}>{pin.accroche}</div><Nets list={['pinterest']} sub="Épingle" /></div>
                        <span className="sh-pill off">{pin.projected ? 'Prévue' : 'Planifiée'}</span>
                      </button>
                    )}
                    {free.length > 0 && (
                      <div className="sh-frees" title="Préparé la veille par le community manager">
                        {free.map(sl => <span key={sl.kind} className="sh-free"><ClockCountdown size={13} /><strong>{hourLabel(sl.hour)}</strong> {sl.label}, préparé la veille</span>)}
                      </div>
                    )}
                    {guide && <div className="sh-frees"><span className="sh-free"><ClockCountdown size={13} /><strong>18 h</strong> Guide YouTube en préparation : {guide.titre}</span></div>}
                    {items.length === 0 && free.length === 0 && !pin && !guide && <span style={st.small}>Rien de prévu</span>}
                  </div>
                </li>
              )
            })}
          </ol>
        )}
        {guideApres && <p style={st.small}>Prochain guide YouTube : {new Date(`${guideApres.date}T12:00:00Z`).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'Europe/Paris' })} à 18 h, « {guideApres.titre} »</p>}
      </section>

      <WeekReport posts={posts} visits={visits} pins={pins} report={report} now={now} full={fullReport} onToggle={() => setFullReport(x => !x)} onOpen={setPreview} />
    </div>
  )
}

function Nets({ list, sub }: { list: string[]; sub: string }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 12, color: 'var(--text-3)', marginTop: 2 }}>
      {list.map(n => { const m = PLATFORM_META[n]; return m ? <m.Icon key={n} size={13} weight="fill" style={{ color: m.color }} /> : null })}
      <span>{sub}</span>
    </div>
  )
}

const netsOf = (p: SocialPostRow) => [...new Set(p.platforms.map(networkOf).filter((x): x is Network => !!x))]
const subOf = (p: SocialPostRow) => kindOf(p) === 'stories' ? `Stories · ${p.media_urls.length} écran${p.media_urls.length > 1 ? 's' : ''}` : estGuide(p.media_urls) ? 'Guide YouTube' : kindOf(p) === 'youtube' ? 'Short' : FORMAT_META[postFormat(p.media_urls)].label

function statusPill(p: SocialPostRow) {
  const t = hourLabel(parisTime(p.scheduled_at!))
  if (p.status === 'done') return <span className="sh-pill ok">Publié à {t}</span>
  if (p.status === 'partial') return <span className="sh-pill warn">Publié en partie</span>
  if (p.status === 'failed') return <span className="sh-pill err">Échec</span>
  if (p.status === 'publishing') return <span className="sh-pill warn">En cours d’envoi</span>
  return <span className="sh-pill off">Part à {t}</span>
}

function TodayCard({ post, onOpen }: { post: SocialPostRow; onOpen: () => void }) {
  const cover = coverOf(post.media_urls)
  return (
    <button type="button" className="sh-tc sh-click" onClick={onOpen} title="Voir la publication">
      <div className="sh-tc-im">
        {cover ? <Image src={cover} alt="" fill sizes="176px" style={{ objectFit: 'cover' }} /> : <div className="sh-tc-txt">{firstLine(post.body)}</div>}
        <span className="sh-tc-badge">{statusPill(post)}</span>
      </div>
      <div className="sh-tc-bd"><div style={st.itemTitle}>{firstLine(post.body)}</div><Nets list={netsOf(post)} sub={subOf(post)} /></div>
    </button>
  )
}

function AgendaItem({ post, onOpen }: { post: SocialPostRow; onOpen: () => void }) {
  const cover = coverOf(post.media_urls)
  return (
    <button type="button" className="sh-item sh-click" onClick={onOpen} title="Voir la publication">
      <span className="sh-time">{hourLabel(parisTime(post.scheduled_at!))}</span>
      <span className="sh-thumb">{cover ? <Image src={cover} alt="" fill sizes="44px" style={{ objectFit: 'cover' }} /> : <span className="sh-aa">Aa</span>}</span>
      <div style={{ flex: 1, minWidth: 0 }}><div style={st.itemTitle}>{firstLine(post.body)}</div><Nets list={netsOf(post)} sub={subOf(post)} /></div>
      <span className="sh-pill off">Programmé</span>
    </button>
  )
}

function WeekReport({ posts, visits, pins, report, now, full, onToggle, onOpen }: {
  posts: SocialPostRow[]; visits: VisitRow[]; pins: PinRow[]; report: { date: string; text: string } | null; now: Date | null; full: boolean; onToggle: () => void; onOpen: (p: SocialPostRow) => void
}) {
  const since = (now?.getTime() ?? 0) - 7 * 86_400_000
  const today = now ? parisDay(now) : ''
  const rows = SPACE_ORDER.map(space => {
    const cfg = SPACES[space]
    const v = visits.filter(x => cfg.utm.includes(x.source) && new Date(x.at).getTime() > since).length
    if (space === 'pinterest') return { space, posts: pins.filter(p => p.day <= today && !p.projected && new Date(`${p.day}T12:00:00`).getTime() > since).length, reactions: null as number | null, visits: v }
    const pub = posts.flatMap(p => p.targets.map(t => ({ p, t }))).filter(x => (cfg.networks as string[]).includes(x.t.platform) && x.t.status === 'published' && dejaSorti(x.t.published_at, now?.getTime() ?? 0) && new Date(x.t.published_at!).getTime() > since)
    return { space, posts: new Set(pub.filter(x => isFeed(x.p)).map(x => x.p.id)).size, reactions: pub.reduce((n, x) => n + (x.t.like_count ?? 0) + (x.t.comment_count ?? 0), 0), visits: v }
  })
  const best = posts
    .filter(p => isFeed(p))
    .map(p => ({ p, ts: p.targets.filter(t => t.status === 'published' && t.published_at && new Date(t.published_at).getTime() > since) }))
    .map(x => ({ ...x, likes: x.ts.reduce((n, t) => n + (t.like_count ?? 0), 0), coms: x.ts.reduce((n, t) => n + (t.comment_count ?? 0), 0) }))
    .filter(x => x.likes + x.coms > 0)
    .sort((a, b) => (b.likes + b.coms) - (a.likes + a.coms))[0]
  const hl = report ? parseReport(report.text) : { decisions: [], besoins: [] }
  const bestCover = best ? coverOf(best.p.media_urls) : null

  return (
    <section className="jm-block" style={st.col}>
      <div style={st.headRow}>
        <h2 style={st.title}>Rapport de la semaine</h2>
        <span style={st.small}>{report ? `écrit le ${new Date(`${report.date}T12:00:00Z`).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', timeZone: 'Europe/Paris' })}` : 'le premier arrive dimanche'}</span>
      </div>
      <div className="sh-rp">
        <div className="sh-rt">
          <div className="sh-h3">Les 7 derniers jours</div>
          <table className="sh-tbl">
            <thead><tr><th>Réseau</th><th>Posts</th><th>Réactions</th><th>Visites</th></tr></thead>
            <tbody>{rows.map(r => (
              <tr key={r.space}><td><span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}><SpaceIcons space={r.space} size={18} />{r.space === 'meta' ? 'FB + IG' : SPACES[r.space].label}</span></td><td>{r.posts}</td><td>{r.reactions ?? '–'}</td><td>{r.visits}</td></tr>
            ))}</tbody>
          </table>
        </div>
        <div className="sh-rt">
          <div className="sh-h3">Meilleure publication</div>
          {best ? (
            <button type="button" className="sh-best sh-click" onClick={() => onOpen(best.p)} title="Voir la publication">
              <span className="sh-best-im">{bestCover ? <Image src={bestCover} alt="" fill sizes="120px" style={{ objectFit: 'cover' }} /> : <span className="sh-aa">Aa</span>}</span>
              <span style={{ minWidth: 0, flex: 1, display: 'flex', flexDirection: 'column', gap: 4 }}>
                <span style={{ ...st.itemTitle, whiteSpace: 'normal' }}><Trophy size={13} weight="fill" style={{ color: 'var(--ton-ambre)', marginRight: 6, verticalAlign: -2 }} />{firstLine(best.p.body)}</span>
                <Nets list={netsOf(best.p)} sub={subOf(best.p)} />
                <span style={{ fontSize: 13, color: 'var(--text)' }}><b>{best.likes}</b> j’aime · <b>{best.coms}</b> commentaire{best.coms > 1 ? 's' : ''}</span>
              </span>
            </button>
          ) : <p style={st.empty}>Pas encore de réaction cette semaine : la meilleure publication apparaîtra ici.</p>}
        </div>
        <div className="sh-rt">
          <div className="sh-h3">Ce que je change</div>
          {hl.decisions.length ? <ul className="sh-ul">{hl.decisions.map((d, i) => <li key={i}>{d}</li>)}</ul> : <p style={st.empty}>Rien de nouveau : je garde le cap de la semaine dernière.</p>}
        </div>
        <div className="sh-rt">
          <div className="sh-h3">Besoin de toi</div>
          {hl.besoins.length ? <ul className="sh-ul">{hl.besoins.map((d, i) => <li key={i}>{d}</li>)}</ul> : <p style={st.empty}>Rien cette semaine : tout tourne sans toi.</p>}
        </div>
      </div>
      {report && (
        <div>
          <button type="button" className="sh-btn" onClick={onToggle}>{full ? 'Masquer le rapport complet' : 'Lire le rapport complet'}</button>
          {full && <div className="sh-full"><MiniMd text={report.text} /></div>}
        </div>
      )}
    </section>
  )
}

const CSS = `
.sh-click{all:unset;box-sizing:border-box;cursor:pointer;text-align:left;transition:box-shadow .15s}
.sh-head{display:flex;align-items:center;justify-content:space-between;gap:16px;flex-wrap:wrap}
.sh-pages{display:flex;align-items:center;gap:8px;flex-wrap:wrap;flex:1 1 100%;border-top:1px solid var(--border);padding-top:12px}
.sh-page{display:inline-flex;align-items:center;gap:7px;min-height:36px;padding:0 12px;border:1px solid var(--border);border-radius:999px;font-size:13.5px;font-weight:500;color:var(--text);text-decoration:none;background:var(--panel-bg)}
.sh-page:hover{background:var(--bg-2)}
.sh-state{display:flex;gap:12px;align-items:flex-start;border-radius:14px;padding:12px 16px;max-width:560px;flex:0 1 auto}
.sh-state strong{display:block;font-size:15px}
.sh-state span,.sh-state li{font-size:12.5px;color:var(--text-2)}
.sh-state ul{margin:2px 0 0;padding-left:16px}
.sh-state.ok{background:var(--accent-bg);color:var(--accent-text)}
.sh-state.warn{background:rgba(242,190,61,.18);color:var(--ton-ambre-fonce)}
.sh-state.error{background:var(--danger-bg);color:var(--danger-text)}
.sh-cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,230px),1fr));gap:10px}
.sh-card{all:unset;box-sizing:border-box;cursor:pointer;background:var(--panel-bg);border-radius:16px;padding:18px;display:flex;flex-direction:column;gap:12px;min-width:0;border:1px solid transparent;transition:border-color .15s,transform .15s}
.sh-card:hover{border:1px solid var(--accent-text);transform:translateY(-1px)}
.sh-card:focus-visible{outline:2px solid var(--accent-text);outline-offset:2px}
.sh-card-top{display:flex;gap:12px;align-items:center;min-width:0}
.sh-pill{display:inline-flex;align-items:center;font-size:11.5px;font-weight:600;padding:4px 10px;border-radius:999px;white-space:nowrap}
.sh-pill.ok{background:var(--accent-bg);color:var(--accent-text)}
.sh-pill.warn{background:rgba(242,190,61,.2);color:var(--ton-ambre-fonce)}
.sh-pill.err{background:var(--danger-bg);color:var(--danger-text)}
.sh-pill.off{background:var(--tile-bg);color:var(--text-3)}
.sh-prog{height:6px;border-radius:9px;background:var(--tile-bg);overflow:hidden}
.sh-prog i{display:block;height:100%;background:var(--accent-text);border-radius:9px}
.sh-kpis{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
.sh-kpis>div{background:var(--tile-bg);border-radius:10px;padding:8px 10px;min-width:0}
.sh-kpis small{display:block;font-size:11.5px;color:var(--text-3)}
.sh-kpis b{font-size:18px;color:var(--text)}
.sh-kpis b.soft{font-size:13px;font-weight:600;color:var(--text-3)}
.sh-kpis em{font-style:normal;font-size:11px;font-weight:600;color:var(--accent-text);margin-left:6px}
.sh-today{display:flex;gap:10px;overflow-x:auto;padding:2px 2px 6px;scroll-snap-type:x proximity}
.sh-tc{border-radius:14px;overflow:hidden;background:var(--tile-bg);display:flex;flex-direction:column;width:176px;flex:0 0 176px;scroll-snap-align:start}
.sh-tc-im{position:relative;height:176px;background:var(--line-soft)}
.sh-tc-txt{position:absolute;inset:0;background:#0E1A14;color:#fff;padding:44px 14px 14px;font-family:var(--font-fraunces),serif;font-size:14.5px;line-height:1.3;overflow:hidden}
.sh-tc-badge{position:absolute;top:8px;left:8px}
.sh-tc-badge .sh-pill,.sh-tc-badge.sh-pill{font-size:11px;padding:3px 8px}
.sh-tc-bd{padding:10px 12px}
.sh-tc-bd > div:first-child{white-space:normal !important;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;font-size:12.5px !important;line-height:1.35}
.sh-click:hover{box-shadow:0 0 0 2px var(--accent-text)}
.sh-click:focus-visible{outline:2px solid var(--accent-text);outline-offset:2px}
.sh-days{list-style:none;margin:0;padding:0;display:flex;flex-direction:column}
.sh-day{display:grid;grid-template-columns:118px minmax(0,1fr);gap:14px;padding:14px 0;border-top:1px solid var(--line-soft)}
.sh-day:first-child{border-top:0;padding-top:4px}
.sh-date{display:flex;flex-direction:column;gap:2px}
.sh-dow{font-size:13.5px;font-weight:700;color:var(--text);text-transform:capitalize}
.sh-items{display:flex;flex-direction:column;gap:8px;min-width:0}
.sh-item{display:flex;align-items:center;gap:12px;padding:8px 10px;border-radius:12px;background:var(--tile-bg);min-width:0}
.sh-frees{display:flex;flex-wrap:wrap;gap:6px}
.sh-free{display:inline-flex;align-items:center;gap:6px;padding:5px 10px;border-radius:999px;border:1px dashed var(--line-soft);font-size:12px;color:var(--text-3)}
.sh-free strong{color:var(--text-2)}
.sh-time{font-size:12.5px;font-weight:700;color:var(--accent-text);font-variant-numeric:tabular-nums;width:52px;flex-shrink:0}
.sh-thumb{position:relative;width:40px;height:40px;border-radius:9px;overflow:hidden;flex-shrink:0;background:var(--line-soft);display:grid;place-items:center;color:var(--text-3)}
.sh-aa{display:grid;place-items:center;width:100%;height:100%;background:#0E1A14;color:#fff;font-family:var(--font-fraunces),serif;font-size:14px}
.sh-rp{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}
@media (max-width:900px){.sh-rp{grid-template-columns:minmax(0,1fr)}}
.sh-rt{background:var(--tile-bg);border-radius:14px;padding:16px 18px;min-width:0}
.sh-h3{font-size:11.5px;font-weight:700;letter-spacing:.6px;text-transform:uppercase;color:var(--text-3);margin-bottom:8px}
.sh-tbl{width:100%;border-collapse:collapse;font-size:13px;color:var(--text)}
.sh-tbl th{font-size:12px;font-weight:600;color:var(--text-3);text-align:right;padding:6px 4px}
.sh-tbl td{padding:7px 4px;border-top:1px solid var(--line-soft);text-align:right}
.sh-tbl th:first-child,.sh-tbl td:first-child{text-align:left}
.sh-best{display:flex;gap:14px;align-items:center;width:100%;border-radius:12px;background:var(--panel-bg);padding:10px}
.sh-best-im{position:relative;width:84px;height:84px;border-radius:10px;overflow:hidden;flex-shrink:0;display:block}
.sh-ul{margin:0;padding:0;list-style:none;display:flex;flex-direction:column;gap:8px}
.sh-ul li{position:relative;padding-left:16px;font-size:13.5px;line-height:1.45;color:var(--text)}
.sh-ul li::before{content:"";position:absolute;left:0;top:7px;width:7px;height:7px;border-radius:2px;background:#F2BE3D}
.sh-btn{display:inline-flex;align-items:center;gap:6px;padding:8px 14px;border-radius:999px;font:inherit;font-size:13px;font-weight:600;background:var(--tile-bg);border:0;color:var(--text);cursor:pointer}
.sh-full{margin-top:12px;columns:2 340px;column-gap:32px}
.sh-full>div>*{break-inside:avoid}
@media (max-width:640px){.sh-day{grid-template-columns:minmax(0,1fr);gap:8px}.sh-time{width:44px}.sh-item .sh-pill{display:none}}
`

const st: Record<string, React.CSSProperties> = {
  h1: { margin: 0, fontFamily: 'var(--font-fraunces), serif', fontWeight: 500, fontSize: 30, lineHeight: 1.15, color: 'var(--text)' },
  sub: { margin: '4px 0 0', fontSize: 14, color: 'var(--text-2)' },
  col: { display: 'flex', flexDirection: 'column', gap: 14, minWidth: 0 },
  headRow: { display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 12 },
  title: { margin: 0, fontFamily: 'inherit', fontSize: 15, fontWeight: 700, color: 'var(--text)' },
  cardTitle: { fontSize: 15, fontWeight: 700, color: 'var(--text)' },
  itemTitle: { fontSize: 13.5, fontWeight: 600, color: 'var(--text)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' },
  small: { fontSize: 12, color: 'var(--text-3)' },
  empty: { margin: 0, fontSize: 13, color: 'var(--text-3)', lineHeight: 1.55 },
}
