'use client'

// Bloc « Ton site » de l'admin (SiteCard) et repli « Vue d'ensemble
// indisponible ». Le cockpit du 16/11/2026 (LivePanel, AudienceCard,
// MembersCard, Shortcuts) a été remplacé le 07/12/2026 par 4 blocs
// (AdminUI.tsx, AdminBlocks.tsx) : chaque chiffre n'apparaît qu'une fois.
import { useEffect, useState } from 'react'
import Link from 'next/link'
import InlineStyle from '@/components/ui/InlineStyle'
import { useRouter } from 'next/navigation'
import { ArrowRight } from '@phosphor-icons/react/dist/ssr'
import type { TodayData } from '@/lib/acquisition/traffic'
import type { AudiencePeriod, AudienceSide } from '@/lib/acquisition/audience'

const AMBER = '#B7791F'
const PINK = '#B83A7C'
const BROWN = '#6E5446'
const RUST = '#A4502A'
const GOLD = '#D6A628'
const nf = (n: number) => n.toLocaleString('fr-FR')
const plural = (n: number, one: string, many = `${one}s`) => `${nf(n)} ${n > 1 ? many : one}`

const CHANNEL_COLOR: Record<string, string> = {
  google: 'var(--accent-text)', direct: 'color-mix(in srgb, var(--accent-text) 55%, #9FB8AE)', facebook: GOLD,
  instagram: PINK, email: BROWN, liens: AMBER, ia: RUST, autres: 'color-mix(in srgb, var(--text-3) 60%, transparent)',
}



// ── Audience ──────────────────────────────────────────────────────────────

const PERIODS: Array<[AudiencePeriod, string, string]> = [['day', 'Aujourd’hui', 'vs hier'], ['week', '7 jours', 'vs 7 j d’avant'], ['month', '30 jours', 'vs 30 j d’avant']]

function Evo({ cur, prev, vs }: { cur: number; prev: number; vs: string }) {
  if (!prev && !cur) return <span style={c.evo}>{vs.replace('vs', 'comme')} : 0</span>
  if (!prev) return <span style={{ ...c.evo, color: 'var(--accent-text)' }}>nouveau {vs}</span>
  const p = Math.round(((cur - prev) / prev) * 100)
  if (p === 0) return <span style={c.evo}>stable {vs}</span>
  const up = p >= 0
  return <span style={{ ...c.evo, color: up ? 'var(--accent-text)' : 'var(--danger-text)' }}>{up ? '+' : '−'}{Math.abs(p)} % {vs}</span>
}


function Step({ label, value, evo, note, arrow, soft }: { label: string; value: string; evo: React.ReactNode; note?: string; arrow?: boolean; soft?: boolean }) {
  return (
    <div className={arrow ? 'ck-step ck-arrow' : 'ck-step'} style={{ ...c.step, ...(soft ? { background: 'var(--bg-2, rgba(0,76,63,0.03))' } : {}) }}>
      <span style={{ fontSize: 12, color: 'var(--text-3)' }}>{label}</span>
      <strong style={c.stepVal}>{value}</strong>
      {evo}
      {note && <span style={{ fontSize: 11.5, color: 'var(--text-3)', marginTop: 2 }}>{note}</span>}
    </div>
  )
}

const dayShort = (d: string) => new Date(`${d}T12:00:00Z`).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', timeZone: 'UTC' })


const COCKPIT_CSS = `
@media (max-width: 900px) {
  .ck-two { grid-template-columns: 1fr !important; }
}
@media (max-width: 640px) {
  .ck-funnel { grid-template-columns: 1fr 1fr !important; }
  .ck-funnel .ck-step:nth-child(3) { border-left: none !important; }
  .ck-funnel .ck-step:nth-child(n+3) { border-top: 1px solid var(--border); }
  .ck-funnel .ck-arrow:nth-child(3)::before { display: none; }
}
.ck-arrow::before { content: ""; position: absolute; left: -7px; top: 50%; width: 12px; height: 12px; background: var(--surface); border-top: 1px solid var(--border); border-right: 1px solid var(--border); transform: translateY(-50%) rotate(45deg); }
`

// ─── « Ton site » (07/12/2026, admin remis en ordre, maquette validée par
// Jason : « pour le moment ça me va ») : « en ce moment » en une ligne, un
// seul choix de période, le parcours visiteurs → inscrits → payants, Google à
// part, puis les canaux et les pages qui font INSCRIRE, et une phrase à retenir.
export function SiteCard({ today: t, audience, gscError }: { today: TodayData | null; audience: Record<AudiencePeriod, AudienceSide>; gscError: string | null }) {
  const router = useRouter()
  const [period, setPeriod] = useState<AudiencePeriod>('week')
  const [refreshing, setRefreshing] = useState(false)
  useEffect(() => { setRefreshing(false) }, [t])
  const d = audience[period]
  const vs = PERIODS.find(p => p[0] === period)![2]
  const rate = (a: number, b: number) => (b ? `${(Math.round((a / b) * 1000) / 10).toString().replace('.', ',')} %` : '–')
  const gDates = d.google ? `${dayShort(d.google.from)}${d.google.from !== d.google.to ? ` au ${dayShort(d.google.to)}` : ''}` : ''
  const maxSrc = Math.max(1, ...d.signupSources.map(x => x.count))
  const maxPage = Math.max(1, ...d.signupPages.map(x => x.count))
  const topSrc = d.signupSources[0]
  const topPage = d.signupPages[0]
  const insight = [
    topSrc && d.signups > 0 ? `${topSrc.label} amène ${plural(topSrc.count, 'inscrit')} sur ${nf(d.signups)}.` : null,
    topPage ? `La page « ${topPage.label} » en a fait inscrire ${nf(topPage.count)}.` : null,
  ].filter(Boolean).join(' ')
  const livePage = t?.livePages[0]?.name

  return (
    <section className="fade-up jm-block" aria-label="Ton site">
      <InlineStyle css={COCKPIT_CSS} />
      <header style={c.blockHead}>
        <h2 style={c.blockTitle}>Ton site <small style={c.blockSmall}>d&apos;où viennent les gens</small></h2>
        <div style={c.seg} role="tablist" aria-label="Période">
          {PERIODS.map(([k, l]) => (
            <button key={k} type="button" role="tab" aria-selected={period === k} onClick={() => setPeriod(k)} style={period === k ? c.segOn : c.segBtn}>{l}</button>
          ))}
        </div>
      </header>

      {t && (
        <div style={c.liveLine}>
          <span style={{ ...c.dot, background: t.liveNow ? '#22A06B' : 'var(--text-3)', animation: t.liveNow ? 'pulse 2s ease-in-out infinite' : undefined }} />
          <span style={{ minWidth: 0, flex: 1 }}>
            <strong>{plural(t.liveNow, 'personne')}</strong> sur jasonmarinho.com en ce moment{t.liveNow > 0 && livePage ? <>, surtout sur « {livePage} »</> : ''}
            <span style={c.muted}> · {nf(t.visitorsToday)} visiteurs et {nf(t.signupsToday)} inscription{t.signupsToday > 1 ? 's' : ''} aujourd&apos;hui</span>
          </span>
          <button type="button" onClick={() => { setRefreshing(true); router.refresh() }} disabled={refreshing} style={c.refresh}>
            {refreshing ? 'Actualisation…' : 'Actualiser'}
          </button>
        </div>
      )}

      <div className="ck-funnel" style={c.funnel}>
        <Step label="Visiteurs" value={nf(d.visitors)} evo={<Evo cur={d.visitors} prev={d.prevVisitors} vs={vs} />} />
        <Step label="Inscriptions" value={nf(d.signups)} evo={<Evo cur={d.signups} prev={d.prevSignups} vs={vs} />} note={`${rate(d.signups, d.visitors)} des visiteurs`} arrow />
        <Step label="Devenus payants" value={nf(d.clients)} evo={<Evo cur={d.clients} prev={d.prevClients} vs={vs} />} note={`${rate(d.clients, d.signups)} des inscrits`} arrow />
        <Step label="Clics depuis Google" value={d.google ? nf(d.google.clicks) : '–'} evo={d.google ? <Evo cur={d.google.clicks} prev={d.google.prevClicks} vs={vs} /> : null}
          note={d.google ? `${nf(d.google.impressions)} affichages, ${gDates}` : (gscError ? 'Search Console indisponible' : 'pas encore de chiffres')} soft />
      </div>

      <div className="ck-two" style={{ ...c.two, marginTop: 18 }}>
        <div>
          <div style={{ ...c.label, marginBottom: 8 }}>Les canaux qui amènent des inscrits</div>
          {d.signupSources.length === 0 ? <span style={c.muted}>Pas d&apos;inscription sur cette période.</span> : d.signupSources.map(x => (
            <div key={x.key} style={c.srcRow}>
              <span style={{ fontSize: 13.5, color: 'var(--text)' }}>{x.label}</span>
              <span style={c.bar}><i style={{ ...c.barFill, width: `${(x.count / maxSrc) * 100}%`, background: CHANNEL_COLOR[x.key] ?? 'var(--text-3)' }} /></span>
              <strong style={c.num}>{nf(x.count)}</strong>
            </div>
          ))}
        </div>
        <div>
          <div style={{ ...c.label, marginBottom: 8 }}>Les pages qui font inscrire</div>
          {d.signupPages.length === 0 ? <span style={c.muted}>Première page inconnue pour les inscrits de cette période.</span> : d.signupPages.map(x => (
            <a key={x.path} href={`https://jasonmarinho.com${x.path}`} target="_blank" rel="noopener noreferrer" style={{ ...c.srcRow, gridTemplateColumns: 'minmax(0, 1.3fr) minmax(0, 1fr) 44px', textDecoration: 'none' }}>
              <span style={{ fontSize: 13.5, color: 'var(--text)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{x.label}</span>
              <span style={c.bar}><i style={{ ...c.barFill, width: `${(x.count / maxPage) * 100}%`, background: 'var(--accent-text)' }} /></span>
              <strong style={c.num}>{nf(x.count)}</strong>
            </a>
          ))}
        </div>
      </div>

      {insight && <p style={c.insight}><strong style={{ color: '#7A5A00' }}>À retenir :</strong> {insight}</p>}
      <Link href="/dashboard/admin/provenance" style={{ ...c.more, marginTop: 14 }}>Détail par canal, tes liens suivis et chaque inscription <ArrowRight size={13} weight="bold" /></Link>
    </section>
  )
}

const c: Record<string, React.CSSProperties> = {
  blockHead: { display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap', marginBottom: 14 },
  blockTitle: { margin: 0, fontFamily: 'var(--font-fraunces), serif', fontWeight: 400, fontSize: 21, color: 'var(--text)' },
  blockSmall: { fontFamily: 'var(--font-outfit), sans-serif', fontSize: 12.5, color: 'var(--text-3)', marginLeft: 8 },
  liveLine: { display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap', padding: '9px 12px', borderRadius: 11, background: 'var(--accent-bg)', fontSize: 13.5, color: 'var(--text)', marginBottom: 14 },
  refresh: { border: '1px solid var(--border)', background: 'var(--surface)', color: 'var(--text-2)', borderRadius: 8, padding: '4px 10px', fontSize: 12, fontWeight: 600, fontFamily: 'inherit', cursor: 'pointer' },
  insight: { margin: '16px 0 0', padding: '10px 12px', borderRadius: 11, background: 'color-mix(in srgb, #FFD56B 14%, var(--surface))', border: '1px solid color-mix(in srgb, #D6A628 35%, transparent)', fontSize: 13.5, color: 'var(--text)' },
  card: { background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 16, padding: '18px 20px', display: 'flex', flexDirection: 'column', gap: 14 },
  head: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' },
  label: { display: 'inline-flex', alignItems: 'center', gap: 7, fontSize: 12, fontWeight: 700, letterSpacing: '0.6px', textTransform: 'uppercase', color: 'var(--text-2)' },
  headLink: { display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 13, fontWeight: 600, color: 'var(--accent-text)', textDecoration: 'none' },
  muted: { fontSize: 13, color: 'var(--text-3)', lineHeight: 1.55 },
  liveHead: { display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap', padding: '14px 20px', borderBottom: '1px solid var(--border)' },
  dot: { width: 9, height: 9, borderRadius: 99, flexShrink: 0 },
  cols3: { display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))' },
  col: { display: 'flex', flexDirection: 'column', gap: 8, padding: '14px 20px', borderLeft: '1px solid var(--border)', minWidth: 0 },
  colTitle: { fontSize: 11.5, fontWeight: 700, letterSpacing: '0.6px', textTransform: 'uppercase', color: 'var(--text-3)' },
  bigInline: { fontFamily: 'var(--font-fraunces), serif', fontWeight: 400, fontSize: 24, color: 'var(--text)' },
  seg: { display: 'inline-flex', padding: 3, borderRadius: 10, background: 'var(--bg-2, rgba(0,76,63,0.05))', border: '1px solid var(--border)' },
  segBtn: { border: '1px solid transparent', background: 'transparent', padding: '6px 12px', borderRadius: 8, fontSize: 13, fontWeight: 600, color: 'var(--text-2)', cursor: 'pointer', fontFamily: 'inherit' },
  segOn: { border: '1px solid var(--accent-text)', background: 'var(--accent-text)', padding: '6px 12px', borderRadius: 8, fontSize: 13, fontWeight: 600, color: 'var(--bg)', cursor: 'pointer', fontFamily: 'inherit' },
  funnel: { display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', border: '1px solid var(--border)', borderRadius: 14, overflow: 'hidden' },
  step: { position: 'relative', display: 'flex', flexDirection: 'column', gap: 2, padding: '14px 16px', borderLeft: '1px solid var(--border)', minWidth: 0 },
  stepVal: { fontFamily: 'var(--font-fraunces), serif', fontWeight: 400, fontSize: 30, lineHeight: 1.1, color: 'var(--text)' },
  evo: { fontSize: 12, fontWeight: 600, color: 'var(--text-3)' },
  legend: { display: 'flex', flexWrap: 'wrap', gap: 14, fontSize: 12, color: 'var(--text-2)' },
  two: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 24 },
  srcRow: { display: 'grid', gridTemplateColumns: 'minmax(90px, 120px) 1fr 44px', alignItems: 'center', gap: 10, padding: '5px 0' },
  bar: { display: 'block', height: 8, borderRadius: 6, background: 'var(--bg-2, rgba(0,76,63,0.06))', overflow: 'hidden' },
  barFill: { display: 'block', height: '100%', borderRadius: 6 },
  num: { textAlign: 'right', fontSize: 13.5, fontVariantNumeric: 'tabular-nums', color: 'var(--text)' },
  pageRow: { display: 'grid', gridTemplateColumns: '18px minmax(0, 1fr) 44px', gap: 8, alignItems: 'center', padding: '7px 0', borderTop: '1px solid var(--border)', textDecoration: 'none' },
  more: { display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 13, fontWeight: 600, color: 'var(--accent-text)', textDecoration: 'none' },
  chips: { display: 'flex', flexWrap: 'wrap', gap: 8 },
  chip: { display: 'inline-flex', alignItems: 'center', gap: 6, padding: '7px 13px', borderRadius: 99, border: '1px solid var(--border)', background: 'transparent', fontSize: 13, fontWeight: 600, color: 'var(--text-2)', cursor: 'pointer', fontFamily: 'inherit' },
  members: { display: 'grid', gridTemplateColumns: 'minmax(220px, 1fr) 1.6fr', gap: 24, alignItems: 'center' },
  bigNum: { fontFamily: 'var(--font-fraunces), serif', fontWeight: 400, fontSize: 44, lineHeight: 1, color: 'var(--text)' },
  stack: { display: 'flex', height: 10, borderRadius: 6, overflow: 'hidden', background: 'var(--bg-2, rgba(0,76,63,0.06))', marginTop: 6 },
  recent: { display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 8 },
  recentItem: { display: 'flex', alignItems: 'center', gap: 10, padding: '9px 10px', borderRadius: 12, border: '1px solid var(--border)', textDecoration: 'none', minWidth: 0 },
  avatar: { width: 32, height: 32, borderRadius: 99, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 13, fontWeight: 700, flexShrink: 0 },
  shortGrid: { display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: 12 },
  shortGroup: { display: 'flex', flexDirection: 'column', gap: 6, background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 16, padding: '14px 14px 10px' },
  shortRow: { display: 'flex', alignItems: 'center', gap: 10, padding: '7px 6px', borderRadius: 10, textDecoration: 'none', minWidth: 0 },
  shortIcon: { width: 32, height: 32, borderRadius: 9, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
}

// ── Base injoignable ──────────────────────────────────────────────────────

/** Vue d'ensemble sans aucune lecture réussie : nouvel essai tout seul, de
 *  plus en plus espacé (15 s, 30 s, 1 min, puis toutes les 2 min). Avant le
 *  18/11/2026 : toutes les 15 s sans fin, sur une base déjà saturée. */
const retryDelay = (tries: number) => Math.min(15 * 2 ** tries, 120)
export function OverviewUnavailable() {
  const router = useRouter()
  const [tries, setTries] = useState(0)
  const [left, setLeft] = useState(retryDelay(0))
  const delay = retryDelay(tries)
  useEffect(() => {
    const id = setInterval(() => {
      setLeft(l => {
        if (l <= 1) { router.refresh(); setTries(n => n + 1); return retryDelay(tries + 1) }
        return l - 1
      })
    }, 1000)
    return () => clearInterval(id)
  }, [router, tries])
  const retry = () => { router.refresh(); setTries(n => n + 1); setLeft(retryDelay(tries + 1)) }
  const R = 22, C = 2 * Math.PI * R

  return (
    <section role="status" aria-live="polite" style={c.down}>
      <div style={c.downIcon}>
        <svg width="56" height="56" viewBox="0 0 56 56" aria-hidden="true" style={{ position: 'absolute', inset: 0 }}>
          <circle cx="28" cy="28" r={R} fill="none" stroke="rgba(255,213,107,0.25)" strokeWidth="3" />
          <circle cx="28" cy="28" r={R} fill="none" stroke="#FFD56B" strokeWidth="3" strokeLinecap="round"
            strokeDasharray={C} strokeDashoffset={C * (left / delay)} transform="rotate(-90 28 28)" style={{ transition: 'stroke-dashoffset 1s linear' }} />
        </svg>
        <span style={{ position: 'relative', fontFamily: 'var(--font-fraunces), serif', fontSize: 20, color: '#fff' }}>{left}</span>
      </div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <span style={c.downTag}>Base de données ralentie</span>
        <h2 style={c.downTitle}>Tes chiffres arrivent dans un instant</h2>
        <p style={c.downText}>
          La base gratuite de Supabase met parfois quelques secondes à répondre. La page réessaie toute seule
          {tries > 0 ? ` (essai ${tries + 1})` : ''} : rien n&apos;est perdu, tes données sont intactes.
        </p>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginTop: 14 }}>
          <button type="button" onClick={retry} style={c.downBtn}>Réessayer maintenant</button>
          <Link href="/dashboard/admin/qg" style={c.downLink}>Ouvrir le QG demandes <ArrowRight size={13} weight="bold" /></Link>
        </div>
      </div>
    </section>
  )
}

Object.assign(c, {
  down: { display: 'flex', gap: 20, alignItems: 'flex-start', flexWrap: 'wrap', padding: '26px 28px', borderRadius: 20, background: 'linear-gradient(135deg, #003329, #004C3F)', color: '#fff', maxWidth: 760, boxShadow: '0 18px 40px -24px rgba(0,51,41,0.6)' },
  downIcon: { position: 'relative', width: 56, height: 56, flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: 99, background: 'rgba(255,255,255,0.08)' },
  downTag: { display: 'inline-block', fontSize: 11.5, fontWeight: 700, letterSpacing: '0.8px', textTransform: 'uppercase', color: '#FFD56B' },
  downTitle: { fontFamily: 'var(--font-fraunces), serif', fontWeight: 400, fontSize: 24, lineHeight: 1.2, margin: '6px 0 8px', color: '#fff' },
  downText: { fontSize: 14, lineHeight: 1.6, color: 'rgba(255,255,255,0.78)', margin: 0 },
  downBtn: { height: 42, padding: '0 18px', borderRadius: 11, border: 'none', background: '#FFD56B', color: '#003329', fontSize: 14, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit' },
  downLink: { display: 'inline-flex', alignItems: 'center', gap: 6, height: 42, padding: '0 16px', borderRadius: 11, border: '1px solid rgba(255,255,255,0.25)', color: '#fff', fontSize: 14, fontWeight: 600, textDecoration: 'none' },
} satisfies Record<string, React.CSSProperties>)
