'use client'

// Onglet « Pilote automatique » (24/10/2026, refait le 21/12/2026 avec
// LinkedIn). Ce que fait la routine « Community manager » : les 7 prochains
// jours réseau par réseau (posts, stories, LinkedIn, créneaux encore libres),
// les résultats des 30 derniers jours par réseau, le rapport du dimanche et
// les règles du moment. Règle des blocs (docs/claude/conventions.md).

import { useEffect, useState } from 'react'
import Image from 'next/image'
import { CalendarBlank, Heart, ChatCircle, FileText, Lightbulb, FilmStrip, Images, ImageSquare, Sparkle, ClockCountdown } from '@phosphor-icons/react/dist/ssr'
import InlineStyle from '@/components/ui/InlineStyle'
import { postFormat, coverOf, type PostFormat } from '@/lib/social/autopilot'
import { PLATFORM_META, NETWORKS, networkOf, postOnNetwork, type Network } from './constants'
import type { SocialPostRow } from './SocialAdmin'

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

const FORMAT_META: Record<PostFormat, { label: string; Icon: typeof FilmStrip }> = {
  reel: { label: 'Reel', Icon: FilmStrip },
  carrousel: { label: 'Carrousel', Icon: Images },
  photo: { label: 'Photo', Icon: ImageSquare },
  texte: { label: 'Texte', Icon: FileText },
}

// Créneaux tenus par le community manager (heure de Paris, data/social/CONSIGNES.md)
// jour : 0 = dimanche … 6 = samedi
const SLOTS: Array<{ kind: Kind; days: number[]; hour: string; label: string }> = [
  { kind: 'threads', days: [1, 2, 3, 4, 5], hour: '08:30', label: 'Post Threads' },
  { kind: 'linkedin', days: [2, 3, 4], hour: '09:00', label: 'Post LinkedIn' },
  { kind: 'stories', days: [0, 1, 2, 3, 4, 5, 6], hour: '12:00', label: 'Stories' },
  { kind: 'meta', days: [0, 1, 3, 5], hour: '18:00', label: 'Post Facebook et Instagram' },
]

const parisDay = (d: Date) => d.toLocaleDateString('fr-CA', { timeZone: 'Europe/Paris' }) // AAAA-MM-JJ
const parisTime = (iso: string) => new Date(iso).toLocaleTimeString('fr-FR', { timeZone: 'Europe/Paris', hour: '2-digit', minute: '2-digit' })
const firstLine = (b: string) => b.split('\n').find(l => l.trim()) ?? ''

type Kind = 'meta' | 'stories' | 'linkedin' | 'threads'
function kindOf(p: SocialPostRow): Kind {
  if (p.platforms.includes('linkedin')) return 'linkedin'
  if (p.platforms.includes('threads') && !p.platforms.includes('facebook')) return 'threads'
  if (!p.platforms.includes('facebook') && !p.platforms.includes('instagram')) return 'stories'
  return 'meta'
}
const kindNetworks = (k: Kind): Network[] => k === 'linkedin' ? ['linkedin'] : k === 'threads' ? ['threads'] : ['facebook', 'instagram']

/** Rendu sobre d'un Markdown simple (titres, puces, paragraphes), sans HTML injecté. */
function MiniMd({ text }: { text: string }) {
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

export default function SocialAutopilot({ posts, comments, report, learnings, net }: {
  posts: SocialPostRow[]
  comments: SocialCommentRow[]
  report: { date: string; text: string } | null
  learnings: string | null
  net: Network | 'tous'
}) {
  // Dates et heures de Paris : calculées dans le navigateur seulement (sinon écart serveur / client)
  const [now, setNow] = useState<Date | null>(null)
  useEffect(() => { setNow(new Date()) }, [])

  const scheduled = posts.filter(p => p.status === 'scheduled' && p.scheduled_at && postOnNetwork(p.platforms, net))
  const days = now ? Array.from({ length: 7 }, (_, i) => new Date(now.getTime() + i * 86_400_000)) : []
  const slotsShown = SLOTS.filter(sl => net === 'tous' || kindNetworks(sl.kind).includes(net))

  // Résultats des 30 derniers jours, réseau par réseau
  const monthAgo = (now?.getTime() ?? 0) - 30 * 86_400_000
  const results = NETWORKS.filter(n => net === 'tous' || n === net).map(n => {
    const targets = posts.flatMap(p => p.targets).filter(t => t.platform === n && t.status === 'published' && t.published_at && new Date(t.published_at).getTime() > monthAgo)
    const likes = targets.reduce((s, t) => s + (t.like_count ?? 0), 0)
    const coms = targets.reduce((s, t) => s + (t.comment_count ?? 0), 0)
    const c = comments.filter(x => x.platform === n && new Date(x.created_at).getTime() > monthAgo)
    return { n, posts: targets.length, likes, coms, per: targets.length ? Math.round(((likes + coms) / targets.length) * 10) / 10 : 0, answered: c.filter(x => x.reply_status === 'envoye').length, received: c.length }
  })

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <InlineStyle css={CSS} />
      <div className="jm-cols2">
        <section className="jm-block" style={st.col}>
          <div style={st.head}>
            <h2 style={st.title}><CalendarBlank size={17} /> Les 7 prochains jours</h2>
            <span style={st.hint}>heure de Paris</span>
          </div>
          {!now ? <p style={st.empty}>Chargement…</p> : (
            <ol className="ap-days">
              {days.map((d, i) => {
                const key = parisDay(d)
                const dow = new Date(`${key}T12:00:00Z`).getUTCDay()
                const items = scheduled.filter(p => parisDay(new Date(p.scheduled_at!)) === key).sort((a, b) => a.scheduled_at!.localeCompare(b.scheduled_at!))
                const free = slotsShown.filter(sl => sl.days.includes(dow) && !items.some(p => kindOf(p) === sl.kind))
                  // créneau du jour déjà passé : rien à montrer
                  .filter(sl => i > 0 || parisTime(now.toISOString()) < sl.hour)
                return (
                  <li key={key} className="ap-day">
                    <div className="ap-date">
                      <span className="ap-dow">{i === 0 ? 'Aujourd’hui' : i === 1 ? 'Demain' : d.toLocaleDateString('fr-FR', { timeZone: 'Europe/Paris', weekday: 'long' })}</span>
                      <span className="ap-dm">{d.toLocaleDateString('fr-FR', { timeZone: 'Europe/Paris', day: 'numeric', month: 'short' })}</span>
                    </div>
                    <div className="ap-items">
                      {items.length === 0 && free.length === 0 && <span style={st.quiet}>Rien de prévu</span>}
                      {items.map(p => <AgendaItem key={p.id} post={p} />)}
                      {free.length > 0 && (
                        <div className="ap-frees" title="Préparé la veille par le community manager">
                          {free.map(sl => (
                            <span key={sl.kind} className="ap-free"><ClockCountdown size={13} /><strong>{sl.hour.replace(':00', ' h')}</strong> {sl.label}</span>
                          ))}
                        </div>
                      )}
                    </div>
                  </li>
                )
              })}
            </ol>
          )}
        </section>

        <div style={st.col}>
          <section className="jm-block" style={st.col}>
            <h2 style={st.title}><Heart size={17} /> 30 derniers jours</h2>
            <div className="ap-res">
              {results.map(r => {
                const meta = PLATFORM_META[r.n]
                return (
                  <div key={r.n} className="ap-res-row" style={{ ['--net' as string]: meta.color }}>
                    <span className="ap-res-ic"><meta.Icon size={17} weight="fill" /></span>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontSize: 13.5, fontWeight: 700, color: 'var(--text)' }}>{meta.label}</div>
                      <div style={st.small}>{r.posts} publication{r.posts > 1 ? 's' : ''} · {r.answered} / {r.received} commentaire{r.received > 1 ? 's' : ''} répondu{r.answered > 1 ? 's' : ''}</div>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <div style={st.big}>{r.per.toLocaleString('fr-FR')}</div>
                      <div style={st.small}>réactions / post</div>
                    </div>
                  </div>
                )
              })}
            </div>
            <p style={st.note}>Les créneaux en pointillés sont préparés la veille par le community manager. <Sparkle size={13} weight="fill" style={{ color: 'var(--accent-text)', verticalAlign: -2 }} /> Chiffres relevés automatiquement deux fois par jour. Sur LinkedIn, chaque post cite ses sources.</p>
          </section>

          <section className="jm-block" style={st.col}>
            <h2 style={st.title}><Lightbulb size={17} /> Règles du moment</h2>
            {learnings ? <div style={st.scroll}><MiniMd text={learnings} /></div> : <p style={st.empty}>Indisponible pour l’instant.</p>}
          </section>
        </div>
      </div>

      <section className="jm-block" style={st.col}>
        <h2 style={st.title}><FileText size={17} /> Rapport de la semaine{report ? ` du ${new Date(report.date).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', timeZone: 'Europe/Paris' })}` : ''}</h2>
        {report ? <div className="ap-report"><MiniMd text={report.text} /></div> : <p style={st.empty}>Le premier rapport arrive dimanche.</p>}
      </section>
    </div>
  )
}

function AgendaItem({ post }: { post: SocialPostRow }) {
  const cover = coverOf(post.media_urls)
  const kind = kindOf(post)
  const M = FORMAT_META[postFormat(post.media_urls)]
  const nets = [...new Set(post.platforms.map(networkOf).filter((x): x is Network => !!x))]
  return (
    <div className="ap-item">
      <span className="ap-time">{parisTime(post.scheduled_at!)}</span>
      {cover && <span className="ap-thumb"><Image src={cover} alt="" fill sizes="44px" style={{ objectFit: 'cover' }} /></span>}
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontSize: 13.5, fontWeight: 600, color: 'var(--text)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
          {kind === 'stories' ? firstLine(post.body).replace(/^Stories\s*:\s*/, '').split(' / ')[0] : firstLine(post.body)}
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, color: 'var(--text-3)' }}>
          {nets.map(n => { const m = PLATFORM_META[n]; return <m.Icon key={n} size={13} weight="fill" style={{ color: m.color }} /> })}
          <span>{kind === 'stories' ? `Stories · ${post.media_urls.length} écrans` : M.label}</span>
        </div>
      </div>
    </div>
  )
}

const CSS = `
.ap-days{list-style:none;margin:0;padding:0;display:flex;flex-direction:column}
.ap-day{display:grid;grid-template-columns:118px minmax(0,1fr);gap:14px;padding:14px 0;border-top:1px solid var(--line-soft)}
.ap-day:first-child{border-top:0;padding-top:4px}
.ap-date{display:flex;flex-direction:column;gap:2px}
.ap-dow{font-size:13.5px;font-weight:700;color:var(--text);text-transform:capitalize}
.ap-dm{font-size:12px;color:var(--text-3)}
.ap-items{display:flex;flex-direction:column;gap:8px;min-width:0}
.ap-item{display:flex;align-items:center;gap:12px;padding:8px 10px;border-radius:12px;background:var(--tile-bg);min-width:0}
.ap-time{font-size:12.5px;font-weight:700;color:var(--accent-text);font-variant-numeric:tabular-nums;width:40px;flex-shrink:0}
.ap-thumb{position:relative;width:36px;height:45px;border-radius:7px;overflow:hidden;flex-shrink:0}
.ap-frees{display:flex;flex-wrap:wrap;gap:6px}
.ap-free{display:inline-flex;align-items:center;gap:6px;padding:5px 10px;border-radius:999px;border:1px dashed var(--line-soft);font-size:12px;color:var(--text-3)}
.ap-free strong{color:var(--text-2)}
.ap-res{display:flex;flex-direction:column;gap:8px}
.ap-res-row{display:flex;align-items:center;gap:12px;padding:12px 14px;border-radius:12px;background:var(--tile-bg);min-width:0}
.ap-res-ic{width:34px;height:34px;border-radius:10px;display:grid;place-items:center;background:var(--panel-bg);color:var(--net);flex-shrink:0}
.ap-report{columns:2 340px;column-gap:32px}
.ap-report > div{display:block}
.ap-report > div > *{break-inside:avoid;margin-bottom:6px !important;display:block}
@media (max-width:640px){.ap-day{grid-template-columns:minmax(0,1fr);gap:8px}}
`

const st: Record<string, React.CSSProperties> = {
  col: { display: 'flex', flexDirection: 'column', gap: 12, minWidth: 0 },
  head: { display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 12 },
  title: { margin: 0, fontFamily: 'inherit', fontSize: 15, fontWeight: 700, color: 'var(--text)', display: 'flex', alignItems: 'center', gap: 8 },
  hint: { fontSize: 12, color: 'var(--text-3)' },
  quiet: { fontSize: 12.5, color: 'var(--text-3)', padding: '8px 0' },
  small: { fontSize: 12, color: 'var(--text-3)' },
  big: { fontFamily: 'var(--font-fraunces), serif', fontSize: 22, fontWeight: 500, color: 'var(--text)', lineHeight: 1.1 },
  note: { margin: 0, fontSize: 12, color: 'var(--text-3)', lineHeight: 1.5 },
  scroll: { maxHeight: 360, overflowY: 'auto', paddingRight: 4 },
  empty: { margin: 0, fontSize: 13, color: 'var(--text-3)', lineHeight: 1.55 },
}
