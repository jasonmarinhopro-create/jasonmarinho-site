// Accueil hôte en grille (maquette 4 validée par Jason le 22/12/2026 : « le
// style, il est parfait ») : grande carte verte, à faire, formation, semaine en
// lignes par logement, révision, actualités, voyageurs, pro, finances. Deux
// états : compte qui tourne (HostHub) et compte tout neuf (NewHostHub), où
// chaque carte vide propose une action au lieu d'un zéro.

import Link from 'next/link'
import type { ReactNode } from 'react'
import { ArrowRight, ArrowUpRight, Check, Broom, Camera, Wrench, FacebookLogo, GoogleLogo, CalendarCheck, UploadSimple, Scales, Globe, MapPin, TrendUp, Newspaper, ChatCircleText, Signature, Wallet, ShieldCheck, IdentificationCard } from '@phosphor-icons/react/dist/ssr'
import InlineStyle from '@/components/ui/InlineStyle'
import { HH_CSS } from './hub-css'
import { CountUp } from './admin/HubClient'
import { WeekLanes, MonthColumns, type QuickAdd } from './HostHubClient'
import MesPlateformesWidget from './MesPlateformesWidget'
import type { WeekRow } from '@/lib/home/host-hub'

export type HomeNews = { id: string; title: string; category: string | null; published_at: string | null; created_at: string | null }
type Inbox = Parameters<typeof MesPlateformesWidget>[0]['initialData']

export interface HubFormation { slug: string; title: string; duration: string | null; completed: number; total: number | null; inProgress: boolean }
export interface HubTodo { key: string; label: string; sub: string; href: string; cta: string; urgent?: boolean }
export interface HubMonth { label: string; full: string; value: number; upcoming: number; height: number; current: boolean; future: boolean }

const PRO_URL = 'https://guidhote.fr/trouver-un-pro?utm_source=app&utm_medium=accueil'
const DRIING_URL = 'https://www.driing.co/?utm_source=guidhote.fr&utm_medium=app&utm_campaign=accueil'
const eur = (n: number) => `${Math.round(n).toLocaleString('fr-FR')} €`
const pl = (n: number) => (n > 1 ? 's' : '')

function Lab({ children, go = true }: { children: ReactNode; go?: boolean }) {
  return <div className="hh-lab"><span>{children}</span>{go && <span className="hh-go" aria-hidden><ArrowRight size={13} weight="bold" /></span>}</div>
}

function shortDate(iso: string | null): string {
  if (!iso) return ''
  const d = new Date(iso)
  const today = new Date().toLocaleDateString('fr-CA', { timeZone: 'Europe/Paris' })
  const day = d.toLocaleDateString('fr-CA', { timeZone: 'Europe/Paris' })
  if (day === today) return 'Aujourd\u2019hui'
  return d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', timeZone: 'Europe/Paris' })
}

const NEWS_CATEGORY: Record<string, string> = {
  reglementation: 'Réglementation', fiscalite: 'Fiscalité', juridique: 'Juridique', plateformes: 'Plateformes',
  marche: 'Marché', outils: 'Outils', gites: 'Gîtes et meublés', 'chambres-hotes': 'Chambres d\u2019hôtes',
  conciergerie: 'Conciergeries', 'reservation-directe': 'Réservation directe', communes: 'Communes', driing: 'Driing',
}
const NEWS_ICON: Record<string, ReactNode> = {
  reglementation: <Scales size={16} weight="bold" />, juridique: <Scales size={16} weight="bold" />,
  fiscalite: <Wallet size={16} weight="bold" />, plateformes: <Globe size={16} weight="bold" />,
  communes: <MapPin size={16} weight="bold" />, marche: <TrendUp size={16} weight="bold" />,
}

export function NewsCard({ news, lastSeen, i, href = '/dashboard/actualites', className = 'hh-a-news', empty = 'Les nouveautés qui comptent pour les hôtes (règles, fiscalité, plateformes) s’affichent ici.' }: {
  news: HomeNews[]; lastSeen: string; i: number; href?: string; className?: string; empty?: string
}) {
  const [first, ...rest] = news
  const dateOf = (n: HomeNews) => n.published_at ?? n.created_at
  const fresh = (n: HomeNews) => (dateOf(n) ?? '') > lastSeen
  return (
    <section className={`hh-c hh-link ${className}`} style={{ ['--i' as string]: i }}>
      <Link href={href} prefetch={false} className="hh-cover" aria-label="S’informer : toutes les actualités" />
      <Lab>S&apos;informer</Lab>
      {!first ? (
        <p className="hh-note">{empty}</p>
      ) : (
        <>
          <Link href={`${href}#actu-${first.id}`} prefetch={false} className="hh-int hh-une">
            <span className="hh-une-top">
              <span className="hh-une-ic">{NEWS_ICON[first.category ?? ''] ?? <Newspaper size={16} weight="bold" />}</span>
              {NEWS_CATEGORY[first.category ?? ''] ?? 'Actualité'} · {shortDate(dateOf(first))}
              {fresh(first) && <b>Nouveau</b>}
            </span>
            <strong>{first.title}</strong>
            <span className="hh-une-go">Lire <ArrowRight size={12} weight="bold" /></span>
          </Link>
          <div className="hh-news">
            {rest.map(n => {
              const d = new Date(dateOf(n) ?? Date.now())
              return (
                <Link key={n.id} href={`${href}#actu-${n.id}`} prefetch={false} className="hh-int">
                  <span className="hh-date-t">
                    <strong>{d.toLocaleDateString('fr-FR', { day: 'numeric', timeZone: 'Europe/Paris' })}</strong>
                    {d.toLocaleDateString('fr-FR', { month: 'short', timeZone: 'Europe/Paris' }).replace('.', '')}
                  </span>
                  <span className="hh-tx">{n.title}<small>{NEWS_CATEGORY[n.category ?? ''] ?? 'Actualité'}{fresh(n) ? ' · Nouveau' : ''}</small></span>
                </Link>
              )
            })}
          </div>
        </>
      )}
    </section>
  )
}

export function ProCard({ i }: { i: number }) {
  const trades = [
    { metier: 'menage', title: 'Ménage et linge', hint: 'Entre deux voyageurs', icon: <Broom size={18} weight="duotone" /> },
    { metier: 'photographe', title: 'Photo et vidéo', hint: 'Des photos qui font réserver', icon: <Camera size={18} weight="duotone" /> },
    { metier: 'depannage', title: 'Dépannage', hint: 'Plomberie, serrure, électricité', icon: <Wrench size={18} weight="duotone" /> },
  ]
  return (
    <section className="hh-c hh-a-pro" style={{ ['--i' as string]: i }}>
      <Lab go={false}>Trouver un pro</Lab>
      <div className="hh-ct">Qui peut t&apos;aider ?</div>
      <div className="hh-trades">
        {trades.map(t => (
          <a key={t.metier} href={`${PRO_URL}&metier=${t.metier}`} target="_blank" rel="noopener noreferrer">
            <span className="hh-trade-ic">{t.icon}</span>
            <span className="hh-tx">{t.title}<small>{t.hint}</small></span>
            <ArrowUpRight size={14} weight="bold" className="hh-trade-go" />
          </a>
        ))}
      </div>
      <p className="hh-small">Ta demande part aux pros de ton secteur.</p>
    </section>
  )
}

function Hero({ children, i = 0 }: { children: ReactNode; i?: number }) {
  return <section className="hh-c hh-hero hh-a-hero" style={{ ['--i' as string]: i }}>{children}</section>
}

// ── Compte qui tourne ─────────────────────────────────────────────────────

export function HostHub(p: {
  greeting: string; firstName: string; dateLabel: string; live: ReactNode
  inbox: Inbox
  encaisse: number; ecartMois: number | null; monthName: string; nextIncome: { amount: number; date: string } | null
  aVenir: number; aVenirCount: number; occupation: number | null
  objectif: { pct: number; year: string } | null
  /** Logement choisi dans le menu, null = tous */
  scopeNom: string | null
  scopeChip: ReactNode
  /** Aucun calendrier relié à ce logement */
  noCalendar: boolean
  todos: HubTodo[]; todosMore: number
  formation: HubFormation | null; level: { name: string; next: string | null; remaining: number }; suggestions: HubFormation[]
  days: string[]; rows: WeekRow[]; hiddenRows: number; today: string; weekEmpty: boolean
  quickAdd: QuickAdd
  revision: ReactNode
  news: HomeNews[]; lastSeen: string
  voyageurs: ReactNode
  months: HubMonth[]; yearTotal: number; year: string; bestMonth: string | null
}) {
  const hasTodo = p.todos.length > 0
  const nextDate = p.nextIncome ? new Date(`${p.nextIncome.date}T12:00:00Z`).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', timeZone: 'UTC' }) : ''
  return (
    <div className={`hh-grid${hasTodo ? ' has-todo' : ''}`}>
      <InlineStyle css={HH_CSS} />
      <Hero>
        <div className="hh-hero-top">
          {p.scopeChip}
          <div className="hh-date">{p.dateLabel}</div>
          <h1 className="hh-h1">{p.greeting}{p.firstName ? <> <em>{p.firstName}</em></> : null}</h1>
          <div className="hh-live"><span className="hh-pulse" aria-hidden /><span>{p.live}</span></div>
          <div style={{ marginTop: 16 }}><MesPlateformesWidget variant="hero" initialData={p.inbox} /></div>
        </div>
        <div className="hh-hero-bottom">
          <div className="hh-hstats">
            {p.encaisse > 0 || !p.nextIncome ? (
              <Link href="/dashboard/finances/revenus" prefetch={false}>
                <small>Encaissé ce mois</small><b><CountUp value={Math.round(p.encaisse)} /> €</b>
                <i>{p.ecartMois !== null ? `${p.ecartMois >= 0 ? '+' : ''}${p.ecartMois} % vs ${p.monthName}` : p.encaisse > 0 ? 'Airbnb, Booking et direct' : 'Rien d\u2019encaissé pour l\u2019instant'}</i>
              </Link>
            ) : (
              <Link href="/dashboard/finances/revenus" prefetch={false}>
                <small>Prochain loyer</small><b><CountUp value={Math.round(p.nextIncome.amount)} /> €</b><i>le {nextDate}</i>
              </Link>
            )}
            <Link href="/dashboard/reservations" prefetch={false}>
              <small>À venir</small><b>{p.aVenir > 0 ? <><CountUp value={Math.round(p.aVenir)} /> €</> : p.aVenirCount}</b>
              <i>{p.aVenir > 0 ? `${p.aVenirCount} séjour${pl(p.aVenirCount)} réservé${pl(p.aVenirCount)}` : p.aVenirCount > 0 ? `séjour${pl(p.aVenirCount)} réservé${pl(p.aVenirCount)}` : 'Aucun séjour réservé'}</i>
            </Link>
            <Link href="/dashboard/finances/performances" prefetch={false}>
              <small>Occupation</small><b><CountUp value={Math.round((p.occupation ?? 0) * 100)} /> %</b><i>ce mois-ci</i>
            </Link>
          </div>
          {/* L'objectif couvre tous les logements : masqué quand un seul est affiché */}
          {p.scopeNom ? null : p.objectif ? (
            <Link href="/dashboard/finances/revenus" prefetch={false} className="hh-goal">
              {p.objectif.pct} % de ton objectif {p.objectif.year}
              <span className="hh-bar"><i style={{ width: `${p.objectif.pct}%` }} /></span>
            </Link>
          ) : (
            <Link href="/dashboard/finances/revenus" prefetch={false} className="hh-goal-set">Fixe ton objectif {p.year} pour suivre ta progression <ArrowRight size={12} weight="bold" /></Link>
          )}
        </div>
      </Hero>

      {hasTodo && (
        <section className="hh-c hh-a-todo" style={{ ['--i' as string]: 1 }}>
          <Lab go={false}>À faire · {p.todos.length + p.todosMore} chose{pl(p.todos.length + p.todosMore)}</Lab>
          <div className="hh-list">
            {p.todos.map(t => (
              <Link key={t.key} href={t.href} prefetch={false} className="hh-row">
                <span className={`hh-ic${t.urgent ? ' y' : ''}`}>{TODO_ICON[t.key.split(':')[0]] ?? <Check size={15} weight="bold" />}</span>
                <span className="hh-tx">{t.label}<small>{t.sub}</small></span>
                <span className="hh-btn">{t.cta}</span>
              </Link>
            ))}
          </div>
          {p.todosMore > 0 && <p className="hh-note">et {p.todosMore} autre{pl(p.todosMore)} dans Contrats &amp; paiements</p>}
        </section>
      )}

      <FormationCard f={p.formation} level={p.level} suggestions={hasTodo ? [] : p.suggestions} i={2} />

      <section className="hh-c hh-a-week" style={{ ['--i' as string]: 3 }}>
        <Lab go={false}>Ma semaine · clique sur un jour pour ajouter ou modifier</Lab>
        <WeekLanes days={p.days} rows={p.rows} today={p.today} add={p.quickAdd} />
        <div className="hh-legend">
          <span style={{ ['--c' as string]: '#004C3F' }}>réservation directe</span>
          <span style={{ ['--c' as string]: '#2E7A66' }}>Airbnb</span>
          <span style={{ ['--c' as string]: '#7FB3A3' }}>Booking</span>
          <span style={{ ['--c' as string]: '#E0A800' }}>ménage</span>
          {p.hiddenRows > 0 && <span className="plain">et {p.hiddenRows} autre{pl(p.hiddenRows)} logement{pl(p.hiddenRows)}</span>}
          <Link href="/dashboard/calendrier" prefetch={false} className="hh-more">Mon calendrier <ArrowRight size={12} weight="bold" /></Link>
        </div>
        {p.weekEmpty && p.noCalendar ? (
          <p className="hh-note">Aucun calendrier connecté pour {p.scopeNom}. <Link href="/dashboard/calendrier?connect=1" prefetch={false} className="hh-more">Connecter un calendrier <ArrowRight size={12} weight="bold" /></Link></p>
        ) : p.weekEmpty && <p className="hh-note">Rien de prévu cette semaine : tes séjours et tes ménages s&apos;afficheront ici, logement par logement.</p>}
      </section>

      <section className="hh-c hh-a-rev" style={{ ['--i' as string]: 4 }}>
        <Lab go={false}>Pour ne pas oublier</Lab>
        {p.revision}
      </section>

      <NewsCard news={p.news} lastSeen={p.lastSeen} i={5} />

      <section className="hh-c hh-a-voy" style={{ ['--i' as string]: 6 }}>
        <Lab go={false}>Trouver des voyageurs</Lab>
        {p.voyageurs}
      </section>

      <ProCard i={7} />

      <section className="hh-c hh-a-fin hh-link" style={{ ['--i' as string]: 8 }}>
        <Link href="/dashboard/finances/revenus" prefetch={false} className="hh-cover" aria-label="Mes finances" />
        <Lab>Mes finances · {p.year}</Lab>
        {p.yearTotal > 0 || p.aVenir > 0 ? (
          <div className="hh-finw">
            <div>
              <div className="hh-big"><CountUp value={Math.round(p.yearTotal)} /> €<small>encaissés</small></div>
              <p className="hh-note">depuis le 1er janvier{p.aVenir > 0 ? `, et ${eur(p.aVenir)} déjà réservés` : ''}</p>
              {p.bestMonth && <span className="hh-chip">meilleur mois : {p.bestMonth}</span>}
            </div>
            <div className="hh-int"><MonthColumns months={p.months} /></div>
          </div>
        ) : (
          <FinanceEmpty />
        )}
      </section>
    </div>
  )
}

const TODO_ICON: Record<string, ReactNode> = {
  message: <ChatCircleText size={15} weight="bold" />,
  signer: <Signature size={15} weight="bold" />,
  loyer: <Wallet size={15} weight="bold" />,
  caution: <ShieldCheck size={15} weight="bold" />,
  declarations: <IdentificationCard size={15} weight="bold" />,
  menage: <Broom size={15} weight="bold" />,
}

function FinanceEmpty() {
  return (
    <div className="hh-empty hh-int">
      <div className="hh-et">Retrouve tous tes revenus en un fichier</div>
      <p>Exporte tes recettes depuis Airbnb ou Booking et dépose le fichier ici : tes revenus mois par mois et tes chiffres pour la déclaration se calculent tout seuls.</p>
      <div className="hh-chips">
        <Link href="/dashboard/finances/journal?importer=1" prefetch={false} className="hh-cta l"><UploadSimple size={14} weight="bold" /> Importer mes recettes</Link>
      </div>
      <p className="hh-small">Tu peux aussi saisir un séjour à la main dans Mes voyageurs.</p>
    </div>
  )
}

function FormationCard({ f, level, suggestions, i, starter = false }: { f: HubFormation | null; level: { name: string; next: string | null; remaining: number }; suggestions: HubFormation[]; i: number; starter?: boolean }) {
  const pct = f && f.total ? Math.round((f.completed / f.total) * 100) : 0
  return (
    <section className="hh-c hh-a-learn" style={{ ['--i' as string]: i }}>
      <Lab go={false}>{starter ? 'Commence par ici' : f?.inProgress ? 'Continuer ma formation' : 'Ma prochaine formation'}</Lab>
      {f ? (
        <div className="hh-course">
          <Link href={`/dashboard/formations/${f.slug}`} prefetch={false} className="hh-thumb" aria-label={`Ouvrir ${f.title}`} />
          <div style={{ flex: 1, minWidth: 0 }}>
            <div className="hh-ct" style={{ marginTop: 0 }}>{f.title}</div>
            <small className="hh-small">
              {f.inProgress && f.total ? `Leçon ${Math.min(f.completed + 1, f.total)} sur ${f.total}` : f.total ? `${f.total} leçons` : 'Formation'}{f.duration ? ` · ${f.duration}` : ''}
            </small>
            <span className="hh-tr"><i style={{ width: `${pct}%` }} /></span>
            <Link href={`/dashboard/formations/${f.slug}`} prefetch={false} className="hh-cta g">{f.inProgress ? 'Reprendre' : 'Commencer la première leçon'}</Link>
          </div>
        </div>
      ) : (
        <p className="hh-note">Toutes les formations sont faites. Bravo.</p>
      )}
      {suggestions.length > 0 && (
        <div className="hh-list" style={{ marginTop: 14 }}>
          {suggestions.map((s, k) => (
            <Link key={s.slug} href={`/dashboard/formations/${s.slug}`} prefetch={false} className="hh-row">
              <span className="hh-ic">{k + 2}</span>
              <span className="hh-tx">{s.title}<small>{s.total ? `${s.total} leçons` : 'Formation'}</small></span>
              {s.duration && <span className="hh-chip" style={{ margin: 0 }}>{s.duration}</span>}
            </Link>
          ))}
        </div>
      )}
      <Link href="/dashboard/apprendre/formations" prefetch={false} className="hh-note hh-lvl">
        Niveau <b>{level.name}</b>{level.next ? ` · ${level.remaining} leçon${pl(level.remaining)} pour passer ${level.next}` : ''}
      </Link>
    </section>
  )
}

// ── Compte tout neuf ──────────────────────────────────────────────────────

export function NewHostHub(p: {
  greeting: string; firstName: string; dateLabel: string; inbox: Inbox
  steps: Array<{ label: string; hint: string; href: string; done: boolean }>
  starter: HubFormation[]; level: { name: string; next: string | null; remaining: number }
  days: string[]; today: string
  groupsCount: number
  news: HomeNews[]; lastSeen: string
}) {
  const cur = p.steps.findIndex(s => !s.done)
  const curStep = p.steps[cur >= 0 ? cur : 0]
  return (
    <div className="hh-grid is-new">
      <InlineStyle css={HH_CSS} />
      <Hero>
        <div className="hh-hero-top">
          <div className="hh-date">{p.dateLabel}</div>
          <h1 className="hh-h1">Bienvenue{p.firstName ? <> <em>{p.firstName}</em></> : null}</h1>
          <p className="hh-lead">Ton espace se remplit à mesure que tu avances. Trois étapes, et tu verras ici ta semaine, tes ménages et tes revenus.</p>
        </div>
        <div className="hh-hero-bottom">
          <div className="hh-step-k">Étape {Math.max(1, cur + 1)} sur {p.steps.length}</div>
          <div className="hh-hprog">{p.steps.map((s, k) => <i key={k} className={s.done || k === cur ? 'on' : undefined} />)}</div>
          <ol className="hh-steps">
            {p.steps.map((s, k) => (
              <li key={s.label} className={s.done ? 'done' : k === cur ? 'cur' : undefined}>
                <Link href={s.href} prefetch={false}>{k + 1}. {s.label}</Link>{k === cur && <span> · {s.hint}</span>}
              </li>
            ))}
          </ol>
          <Link href={curStep.href} prefetch={false} className="hh-cta y">{curStep.label} <ArrowRight size={14} weight="bold" /></Link>
          <div style={{ marginTop: 16 }}><MesPlateformesWidget variant="hero" initialData={p.inbox} /></div>
        </div>
      </Hero>

      <FormationCard f={p.starter[0] ?? null} level={p.level} suggestions={p.starter.slice(1)} i={1} starter />

      <section className="hh-c hh-a-week" style={{ ['--i' as string]: 2 }}>
        <Lab go={false}>Ma semaine</Lab>
        <div className="hh-ghost" aria-hidden>
          <WeekLanes days={p.days} today={p.today} rows={[{ logement: 'Mon logement', bars: [
            { id: 'g1', label: 'Voyageur', canal: 'direct', left: 2, width: 40, openStart: false, openEnd: false, arrivee: p.days[0], depart: p.days[3] },
            { id: 'g2', label: 'Airbnb', canal: 'airbnb', left: 58, width: 40, openStart: false, openEnd: false, arrivee: p.days[4], depart: p.days[6] },
          ], menages: [] }]} />
        </div>
        <div className="hh-ghost-foot">
          <p>Connecte ton calendrier Airbnb ou Booking : tes séjours et tes ménages s&apos;affichent ici tout seuls, logement par logement.</p>
          <Link href="/dashboard/logements" prefetch={false} className="hh-cta l"><CalendarCheck size={14} weight="bold" /> Connecter mon calendrier</Link>
        </div>
      </section>

      <section className="hh-c hh-a-voy" style={{ ['--i' as string]: 3 }}>
        <Lab go={false}>Trouver des voyageurs</Lab>
        <div className="hh-list">
          <a href={DRIING_URL} target="_blank" rel="noopener noreferrer" className="hh-row">
            <span className="hh-ic">D</span>
            <span className="hh-tx">Ta page de réservation en direct avec Driing<small>l&apos;outil que j&apos;ai co-fondé pour louer sans plateforme</small></span>
            <span className="hh-btn">Découvrir</span>
          </a>
          <Link href="/dashboard/visibilite/facebook" prefetch={false} className="hh-row">
            <span className="hh-ic"><FacebookLogo size={15} weight="bold" /></span>
            <span className="hh-tx">{p.groupsCount > 0 ? `${p.groupsCount} groupes Facebook de voyageurs` : 'Les groupes Facebook de voyageurs'}<small>avec des messages prêts à copier-coller</small></span>
            <span className="hh-btn">Voir</span>
          </Link>
          <Link href="/dashboard/visibilite/google" prefetch={false} className="hh-row">
            <span className="hh-ic"><GoogleLogo size={15} weight="bold" /></span>
            <span className="hh-tx">Ta fiche Google<small>pour être trouvé quand on cherche un logement dans ta ville</small></span>
            <span className="hh-btn">Vérifier</span>
          </Link>
        </div>
      </section>

      <ProCard i={4} />
      <NewsCard news={p.news} lastSeen={p.lastSeen} i={5} />

      <section className="hh-c hh-a-fin" style={{ ['--i' as string]: 6 }}>
        <Lab go={false}>Mes finances</Lab>
        <FinanceEmpty />
      </section>
    </div>
  )
}
