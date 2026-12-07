import Link from 'next/link'
import { cache } from 'react'
import { ArrowRight, ArrowUpRight } from '@phosphor-icons/react/dist/ssr'
import RelativeTime from '@/components/ui/RelativeTime'
import { getActivation } from '@/lib/admin/activation'
import { part } from '@/lib/admin/activation-rules'
import { getAffilaeOverview } from '@/lib/affiliation/affilae'
import { getPartnerStackOverview } from '@/lib/affiliation/partnerstack'
import { buildPartnerRows, type PartnerStatus } from '@/lib/admin/partners-table'
import type { MemberSpace, SpaceSummary } from '@/lib/admin/members-cockpit'

// Blocs « Tes membres » et « Tes partenaires » de l'admin (07/12/2026, Jason :
// « il y en a partout, ce n'est pas clair », « moins d'information mais plus
// qualitative » ; maquette validée). Remplacent « Où en sont tes membres »,
// la carte « Membres » à onglets, « Activité des hôtes », les clics vers les
// partenaires et la carte Affiliation. Diffusés à part (Suspense).

const nf = (n: number) => n.toLocaleString('fr-FR')
const pl = (n: number, one: string, many = `${one}s`) => `${nf(n)} ${n > 1 ? many : one}`
const euros = (cents: number) => (cents / 100).toLocaleString('fr-FR', { style: 'currency', currency: 'EUR' })

const PRO_LABEL = { photographe: 'Photographe', menage: 'Ménage', depannage: 'Dépannage' } as const
const PLAN_LABEL: Record<string, string> = { standard: 'Standard', driing: 'Driing', decouverte: 'gratuit' }

// Réseaux d'affiliation : partagés entre la case du haut et le tableau (une
// seule lecture par affichage de page grâce au cache des deux modules)
const networks = cache(() => Promise.all([getAffilaeOverview(), getPartnerStackOverview()]))

export async function AffiliationKpi() {
  const [af, ps] = await networks()
  const ok = af.state === 'ok' || ps.state === 'ok'
  const cents = (af.state === 'ok' ? af.summary.totals.commissionCents : 0) + (ps.state === 'ok' ? ps.summary.totals.commissionCents : 0)
  const pending = (af.state === 'ok' ? af.summary.totals.byStatus.en_attente : 0) + (ps.state === 'ok' ? ps.summary.totals.byStatus.en_attente : 0)
  return (
    <a href="#partenaires" style={kpi.tile}>
      <span style={kpi.k}>Affiliation</span>
      <span style={kpi.v}>{ok ? euros(cents) : '–'}</span>
      <span style={kpi.s}>{ok ? `commissions depuis le début${pending > 0 ? `, ${euros(pending)} en attente` : ''}` : 'réseaux indisponibles'}</span>
    </a>
  )
}

export const kpi: Record<string, React.CSSProperties> = {
  tile: { display: 'flex', flexDirection: 'column', gap: 2, padding: '12px 16px', borderRadius: 12, background: 'var(--tile-bg)', border: '1px solid var(--line-soft)', textDecoration: 'none', color: 'inherit', minWidth: 0 },
  k: { fontSize: 12, color: 'var(--text-3)' },
  v: { fontFamily: 'var(--font-fraunces), serif', fontSize: 24, lineHeight: 1.2, color: 'var(--text)' },
  s: { fontSize: 12, color: 'var(--text-2)' },
}

// ─── Tes membres ──────────────────────────────────────────────────────────
export async function MembersBlock({ spaces, usage }: {
  spaces: Record<MemberSpace, SpaceSummary>
  usage: { sejours: number; voyageurs: number; formations: number; topFormation: string | null }
}) {
  let a: Awaited<ReturnType<typeof getActivation>> | null = null
  try { a = await getActivation() } catch { a = null }

  const steps = a ? [
    { label: 'Inscrits', n: a.inscrits },
    { label: 'Logement ajouté', n: a.logement },
    { label: 'Calendrier connecté', n: a.calendrier },
    { label: 'Contrat envoyé', n: a.contrat },
    { label: 'Payants', n: a.standard },
  ] : []
  // Étape où l'on perd le plus de monde (en part de l'étape d'avant)
  let dropIdx = -1, worst = -1
  for (let i = 1; i < steps.length; i++) {
    const prev = steps[i - 1].n
    const lost = prev > 0 ? (prev - steps[i].n) / prev : 0
    if (lost > worst) { worst = lost; dropIdx = i }
  }
  const pros = spaces.photographe.count + spaces.menage.count + spaces.depannage.count
  const prosNew = spaces.photographe.newThisMonth + spaces.menage.newThisMonth + spaces.depannage.newThisMonth
  const tiles = [
    { label: 'Hôtes', sub: `+${nf(spaces.hote.newThisMonth)} ce mois`, n: spaces.hote.count, color: 'var(--accent-text)', href: '/dashboard/admin/membres' },
    { label: 'Pros', sub: `photo, ménage, dépannage${prosNew ? ` · +${nf(prosNew)}` : ''}`, n: pros, color: '#B83A7C', href: '/dashboard/admin/pros' },
    { label: 'Investisseurs', sub: `+${nf(spaces.investisseur.newThisMonth)} ce mois`, n: spaces.investisseur.count, color: '#B7791F', href: '/dashboard/admin/investisseurs' },
    ...(a ? [{ label: 'Actifs cette semaine', sub: 'sont revenus dans l’app', n: a.actifs7, color: '#6E5446', href: '/dashboard/admin/membres' }] : []),
  ]
  const recent = spaces.tous.recent.slice(0, 3)

  return (
    <section className="fade-up jm-block" aria-label="Tes membres">
      <header style={b.head}>
        <h2 style={b.title}>Tes membres <small style={b.small}>où ils en sont, où ils décrochent</small></h2>
        <Link prefetch={false} href="/dashboard/admin/membres" style={b.link}>Voir les hôtes <ArrowRight size={12} weight="bold" /></Link>
      </header>
      <div className="adm-mcols">
        <div style={{ minWidth: 0 }}>
          <div style={b.sub}>Le parcours des hôtes</div>
          {!a ? <span style={b.muted}>Parcours indisponible pour l&apos;instant.</span> : (
            <>
              {steps.map((st, i) => {
                const pct = i === 0 ? 100 : part(st.n, a!.inscrits)
                return (
                  <div key={st.label} className="adm-fn" style={b.fn}>
                    <span style={{ fontSize: 13.5, color: 'var(--text)', fontWeight: i === dropIdx ? 700 : 500 }}>{st.label}</span>
                    <span style={b.track}><i style={{ ...b.fill, width: `${Math.max(pct, st.n > 0 ? 2 : 0)}%`, background: i === dropIdx ? '#E0A800' : 'var(--accent-text)' }} /></span>
                    <strong style={b.num}>{nf(st.n)}{i > 0 && <small style={b.pct}>{pct} %</small>}</strong>
                  </div>
                )
              })}
              {a.sansLogement > 0 && (
                <div style={b.alert}>
                  <span style={{ flex: '1 1 240px', minWidth: 0 }}>
                    <strong>{pl(a.sansLogement, 'inscrit')} sans logement</strong>
                    {a.sansLogement30 > 0 ? <>, dont {nf(a.sansLogement30)} ces 30 derniers jours : c&apos;est là qu&apos;une relance a le plus de chances.</> : '.'}
                  </span>
                  <Link prefetch={false} href="/dashboard/admin/membres?filtre=sans-logement" style={b.btn}>Les relancer <ArrowRight size={13} weight="bold" /></Link>
                </div>
              )}
            </>
          )}
        </div>
        <div style={{ minWidth: 0 }}>
          <div style={b.sub}>Qui sont-ils</div>
          <div className="adm-tiles">
            {tiles.map(t => (
              <Link prefetch={false} key={t.label} href={t.href} style={b.tile}>
                <span style={{ ...b.dot, background: t.color }} />
                <span style={{ minWidth: 0, flex: 1 }}>
                  <span style={{ display: 'block', fontSize: 13.5, color: 'var(--text)' }}>{t.label}</span>
                  <span style={{ display: 'block', fontSize: 11.5, color: 'var(--text-3)' }}>{t.sub}</span>
                </span>
                <strong style={{ fontSize: 17, color: 'var(--text)' }}>{nf(t.n)}</strong>
              </Link>
            ))}
          </div>
          <div style={{ ...b.sub, marginTop: 16 }}>Derniers inscrits</div>
          {recent.length === 0 ? <span style={b.muted}>Personne pour l&apos;instant.</span> : recent.map((u, i) => (
            <Link prefetch={false} key={u.id} href={`/dashboard/admin/membres/${u.id}`} style={{ ...b.rc, borderTop: i ? '1px solid var(--line-soft)' : 'none' }}>
              <span style={b.av}>{u.name.slice(0, 1).toUpperCase()}</span>
              <span style={{ minWidth: 0, flex: 1 }}>
                <span style={{ display: 'block', fontSize: 13.5, fontWeight: 600, color: 'var(--text)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{u.name}</span>
                <span style={{ display: 'block', fontSize: 11.5, color: 'var(--text-3)' }}>
                  {u.pros.length ? u.pros.map(p => `${PRO_LABEL[p.kind]}${p.paid ? '' : ' (à payer)'}`).join(', ') : `Hôte, ${PLAN_LABEL[u.plan] ?? u.plan}`}
                </span>
              </span>
              <span style={{ fontSize: 12, color: 'var(--text-3)', flexShrink: 0 }}><RelativeTime iso={u.created_at} /></span>
            </Link>
          ))}
        </div>
      </div>
      <div style={b.usage}>
        <span>Ce qu&apos;ils font dans l&apos;app :</span>
        <span><strong style={{ color: 'var(--text)' }}>{nf(usage.sejours)}</strong> séjours saisis</span>
        <span><strong style={{ color: 'var(--text)' }}>{nf(usage.voyageurs)}</strong> voyageurs</span>
        <span><strong style={{ color: 'var(--text)' }}>{nf(usage.formations)}</strong> formations terminées</span>
        {usage.topFormation && <span>La plus commencée : <strong style={{ color: 'var(--text)' }}>{usage.topFormation}</strong></span>}
      </div>
    </section>
  )
}

// ─── Tes partenaires ──────────────────────────────────────────────────────
const STATUS: Record<PartnerStatus, { label: string; color: string; bg: string }> = {
  rapporte: { label: 'Rapporte', color: 'var(--accent-text)', bg: 'var(--accent-bg)' },
  surveiller: { label: 'À surveiller', color: '#8A5A12', bg: 'rgba(255,213,107,0.22)' },
  inactif: { label: 'Inactif', color: '#A12A2A', bg: 'rgba(224,71,91,0.10)' },
  non_suivi: { label: 'Non suivi', color: 'var(--text-2)', bg: 'var(--bg-2, rgba(0,76,63,0.05))' },
}

export async function PartnersBlock({ clicks }: { clicks: { total: number; byPartner: Array<{ partner: string; count: number }>; byPage: Array<{ path: string; count: number }> } }) {
  const [af, ps] = await networks()
  const rows = buildPartnerRows({
    clicks: clicks.byPartner,
    affilae: af.state === 'ok' ? af.summary.programs : null,
    partnerstack: ps.state === 'ok' ? ps.summary.programs : null,
  })
  const issues = [
    af.state === 'erreur' ? `Affilae : ${af.message}` : af.state === 'absent' ? 'Affilae : clé absente dans Vercel' : null,
    ps.state === 'erreur' ? `PartnerStack : ${ps.message}` : ps.state === 'absent' ? 'PartnerStack : clé absente dans Vercel' : null,
  ].filter(Boolean)
  const cents = (af.state === 'ok' ? af.summary.totals.commissionCents : 0) + (ps.state === 'ok' ? ps.summary.totals.commissionCents : 0)
  const sales = (af.state === 'ok' ? af.summary.totals.conversions : 0) + (ps.state === 'ok' ? ps.summary.totals.rewards : 0)
  const pendingApps = af.state === 'ok' ? af.summary.programs.filter(p => p.status === 'en_attente').length : 0
  const topPage = clicks.byPage[0]
  const topPageLabel = topPage ? (topPage.path.split('/').filter(Boolean).pop() ?? 'Accueil').replace(/-/g, ' ') : null

  return (
    <section className="fade-up jm-block" id="partenaires" aria-label="Tes partenaires">
      <header style={b.head}>
        <h2 style={b.title}>Tes partenaires <small style={b.small}>clics sur 30 jours, ventes depuis le début</small></h2>
        <span style={{ display: 'flex', gap: 14 }}>
          <a href="https://affilae.com" target="_blank" rel="noopener noreferrer" style={b.link}>Affilae <ArrowUpRight size={12} weight="bold" /></a>
          <a href="https://dash.partnerstack.com" target="_blank" rel="noopener noreferrer" style={b.link}>PartnerStack <ArrowUpRight size={12} weight="bold" /></a>
        </span>
      </header>
      {issues.length > 0 && <p style={{ ...b.muted, margin: '0 0 10px' }}>{issues.join('. ')}.</p>}
      {rows.length === 0 ? <span style={b.muted}>Aucun partenaire ni clic pour l&apos;instant.</span> : (
        <div className="adm-ptable">
          <div className="adm-prow adm-phead" style={b.phead}>
            <span>Partenaire</span><span className="n">Clics</span><span className="n">Ventes</span><span className="n">Commissions</span><span>Statut</span><span>Ce que ça dit</span>
          </div>
          {rows.map(r => {
            const st = STATUS[r.status]
            return (
              <div key={r.key} className="adm-prow" style={b.prow}>
                <span style={{ minWidth: 0 }}>
                  <strong style={{ display: 'block', fontSize: 13.5, color: 'var(--text)' }}>{r.name}</strong>
                  <span style={{ fontSize: 11.5, color: 'var(--text-3)' }}>{r.network ?? 'lien direct'}</span>
                </span>
                <span className="n" data-l="Clics">{nf(r.clicks)}</span>
                <span className="n" data-l="Ventes">{r.sales === null ? '–' : nf(r.sales)}</span>
                <span className="n" data-l="Commissions">{r.cents === null ? '–' : euros(r.cents)}</span>
                <span><span style={{ ...b.tag, color: st.color, background: st.bg }}>{st.label}</span></span>
                <span style={{ fontSize: 13, color: 'var(--text-2)' }}>{r.verdict}</span>
              </div>
            )
          })}
        </div>
      )}
      <p style={b.insight}>
        <strong style={{ color: '#7A5A00' }}>À retenir :</strong> {pl(clicks.total, 'clic')} en 30 jours, {pl(sales, 'vente')} et {euros(cents)} depuis le début.
        {topPage && topPageLabel ? ` La page qui envoie le plus de clics : « ${topPageLabel} » (${nf(topPage.count)}).` : ''}
        {pendingApps > 0 ? ` ${pl(pendingApps, 'candidature')} en attente sur Affilae.` : ''}
      </p>
    </section>
  )
}

export const ADMIN_BLOCKS_CSS = `
.adm-mcols { display: grid; gap: 24px 32px; grid-template-columns: minmax(0, 1fr); }
@media (min-width: 1000px) { .adm-mcols { grid-template-columns: minmax(0, 1.2fr) minmax(0, 1fr); } }
.adm-tiles { display: grid; gap: 8px; grid-template-columns: repeat(2, minmax(0, 1fr)); }
.adm-prow { display: grid; grid-template-columns: minmax(0, 1.2fr) 64px 64px 104px 112px minmax(0, 2fr); gap: 12px; align-items: center; }
.adm-prow .n { text-align: right; font-variant-numeric: tabular-nums; font-size: 13.5px; color: var(--text); }
.adm-kpis { display: grid; gap: 10px; grid-template-columns: repeat(4, minmax(0, 1fr)); }
@media (max-width: 1000px) { .adm-kpis { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
@media (max-width: 760px) {
  .adm-phead { display: none !important; }
  .adm-prow { grid-template-columns: repeat(3, minmax(0, 1fr)); padding: 12px 0; }
  .adm-prow > :first-child, .adm-prow > :nth-child(5), .adm-prow > :last-child { grid-column: 1 / -1; }
  .adm-prow .n { text-align: left; }
  .adm-prow .n::before { content: attr(data-l); display: block; font-size: 11px; color: var(--text-3); }
  .adm-fn { grid-template-columns: 120px minmax(0, 1fr) 56px !important; }
}
`

const b: Record<string, React.CSSProperties> = {
  head: { display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap', marginBottom: 14 },
  title: { margin: 0, fontFamily: 'var(--font-fraunces), serif', fontWeight: 400, fontSize: 21, color: 'var(--text)' },
  small: { fontFamily: 'var(--font-outfit), sans-serif', fontSize: 12.5, color: 'var(--text-3)', marginLeft: 8 },
  link: { display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 13, fontWeight: 600, color: 'var(--accent-text)', textDecoration: 'none' },
  sub: { fontSize: 11.5, fontWeight: 700, letterSpacing: '.07em', textTransform: 'uppercase', color: 'var(--text-3)', marginBottom: 8 },
  muted: { fontSize: 13, color: 'var(--text-3)' },
  fn: { display: 'grid', gridTemplateColumns: '160px minmax(0, 1fr) 64px', gap: 12, alignItems: 'center', padding: '5px 0' },
  track: { height: 18, borderRadius: 6, background: 'var(--tile-bg)', overflow: 'hidden', display: 'block' },
  fill: { display: 'block', height: '100%', borderRadius: 6 },
  num: { textAlign: 'right', fontSize: 15, color: 'var(--text)', fontVariantNumeric: 'tabular-nums' },
  pct: { display: 'block', fontSize: 11, fontWeight: 400, color: 'var(--text-3)' },
  alert: { display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap', marginTop: 12, padding: '10px 12px', borderRadius: 11, background: 'var(--warning-bg)', border: '1px solid var(--warning-border)', fontSize: 13.5, color: 'var(--text)' },
  btn: { display: 'inline-flex', alignItems: 'center', gap: 6, padding: '7px 13px', borderRadius: 10, border: '1px solid var(--accent-border)', color: 'var(--accent-text)', fontSize: 13, fontWeight: 600, textDecoration: 'none', whiteSpace: 'nowrap' },
  tile: { display: 'flex', alignItems: 'center', gap: 10, padding: '9px 11px', borderRadius: 11, background: 'var(--tile-bg)', border: '1px solid var(--line-soft)', textDecoration: 'none', minWidth: 0 },
  dot: { width: 9, height: 9, borderRadius: '50%', flexShrink: 0 },
  rc: { display: 'flex', alignItems: 'center', gap: 10, padding: '8px 0', textDecoration: 'none' },
  av: { width: 28, height: 28, borderRadius: '50%', background: 'var(--accent-bg)', color: 'var(--accent-text)', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontSize: 12, fontWeight: 700, flexShrink: 0 },
  usage: { display: 'flex', flexWrap: 'wrap', gap: '6px 18px', marginTop: 16, paddingTop: 12, borderTop: '1px solid var(--line-soft)', fontSize: 13, color: 'var(--text-2)' },
  phead: { fontSize: 11, fontWeight: 700, letterSpacing: '.06em', textTransform: 'uppercase', color: 'var(--text-3)', paddingBottom: 8, borderBottom: '1px solid var(--line-soft)' },
  prow: { padding: '11px 0', borderBottom: '1px solid var(--line-soft)' },
  tag: { display: 'inline-block', fontSize: 11.5, fontWeight: 700, padding: '3px 9px', borderRadius: 99, whiteSpace: 'nowrap' },
  insight: { margin: '14px 0 0', padding: '10px 12px', borderRadius: 11, background: 'color-mix(in srgb, #FFD56B 14%, var(--surface))', border: '1px solid color-mix(in srgb, #D6A628 35%, transparent)', fontSize: 13.5, color: 'var(--text)' },
}
