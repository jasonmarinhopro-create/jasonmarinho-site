import Link from 'next/link'
import { ShieldCheck, Crown, Sparkle, CheckCircle, ArrowRight } from '@phosphor-icons/react/dist/ssr'
import InlineStyle from '@/components/ui/InlineStyle'
import { ADMIN_BLOCKS_CSS, kpi } from './AdminBlocks'
import type { MemberSpace, SpaceSummary } from '@/lib/admin/members-cockpit'

// Tableau de bord admin remis en ordre (07/12/2026, Jason : « je ne suis pas
// très fan de la vue d'ensemble, il y en a partout », maquette validée « pour
// le moment ça me va ») : une page, 4 questions, chaque chiffre une fois.
// 1. Ce qui t'attend et 4 chiffres (revenu, payants, inscrits du mois,
//    affiliation) ; 2. Ton site ; 3. Tes membres ; 4. Tes partenaires.
// Supprimés : raccourcis « Vue d'ensemble » (le menu les a déjà), bandeau
// d'accueil, carte Membres à onglets, Activité des hôtes, 6 cartes partenaires.

export interface AdminStats {
  totalUsers: number; driingMembers: number; standardMembers: number; newThisMonth: number
  pendingDriing: number; pendingReports: number; suggestions: number
  templatesCount: number; formationsCount: number; groupsCount: number
  totalVoyageurs: number; totalSejours: number
  topFormation: { title: string; count: number } | null
  mrr: number
  revenue: {
    annual: number; monthly: number; hostAnnual: number; photoAnnual: number; cleanAnnual: number; depAnnual: number
    paidPhotographers: number; paidCleaners: number; paidDepannage: number; subscriptions: number
  }
  photographersCount: number
  cleanersCount: number
  depannageCount: number
  completedFormations: number
}

const nf = (n: number) => n.toLocaleString('fr-FR')
const plural = (n: number, one: string, many = `${one}s`) => `${nf(n)} ${n > 1 ? many : one}`
const euro = (n: number) => n.toLocaleString('fr-FR', { style: 'currency', currency: 'EUR', minimumFractionDigits: 2, maximumFractionDigits: 2 })

export default function AdminUI({ todayLabel, firstName, stats, memberSpaces, affiliationSlot, siteSlot, membersSlot, partnersSlot }: {
  todayLabel: string
  firstName: string
  stats: AdminStats
  memberSpaces: Record<MemberSpace, SpaceSummary>
  affiliationSlot: React.ReactNode
  siteSlot: React.ReactNode
  membersSlot: React.ReactNode
  partnersSlot: React.ReactNode
}) {
  const rv = stats.revenue
  const paying = rv.subscriptions
  const conv = stats.totalUsers > 0 ? (paying / stats.totalUsers) * 100 : 0
  const revenueSub = [
    plural(stats.standardMembers, 'Standard', 'Standard'),
    rv.paidPhotographers > 0 ? plural(rv.paidPhotographers, 'photographe') : '',
    rv.paidCleaners > 0 ? plural(rv.paidCleaners, 'équipe ménage', 'équipes ménage') : '',
    rv.paidDepannage > 0 ? plural(rv.paidDepannage, 'pro du dépannage', 'pros du dépannage') : '',
  ].filter(Boolean).join(' + ')
  const prosNew = memberSpaces.photographe.newThisMonth + memberSpaces.menage.newThisMonth + memberSpaces.depannage.newThisMonth
  const hostsNew = memberSpaces.hote.newThisMonth

  const todo = [
    { n: stats.pendingDriing, one: 'demande Driing à valider', many: 'demandes Driing à valider', Icon: Crown },
    { n: stats.pendingReports, one: 'signalement à valider', many: 'signalements à valider', Icon: ShieldCheck },
    { n: stats.suggestions, one: 'suggestion reçue', many: 'suggestions reçues', Icon: Sparkle },
  ].filter(t => t.n > 0)

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <InlineStyle css={ADMIN_BLOCKS_CSS} />
      <section className="jm-block" aria-label="Ce qui t'attend et tes chiffres">
        <div style={s.top}>
          <div style={{ minWidth: 0 }}>
            <h1 style={s.hello}>Bonjour{firstName ? <>, <em style={{ color: 'var(--accent-text)' }}>{firstName}</em></> : null}</h1>
            <p style={s.date}>{todayLabel}</p>
          </div>
          <div style={s.todo}>
            {todo.length === 0 ? (
              <span style={{ ...s.pill, ...s.pillOk }}><CheckCircle size={15} weight="fill" /> Rien en attente</span>
            ) : todo.map(t => (
              <Link key={t.one} href="/dashboard/admin/qg" style={s.pill}>
                <t.Icon size={15} weight="duotone" /> <strong>{t.n}</strong> {t.n > 1 ? t.many : t.one} <ArrowRight size={12} weight="bold" />
              </Link>
            ))}
          </div>
        </div>
        <div className="adm-kpis" style={{ marginTop: 16 }}>
          <Link href="/dashboard/admin/ventes" style={kpi.tile}>
            <span style={kpi.k}>Revenu mensuel</span>
            <span style={kpi.v}>{euro(stats.mrr)}</span>
            <span style={kpi.s}>{revenueSub}</span>
          </Link>
          <Link href="/dashboard/admin/ventes" style={kpi.tile}>
            <span style={kpi.k}>Abonnés payants</span>
            <span style={kpi.v}>{nf(paying)}</span>
            <span style={kpi.s}>sur {nf(stats.totalUsers)} comptes, soit {conv.toFixed(1).replace('.', ',')} %</span>
          </Link>
          <Link href="/dashboard/admin/membres" style={kpi.tile}>
            <span style={kpi.k}>Inscrits ce mois</span>
            <span style={kpi.v}>+{nf(stats.newThisMonth)}</span>
            <span style={kpi.s}>{nf(hostsNew)} hôte{hostsNew > 1 ? 's' : ''}, {nf(prosNew)} pro{prosNew > 1 ? 's' : ''}</span>
          </Link>
          {affiliationSlot}
        </div>
      </section>
      {siteSlot}
      {membersSlot}
      {partnersSlot}
    </div>
  )
}

const s: Record<string, React.CSSProperties> = {
  top: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16, flexWrap: 'wrap' },
  hello: { margin: 0, fontFamily: 'var(--font-fraunces), serif', fontWeight: 400, fontSize: 'clamp(26px, 3vw, 30px)', lineHeight: 1.1, color: 'var(--text)' },
  date: { margin: '3px 0 0', fontSize: 13, color: 'var(--text-3)' },
  todo: { display: 'flex', flexWrap: 'wrap', gap: 8 },
  pill: { display: 'inline-flex', alignItems: 'center', gap: 7, padding: '8px 12px', borderRadius: 11, background: 'var(--warning-bg)', border: '1px solid var(--warning-border)', color: 'var(--text)', fontSize: 13, textDecoration: 'none' },
  pillOk: { background: 'var(--accent-bg)', border: '1px solid var(--accent-border)', color: 'var(--accent-text)', fontWeight: 600 },
}
