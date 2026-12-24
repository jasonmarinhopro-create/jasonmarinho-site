'use client'

// Onglet « Statistiques » (refait le 21/12/2026 avec LinkedIn) : chiffres des
// publications (posts, pas les stories) sur Facebook, Instagram et LinkedIn,
// filtrés par le réseau choisi en haut de la page. J'aime et commentaires
// relevés automatiquement (cron social-ops ?do=stats) ou à la demande.

import { useMemo, useState } from 'react'
import Image from 'next/image'
import { ArrowClockwise, Heart, ChatCircle, TrendUp, ChartBar, Trophy } from '@phosphor-icons/react/dist/ssr'
import InlineStyle from '@/components/ui/InlineStyle'
import { PLATFORM_META, NETWORKS, type Network } from './constants'
import type { SocialPostRow, SocialPostTargetRow } from './SocialAdmin'

const WEEK_COUNT = 10

function mondayOf(d: Date): Date {
  const x = new Date(d)
  const day = (x.getDay() + 6) % 7
  x.setDate(x.getDate() - day)
  x.setHours(0, 0, 0, 0)
  return x
}

const eng = (t: SocialPostTargetRow) => (t.like_count ?? 0) + (t.comment_count ?? 0)
const thumbOf = (p: SocialPostRow) => p.media_urls.find(u => !/\.mp4(\?|$)/i.test(u)) ?? null
const firstLine = (b: string) => b.split('\n').find(l => l.trim()) ?? ''

export default function SocialStats({ posts, onRefreshAll, refreshing, net }: {
  posts: SocialPostRow[]
  onRefreshAll: () => void
  refreshing: boolean
  net: Network[]
}) {
  const nets = NETWORKS.filter(n => net.includes(n))
  const [hover, setHover] = useState<number | null>(null)

  const s = useMemo(() => {
    const feed = posts.flatMap(p => p.targets.map(t => ({ t, p }))).filter(x => (nets as string[]).includes(x.t.platform))
    const pub = feed.filter(x => x.t.status === 'published' && !(x.t.published_at && new Date(x.t.published_at).getTime() > Date.now()))
    const fail = feed.filter(x => x.t.status === 'failed')
    const likes = pub.reduce((n, x) => n + (x.t.like_count ?? 0), 0)
    const comments = pub.reduce((n, x) => n + (x.t.comment_count ?? 0), 0)
    const byNet = nets.map(n => {
      const list = pub.filter(x => x.t.platform === n)
      const l = list.reduce((k, x) => k + (x.t.like_count ?? 0), 0)
      const c = list.reduce((k, x) => k + (x.t.comment_count ?? 0), 0)
      const failed = fail.filter(x => x.t.platform === n).length
      const best = [...list].sort((a, b) => eng(b.t) - eng(a.t))[0]
      const vues = list.reduce((k, x) => k + (x.t.view_count ?? 0), 0)
      return { n, vues: list.some(x => typeof x.t.view_count === 'number') ? vues : null, posts: list.length, likes: l, comments: c, per: list.length ? Math.round(((l + c) / list.length) * 10) / 10 : 0, failed, best: best && eng(best.t) > 0 ? best : null }
    })
    const monday = mondayOf(new Date())
    const weeks = Array.from({ length: WEEK_COUNT }, (_, i) => {
      const start = new Date(monday)
      start.setDate(start.getDate() - (WEEK_COUNT - 1 - i) * 7)
      return { start, label: start.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' }), counts: Object.fromEntries(nets.map(n => [n, 0])) as Record<Network, number> }
    })
    for (const x of pub) {
      if (!x.t.published_at) continue
      const w = weeks.find(w => w.start.getTime() === mondayOf(new Date(x.t.published_at!)).getTime())
      if (w) w.counts[x.t.platform as Network]++
    }
    const top = posts
      .map(p => ({ p, ts: p.targets.filter(t => t.status === 'published' && (nets as string[]).includes(t.platform)) }))
      .map(x => ({ ...x, e: x.ts.reduce((n, t) => n + eng(t), 0) }))
      .filter(x => x.e > 0)
      .sort((a, b) => b.e - a.e)
      .slice(0, 6)
    return { pub: pub.length, failed: fail.length, likes, comments, per: pub.length ? Math.round(((likes + comments) / pub.length) * 10) / 10 : 0, byNet, weeks, top }
  }, [posts, net]) // eslint-disable-line react-hooks/exhaustive-deps

  const max = Math.max(1, ...s.weeks.map(w => nets.reduce((n, k) => n + w.counts[k], 0)))
  const shown = s.weeks[hover ?? s.weeks.length - 1]

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <InlineStyle css={CSS} />
      <section className="jm-block" style={st.col}>
        <div style={st.head}>
          <h2 style={st.title}><ChartBar size={17} /> Statistiques</h2>
          <button type="button" onClick={onRefreshAll} disabled={refreshing} className="ss-btn">
            <ArrowClockwise size={13} /> {refreshing ? 'Actualisation…' : 'Actualiser maintenant'}
          </button>
        </div>
        <div className="jm-strip">
          <div><span style={st.kNum}>{s.pub}</span><span style={st.kLbl}>Publications en ligne{s.failed ? ` · ${s.failed} échec${s.failed > 1 ? 's' : ''}` : ''}</span></div>
          <div><span style={st.kNum}>{s.likes.toLocaleString('fr-FR')}</span><span style={st.kLbl}>J’aime</span></div>
          <div><span style={st.kNum}>{s.comments.toLocaleString('fr-FR')}</span><span style={st.kLbl}>Commentaires</span></div>
          <div><span style={st.kNum}>{s.per.toLocaleString('fr-FR')}</span><span style={st.kLbl}>Réactions par publication</span></div>
        </div>
      </section>

      <div className="ss-nets" style={{ gridTemplateColumns: `repeat(${s.byNet.length}, minmax(0, 1fr))` }}>
        {s.byNet.map(b => {
          const meta = PLATFORM_META[b.n]
          return (
            <section key={b.n} className="jm-block ss-net" style={{ ['--net' as string]: meta.color }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <span className="ss-ic"><meta.Icon size={18} weight="fill" /></span>
                <h3 style={{ ...st.title, fontSize: 15 }}>{meta.label}</h3>
              </div>
              <div className="ss-figs">
                <div><b>{b.posts}</b><span>posts</span></div>
                <div><b>{b.likes}</b><span>j’aime</span></div>
                <div><b>{b.comments}</b><span>comm.</span></div>
                {b.vues !== null
                  ? <div><b>{b.vues.toLocaleString('fr-FR')}</b><span>vues</span></div>
                  : <div><b>{b.per.toLocaleString('fr-FR')}</b><span>réactions par post</span></div>}
              </div>
              {b.best ? (
                <div className="ss-best">
                  <Trophy size={14} weight="fill" style={{ color: 'var(--ton-ambre)', flexShrink: 0 }} />
                  <span style={{ flex: 1, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{firstLine(b.best.p.body)}</span>
                  <span style={{ fontWeight: 700, color: 'var(--text)' }}>{eng(b.best.t)}</span>
                </div>
              ) : <p style={st.empty}>{b.posts ? 'Pas encore de réaction.' : 'Pas encore de publication.'}</p>}
              {b.failed > 0 && <span style={{ fontSize: 12, color: 'var(--danger-text)' }}>{b.failed} publication{b.failed > 1 ? 's' : ''} en échec</span>}
            </section>
          )
        })}
      </div>

      <div className="jm-cols2">
        <section className="jm-block" style={st.col}>
          <h2 style={st.title}><TrendUp size={17} /> Publications par semaine</h2>
          <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap' }}>
            {nets.map(n => (
              <span key={n} style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 12, color: 'var(--text-2)' }}>
                <span style={{ width: 10, height: 10, borderRadius: 3, background: PLATFORM_META[n].color }} /> {PLATFORM_META[n].label}
              </span>
            ))}
          </div>
          <div className="ss-chart" role="img" aria-label="Publications par semaine et par réseau">
            {s.weeks.map((w, i) => {
              const total = nets.reduce((n, k) => n + w.counts[k], 0)
              return (
                <div key={w.start.getTime()} className={`ss-col${hover === i ? ' on' : ''}`} onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)}>
                  <div className="ss-stack" style={{ height: `${(total / max) * 100}%` }}>
                    {nets.map(n => w.counts[n] ? <span key={n} style={{ flex: w.counts[n], background: PLATFORM_META[n].color }} /> : null)}
                  </div>
                  <span className="ss-lbl">{w.label}</span>
                </div>
              )
            })}
          </div>
          <p style={{ margin: 0, fontSize: 12.5, color: 'var(--text-2)' }}>
            Semaine du <strong>{shown.label}</strong> : {nets.map(n => `${shown.counts[n]} ${PLATFORM_META[n].label}`).join(' · ')}
          </p>
        </section>

        <section className="jm-block" style={st.col}>
          <h2 style={st.title}><Trophy size={17} /> Meilleures publications</h2>
          {s.top.length === 0 ? <p style={st.empty}>Les meilleures publications apparaîtront dès les premières réactions.</p> : (
            <div style={{ display: 'flex', flexDirection: 'column' }}>
              {s.top.map(({ p, ts, e }, i) => {
                const th = thumbOf(p)
                return (
                  <div key={p.id} className="ss-top">
                    <span className="ss-rank">{i + 1}</span>
                    {th ? <span className="ss-th"><Image src={th} alt="" fill sizes="40px" style={{ objectFit: 'cover' }} /></span> : null}
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontSize: 13, fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', color: 'var(--text)' }}>{firstLine(p.body) || 'Image seule'}</div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12, color: 'var(--text-3)' }}>
                        {ts.map(t => { const m = PLATFORM_META[t.platform]; return m ? <span key={t.id} style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }}><m.Icon size={12} weight="fill" style={{ color: m.color }} />{eng(t)}</span> : null })}
                      </div>
                    </div>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 12.5, color: 'var(--text-2)' }}>
                      <Heart size={12} weight="fill" /> {ts.reduce((n, t) => n + (t.like_count ?? 0), 0)} <ChatCircle size={12} weight="fill" style={{ marginLeft: 4 }} /> {ts.reduce((n, t) => n + (t.comment_count ?? 0), 0)}
                    </span>
                    <span className="ss-score">{e}</span>
                  </div>
                )
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  )
}

const CSS = `
.ss-btn{display:inline-flex;align-items:center;gap:6px;padding:7px 13px;border-radius:999px;font:inherit;font-size:12.5px;font-weight:600;background:transparent;border:1px solid var(--line-soft);color:var(--text-2);cursor:pointer}
.ss-btn:hover{border-color:var(--accent-text);color:var(--accent-text)}
.ss-nets{display:grid;gap:10px}
@media (max-width:980px){.ss-nets{grid-template-columns:minmax(0,1fr) !important}}
.ss-net{display:flex;flex-direction:column;gap:14px;position:relative;overflow:hidden}
.ss-net::before{content:"";position:absolute;left:0;top:0;right:0;height:4px;background:var(--net)}
.ss-ic{width:36px;height:36px;border-radius:11px;display:grid;place-items:center;background:var(--tile-bg);color:var(--net)}
.ss-figs{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:1px;background:var(--line-soft);border-radius:12px;overflow:hidden}
.ss-figs > div{background:var(--tile-bg);padding:10px 12px;display:flex;flex-direction:column}
.ss-figs b{font-family:var(--font-fraunces),serif;font-weight:500;font-size:20px;color:var(--text);line-height:1.2}
.ss-figs span{font-size:11.5px;color:var(--text-3)}
.ss-best{display:flex;align-items:center;gap:8px;font-size:12.5px;color:var(--text-2);padding:8px 10px;border-radius:10px;background:var(--tile-bg);min-width:0}
.ss-chart{display:flex;align-items:flex-end;gap:8px;height:170px;padding-top:6px}
.ss-col{flex:1;min-width:0;height:100%;display:flex;flex-direction:column;justify-content:flex-end;align-items:center;gap:6px;cursor:default}
.ss-stack{width:100%;max-width:34px;display:flex;flex-direction:column-reverse;border-radius:7px 7px 3px 3px;overflow:hidden;min-height:2px;background:var(--line-soft);transition:opacity .15s}
.ss-chart:hover .ss-col:not(.on) .ss-stack{opacity:.4}
.ss-lbl{font-size:10.5px;color:var(--text-3);white-space:nowrap}
.ss-top{display:flex;align-items:center;gap:10px;padding:10px 0;border-top:1px solid var(--line-soft);min-width:0}
.ss-top:first-child{border-top:0;padding-top:0}
.ss-rank{width:22px;font-family:var(--font-fraunces),serif;font-size:16px;color:var(--text-3);text-align:center;flex-shrink:0}
.ss-th{position:relative;width:36px;height:45px;border-radius:7px;overflow:hidden;flex-shrink:0}
.ss-score{min-width:34px;text-align:center;font-weight:700;font-size:13px;color:var(--accent-text);background:var(--accent-bg);border-radius:999px;padding:3px 8px;flex-shrink:0}
@media (max-width:640px){.ss-lbl{display:none}}
`

const st: Record<string, React.CSSProperties> = {
  col: { display: 'flex', flexDirection: 'column', gap: 14, minWidth: 0 },
  head: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' },
  title: { margin: 0, fontFamily: 'inherit', fontSize: 15, fontWeight: 700, color: 'var(--text)', display: 'flex', alignItems: 'center', gap: 8 },
  kNum: { fontFamily: 'var(--font-fraunces), serif', fontWeight: 500, fontSize: 24, lineHeight: 1.2, color: 'var(--text)' },
  kLbl: { fontSize: 12.5, color: 'var(--text-3)' },
  empty: { margin: 0, fontSize: 13, color: 'var(--text-3)', lineHeight: 1.55 },
}
