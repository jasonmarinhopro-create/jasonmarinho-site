'use client'

// Mes réservations (refonte du 23/12/2026, maquette validée par Jason) : la
// carte verte dit ce qui se passe maintenant, la liste suit la période
// choisie. Chaque chiffre n'apparaît qu'une fois.
import { useEffect, useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import dynamic from 'next/dynamic'
import {
  ArrowsCounterClockwise, Broom, CalendarBlank, DownloadSimple, FileText, Funnel, House, LinkSimple, MagnifyingGlass, Plus, Question, UserPlus, X,
} from '@phosphor-icons/react/dist/ssr'
import InlineStyle from '@/components/ui/InlineStyle'
import Select from '@/components/ui/Select'
import { useOpenFromUrl } from '@/lib/nav/use-open-from-url'
import { CANAL_LABEL, diffDays, shiftDay } from '@/lib/calendar/stays'
import { nowStats, periodStats, trackOf } from '@/lib/reservations/stats'
import type { MenageSlot } from '@/lib/menage/compute'
import type { VoyageurOption } from '@/app/dashboard/logements/[id]/QuickSejourModal'
import { CANAL_CSS } from '../calendrier/cal-css'
import { RESA_CSS } from './resa-css'
import ReservationSheet from './ReservationSheet'
import { canal, contractLabel, euros, frDate, needsContract, needsGuest, nightsOf, whenOf } from './resa'
import type { LogementLite, Platform, Reservation } from './types'

// Même modale que Contrats & paiements et la fiche logement
const QuickSejourModal = dynamic(() => import('@/app/dashboard/logements/[id]/QuickSejourModal'), { ssr: false })

type Period = 'upcoming' | 'past' | 'week' | 'month' | 'year' | 'all'
type SortKey = 'arrival-asc' | 'arrival-desc' | 'amount-desc' | 'nights-desc'
type TodoKey = 'voyageur' | 'contrat'

const PERIODS: Array<{ key: Period; label: string }> = [
  { key: 'upcoming', label: 'À venir' }, { key: 'week', label: 'Cette semaine' }, { key: 'month', label: 'Ce mois' },
  { key: 'past', label: 'Passées' }, { key: 'year', label: 'Cette année' }, { key: 'all', label: 'Toutes' },
]
const PLATFORMS: Platform[] = ['airbnb', 'booking', 'direct', 'driing', 'vrbo']
const DRIING = 'https://www.driing.co/?utm_source=guidhote.fr&utm_medium=app&utm_campaign=reservations'
const s = (n: number) => (n > 1 ? 's' : '')
const monthLabel = (ym: string) => { const t = frDate(`${ym}-15`, { month: 'long', year: 'numeric' }); return t.charAt(0).toUpperCase() + t.slice(1) }

interface Props {
  reservations: Reservation[]
  /** Logement choisi dans le menu, null = tous */
  scopeNom: string | null
  /** Un calendrier est déjà relié (à ce logement s'il y en a un de choisi) */
  connected: boolean
  scopeChip: React.ReactNode
  logements: LogementLite[]
  menageSlots: MenageSlot[]
  menageDoneIds: string[]
  voyageurs: VoyageurOption[]
  /** 'YYYY-MM-DD', heure de Paris, calculé côté serveur */
  today: string
}

export default function ReservationsView({ reservations, scopeNom, connected, scopeChip, logements, menageSlots, menageDoneIds, voyageurs, today }: Props) {
  // Modale : nouvelle réservation, ou voyageur d'une réservation synchronisée
  const [quick, setQuick] = useState<{ attach?: Reservation } | null>(null)
  // « Nouvelle réservation » du bouton + de la barre du bas (?new=1)
  useOpenFromUrl('1', () => setQuick({}))
  const [period, setPeriod] = useState<Period>('upcoming')
  const [platform, setPlatform] = useState<Platform | 'all'>('all')
  const [logementId, setLogementId] = useState<string | 'all'>('all')
  const [search, setSearch] = useState('')
  const [showSearch, setShowSearch] = useState(false)
  const [showFilters, setShowFilters] = useState(false)
  const [sort, setSort] = useState<SortKey>('arrival-asc')
  const [view, setView] = useState<'list' | 'table'>('list')
  const [selected, setSelected] = useState<Reservation | null>(null)
  const [todo, setTodo] = useState<TodoKey | null>(null)
  const listRef = useRef<HTMLElement>(null)

  useEffect(() => {
    if (!showFilters) return
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') setShowFilters(false) }
    document.addEventListener('keydown', key)
    return () => document.removeEventListener('keydown', key)
  }, [showFilters])

  const now = useMemo(() => nowStats(reservations, today), [reservations, today])
  const menages7 = useMemo(() => {
    const done = new Set(menageDoneIds), in7 = shiftDay(today, 6)
    return menageSlots.filter(m => m.date >= today && m.date <= in7 && !done.has(m.id)).length
  }, [menageSlots, menageDoneIds, today])
  const todos = useMemo(() => reservations
    .filter(r => needsGuest(r, today) || needsContract(r, today))
    .sort((a, b) => a.date_arrivee.localeCompare(b.date_arrivee)), [reservations, today])

  // Filtrage
  const filtered = useMemo(() => {
    let list = [...reservations]

    if (todo === 'voyageur') list = list.filter(r => needsGuest(r, today))
    else if (todo === 'contrat') list = list.filter(r => needsContract(r, today))
    // Période (à partir de la date du jour fournie par le serveur)
    else if (period === 'upcoming') list = list.filter(r => r.date_depart >= today)
    else if (period === 'past') list = list.filter(r => r.date_depart < today)
    else if (period === 'week') {
      const dow = (new Date(today + 'T12:00:00Z').getUTCDay() + 6) % 7
      const mStr = shiftDay(today, -dow), sStr = shiftDay(mStr, 6)
      list = list.filter(r => r.date_arrivee <= sStr && r.date_depart >= mStr)
    }
    else if (period === 'month') {
      const yMonth = today.slice(0, 7)
      list = list.filter(r => r.date_arrivee.startsWith(yMonth) || r.date_depart.startsWith(yMonth))
    }
    else if (period === 'year') {
      const y = today.slice(0, 4)
      list = list.filter(r => r.date_arrivee.startsWith(y) || r.date_depart.startsWith(y))
    }

    if (platform !== 'all') list = list.filter(r => r.platform === platform)
    if (logementId !== 'all') {
      // logement_id n'est pas persiste sur contracts/sejours → filtre par
      // NOM du logement (via lookup dans la liste des logements).
      const targetName = logements.find(l => l.id === logementId)?.nom
      list = list.filter(r => (targetName && r.logement_name === targetName) || r.logement_id === logementId)
    }

    if (search.trim()) {
      const q = search.trim().toLowerCase()
      list = list.filter(r =>
        r.voyageur_name.toLowerCase().includes(q) ||
        r.logement_name.toLowerCase().includes(q) ||
        (r.voyageur_email ?? '').toLowerCase().includes(q),
      )
    }

    list.sort((a, b) => {
      if (sort === 'arrival-asc')  return a.date_arrivee.localeCompare(b.date_arrivee)
      if (sort === 'arrival-desc') return b.date_arrivee.localeCompare(a.date_arrivee)
      if (sort === 'amount-desc')  return (b.montant ?? 0) - (a.montant ?? 0)
      if (sort === 'nights-desc')  return nightsOf(b) - nightsOf(a)
      return 0
    })

    return list
  }, [reservations, period, platform, logementId, search, sort, logements, today, todo])

  const stats = useMemo(() => periodStats(filtered), [filtered])

  // Regroupement par mois d'arrivée (tri par date seulement)
  const groups = useMemo(() => {
    if (sort !== 'arrival-asc' && sort !== 'arrival-desc') return [{ key: 'all', label: '', items: filtered }]
    const out: Array<{ key: string; label: string; items: Reservation[] }> = []
    for (const r of filtered) {
      const key = r.date_arrivee.slice(0, 7)
      let g = out[out.length - 1]
      if (!g || g.key !== key) { g = { key, label: monthLabel(key), items: [] }; out.push(g) }
      g.items.push(r)
    }
    return out
  }, [filtered, sort])

  function resetFilters() {
    setPeriod('upcoming'); setPlatform('all'); setLogementId('all'); setSearch(''); setSort('arrival-asc'); setTodo(null)
  }

  function showTodo(k: TodoKey) {
    setTodo(k); setSearch(''); setPlatform('all'); setLogementId('all'); setSort('arrival-asc')
    setTimeout(() => listRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 30)
  }

  function exportCSV() {
    const rows = [
      ['Voyageur', 'E-mail', 'Téléphone', 'Logement', 'Arrivée', 'Départ', 'Nuits', 'Montant', 'Plateforme', 'Statut contrat'],
      ...filtered.map(r => [
        r.voyageur_name,
        r.voyageur_email ?? '',
        r.voyageur_phone ?? '',
        r.logement_name,
        r.date_arrivee,
        r.date_depart,
        String(nightsOf(r)),
        r.montant != null ? String(r.montant) : '',
        CANAL_LABEL[canal(r)],
        r.contract_status ? contractLabel(r.contract_status) : '',
      ]),
    ]
    const csv = rows.map(row => row.map(c => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n')
    const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url; a.download = `reservations-${today}.csv`; a.click()
    URL.revokeObjectURL(url)
  }

  function startTour() {
    window.history.replaceState(null, '', '/dashboard/reservations?tour=1')
    window.dispatchEvent(new CustomEvent('jm-tour-open'))
  }

  const isNew = reservations.length === 0
  const active = (platform !== 'all' ? 1 : 0) + (logementId !== 'all' ? 1 : 0) + (sort !== 'arrival-asc' ? 1 : 0)
  const next = now.next
  const todoCount = (k: TodoKey) => todos.filter(r => (k === 'voyageur' ? needsGuest(r, today) : needsContract(r, today))).length

  return (
    <div className="jc-vars jr">
      <InlineStyle css={CANAL_CSS + RESA_CSS} />
      <div className="jr-top">
        {isNew ? (
          <section className="jr-c jr-hero">
            <div>{scopeChip}<div className="k">Mes réservations</div>{scopeNom ? <h1>Aucune réservation pour <em>{scopeNom}</em></h1> : <h1>Toutes tes réservations <em>au même endroit</em></h1>}</div>
            <p>{scopeNom && connected ? "Son calendrier est connecté : ses prochaines réservations s'afficheront ici." : 'Airbnb, Booking et tes réservations en direct : qui arrive, combien de nuits, pour quel montant.'}</p>
            <div className="jc-acts">
              {!(scopeNom && connected) && <Link prefetch={false} href="/dashboard/calendrier?connect=1" className="jc-cta y"><LinkSimple size={15} weight="bold" />{scopeNom ? 'Connecter un calendrier' : 'Connecter mon calendrier'}</Link>}
              <button type="button" className="jc-cta gl" onClick={() => setQuick({})}><Plus size={15} weight="bold" />Ajouter une réservation</button>
            </div>
          </section>
        ) : (
          <section className="jr-c jr-hero">
            <div>
              {scopeChip}
              <div className="k">Prochaine arrivée</div>
              {next ? (
                <>
                  <h1>{next.source === 'ical' ? <em>{next.voyageur_name}</em> : <><em>{next.voyageur_name}</em> arrive</>} {next.date_arrivee === today ? "aujourd'hui" : diffDays(today, next.date_arrivee) === 1 ? 'demain' : frDate(next.date_arrivee, { weekday: 'long', day: 'numeric', month: 'long' })}</h1>
                  <button type="button" className="jr-live" onClick={() => setSelected(next)}><House size={15} style={{ flex: 'none' }} /><span>{next.logement_name} · {nightsOf(next)} nuit{s(nightsOf(next))} · {CANAL_LABEL[canal(next)]}</span></button>
                </>
              ) : <h1>Aucune arrivée prévue</h1>}
            </div>
            <div className="jr-hs">
              {([[now.arrive, `arrive${now.arrive > 1 ? 'nt' : ''} aujourd'hui`], [now.part, `part${now.part > 1 ? 'ent' : ''} aujourd'hui`], [now.surPlace, 'sur place'], [now.arrivees7, `arrivée${s(now.arrivees7)} en 7 jours`]] as Array<[number, string]>).map(([n, l]) => <div key={l}><b>{n}</b>{l}</div>)}
            </div>
            <div className="jc-acts">
              <button type="button" className="jc-cta y" onClick={() => setQuick({})}><Plus size={15} weight="bold" />Nouvelle réservation</button>
              <Link href="/dashboard/calendrier/menage" className="jc-cta gl"><Broom size={15} weight="bold" />{menages7 > 0 ? `${menages7} ménage${s(menages7)} en 7 jours` : 'Planning ménage'}</Link>
            </div>
          </section>
        )}

        {isNew ? (
          <section className="jr-c">
            <div className="jc-lab">Trois façons de la remplir</div>
            <div className="jc-row"><span className="jc-ic"><CalendarBlank size={16} /></span><span className="jc-x">Ton calendrier Airbnb ou Booking<small>tes séjours arrivent tout seuls</small></span><Link prefetch={false} className="jc-b" href="/dashboard/calendrier?connect=1">Connecter</Link></div>
            <div className="jc-row"><span className="jc-ic"><House size={16} /></span><span className="jc-x">Tes réservations en direct avec Driing<small>ton site de réservation, dont je suis co-fondateur</small></span><a className="jc-b" href={DRIING} target="_blank" rel="noopener">Découvrir</a></div>
            <div className="jc-row"><span className="jc-ic"><Plus size={16} /></span><span className="jc-x">À la main<small>un voyageur, un logement, deux dates</small></span><button type="button" className="jc-b" onClick={() => setQuick({})}>Ajouter</button></div>
          </section>
        ) : (
          <section className="jr-c">
            <div className="jc-lab">{todos.length > 0 ? `À compléter · ${todos.length} réservation${s(todos.length)}` : 'À compléter'}</div>
            {todos.length === 0 && <p className="jr-ex">Rien à compléter : tes réservations à venir ont leur voyageur.</p>}
            {todos.slice(0, 3).map(r => needsGuest(r, today) ? (
              <div className="jc-row" key={r.id}><span className="jc-ic w"><UserPlus size={16} /></span><span className="jc-x">Qui vient {frDate(r.date_arrivee, { weekday: 'long', day: 'numeric', month: 'long' })} ?<small>{CANAL_LABEL[canal(r)]} · {r.logement_name} · {nightsOf(r)} nuit{s(nightsOf(r))}</small></span><button type="button" className="jc-b" onClick={() => setQuick({ attach: r })}>Ajouter</button></div>
            ) : (
              <div className="jc-row" key={r.id}><span className="jc-ic w"><FileText size={16} /></span><span className="jc-x">Contrat de {r.voyageur_name}<small>Direct · {r.logement_name} · {frDate(r.date_arrivee)}</small></span><Link prefetch={false} className="jc-b" href={`/dashboard/voyageurs/${r.voyageur_id}?contract=${r.sourceId}`}>Créer</Link></div>
            ))}
            {todos.length > 3 && (
              <div className="jc-acts" style={{ marginTop: 8, gap: 18 }}>
                {todoCount('voyageur') > 0 && <button type="button" className="jc-lnk" onClick={() => showTodo('voyageur')}>{todoCount('voyageur')} sans voyageur</button>}
                {todoCount('contrat') > 0 && <button type="button" className="jc-lnk" onClick={() => showTodo('contrat')}>{todoCount('contrat')} sans contrat</button>}
              </div>
            )}
          </section>
        )}
      </div>

      <section className="jr-c" ref={listRef} style={{ scrollMarginTop: 'calc(var(--header-h) + 10px)' }}>
        <div className="jr-tb" data-tour="resa-filtres">
          <div className="jr-pls" role="group" aria-label="Période">
            {todo ? <button type="button" className="on" onClick={() => setTodo(null)}>{todo === 'voyageur' ? 'Sans voyageur' : 'Directes sans contrat'} <X size={12} weight="bold" style={{ marginLeft: 6, verticalAlign: -1 }} aria-label="Retirer ce filtre" /></button>
              : PERIODS.map(p => <button key={p.key} type="button" className={period === p.key ? 'on' : ''} aria-pressed={period === p.key} onClick={() => setPeriod(p.key)}>{p.label}</button>)}
          </div>
          <div className="jr-tools">
            <div className="jc-seg" role="group" aria-label="Affichage">
              <button type="button" className={view === 'list' ? 'on' : ''} aria-pressed={view === 'list'} onClick={() => setView('list')}>Liste</button>
              <button type="button" className={view === 'table' ? 'on' : ''} aria-pressed={view === 'table'} onClick={() => setView('table')}>Tableau</button>
            </div>
            <button type="button" className={`jc-rb${showSearch ? ' on' : ''}`} aria-expanded={showSearch} title="Rechercher" aria-label="Rechercher" onClick={() => { setShowSearch(v => !v); if (showSearch) setSearch('') }}><MagnifyingGlass size={18} /></button>
            <button type="button" className={`jc-rb${showFilters || active ? ' on' : ''}`} aria-expanded={showFilters} title="Filtrer et trier" aria-label="Filtrer et trier" onClick={() => setShowFilters(v => !v)}><Funnel size={18} weight={active ? 'fill' : 'regular'} /></button>
            <button type="button" className="jc-rb" title="Exporter en CSV les réservations affichées" aria-label="Exporter en CSV" onClick={exportCSV}><DownloadSimple size={18} /></button>
            <button type="button" className="jc-rb" title="Comment ça marche" aria-label="Comment ça marche" onClick={startTour}><Question size={18} /></button>
          </div>
        </div>
        {showSearch && <input className="jc-in" style={{ marginTop: 10 }} autoFocus value={search} onChange={e => setSearch(e.target.value)} placeholder="Voyageur, logement, e-mail…" aria-label="Rechercher une réservation" />}
        {showFilters && (
          <div className="jc-acts" style={{ marginTop: 10, alignItems: 'center' }}>
            <Select<Platform | 'all'> value={platform} onChange={setPlatform} ariaLabel="Filtrer par plateforme" options={[{ value: 'all', label: 'Toutes plateformes' }, ...PLATFORMS.map(p => ({ value: p, label: CANAL_LABEL[p] }))]} />
            {logements.length > 1 && !scopeNom && <Select value={logementId} onChange={setLogementId} ariaLabel="Filtrer par logement" options={[{ value: 'all', label: 'Tous logements' }, ...logements.map(l => ({ value: l.id, label: l.nom }))]} />}
            <Select<SortKey> value={sort} onChange={setSort} ariaLabel="Trier par" options={[
              { value: 'arrival-asc', label: 'Arrivée la plus proche' }, { value: 'arrival-desc', label: 'Arrivée la plus lointaine' },
              { value: 'amount-desc', label: 'Plus gros montant' }, { value: 'nights-desc', label: 'Plus long séjour' },
            ]} />
            {active > 0 && <button type="button" className="jc-lnk" onClick={resetFilters}><ArrowsCounterClockwise size={14} weight="bold" />Réinitialiser</button>}
          </div>
        )}

        {filtered.length > 0 && (
          <div className="jr-sts" data-tour="resa-kpis">
            <div><b>{stats.total}</b>réservation{s(stats.total)}</div>
            <div><b>{stats.nights}</b>nuit{s(stats.nights)}</div>
            <div><b>{euros(Math.round(stats.revenue))}</b>{stats.unknown > 0 ? `hors ${stats.unknown} sans montant` : 'de montant'}</div>
            <div><b>{stats.avg != null ? euros(stats.avg) : '-'}</b>par nuit en moyenne</div>
          </div>
        )}

        {isNew ? (
          <>
            <div className="jr-ghost" aria-hidden><Group label={monthLabel(today.slice(0, 7))} items={examples(today)} today={today} /></div>
            <p className="jr-ex">Exemple : une ligne par séjour, placée sur le mois.</p>
          </>
        ) : filtered.length === 0 ? (
          <div className="jr-ex">Aucune réservation ne correspond. Change la période ou retire un filtre.<br /><button type="button" className="jc-lnk" onClick={resetFilters}><ArrowsCounterClockwise size={14} weight="bold" />Réinitialiser les filtres</button></div>
        ) : view === 'table' ? (
          <div className="jr-tbl"><table>
            <thead><tr><th>Voyageur</th><th>Logement</th><th>Arrivée</th><th>Départ</th><th className="r jr-hide">Nuits</th><th className="jr-hide">Provenance</th><th className="jr-hide">Statut</th><th className="r">Montant</th></tr></thead>
            <tbody>{filtered.map(r => (
              <tr key={r.id} onClick={() => setSelected(r)}>
                <td><button type="button">{r.voyageur_name}</button></td><td>{r.logement_name}</td><td>{frDate(r.date_arrivee)}</td><td>{frDate(r.date_depart)}</td>
                <td className="r jr-hide">{nightsOf(r)}</td><td className="jr-hide"><i className={`c-${canal(r)}`} />{CANAL_LABEL[canal(r)]}</td><td className="jr-hide">{whenOf(r, today)}</td><td className="r">{r.montant != null ? euros(r.montant) : 'inconnu'}</td>
              </tr>
            ))}</tbody>
          </table></div>
        ) : groups.map(g => <Group key={g.key} label={g.label} items={g.items} today={today} onOpen={setSelected} />)}
      </section>

      {selected && (
        <ReservationSheet r={selected} today={today} logementId={logements.find(l => l.nom === selected.logement_name)?.id ?? null}
          onClose={() => setSelected(null)} onGuest={r => { setSelected(null); setQuick({ attach: r }) }} />
      )}
      {quick && (
        <QuickSejourModal voyageurs={voyageurs} logements={logements} onClose={() => setQuick(null)}
          {...(quick.attach ? {
            defaults: { logementNom: quick.attach.logement_name, dateArrivee: quick.attach.date_arrivee, dateDepart: quick.attach.date_depart },
            platform: quick.attach.platform === 'airbnb' || quick.attach.platform === 'booking' || quick.attach.platform === 'vrbo' ? quick.attach.platform : undefined,
          } : scopeNom ? { defaults: { logementNom: scopeNom } } : {})} />
      )}
    </div>
  )
}

/** Un mois : une ligne par séjour, placée sur les jours du mois */
function Group({ label, items, today, onOpen }: { label: string; items: Reservation[]; today: string; onOpen?: (r: Reservation) => void }) {
  const total = items.reduce((t, r) => t + (r.montant ?? 0), 0)
  const len = items.length ? trackOf(items[0]).len : 31
  return (
    <div>
      {label && (
        <div className="jr-mh">
          <h3>{label}<small>{items.length} séjour{s(items.length)}{total > 0 && ` · ${euros(Math.round(total))}`}</small></h3>
          <div className="jr-sc" aria-hidden>{[1, 8, 15, 22, 29].filter(d => d <= len).map(d => <span key={d} style={{ left: `${((d - 0.5) / len) * 100}%` }}>{d}</span>)}</div>
        </div>
      )}
      {items.map(r => {
        const t = trackOf(r), n = nightsOf(r), end = t.left + t.width
        const here = r.date_arrivee <= today && r.date_depart >= today
        const at = r.date_arrivee.slice(0, 7) === today.slice(0, 7) ? ((Number(today.slice(8)) - 0.5) / t.len) * 100 : null
        return (
          <button type="button" className="jr-r" key={r.id} onClick={() => onOpen?.(r)} tabIndex={onOpen ? undefined : -1}>
            <span className={`jc-dt${here ? ' now' : ''}`}>{frDate(r.date_arrivee, { weekday: 'short' })}<b>{Number(r.date_arrivee.slice(8))}</b>{frDate(r.date_arrivee, { month: 'short' })}</span>
            <span className="jr-nm">{r.voyageur_name}<small>{r.logement_name} · {CANAL_LABEL[canal(r)]}<i> · {n} nuit{s(n)}</i></small></span>
            <span className="jr-tk">
              <span className={`b c-${canal(r)}${t.open ? ' oe' : ''}`} style={{ left: `${t.left}%`, width: `${t.width}%` }} />
              <em style={t.left > 50 ? { right: `${100 - t.left}%`, paddingRight: 7 } : { left: `${end}%`, paddingLeft: 7 }}>{n} nuit{s(n)}</em>
              {at != null && <span className="n" style={{ left: `${at}%` }} />}
            </span>
            <span className="jr-mt">{r.montant != null ? euros(r.montant) : <small>inconnu</small>}</span>
            <span className="jr-en">{needsGuest(r, today) ? <span className="jc-tag"><UserPlus size={13} />Voyageur à ajouter</span> : needsContract(r, today) ? <span className="jc-tag"><FileText size={13} />Contrat à créer</span> : whenOf(r, today)}</span>
          </button>
        )
      })}
    </div>
  )
}

/** Lignes d'exemple d'un compte neuf */
function examples(today: string): Reservation[] {
  const at = (d: number) => `${today.slice(0, 7)}-${String(d).padStart(2, '0')}`
  return ([[5, 9, 'direct', 360], [12, 17, 'airbnb', null], [20, 26, 'booking', null]] as Array<[number, number, Platform, number | null]>).map(([a, b, p, m], i) => ({
    id: `ex-${i}`, source: 'sejour', sourceId: '', voyageur_id: null, voyageur_name: 'Exemple', voyageur_email: null, voyageur_phone: null, logement_id: null,
    logement_name: 'Ton logement', date_arrivee: at(a), date_depart: at(b), montant: m, nb_voyageurs: null, platform: p, contract_status: null, payment_status: null, checklist_status: null,
  }))
}
