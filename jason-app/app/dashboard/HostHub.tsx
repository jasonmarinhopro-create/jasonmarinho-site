// Accueil hôte en grille (maquette 4 validée par Jason le 22/12/2026 : « le
// style, il est parfait ») : grande carte verte, à faire, formation, semaine en
// lignes par logement, révision, actualités, voyageurs, pro, finances. Deux
// états : compte qui tourne (HostHub) et compte tout neuf (NewHostHub), où
// chaque carte vide propose une action au lieu d'un zéro.

import Link from 'next/link'
import type { ReactNode } from 'react'
import { ArrowRight, ArrowUpRight, Check, Broom, Camera, Wrench, FacebookLogo, GoogleLogo, CalendarCheck, UploadSimple, Scales, Globe, MapPin, TrendUp, Newspaper, Signature, Wallet, ShieldCheck, IdentificationCard } from '@phosphor-icons/react/dist/ssr'
import InlineStyle from '@/components/ui/InlineStyle'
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

function NewsCard({ news, lastSeen, i }: { news: HomeNews[]; lastSeen: string; i: number }) {
  const [first, ...rest] = news
  const dateOf = (n: HomeNews) => n.published_at ?? n.created_at
  const fresh = (n: HomeNews) => (dateOf(n) ?? '') > lastSeen
  return (
    <section className="hh-c hh-a-news hh-link" style={{ ['--i' as string]: i }}>
      <Link href="/dashboard/actualites" prefetch={false} className="hh-cover" aria-label="S’informer : toutes les actualités" />
      <Lab>S&apos;informer</Lab>
      {!first ? (
        <p className="hh-note">Les nouveautés qui comptent pour les hôtes (règles, fiscalité, plateformes) s&apos;affichent ici.</p>
      ) : (
        <>
          <Link href={`/dashboard/actualites#actu-${first.id}`} prefetch={false} className="hh-int hh-une">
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
                <Link key={n.id} href={`/dashboard/actualites#actu-${n.id}`} prefetch={false} className="hh-int">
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

function ProCard({ i }: { i: number }) {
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
          {p.objectif ? (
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
        {p.weekEmpty && <p className="hh-note">Rien de prévu cette semaine : tes séjours et tes ménages s&apos;afficheront ici, logement par logement.</p>}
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

const HH_CSS = `
.hh-grid{display:grid;gap:10px;grid-template-columns:repeat(4,minmax(0,1fr));
 grid-template-areas:"hero hero learn learn" "hero hero learn learn" "week week week week" "rev rev news news" "voy voy voy pro" "fin fin fin fin"}
.hh-grid.has-todo{grid-template-areas:"hero hero todo todo" "hero hero learn learn" "week week week week" "rev rev news news" "voy voy voy pro" "fin fin fin fin"}
.hh-grid.is-new{grid-template-areas:"hero hero learn learn" "hero hero learn learn" "week week week week" "voy voy pro pro" "news news fin fin"}
.hh-a-hero{grid-area:hero}.hh-a-todo{grid-area:todo}.hh-a-learn{grid-area:learn}.hh-a-week{grid-area:week}.hh-a-rev{grid-area:rev}
.hh-a-news{grid-area:news}.hh-a-voy{grid-area:voy}.hh-a-pro{grid-area:pro}.hh-a-fin{grid-area:fin}
@media (max-width:1100px){
 .hh-grid,.hh-grid.has-todo{grid-template-columns:repeat(2,minmax(0,1fr));grid-template-areas:"hero hero" "todo todo" "learn learn" "week week" "rev rev" "news news" "voy voy" "pro pro" "fin fin"}
 .hh-grid:not(.has-todo){grid-template-areas:"hero hero" "learn learn" "week week" "rev rev" "news news" "voy voy" "pro pro" "fin fin"}
 .hh-grid.is-new{grid-template-areas:"hero hero" "learn learn" "week week" "voy voy" "pro news" "fin fin"}
}
@media (max-width:700px){
 .hh-grid,.hh-grid.has-todo,.hh-grid:not(.has-todo),.hh-grid.is-new{grid-template-columns:minmax(0,1fr);grid-template-areas:none}
 .hh-grid .hh-c{grid-area:auto}
}
.hh-c{display:block;background:var(--panel-bg);border:1px solid var(--panel-border);border-radius:20px;padding:20px;min-width:0;position:relative;overflow:hidden;
 color:var(--text);text-decoration:none;box-shadow:0 1px 2px rgba(0,0,0,.04),0 8px 24px rgba(0,0,0,.05);
 animation:hhUp .7s cubic-bezier(.2,.8,.2,1) both;animation-delay:calc(var(--i,0) * 70ms);
 transition:transform .35s cubic-bezier(.2,.8,.2,1),box-shadow .35s,border-color .35s}
a.hh-c:hover,.hh-link:hover{transform:translateY(-3px);box-shadow:0 18px 40px -22px rgba(0,60,45,.45);border-color:color-mix(in srgb,var(--accent-text) 30%,transparent)}
a.hh-c:focus-visible,.hh-cover:focus-visible,.hh-c a:focus-visible,.hh-c button:focus-visible{outline:2px solid var(--accent-text);outline-offset:2px}
@keyframes hhUp{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:none}}
.hh-cover{position:absolute;inset:0;z-index:1;border-radius:inherit}
.hh-int{position:relative;z-index:2}
.hh-c.hh-a-week{overflow:visible;z-index:3}
.hh-lab{display:flex;align-items:center;justify-content:space-between;gap:8px;font-size:12.5px;font-weight:500;color:var(--text-3)}
.hh-go{width:26px;height:26px;flex-shrink:0;border-radius:50%;display:flex;align-items:center;justify-content:center;background:var(--tile-bg);color:var(--accent-text);transition:background .25s,color .25s,transform .25s}
a.hh-c:hover .hh-go,.hh-link:hover .hh-go{background:var(--accent-text);color:var(--panel-bg);transform:rotate(-45deg)}
.hh-note{display:block;font-size:13px;color:var(--text-2);margin:10px 0 0;line-height:1.5;text-decoration:none}
.hh-small{display:block;font-size:12px;color:var(--text-3);margin:4px 0 0}
.hh-ct{font-family:var(--font-fraunces),serif;font-weight:400;font-size:19px;line-height:1.25;margin-top:12px;color:var(--text)}
.hh-big{font-family:var(--font-fraunces),serif;font-weight:300;font-size:44px;line-height:1;margin-top:14px;letter-spacing:-.02em;font-variant-numeric:tabular-nums}
.hh-big small{font-family:var(--font-outfit),sans-serif;font-size:13px;color:var(--text-3);margin-left:6px;letter-spacing:0}

.hh-hero{color:#fff;padding:30px;display:flex;flex-direction:column;justify-content:space-between;gap:24px;min-height:360px;border:none;
 background:radial-gradient(120% 90% at 100% 0%,rgba(255,213,107,.26),transparent 55%),linear-gradient(155deg,#0A5A4A 0%,#004C3F 45%,#00261F 100%)}
.hh-hero::after{content:"";position:absolute;width:420px;height:420px;right:-140px;bottom:-200px;border-radius:50%;border:1px solid rgba(255,255,255,.08);
 box-shadow:0 0 0 60px rgba(255,255,255,.025),0 0 0 120px rgba(255,255,255,.02);pointer-events:none}
.hh-hero-top,.hh-hero-bottom{position:relative;z-index:1}
.hh-date{font-size:13px;color:rgba(255,255,255,.62)}
.hh-h1{font-family:var(--font-fraunces),serif;font-weight:300;font-size:44px;margin:8px 0 0;line-height:1.05;letter-spacing:-.02em;color:#fff}
.hh-h1 em{font-style:italic;color:#FFD56B}
.hh-lead{margin:14px 0 0;font-size:15px;line-height:1.5;color:rgba(255,255,255,.8);max-width:460px}
.hh-live{display:inline-flex;align-items:center;gap:10px;margin-top:20px;padding:9px 16px 9px 13px;border-radius:999px;background:rgba(255,255,255,.1);font-size:13.5px;max-width:100%}
.hh-live b{font-weight:600}.hh-live em{font-style:normal;color:#FFD56B;font-weight:500}
.hh-pulse{width:9px;height:9px;flex-shrink:0;border-radius:50%;background:#7CE0B5;position:relative}
.hh-pulse::after{content:"";position:absolute;inset:-5px;border-radius:50%;border:2px solid #7CE0B5;animation:hhPing 1.8s ease-out infinite}
@keyframes hhPing{from{opacity:.8;transform:scale(.6)}to{opacity:0;transform:scale(1.8)}}
.hh-pill{transition:background .2s}.hh-pill:hover{background:rgba(255,255,255,.2) !important}
.hh-hstats{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:1px;background:rgba(255,255,255,.12);border-radius:14px;overflow:hidden}
.hh-hstats a{display:block;background:rgba(0,38,31,.55);padding:14px 16px;color:#fff;text-decoration:none;transition:background .25s;min-width:0}
.hh-hstats a:hover{background:rgba(0,38,31,.35)}
.hh-hstats small{display:block;font-size:12px;color:rgba(255,255,255,.58)}
.hh-hstats b{font-family:var(--font-fraunces),serif;font-weight:300;font-size:30px;display:block;margin-top:2px;font-variant-numeric:tabular-nums;white-space:nowrap}
.hh-hstats i{font-style:normal;font-size:12px;color:rgba(255,255,255,.72);display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.hh-goal{display:block;margin-top:16px;font-size:13px;color:rgba(255,255,255,.75);text-decoration:none}
.hh-goal-set{display:inline-flex;align-items:center;gap:6px;margin-top:14px;font-size:13px;color:rgba(255,255,255,.75);text-decoration:none}
.hh-goal-set:hover,.hh-goal:hover{color:#fff}
.hh-bar{display:block;height:6px;border-radius:9px;background:rgba(255,255,255,.14);margin-top:8px;overflow:hidden}
.hh-bar i,.hh-tr i{display:block;height:100%;border-radius:9px;background:#FFD56B;transform-origin:left;animation:hhGrow 1.1s .7s cubic-bezier(.2,.8,.2,1) both}
@keyframes hhGrow{from{transform:scaleX(0)}to{transform:none}}
.hh-step-k{font-size:12.5px;color:rgba(255,255,255,.7)}
.hh-hprog{display:flex;gap:6px;margin-top:10px}.hh-hprog i{flex:1;height:6px;border-radius:9px;background:rgba(255,255,255,.16)}.hh-hprog i.on{background:#FFD56B}
.hh-steps{list-style:none;padding:0;margin:16px 0 18px;display:flex;flex-direction:column;gap:6px;font-size:14px}
.hh-steps li{color:rgba(255,255,255,.55)}.hh-steps li a{color:inherit;text-decoration:none}
.hh-steps li.cur{color:#fff}.hh-steps li.cur a{font-weight:600}.hh-steps li.cur span{color:rgba(255,255,255,.6)}
.hh-steps li.done{text-decoration:line-through}

.hh-cta{display:inline-flex;align-items:center;gap:8px;font-weight:600;font-size:13.5px;padding:10px 16px;border-radius:999px;margin-top:12px;text-decoration:none;white-space:nowrap;transition:filter .2s,transform .2s}
.hh-cta:hover{filter:brightness(1.05);transform:translateY(-1px)}
.hh-cta.y{background:#FFD56B;color:#3A2C00;box-shadow:0 8px 20px -10px rgba(255,213,107,.8);margin-top:0}
.hh-cta.g{background:#004C3F;color:#fff}
.hh-cta.l{background:var(--accent-bg);color:var(--accent-text)}
.hh-list{display:flex;flex-direction:column;margin-top:8px}
.hh-row{display:flex;align-items:center;gap:12px;padding:11px 0;border-top:1px solid var(--line-soft);color:var(--text);text-decoration:none;font-size:14px}
.hh-row:first-child{border-top:none}
.hh-row:hover .hh-btn{background:var(--accent-text);color:var(--panel-bg)}
.hh-ic{width:32px;height:32px;border-radius:10px;flex-shrink:0;display:flex;align-items:center;justify-content:center;background:var(--tile-bg);color:var(--accent-text);font-size:13px;font-weight:700}
.hh-ic.y{background:rgba(255,213,107,.35);color:#7A5A00}
.hh-tx{flex:1;min-width:0}.hh-tx small{display:block;font-size:12.5px;color:var(--text-3);margin-top:1px}
.hh-btn{flex-shrink:0;font-size:12.5px;font-weight:600;color:var(--accent-text);background:var(--tile-bg);padding:7px 12px;border-radius:999px;transition:background .2s,color .2s}
.hh-chips{display:flex;gap:6px;flex-wrap:wrap;margin-top:12px}
.hh-chip{display:inline-flex;align-items:center;gap:6px;font-size:12px;padding:5px 10px;border-radius:999px;background:var(--tile-bg);color:var(--text-2);margin-top:10px}
.hh-chips .hh-chip{margin-top:0}
.hh-course{display:flex;gap:16px;align-items:center;margin-top:14px}
.hh-thumb{width:120px;height:84px;border-radius:14px;flex-shrink:0;position:relative;display:block;
 background:radial-gradient(80% 80% at 80% 10%,rgba(255,213,107,.45),transparent 60%),linear-gradient(150deg,#0A5A4A,#00261F)}
.hh-thumb::after{content:"";position:absolute;left:50%;top:50%;width:30px;height:30px;margin:-15px 0 0 -15px;border-radius:50%;background:rgba(255,255,255,.92);transition:transform .25s}
.hh-thumb::before{content:"";position:absolute;left:calc(50% - 4px);top:calc(50% - 7px);border-left:12px solid #004C3F;border-top:7px solid transparent;border-bottom:7px solid transparent;z-index:1}
.hh-thumb:hover::after{transform:scale(1.12)}
.hh-tr{display:block;height:6px;border-radius:9px;background:var(--tile-bg);margin-top:10px;overflow:hidden;max-width:260px}
.hh-tr i{background:var(--accent-text)}
.hh-lvl{margin-top:14px}.hh-lvl:hover{color:var(--accent-text)}
.hh-une{display:flex;flex-direction:column;gap:8px;margin-top:12px;padding:16px;border-radius:16px;text-decoration:none;color:#fff;
 background:radial-gradient(120% 100% at 100% 0%,rgba(255,213,107,.34),transparent 60%),linear-gradient(150deg,#0A5A4A,#00332A);transition:transform .25s}
.hh-une:hover{transform:translateY(-2px)}
.hh-une-top{display:flex;align-items:center;gap:8px;font-size:12px;color:rgba(255,255,255,.75);flex-wrap:wrap}
.hh-une-top b{color:#3A2C00;background:#FFD56B;padding:1px 7px;border-radius:6px;font-weight:600}
.hh-une-ic{width:28px;height:28px;border-radius:9px;display:flex;align-items:center;justify-content:center;background:rgba(255,255,255,.14);color:#FFD56B}
.hh-une strong{font-family:var(--font-fraunces),serif;font-weight:400;font-size:18px;line-height:1.3}
.hh-une-go{display:inline-flex;align-items:center;gap:6px;font-size:12.5px;font-weight:600;color:#FFD56B}
.hh-news{display:flex;flex-direction:column;margin-top:6px}
.hh-news a{display:flex;align-items:center;gap:12px;padding:10px 0;border-top:1px solid var(--line-soft);color:var(--text);text-decoration:none;font-size:14px;line-height:1.35}
.hh-news a:first-child{border-top:none}.hh-news a:hover{color:var(--accent-text)}
.hh-date-t{width:44px;flex-shrink:0;border-radius:11px;background:var(--tile-bg);color:var(--accent-text);text-align:center;font-size:10.5px;padding:5px 0;text-transform:lowercase}
.hh-date-t strong{display:block;font-family:var(--font-fraunces),serif;font-weight:400;font-size:18px;line-height:1.1}
.hh-trades{display:flex;flex-direction:column;gap:8px;margin-top:14px}
.hh-trades a{display:flex;align-items:center;gap:11px;padding:11px;border-radius:14px;background:var(--tile-bg);color:var(--text);text-decoration:none;font-size:14px;transition:transform .25s,background .25s,color .25s}
.hh-trades a:hover{transform:translateX(3px);background:#004C3F;color:#fff}
.hh-trades a:hover small{color:rgba(255,255,255,.72)}
.hh-trades a:hover .hh-trade-ic{background:#FFD56B;color:#3A2C00}
.hh-trade-ic{width:36px;height:36px;border-radius:11px;flex-shrink:0;display:flex;align-items:center;justify-content:center;background:var(--panel-bg);color:var(--accent-text);transition:background .25s,color .25s}
.hh-trade-go{flex-shrink:0;opacity:.6}
.hh-voyg{display:grid;grid-template-columns:minmax(0,2fr) minmax(0,3fr);gap:24px;margin-top:12px}
.hh-how{list-style:none;margin:14px 0 0;padding:0;display:flex;flex-direction:column;gap:10px;counter-reset:how}
.hh-how li{counter-increment:how;display:flex;gap:10px;align-items:center;font-size:13.5px;color:var(--text-2)}
.hh-how li::before{content:counter(how);width:24px;height:24px;flex-shrink:0;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:12px;font-weight:700;background:rgba(255,213,107,.4);color:#5C4400}
.hh-post{display:flex;flex-direction:column;gap:10px;min-width:0}
.hh-tabs{display:flex;gap:6px;flex-wrap:wrap}
.hh-tabs button{font:inherit;font-size:12.5px;padding:6px 12px;border-radius:999px;border:1px solid var(--border);background:transparent;color:var(--text-2);cursor:pointer}
.hh-tabs button.on{background:#004C3F;border:1px solid #004C3F;color:#fff}
.hh-area{width:100%;box-sizing:border-box;resize:vertical;font:inherit;font-size:13.5px;line-height:1.55;padding:12px 14px;border-radius:14px;border:1px solid var(--border);background:var(--bg);color:var(--text)}
.hh-area:focus{outline:2px solid var(--accent-text);outline-offset:1px}
.hh-free,.hh-groups{display:flex;gap:6px;flex-wrap:wrap;align-items:center;font-size:12.5px;color:var(--text-3)}
.hh-free button{display:inline-flex;align-items:center;gap:5px;font:inherit;font-size:12.5px;padding:5px 10px;border-radius:999px;border:1px dashed color-mix(in srgb,var(--accent-text) 45%,transparent);background:transparent;color:var(--accent-text);cursor:pointer}
.hh-free button:hover{background:var(--accent-bg)}
.hh-actions{display:flex;gap:8px;flex-wrap:wrap}
.hh-actions .hh-cta{margin-top:0;border:none;font-family:inherit;cursor:pointer}
.hh-groups a{display:inline-flex;align-items:center;gap:5px;max-width:100%;padding:5px 10px;border-radius:999px;background:var(--tile-bg);color:var(--accent-text);font-weight:600;text-decoration:none;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
.hh-day{position:absolute;top:0;bottom:0;display:flex;align-items:center;justify-content:center;border:none;background:transparent;color:transparent;cursor:pointer;padding:0;border-radius:8px}
.hh-day:hover,.hh-day.on,.hh-day:focus-visible{background:color-mix(in srgb,var(--accent-text) 10%,transparent);color:var(--accent-text)}
.hh-menu{position:absolute;bottom:calc(100% + 4px);z-index:8;display:flex;flex-direction:column;gap:2px;padding:8px;border-radius:14px;background:var(--panel-bg);border:1px solid var(--panel-border);box-shadow:0 18px 40px -16px rgba(0,40,30,.45);white-space:nowrap}
.hh-menu strong{font-size:12px;color:var(--text-3);padding:2px 8px 6px;font-weight:600}
.hh-menu button,.hh-menu a{display:flex;align-items:center;gap:8px;font:inherit;font-size:13px;padding:8px;border:none;border-radius:9px;background:transparent;color:var(--text);text-decoration:none;cursor:pointer;text-align:left}
.hh-menu button:hover,.hh-menu a:hover{background:var(--accent-bg);color:var(--accent-text)}
@media (max-width:700px){
 .hh-voyg{grid-template-columns:minmax(0,1fr)}
 .hh-menu{left:auto !important;right:0 !important}
}
.hh-faces{display:flex;margin:12px 0 6px}.hh-faces span{width:30px;height:30px;border-radius:50%;border:2px solid var(--panel-bg);margin-left:-8px;background:var(--accent-bg);color:var(--accent-text);font-size:11px;font-weight:700;display:flex;align-items:center;justify-content:center}.hh-faces span:first-child{margin-left:0}
.hh-empty{display:flex;flex-direction:column;align-items:flex-start;gap:6px;margin-top:12px}
.hh-et{font-family:var(--font-fraunces),serif;font-weight:400;font-size:19px;line-height:1.25}
.hh-empty p{margin:0;font-size:13px;color:var(--text-2);line-height:1.5;max-width:620px}
.hh-empty .hh-small{color:var(--text-3)}

.hh-gantt{margin-top:14px;display:grid;grid-template-columns:130px repeat(7,minmax(0,1fr));row-gap:8px;font-size:12px}
.hh-gh{text-align:center;color:var(--text-3);padding-bottom:4px;text-transform:lowercase}.hh-gh b{display:block;font-family:var(--font-fraunces),serif;font-weight:400;font-size:16px;color:var(--text)}
.hh-gh.on{color:var(--accent-text);font-weight:600}.hh-gh.on b{color:var(--accent-text)}
.hh-glog{display:flex;align-items:center;font-weight:600;font-size:12.5px;padding-right:8px;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.hh-lane{grid-column:2 / span 7;position:relative;height:38px;border-radius:10px;
 background:repeating-linear-gradient(90deg,var(--tile-bg) 0 calc(100% / 7 - 4px),transparent calc(100% / 7 - 4px) calc(100% / 7))}
.hh-todayline{position:absolute;top:-4px;height:calc(100% + 8px);width:2px;background:#FFD56B;border-radius:2px;z-index:1}
.hh-stay{position:absolute;top:5px;bottom:5px;border-radius:9px;color:#fff;font-size:12px;display:flex;align-items:center;padding:0 10px;overflow:hidden;white-space:nowrap;text-decoration:none;
 transform-origin:left;animation:hhGrow .9s cubic-bezier(.2,.8,.2,1) both;transition:filter .2s;z-index:2}
.hh-stay:hover,.hh-stay:focus-visible{filter:brightness(1.15)}
.hh-stay.os{border-top-left-radius:0;border-bottom-left-radius:0}.hh-stay.oe{border-top-right-radius:0;border-bottom-right-radius:0}
.hh-stay-t{overflow:hidden;text-overflow:ellipsis}
.hh-stay.c-direct{background:#004C3F}.hh-stay.c-airbnb{background:#2E7A66}.hh-stay.c-booking{background:#7FB3A3;color:#00261F}.hh-stay.c-autre{background:#9DB3AB;color:#00261F}
.hh-clean{position:absolute;top:50%;width:20px;height:20px;margin:-10px 0 0 -10px;border-radius:50%;background:var(--panel-bg);border:2px solid #E0A800;z-index:3;font-size:9.5px;display:flex;align-items:center;justify-content:center;color:#7A5A00;font-weight:700;text-decoration:none;transition:transform .2s}
.hh-clean:hover{transform:scale(1.15)}.hh-clean.done{background:#E0A800;color:#fff}
.hh-tip{position:absolute;bottom:calc(100% + 8px);transform:translateX(-50%);z-index:5;background:#00261F;color:#fff;border-radius:10px;padding:8px 11px;font-size:12px;line-height:1.45;white-space:nowrap;box-shadow:0 10px 24px -10px rgba(0,0,0,.45);pointer-events:none;display:flex;flex-direction:column;animation:hhTip .15s ease both}
.hh-tip.r{transform:translateX(50%)}
.hh-tip b{font-weight:600}.hh-tip span{color:rgba(255,255,255,.75)}
@keyframes hhTip{from{opacity:0}to{opacity:1}}
.hh-legend{display:flex;flex-wrap:wrap;align-items:center;gap:4px 14px;margin-top:14px;font-size:12px;color:var(--text-2)}
.hh-legend span::before{content:"";display:inline-block;width:7px;height:7px;border-radius:50%;margin-right:5px;background:var(--c)}
.hh-legend span.plain::before{display:none}
.hh-more{margin-left:auto;display:inline-flex;align-items:center;gap:5px;color:var(--accent-text);font-weight:600;text-decoration:none}
.hh-ghost{opacity:.45;filter:grayscale(1);pointer-events:none}
.hh-ghost-foot{display:flex;align-items:center;justify-content:space-between;gap:16px;flex-wrap:wrap;margin-top:14px}
.hh-ghost-foot p{margin:0;font-size:13px;color:var(--text-2);max-width:520px;line-height:1.5}
.hh-ghost-foot .hh-cta{margin-top:0}

.hh-finw{display:grid;grid-template-columns:minmax(0,.7fr) minmax(0,1.3fr);gap:28px;align-items:end}
.hh-cols{display:flex;align-items:flex-end;gap:8px;height:150px}
.hh-col{all:unset;flex:1;min-width:0;height:100%;display:flex;flex-direction:column;justify-content:flex-end;align-items:center;gap:6px;cursor:pointer;position:relative}
.hh-col > b{display:block;width:100%;border-radius:7px 7px 3px 3px;background:linear-gradient(180deg,#2E7A66,#004C3F);transform-origin:bottom;animation:hhRise .9s cubic-bezier(.2,.8,.2,1) both;transition:filter .2s}
.hh-col > b.cur{background:#FFD56B}.hh-col > b.fut{background:var(--tile-bg)}
.hh-col.on > b,.hh-col:hover > b{filter:brightness(1.18)}
.hh-col > span{font-size:11px;color:var(--text-3)}
@keyframes hhRise{from{transform:scaleY(0)}to{transform:none}}
.hh-ctip{position:absolute;bottom:calc(100% - 18px);left:calc(100% + 4px);z-index:5;background:#00261F;color:#fff;border-radius:10px;padding:8px 11px;font-size:12px;line-height:1.45;white-space:nowrap;display:flex;flex-direction:column;pointer-events:none;animation:hhTip .15s ease both}
.hh-ctip.r{left:auto;right:calc(100% + 4px)}
.hh-ctip strong{font-weight:600;color:#fff;font-size:12px}.hh-ctip span{color:rgba(255,255,255,.78);font-size:12px}

@media (max-width:700px){
 .hh-hero{padding:22px;min-height:0}.hh-h1{font-size:34px}
 .hh-hstats b{font-size:22px}.hh-hstats a{padding:12px 10px}.hh-hstats small,.hh-hstats i{font-size:11px}
 .hh-gantt{grid-template-columns:78px repeat(7,minmax(0,1fr))}.hh-glog{font-size:11px}.hh-stay-t{display:none}
 .hh-finw{grid-template-columns:minmax(0,1fr)}.hh-cols{gap:4px;height:120px}.hh-col > span{font-size:9.5px}
 .hh-course{flex-direction:column;align-items:flex-start}.hh-thumb{width:100%;height:110px}
 .hh-more{margin-left:0}
}
@media (prefers-reduced-motion:reduce){
 .hh-c,.hh-stay,.hh-col b,.hh-bar i,.hh-tr i,.hh-tip,.hh-ctip{animation:none !important}
 .hh-pulse::after{display:none}
 .hh-c,.hh-cta{transition:none}
}
`
