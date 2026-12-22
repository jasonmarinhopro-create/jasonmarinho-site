import Link from 'next/link'
import { ArrowRight, Check, WarningCircle } from '@phosphor-icons/react/dist/ssr'
import InlineStyle from '@/components/ui/InlineStyle'
import { CountUp, LivePages, TrafficColumns, SocialDays } from './HubClient'
import { trendText, initials, socialWeek, unknownOrigin, topPartners, healthTiles, pendingItems, pct } from '@/lib/admin/overview-hub'
import type { MemberSpace, SpaceSummary } from '@/lib/admin/members-cockpit'
import type { TodayData } from '@/lib/acquisition/traffic'
import type { AudienceSide } from '@/lib/acquisition/audience'
import type { HealthCheck, HealthLevel } from '@/lib/admin/health'
import type { OverviewExtras } from '@/lib/admin/overview-extras'
import type { ResumeMails } from '@/lib/mail/resume-pure'
import type { Activation } from '@/lib/admin/activation-rules'

// Vue d'ensemble de l'admin (22/12/2026, maquette 4 validée par Jason : « là
// on est plutôt bien, c'est exactement ça que j'attendais »). Une grille de
// cartes de tailles variées, une par rubrique de l'admin : l'essentiel en un
// coup d'œil, un clic pour creuser. Grande carte d'accueil vert sapin (qui
// est sur le site en ce moment, 3 chiffres, ce qui attend), puis Ventes, QG,
// Hôtes, État de santé, Trafic, Pros, Prospection, Réseaux sociaux,
// Partenaires. Animations en CSS (apparition en cascade, barres qui
// montent), coupées si l'appareil demande moins d'animations.
// Remplace AdminUI, AdminBlocks et SiteCard (07/12/2026).

export interface AdminStats {
  totalUsers: number; standardMembers: number; newThisMonth: number
  pendingDriing: number; pendingReports: number; suggestions: number
  revenue: {
    annual: number; monthly: number
    paidPhotographers: number; paidCleaners: number; paidDepannage: number; subscriptions: number
  }
  photographersCount: number
  cleanersCount: number
  depannageCount: number
}

const nf = (n: number) => n.toLocaleString('fr-FR')
const pl = (n: number, one: string, many = `${one}s`) => `${nf(n)} ${n > 1 ? many : one}`
const euro = (n: number) => n.toLocaleString('fr-FR', { style: 'currency', currency: 'EUR', maximumFractionDigits: n >= 100 ? 0 : 2 })
const v = (i: number) => ({ ['--i' as string]: i }) as React.CSSProperties

function Head({ label }: { label: string }) {
  return <div className="ov-lab">{label}<span className="ov-go" aria-hidden="true"><ArrowRight size={13} weight="bold" /></span></div>
}

// ── Carte d'accueil ───────────────────────────────────────────────────────
export function HubHero({ firstName, todayLabel, stats, liveSlot, visitorsSlot }: {
  firstName: string; todayLabel: string; stats: AdminStats; liveSlot: React.ReactNode; visitorsSlot: React.ReactNode
}) {
  const rv = stats.revenue
  const pros = rv.paidPhotographers + rv.paidCleaners + rv.paidDepannage
  const todo = pendingItems({ driing: stats.pendingDriing, reports: stats.pendingReports, suggestions: stats.suggestions, demandes: 0 })
  return (
    <section className="ov-c ov-hero" style={v(0)} aria-label="Accueil">
      <div className="ov-hero-top">
        <div className="ov-date">{todayLabel}</div>
        <h1 className="ov-h1">Bonjour{firstName ? <> <em>{firstName}</em></> : null}</h1>
        {liveSlot}
      </div>
      <div className="ov-hero-bottom">
        <div className="ov-hstats">
          <Link prefetch={false} href="/dashboard/admin/membres"><small>Inscrits ce mois</small><b><CountUp value={stats.newThisMonth} /></b><i>{pl(stats.totalUsers, 'compte')} en tout</i></Link>
          <Link prefetch={false} href="/dashboard/admin/ventes"><small>Abonnés payants</small><b><CountUp value={rv.subscriptions} /></b><i>{pl(stats.standardMembers, 'hôte')}, {pl(pros, 'pro')}</i></Link>
          {visitorsSlot}
        </div>
        {todo.length === 0 ? (
          <div className="ov-okline"><span className="ov-okdot"><Check size={11} weight="bold" /></span>Rien en attente</div>
        ) : (
          <Link prefetch={false} href="/dashboard/admin/qg" className="ov-okline ov-todo">
            <WarningCircle size={17} weight="fill" />{todo.map(t => t.text).join(' · ')}<ArrowRight size={13} weight="bold" />
          </Link>
        )}
      </div>
    </section>
  )
}

export function HeroLive({ today }: { today: TodayData | null }) {
  if (!today) return <div className="ov-live"><span className="ov-pulse off" />Trafic en direct indisponible</div>
  const pages = today.livePages.map(p => p.name).slice(0, 5)
  return (
    <div className="ov-live">
      <span className={today.liveNow > 0 ? 'ov-pulse' : 'ov-pulse off'} />
      <span>
        <b>{pl(today.liveNow, 'personne')}</b> sur le site{today.liveNow > 0 && pages.length ? <>, en ce moment sur <LivePages pages={pages} /></> : ' en ce moment'}
        <span className="ov-live-sub"> · {pl(today.visitorsToday, 'visiteur')} aujourd’hui</span>
      </span>
    </div>
  )
}

export function HeroVisitors({ week }: { week: AudienceSide | null }) {
  return (
    <Link prefetch={false} href="/dashboard/admin/provenance">
      <small>Visiteurs, 7 jours</small>
      <b>{week ? <CountUp value={week.visitors} /> : '–'}</b>
      <i>{week ? trendText(week.visitors, week.prevVisitors) : 'indisponible'}</i>
    </Link>
  )
}

// ── Mails (22/12/2026, Jason : « quand j'ouvre tout en haut, je peux cliquer tout de suite dessus ») ──
const jourMail = (iso: string | null) => (iso ? new Date(iso).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', timeZone: 'Europe/Paris' }) : '')
export function MailsCard({ resume }: { resume: ResumeMails | null }) {
  return (
    <section className="ov-c ov-mails ov-link" style={v(1)} aria-label="Mails">
      <Link prefetch={false} href="/dashboard/admin/mails" className="ov-cover" aria-label="Ouvrir mes mails" />
      <Head label="Mails" />
      {!resume ? <div className="ov-note">Les boîtes ne répondent pas pour l’instant. Ouvre l’onglet pour réessayer.</div> : (
        <>
          <div className="ov-mtop">
            <div className="ov-big"><CountUp value={resume.aRepondre} /><small>à répondre</small></div>
            {resume.aRelancer > 0 && <div className="ov-big ov-big-s"><CountUp value={resume.aRelancer} /><small>à relancer</small></div>}
          </div>
          {resume.lignes.length === 0 ? <div className="ov-note">Tu as répondu à tout le monde</div> : (
            <div className="ov-mlist">
              {resume.lignes.map(l => (
                <Link prefetch={false} key={l.href + l.nom} href={l.href} className="ov-int">
                  <span className="ov-m">{l.nom.trim().charAt(0).toUpperCase()}</span>
                  <span className="ov-mt"><b>{l.nonLu && <i className="ov-ydot" />}{l.nom}</b><span>{[l.etiquette, l.objet].filter(Boolean).join(' · ')}</span></span>
                  <span className="ov-md">{jourMail(l.date)}</span>
                </Link>
              ))}
            </div>
          )}
        </>
      )}
    </section>
  )
}

// ── Ventes ────────────────────────────────────────────────────────────────
export function VentesCard({ stats }: { stats: AdminStats }) {
  const rv = stats.revenue
  const segs = [
    { n: stats.standardMembers, label: 'hôte', many: 'hôtes', color: 'var(--ov-yellow)' },
    { n: rv.paidPhotographers, label: 'photo', many: 'photo', color: 'var(--accent-text)' },
    { n: rv.paidCleaners, label: 'ménage', many: 'ménage', color: 'var(--ov-green-soft)' },
    { n: rv.paidDepannage, label: 'dépannage', many: 'dépannage', color: 'var(--ov-green-mid)' },
  ].filter(s => s.n > 0)
  const total = segs.reduce((s, x) => s + x.n, 0)
  return (
    <Link prefetch={false} href="/dashboard/admin/ventes" className="ov-c ov-ventes" style={v(1)}>
      <Head label="Ventes" />
      <div className="ov-big"><CountUp value={Math.round(rv.monthly)} /> €<small>par mois</small></div>
      <div className="ov-seg">{segs.map(s => <i key={s.label} style={{ width: `${pct(s.n, total)}%`, background: s.color }} />)}</div>
      <div className="ov-legend">{segs.map(s => <span key={s.label} style={{ ['--c' as string]: s.color } as React.CSSProperties}>{nf(s.n)} {s.n > 1 ? s.many : s.label}</span>)}</div>
      {total === 0 && <div className="ov-note">Aucun abonnement payant pour l’instant</div>}
    </Link>
  )
}

// ── QG ────────────────────────────────────────────────────────────────────
export function QgCard({ stats, extras }: { stats: AdminStats; extras: OverviewExtras }) {
  const todo = pendingItems({ driing: stats.pendingDriing, reports: stats.pendingReports, suggestions: stats.suggestions, demandes: extras.demandesOpen ?? 0 })
  return (
    <Link prefetch={false} href="/dashboard/admin/qg" className="ov-c ov-qg" style={v(2)}>
      <Head label="QG, demandes" />
      {todo.length === 0 ? (
        <div className="ov-zero">
          <span className="ov-ring"><svg width="26" height="26" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg></span>
          <strong>Rien à traiter</strong>
          <span>{extras.demandesOpen === null ? 'Demandes des hôtes : lecture indisponible' : 'Demandes, Driing, signalements : tout est à jour'}</span>
        </div>
      ) : (
        <ul className="ov-todo-list">
          {todo.map(t => <li key={t.text}><span className="ov-ydot" />{t.text}</li>)}
        </ul>
      )}
    </Link>
  )
}

// ── Hôtes ─────────────────────────────────────────────────────────────────
export function HotesCard({ spaces, activation }: { spaces: Record<MemberSpace, SpaceSummary>; activation: Activation | null }) {
  const recent = spaces.tous.recent.slice(0, 4)
  const letters = initials(recent.map(u => u.name || u.email || '?'))
  const logement = activation ? pct(activation.logement, activation.inscrits) : null
  return (
    <Link prefetch={false} href="/dashboard/admin/membres" className="ov-c ov-hotes" style={v(3)}>
      <Head label="Hôtes" />
      <div className="ov-big">+<CountUp value={spaces.hote.newThisMonth} /><small>ce mois</small></div>
      <div className="ov-avs">
        {letters.map((l, i) => <span key={i}>{l}</span>)}
        <em>{recent.length ? 'derniers inscrits' : 'personne ce mois'}</em>
      </div>
      {logement !== null && <div className="ov-note">{logement} % ont ajouté un logement{activation && activation.sansLogement30 > 0 ? `, ${nf(activation.sansLogement30)} à relancer` : ''}</div>}
    </Link>
  )
}

// ── État de santé ─────────────────────────────────────────────────────────
const TILE: Record<HealthLevel, string> = { ok: 'var(--ov-ok)', warn: 'var(--ov-warn)', alert: 'var(--ov-alert)', unknown: 'var(--tile-bg)' }

export function SanteCard({ checks }: { checks: HealthCheck[] | null }) {
  const h = checks ? healthTiles(checks) : null
  return (
    <Link prefetch={false} href="/dashboard/admin/sante" className="ov-c ov-sante" style={v(4)}>
      <Head label="État de santé" />
      <div className="ov-big ov-big-s">{h ? <>{h.ok}/{h.total}<small>{h.label === 'Tout fonctionne' ? 'tout fonctionne' : h.label}</small></> : <>–<small>indisponible</small></>}</div>
      {h && (
        <div className="ov-dots">
          {checks!.map((c, i) => <i key={c.key} title={c.title} style={{ background: TILE[c.level], animationDelay: `${0.8 + i * 0.06}s` }} />)}
        </div>
      )}
    </Link>
  )
}

// ── Trafic et Google ──────────────────────────────────────────────────────
export function TraficCard({ week, month }: { week: AudienceSide | null; month: AudienceSide | null }) {
  const days = week ? week.series.slice(-7) : []
  const origin = month ? unknownOrigin(month.signupSources) : null
  const labels = new Map((month?.signupSources ?? []).map(s => [s.key, s.label]))
  const cols = days.map((d, i) => {
    const dt = new Date(`${d.date}T12:00:00Z`)
    return {
      key: d.date,
      short: dt.toLocaleDateString('fr-FR', { weekday: 'short', timeZone: 'UTC' }).replace('.', ''),
      full: (t => t.charAt(0).toUpperCase() + t.slice(1))(dt.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'short', timeZone: 'UTC' })),
      visitors: d.visitors, prev: d.prev, signups: d.signups, today: i === days.length - 1,
    }
  })
  return (
    <div className="ov-c ov-link ov-trafic" style={v(5)}>
      <Link prefetch={false} href="/dashboard/admin/provenance" className="ov-cover" aria-label="Ouvrir Trafic et Google" />
      <div style={{ minWidth: 0 }}>
        <Head label="Trafic et Google" />
        <div className="ov-big">{week ? <CountUp value={week.visitors} /> : '–'}<small>visiteurs, 7 jours</small></div>
        <div className="ov-note">
          {week ? trendText(week.visitors, week.prevVisitors) : 'Trafic indisponible'}
          {week?.google ? ` · ${pl(week.google.clicks, 'clic')} depuis Google` : ''}
        </div>
        {origin && origin.total > 0 && (
          <div className="ov-chips">
            {origin.known.slice(0, 3).map(s => <span key={s.key} className="ov-chip">{labels.get(s.key)} · {nf(s.count)}</span>)}
            {origin.unknown > 0 && <span className="ov-chip w">Origine inconnue : {nf(origin.unknown)} inscrit{origin.unknown > 1 ? 's' : ''} sur {nf(origin.total)}</span>}
          </div>
        )}
      </div>
      {cols.length > 0 && <TrafficColumns days={cols} />}
    </div>
  )
}

// ── Pros ──────────────────────────────────────────────────────────────────
export function ProsCard({ stats }: { stats: AdminStats }) {
  const rv = stats.revenue
  const rows = [
    { label: 'Photographes', paid: rv.paidPhotographers, total: stats.photographersCount },
    { label: 'Ménage', paid: rv.paidCleaners, total: stats.cleanersCount },
    { label: 'Dépannage', paid: rv.paidDepannage, total: stats.depannageCount },
  ]
  const total = rows.reduce((s, r) => s + r.total, 0)
  return (
    <Link prefetch={false} href="/dashboard/admin/pros" className="ov-c ov-pros" style={v(6)}>
      <Head label="Pros" />
      <div className="ov-big"><CountUp value={total} /><small>fiche{total > 1 ? 's' : ''}</small></div>
      <div className="ov-bars">
        {rows.map((r, i) => (
          <div key={r.label}>{r.label} · {nf(r.paid)} payée{r.paid > 1 ? 's' : ''} sur {nf(r.total)}
            <span className="ov-tr"><i style={{ width: `${Math.max(r.paid > 0 ? 3 : 0, pct(r.paid, r.total))}%`, animationDelay: `${0.9 + i * 0.1}s` }} /></span>
          </div>
        ))}
      </div>
    </Link>
  )
}

// ── Prospection ───────────────────────────────────────────────────────────
export function ProspectionCard({ extras }: { extras: OverviewExtras }) {
  const sent = extras.outreachSent7, errors = extras.outreachErrors7 ?? 0
  const ok = sent === null ? 0 : pct(sent, sent + errors)
  const C = 2 * Math.PI * 32
  return (
    <Link prefetch={false} href="/dashboard/admin/prospection" className="ov-c ov-prosp" style={v(7)}>
      <Head label="Prospection" />
      <div className="ov-ringw">
        <svg width="76" height="76" viewBox="0 0 76 76" aria-hidden="true">
          <circle cx="38" cy="38" r="32" fill="none" stroke="var(--tile-bg)" strokeWidth="7" />
          <circle className="ov-fill" cx="38" cy="38" r="32" fill="none" stroke="var(--accent-text)" strokeWidth="7" strokeLinecap="round"
            transform="rotate(-90 38 38)" style={{ strokeDasharray: C, ['--off' as string]: C * (1 - ok / 100), ['--c' as string]: C } as React.CSSProperties} />
        </svg>
        <div><b>{sent === null ? '–' : <CountUp value={sent} />}</b><span>e-mails en 7 jours</span></div>
      </div>
      <div className="ov-note">
        {extras.outreachRunning !== null ? `${pl(extras.outreachRunning, 'pro')} en séquence` : 'Séquences indisponibles'}
        {sent !== null ? (errors > 0 ? `, ${pl(errors, 'erreur')}` : ', aucune erreur') : ''}
      </div>
    </Link>
  )
}

// ── Réseaux sociaux ───────────────────────────────────────────────────────
export function SocialCard({ extras, now }: { extras: OverviewExtras; now: Date }) {
  const week = extras.socialPosts ? socialWeek(extras.socialPosts, now) : null
  const done = week?.reduce((s, d) => s + d.done, 0) ?? 0
  const failed = week?.reduce((s, d) => s + d.failed, 0) ?? 0
  return (
    <div className="ov-c ov-link ov-social" style={v(8)}>
      <Link prefetch={false} href="/dashboard/admin/social" className="ov-cover" aria-label="Ouvrir Réseaux sociaux" />
      <Head label="Réseaux sociaux · 7 derniers jours" />
      {week
        ? <SocialDays week={week} summary={`${pl(done, 'publication')} en 7 jours${failed > 0 ? `, ${pl(failed, 'échec')} à regarder` : ', sans erreur'}`} />
        : <div className="ov-note">Publications indisponibles pour l’instant</div>}
    </div>
  )
}

// ── Partenaires ───────────────────────────────────────────────────────────
export function PartenairesCard({ clicks, earningsSlot }: { clicks: { total: number; byPartner: Array<{ partner: string; count: number }> }; earningsSlot?: React.ReactNode }) {
  const top = topPartners(clicks.byPartner)
  const max = Math.max(1, ...top.map(t => t.count))
  return (
    <Link prefetch={false} href="/dashboard/admin/visibilite?onglet=partenaires" className="ov-c ov-parts" style={v(9)}>
      <Head label={`Partenaires · ${pl(clicks.total, 'clic')} en 30 jours`} />
      {top.length === 0 ? <div className="ov-note">Aucun clic sur un lien partenaire ces 30 jours</div> : (
        <div className="ov-plist">
          {top.map((p, i) => (
            <div key={p.name}>
              <span className="ov-m">{p.name.charAt(0).toUpperCase()}</span>
              <span className="ov-pn">{p.name}</span>
              <span className="ov-tr"><i style={{ width: `${pct(p.count, max)}%`, animationDelay: `${1 + i * 0.1}s` }} /></span>
              <span className="ov-n">{nf(p.count)}</span>
            </div>
          ))}
        </div>
      )}
      {earningsSlot}
    </Link>
  )
}

/** Gains de l'affiliation, en petit sous la liste (22/12/2026, Jason : « savoir si je gagne de l'argent ou pas, en très discret ») */
export function PartnerEarnings({ earnings }: { earnings: { earnedCents: number; pendingCents: number } | null }) {
  if (!earnings) return null
  const e = (c: number) => (c / 100).toLocaleString('fr-FR', { style: 'currency', currency: 'EUR', minimumFractionDigits: c % 100 ? 2 : 0, maximumFractionDigits: 2 })
  return (
    <div className="ov-earn">
      {earnings.earnedCents > 0 ? `${e(earnings.earnedCents)} gagnés en tout` : 'Aucune commission pour l’instant'}
      {earnings.pendingCents > 0 ? ` · ${e(earnings.pendingCents)} en attente` : ''}
    </div>
  )
}

/** Carte en attente de ses données : même place, pas de saut de page */
export function HubSkeleton({ area }: { area: string }) {
  return <div className={`ov-c ov-skel ov-${area}`} aria-busy="true" />
}

export function HubGrid({ children }: { children: React.ReactNode }) {
  return (
    <div className="ov-bento">
      <InlineStyle css={HUB_CSS} />
      {children}
    </div>
  )
}

const HUB_CSS = `
.ov-bento{--ov-yellow:#FFD56B;--ov-green-soft:#7FB3A3;--ov-green-mid:#2E7A66;--ov-ok:#CFE6DA;--ov-warn:#F6DE97;--ov-alert:#F2C4C4;
 display:grid;gap:10px;grid-template-columns:repeat(4,minmax(0,1fr));
 grid-template-areas:"hero hero mails mails" "hero hero qg ventes" "hotes sante pros prosp" "trafic trafic social social" "parts parts parts parts"}
.ov-c{display:block;background:var(--panel-bg);border:1px solid var(--panel-border);border-radius:20px;padding:20px;min-width:0;position:relative;overflow:hidden;
 color:var(--text);text-decoration:none;box-shadow:0 1px 2px rgba(0,0,0,.04),0 8px 24px rgba(0,0,0,.05);
 animation:ovUp .7s cubic-bezier(.2,.8,.2,1) both;animation-delay:calc(var(--i,0) * 70ms);
 transition:transform .35s cubic-bezier(.2,.8,.2,1),box-shadow .35s,border-color .35s}
a.ov-c:hover,.ov-link:hover{transform:translateY(-3px);box-shadow:0 18px 40px -22px rgba(0,60,45,.45);border-color:color-mix(in srgb,var(--accent-text) 30%,transparent)}
a.ov-c:focus-visible,.ov-cover:focus-visible{outline:2px solid var(--accent-text);outline-offset:2px}
@keyframes ovUp{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:none}}
.ov-cover{position:absolute;inset:0;z-index:1;border-radius:inherit}
.ov-int{position:relative;z-index:2}
.ov-skel{min-height:190px;animation:none;opacity:.6}
.ov-lab{display:flex;align-items:center;justify-content:space-between;gap:8px;font-size:12.5px;font-weight:500;color:var(--text-3)}
.ov-go{width:26px;height:26px;flex-shrink:0;border-radius:50%;display:flex;align-items:center;justify-content:center;background:var(--tile-bg);color:var(--accent-text);transition:background .25s,color .25s,transform .25s}
a.ov-c:hover .ov-go,.ov-link:hover .ov-go{background:var(--accent-text);color:var(--panel-bg);transform:rotate(-45deg)}
.ov-big{font-family:var(--font-fraunces),serif;font-weight:300;font-size:44px;line-height:1;margin-top:14px;letter-spacing:-.02em;font-variant-numeric:tabular-nums}
.ov-big small{font-family:var(--font-outfit),sans-serif;font-size:13px;color:var(--text-3);margin-left:6px;letter-spacing:0}
.ov-big-s{font-size:36px}
.ov-note{font-size:12.5px;color:var(--text-2);margin-top:10px}

.ov-hero{grid-area:hero;color:#fff;padding:30px;display:flex;flex-direction:column;justify-content:space-between;gap:24px;min-height:340px;border:none;
 background:radial-gradient(120% 90% at 100% 0%,rgba(255,213,107,.26),transparent 55%),linear-gradient(155deg,#0A5A4A 0%,#004C3F 45%,#00261F 100%)}
.ov-hero::after{content:"";position:absolute;width:420px;height:420px;right:-140px;bottom:-200px;border-radius:50%;border:1px solid rgba(255,255,255,.08);
 box-shadow:0 0 0 60px rgba(255,255,255,.025),0 0 0 120px rgba(255,255,255,.02);pointer-events:none}
.ov-hero-top,.ov-hero-bottom{position:relative;z-index:1}
.ov-date{font-size:13px;color:rgba(255,255,255,.62)}
.ov-h1{font-family:var(--font-fraunces),serif;font-weight:300;font-size:44px;margin:8px 0 0;line-height:1.05;letter-spacing:-.02em;color:#fff}
.ov-h1 em{font-style:italic;color:#FFD56B}
.ov-live{display:inline-flex;align-items:center;gap:10px;margin-top:22px;padding:9px 16px 9px 13px;border-radius:999px;background:rgba(255,255,255,.1);font-size:13.5px;max-width:100%}
.ov-live-sub{color:rgba(255,255,255,.6)}
.ov-pulse{width:9px;height:9px;flex-shrink:0;border-radius:50%;background:#7CE0B5;position:relative}
.ov-pulse::after{content:"";position:absolute;inset:-5px;border-radius:50%;border:2px solid #7CE0B5;animation:ovPing 1.8s ease-out infinite}
.ov-pulse.off{background:rgba(255,255,255,.4)}.ov-pulse.off::after{display:none}
@keyframes ovPing{from{opacity:.8;transform:scale(.6)}to{opacity:0;transform:scale(1.8)}}
.ov-rot{display:inline-block;color:#FFD56B;font-weight:500;animation:ovRot .45s ease both}
@keyframes ovRot{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}
.ov-hstats{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:1px;background:rgba(255,255,255,.12);border-radius:14px;overflow:hidden}
.ov-hstats > a{display:block;background:rgba(0,38,31,.55);padding:14px 16px;color:#fff;text-decoration:none;transition:background .25s;min-width:0}
.ov-hstats > a:hover{background:rgba(0,38,31,.35)}
.ov-hstats small{display:block;font-size:12px;color:rgba(255,255,255,.58)}
.ov-hstats b{font-family:var(--font-fraunces),serif;font-weight:300;font-size:30px;display:block;margin-top:2px;font-variant-numeric:tabular-nums}
.ov-hstats i{font-style:normal;font-size:12px;color:rgba(255,255,255,.72)}
.ov-okline{display:flex;align-items:center;gap:8px;margin-top:14px;font-size:13px;color:rgba(255,255,255,.8);text-decoration:none}
.ov-okdot{width:17px;height:17px;border-radius:50%;background:#7CE0B5;color:#00261F;display:inline-flex;align-items:center;justify-content:center}
.ov-todo{color:#FFD56B;font-weight:600}

.ov-mails{grid-area:mails}
.ov-mtop{display:flex;flex-wrap:wrap;align-items:baseline;gap:0 26px}
.ov-mlist{margin-top:12px}
.ov-mlist a{display:flex;align-items:center;gap:10px;padding:9px 0;border-top:1px solid var(--line-soft);color:var(--text);text-decoration:none;font-size:13.5px}
.ov-mlist a:hover b{color:var(--accent-text)}
.ov-mt{flex:1;min-width:0;display:flex;flex-direction:column;gap:1px}
.ov-mt b{font-weight:600;display:flex;align-items:center;gap:7px}
.ov-mt > span{font-size:12.5px;color:var(--text-3);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.ov-md{flex-shrink:0;font-size:12px;color:var(--text-3)}
.ov-ventes{grid-area:ventes}
.ov-seg{display:flex;gap:2px;height:8px;border-radius:9px;overflow:hidden;margin-top:16px;background:var(--tile-bg)}
.ov-seg i,.ov-tr i{display:block;height:100%;transform-origin:left;animation:ovGrow 1.1s .7s cubic-bezier(.2,.8,.2,1) both}
@keyframes ovGrow{from{transform:scaleX(0)}to{transform:none}}
.ov-legend{display:flex;flex-wrap:wrap;gap:4px 12px;margin-top:9px;font-size:12px;color:var(--text-2)}
.ov-legend span::before{content:"";display:inline-block;width:7px;height:7px;border-radius:50%;margin-right:5px;background:var(--c)}

.ov-qg{grid-area:qg}
.ov-zero{display:flex;flex-direction:column;align-items:center;text-align:center;gap:7px;padding-top:12px}
.ov-ring{width:54px;height:54px;border-radius:50%;background:var(--accent-bg);display:flex;align-items:center;justify-content:center}
.ov-ring path{fill:none;stroke:var(--accent-text);stroke-width:2.4;stroke-linecap:round;stroke-linejoin:round;stroke-dasharray:30;animation:ovDraw .7s 1s ease both}
@keyframes ovDraw{from{stroke-dashoffset:30}to{stroke-dashoffset:0}}
.ov-zero strong{font-family:var(--font-fraunces),serif;font-weight:400;font-size:19px}
.ov-zero span{font-size:12.5px;color:var(--text-3)}
.ov-todo-list{list-style:none;margin:14px 0 0;padding:0}
.ov-todo-list li{display:flex;align-items:center;gap:10px;padding:9px 0;border-top:1px solid var(--line-soft);font-size:13.5px}
.ov-todo-list li:first-child{border-top:none}
.ov-ydot{width:8px;height:8px;border-radius:50%;background:#E0A800;flex-shrink:0}

.ov-hotes{grid-area:hotes}
.ov-avs{display:flex;align-items:center;margin-top:16px}
.ov-avs span{width:32px;height:32px;border-radius:50%;border:2px solid var(--panel-bg);margin-left:-8px;display:flex;align-items:center;justify-content:center;font-size:12px;font-weight:600;color:var(--accent-text);background:var(--accent-bg)}
.ov-avs span:first-child{margin-left:0}
.ov-avs span:nth-child(2){background:rgba(255,213,107,.35);color:#7A5A00}
.ov-avs em{font-style:normal;font-size:12.5px;color:var(--text-2);margin-left:10px}

.ov-sante{grid-area:sante}
.ov-dots{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:7px;margin-top:18px}
.ov-dots i{height:22px;border-radius:7px;animation:ovOn .45s ease both}
@keyframes ovOn{from{background:var(--tile-bg)}}

.ov-trafic{grid-area:trafic;display:grid;grid-template-columns:minmax(0,.95fr) minmax(0,1.05fr);gap:20px}
.ov-chips{display:flex;flex-wrap:wrap;gap:6px;margin-top:14px}
.ov-chip{font-size:12px;padding:5px 10px;border-radius:999px;background:var(--tile-bg);color:var(--text-2)}
.ov-chip.w{background:rgba(255,213,107,.3);color:#7A5A00;font-weight:600}
.ov-cols{display:flex;align-items:flex-end;gap:8px;height:130px;align-self:end}
.ov-cols > button{all:unset;box-sizing:border-box;cursor:pointer;flex:1;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;gap:6px;height:100%;min-width:0;position:relative;border-radius:8px}
.ov-cols > button:focus-visible{outline:2px solid var(--accent-text);outline-offset:2px}
.ov-cols b{display:block;width:100%;border-radius:8px 8px 4px 4px;background:linear-gradient(180deg,#2E7A66,#004C3F);transform-origin:bottom;animation:ovRise .9s cubic-bezier(.2,.8,.2,1) both;transition:filter .2s,opacity .2s}
.ov-cols b.today{background:linear-gradient(180deg,#FFE08F,#FFD56B)}
.ov-cols:hover b{opacity:.55}.ov-cols > button.on b{opacity:1;filter:brightness(1.15)}
.ov-dl{font-size:11px;color:var(--text-3)}
.ov-tip{position:absolute;top:0;left:calc(100% + 6px);z-index:3;min-width:132px;padding:9px 11px;border-radius:12px;background:#00261F;color:#fff;font-size:12px;line-height:1.45;text-align:left;box-shadow:0 10px 28px -12px rgba(0,0,0,.45);pointer-events:none;animation:ovRot .18s ease both;white-space:nowrap}
.ov-tip.r{left:auto;right:calc(100% + 6px)}
.ov-tip strong{display:block;font-weight:600;margin-bottom:2px}
.ov-tip span{display:block}
.ov-tip em{display:block;font-style:normal;color:rgba(255,255,255,.6)}
@keyframes ovRise{from{transform:scaleY(0)}to{transform:none}}

.ov-pros{grid-area:pros}
.ov-bars{margin-top:14px;display:flex;flex-direction:column;gap:9px}
.ov-bars > div{font-size:12.5px;color:var(--text-2)}
.ov-tr{display:block;height:6px;border-radius:9px;background:var(--tile-bg);margin-top:4px;overflow:hidden}
.ov-tr i{border-radius:9px;background:var(--accent-text)}

.ov-prosp{grid-area:prosp}
.ov-ringw{display:flex;align-items:center;gap:14px;margin-top:14px}
.ov-fill{stroke-dashoffset:var(--off);animation:ovFill 1.4s .9s cubic-bezier(.2,.8,.2,1) both}
@keyframes ovFill{from{stroke-dashoffset:var(--c)}to{stroke-dashoffset:var(--off)}}
.ov-ringw b{font-family:var(--font-fraunces),serif;font-weight:300;font-size:30px;display:block;line-height:1;font-variant-numeric:tabular-nums}
.ov-ringw span{font-size:12px;color:var(--text-3)}

.ov-social{grid-area:social}
.ov-week{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:8px;margin-top:16px}
.ov-week > button{all:unset;box-sizing:border-box;cursor:pointer;border-radius:12px;background:var(--tile-bg);padding:10px 4px;text-align:center;font-size:11.5px;color:var(--text-3);min-width:0;border:1.5px solid transparent;transition:border-color .2s,transform .2s}
.ov-week > button:hover{transform:translateY(-2px);border:1.5px solid color-mix(in srgb,var(--accent-text) 35%,transparent)}
.ov-week > button:focus-visible{outline:2px solid var(--accent-text);outline-offset:2px}
.ov-week > button.sel{border:1.5px solid var(--accent-text)}
.ov-week b{display:block;font-family:var(--font-fraunces),serif;font-weight:400;font-size:18px;color:var(--text);margin-top:2px}
.ov-week > button.today{background:#004C3F;color:rgba(255,255,255,.7)}
.ov-week > button.today b{color:#fff}
.ov-week > button.today.sel{border:1.5px solid #FFD56B}
.ov-pips{display:flex;justify-content:center;gap:3px;margin-top:6px;height:6px}
.ov-pips i{width:6px;height:6px;border-radius:50%;background:var(--accent-text)}
.ov-pips i.ko{background:var(--danger-text)}
.ov-pips i.none{background:transparent;border:1.5px solid var(--line-soft)}
.ov-week > button.today .ov-pips i{background:#FFD56B}
.ov-daylist{margin-top:10px;animation:ovRot .25s ease both}
.ov-post{display:flex;align-items:baseline;gap:10px;padding:7px 0;border-top:1px solid var(--line-soft);font-size:12.5px}
.ov-post:first-child{border-top:none}
.ov-pt{flex:0 0 40px;color:var(--text-3);font-variant-numeric:tabular-nums}
.ov-px{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--text-2)}
.ov-px b{font-weight:600;color:var(--text)}
.ov-ps{flex-shrink:0;font-size:11.5px;color:var(--accent-text)}
.ov-ps.ko{color:var(--danger-text)}.ov-ps.partiel{color:#9A7300}.ov-ps.prevu{color:var(--text-3)}
.ov-parts{grid-area:parts}
.ov-plist{margin-top:12px}
.ov-plist > div{display:flex;align-items:center;gap:10px;padding:8px 0;border-top:1px solid var(--line-soft);font-size:13.5px}
.ov-plist > div:first-child{border-top:none}
.ov-m{width:26px;height:26px;flex-shrink:0;border-radius:8px;background:var(--tile-bg);display:flex;align-items:center;justify-content:center;font-size:11px;font-weight:700;color:var(--accent-text)}
.ov-pn{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.ov-plist .ov-tr{flex:0 0 90px;margin:0 0 0 auto}
.ov-earn{margin-top:10px;font-size:12px;color:var(--text-3)}
.ov-n{flex:0 0 28px;text-align:right;font-variant-numeric:tabular-nums;color:var(--text-2)}

@media (min-width:1101px){.ov-plist{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:0 32px}.ov-plist > div{border-top:none}}
@media (max-width:1100px){.ov-bento{grid-template-columns:repeat(2,minmax(0,1fr));
 grid-template-areas:"hero hero" "mails mails" "qg ventes" "hotes sante" "trafic trafic" "pros prosp" "social social" "parts parts"}}
@media (max-width:700px){
 .ov-bento{grid-template-columns:minmax(0,1fr);grid-template-areas:"hero" "mails" "qg" "ventes" "hotes" "trafic" "pros" "prosp" "sante" "social" "parts"}
 .ov-c{padding:16px;border-radius:16px}
 .ov-hero{padding:22px;min-height:0}.ov-h1{font-size:34px}
 .ov-hstats b{font-size:24px}.ov-hstats > a{padding:12px}
 .ov-trafic{grid-template-columns:minmax(0,1fr)}
 .ov-week{gap:4px}.ov-week > button{padding:8px 2px}.ov-tip{min-width:118px}
 .ov-dots{grid-template-columns:repeat(12,minmax(0,1fr));gap:5px}.ov-dots i{height:16px}
}
@media (prefers-reduced-motion:reduce){.ov-bento *,.ov-bento{animation:none!important;transition:none!important}}
`
