'use client'

// Mes voyageurs (refonte du 23/12/2026, maquette validée par Jason) : la carte
// verte montre ceux qui reviennent, « À régler » se règle sur place, puis le
// carnet en Liste, en Cartes ou en Tableau (Jason tient à garder les cartes).
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import {
  AddressBook, CalendarBlank, Check, Envelope, Faders, FileText, Globe, IdentificationCard, Link as LinkIcon, MagnifyingGlass, Phone, Plus, PushPin, Question, SortAscending, Star, UsersThree, Warning, X,
} from '@phosphor-icons/react/dist/ssr'
import InlineStyle from '@/components/ui/InlineStyle'
import { useConfirm } from '@/components/ui/ConfirmDialog'
import { useOpenFromUrl } from '@/lib/nav/use-open-from-url'
import { shiftDay } from '@/lib/calendar/stays'
import { ignoreDeclaration, markDeclarationDone } from '@/lib/declarations/actions'
import {
  DEFAULT_FILTERS, FILTERS, SORTS, STATUS_LABEL, fullName, groupByMoment, initials, missingNationality, momentOf, regulars, searchVoyageurs,
  sortVoyageurs, sourceLabel, statusOf, totalOf, whenLabel, flagSeen, enTrop, todoLien, ORDRE_KEY, todoContact, todoFlagged, todoNationality, type ARegler, type FilterKey, type ReglerKey, type SortKey, type Voyageur,
} from '@/lib/voyageurs/carnet'
import { CANAL_CSS } from '../calendrier/cal-css'
import { RESA_CSS } from '../reservations/resa-css'
import { euros, frDate } from '../reservations/resa'
import { deleteVoyageur, setARegler, setCheckinExpectedCount, updateVoyageur } from './actions'
import NationaliteInput, { natName } from './NationaliteInput'
import NewsletterCard from './NewsletterCard'
import VoyageurForm from './VoyageurForm'
import VoyageurSheet from './VoyageurSheet'
import { VOY_CSS } from './voy-css'

const FILTERS_LS_KEY = 'jm-voyageurs-filters'
const VIEW_LS_KEY = 'jm-voyageurs-vue'
const PAGE = 40
type View = 'liste' | 'cartes' | 'tableau'
const VIEWS: { key: View; label: string }[] = [{ key: 'liste', label: 'Liste' }, { key: 'cartes', label: 'Cartes' }, { key: 'tableau', label: 'Tableau' }]
const s = (n: number) => (n > 1 ? 's' : '')
/** Couleur de la pastille, toujours la même pour une personne */
const tone = (id: string) => { let h = 0; for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) >>> 0; return h % 3 }

export type DeclTodo = { id: string; voyageur_nom: string; logement_nom: string | null; date_arrivee: string }

interface Props {
  voyageurs: Voyageur[]
  /** Logement choisi dans le menu, null = tous */
  scopeNom?: string | null
  scopeChip?: React.ReactNode
  tableReady: boolean
  declarations?: { count: number; items: DeclTodo[] }
  /** 'YYYY-MM-DD' à Paris, calculé côté serveur (évite l'écart serveur / navigateur) */
  today: string
}

export default function VoyageursView({ voyageurs: fromServer, scopeNom, scopeChip, tableReady, declarations = { count: 0, items: [] }, today }: Props) {
  const router = useRouter()
  // Les contrats ont leur propre page : les anciens liens #contrats y mènent
  useEffect(() => {
    if (window.location.hash === '#contrats') router.replace('/dashboard/contrats')
  }, [router])
  const { confirm, dialog: confirmDialog } = useConfirm()
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState<'all' | FilterKey>('all')
  const [sortBy, setSortBy] = useState<SortKey>('sejour')
  const [view, setView] = useState<View>('liste')
  const [visible, setVisible] = useState<FilterKey[]>(DEFAULT_FILTERS)
  const [pop, setPop] = useState<'tri' | 'filtres' | null>(null)
  const [limit, setLimit] = useState(PAGE)
  const [openId, setOpenId] = useState<string | null>(null)
  const [form, setForm] = useState<{ id: string | null } | null>(null)
  const [nats, setNats] = useState<Record<string, string>>({})
  const [gone, setGone] = useState<string[]>([])
  const [passed, setPassed] = useState<Record<string, ARegler>>({})
  const [prevus, setPrevus] = useState<Record<string, number>>({})
  const [declGone, setDeclGone] = useState<string[]>([])
  const [error, setError] = useState('')
  const listRef = useRef<HTMLElement>(null)
  const toolsRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    try {
      const f = JSON.parse(localStorage.getItem(FILTERS_LS_KEY) ?? 'null')
      if (Array.isArray(f)) setVisible(f.filter((k): k is FilterKey => FILTERS.some(d => d.key === k)))
      const v = localStorage.getItem(VIEW_LS_KEY)
      if (VIEWS.some(x => x.key === v)) setView(v as View)
    } catch { /* stockage indisponible : on garde le défaut */ }
  }, [])
  const store = (k: string, v: string) => { try { localStorage.setItem(k, v) } catch { /* stockage indisponible */ } }

  useEffect(() => {
    if (!pop) return
    const down = (e: MouseEvent) => { if (!toolsRef.current?.contains(e.target as Node)) setPop(null) }
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') setPop(null) }
    document.addEventListener('mousedown', down); document.addEventListener('keydown', key)
    return () => { document.removeEventListener('mousedown', down); document.removeEventListener('keydown', key) }
  }, [pop])

  // Ce que l'hôte vient de faire s'affiche tout de suite, avant le serveur
  const voyageurs = useMemo(() => fromServer.filter(v => !gone.includes(v.id)).map(v => (nats[v.id] && !v.nationalite ? { ...v, nationalite: nats[v.id] } : v)).map(v => (passed[v.id] ? { ...v, aRegler: { ...v.aRegler, ...passed[v.id] } } : v)).map(v => (prevus[v.id] ? { ...v, checkin_expected_count: prevus[v.id] } : v)), [fromServer, gone, nats, passed, prevus])

  const openAdd = useCallback(() => { setOpenId(null); setForm({ id: null }) }, [])
  // « Ajouter un voyageur » du bouton + de la barre du bas (?new=1)
  useOpenFromUrl('1', openAdd)
  const closeSheet = useCallback(() => setOpenId(null), [])
  const closeForm = useCallback(() => setForm(null), [])

  const matching = useMemo(() => {
    const def = filter === 'all' ? null : FILTERS.find(d => d.key === filter)
    return sortVoyageurs(searchVoyageurs(def ? voyageurs.filter(v => def.test(v, today)) : voyageurs, search), sortBy, today)
  }, [voyageurs, filter, search, sortBy, today])
  // « Précédent / suivant » de la fiche complète suit l'ordre affiché ici
  useEffect(() => { try { sessionStorage.setItem(ORDRE_KEY, JSON.stringify(matching.map(v => v.id))) } catch { /* stockage indisponible */ } }, [matching])
  useEffect(() => { setLimit(PAGE) }, [filter, search, sortBy, view])

  function pickView(v: View) { setView(v); store(VIEW_LS_KEY, v) }
  function toggleFilter(key: FilterKey) {
    const next = visible.includes(key) ? visible.filter(k => k !== key) : [...visible, key]
    setVisible(next); store(FILTERS_LS_KEY, JSON.stringify(next))
    if (!next.includes(key) && filter === key) setFilter('all')
  }
  function showFilter(key: FilterKey) {
    setFilter(key); setSearch('')
    setTimeout(() => listRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 30)
  }

  async function saveNat(v: Voyageur, code: string) {
    setError(''); setNats(x => ({ ...x, [v.id]: code }))
    const undo = (msg: string) => { setNats(x => { const { [v.id]: _, ...rest } = x; return rest }); setError(msg) }
    try {
      const res = await updateVoyageur(v.id, { prenom: v.prenom, nom: v.nom, nationalite: code })
      if (res.error) undo(`La nationalité de ${fullName(v)} n'a pas été enregistrée. Réessaie.`)
    } catch { undo(`La nationalité de ${fullName(v)} n'a pas été enregistrée. Vérifie ta connexion et réessaie.`) }
  }

  /** Passe une ligne de « À régler » ('' la remet) */
  async function passer(v: Voyageur, key: ReglerKey, value: string) {
    const before = passed[v.id]?.[key] ?? v.aRegler?.[key] ?? ''
    const put = (x: string) => setPassed(p => ({ ...p, [v.id]: { ...p[v.id], [key]: x } }))
    setError(''); put(value)
    const undo = () => { put(before); setError("Ce n'est pas passé. Vérifie ta connexion et réessaie.") }
    try { if ((await setARegler(v.id, key, value || null)).error) undo() } catch { undo() }
  }
  /** « C'est prévu » : le nombre déclaré devient le nombre attendu */
  async function garderNombre(v: Voyageur, n: number) {
    setError(''); setPrevus(x => ({ ...x, [v.id]: n }))
    const undo = () => { setPrevus(x => { const { [v.id]: _, ...rest } = x; return rest }); setError("Ce n'est pas passé. Vérifie ta connexion et réessaie.") }
    try { if ((await setCheckinExpectedCount(v.id, n)).error) undo() } catch { undo() }
  }
  async function passerDecl(d: DeclTodo, done: boolean) {
    setError(''); setDeclGone(x => [...x, d.id])
    const undo = () => { setDeclGone(x => x.filter(i => i !== d.id)); setError(`La déclaration de ${d.voyageur_nom} n'a pas été mise à jour. Réessaie.`) }
    try { if ((await (done ? markDeclarationDone(d.id) : ignoreDeclaration(d.id))).error) undo() } catch { undo() }
  }

  async function remove(v: Voyageur) {
    const n = v.sejours.length
    if (!(await confirm({
      title: `Supprimer ${fullName(v)} ?`, confirmLabel: 'Supprimer', danger: true,
      message: n > 0 ? `Ses ${n} séjour${s(n)} seront aussi supprimé${s(n)}, avec leurs montants dans tes revenus. C'est définitif.` : "C'est définitif.",
    }))) return
    setError(''); setOpenId(null); setGone(x => [...x, v.id])
    const undo = () => { setGone(x => x.filter(i => i !== v.id)); setError(`${fullName(v)} n'a pas été supprimé. Réessaie.`) }
    try { if ((await deleteVoyageur(v.id)).error) undo() } catch { undo() }
  }

  function startTour() {
    window.history.replaceState(null, '', '/dashboard/voyageurs?tour=1')
    window.dispatchEvent(new CustomEvent('jm-tour-open'))
  }

  if (!tableReady) {
    return (
      <div className="jc-vars jr"><InlineStyle css={CANAL_CSS + RESA_CSS + VOY_CSS} />
        <section className="jr-c"><h1 style={{ font: '400 21px/1.2 var(--font-fraunces), serif', margin: '0 0 6px' }}>Mes voyageurs</h1>La liste des voyageurs est indisponible pour le moment. Réessaie dans quelques minutes ou préviens Jason.</section>
      </div>
    )
  }

  const isNew = voyageurs.length === 0
  const best = regulars(voyageurs)
  const decls = declarations.items.filter(d => !declGone.includes(d.id))
  const declCount = declarations.count - (declarations.items.length - decls.length)
  const noNat = sortVoyageurs(voyageurs.filter(v => todoNationality(v, today)), 'sejour', today)
  const flagged = voyageurs.filter(todoFlagged)
  const noContact = sortVoyageurs(voyageurs.filter(v => todoContact(v, today)), 'sejour', today)
  const trop = voyageurs.flatMap(v => { const g = enTrop(v, today); return g ? [{ v, g }] : [] })
  const liens = sortVoyageurs(voyageurs.filter(v => todoLien(v, today)), 'sejour', today)
  const arrivees = sortVoyageurs(voyageurs.filter(v => momentOf(v.sejours, today).moment === 'venir'), 'sejour', today).slice(0, 3)
  const hasTodo = trop.length > 0 || liens.length > 0 || declCount > 0 || noNat.length > 0 || flagged.length > 0 || noContact.length > 0
  const opened = openId ? voyageurs.find(v => v.id === openId) ?? null : null
  const editing = form?.id ? voyageurs.find(v => v.id === form.id) ?? null : null
  const shown = matching.slice(0, limit)
  const groups = sortBy === 'sejour' ? groupByMoment(matching, today, limit) : null
  const props = { today, onOpen: (v: Voyageur) => setOpenId(v.id) }
  const renderItems = (items: Voyageur[]) => view === 'cartes'
    ? <div className="jv-ks">{items.map(v => <Carte key={v.id} v={v} {...props} />)}</div>
    : <>{items.map(v => <Ligne key={v.id} v={v} {...props} />)}</>

  return (
    <div className="jc-vars jr">
      <InlineStyle css={CANAL_CSS + RESA_CSS + VOY_CSS} />
      {confirmDialog}
      <div className="jr-top">
        <section className="jr-c jr-hero">
          {scopeChip}
          {isNew ? (scopeNom ? <h1>Aucun voyageur pour <em>{scopeNom}</em></h1> : <h1>Garde le contact <em>après le séjour</em></h1>)
            : best.length > 0 ? <h1>{best.length} voyageur{s(best.length)} <em>{best.length > 1 ? 'reviennent' : 'revient'} chez toi</em></h1>
              : <h1>{voyageurs.length} voyageur{s(voyageurs.length)} <em>dans ton carnet</em></h1>}
          {isNew ? <p>Coordonnées, séjours, nationalité : de quoi faire tes déclarations et faire revenir les meilleurs en direct.</p>
            : best.length > 0 ? (
              <div className="jv-fav">{best.slice(0, 3).map((v, i) => (
                <button type="button" key={v.id} onClick={() => setOpenId(v.id)}>
                  <span className={`jv-av b${i}`} aria-hidden>{initials(v)}</span><span className="jc-x" style={{ fontWeight: 600 }}>{fullName(v)}</span>
                  <Pips n={v.sejours.length} /><span className="n">{v.sejours.length} séjours</span>
                </button>
              ))}</div>
            ) : <p>Dès qu&apos;un voyageur revient, il s&apos;affiche ici.</p>}
          <div className="jc-acts">
            <button type="button" className="jc-cta y" onClick={openAdd} data-tour="voyageur-create"><Plus size={15} weight="bold" />Ajouter un voyageur</button>
            <Link href="/dashboard/voyageurs/declarations" className="jc-cta gl"><IdentificationCard size={16} weight="bold" />Déclarations</Link>
          </div>
        </section>

        {isNew ? (
          <section className="jr-c">
            <div className="jc-lab">Trois façons de le remplir</div>
            <div className="jc-row"><span className="jc-ic"><Plus size={16} /></span><span className="jc-x">À la main<small>prénom, nom, contact, nationalité</small></span><button type="button" className="jc-b" onClick={openAdd}>Ajouter</button></div>
            <div className="jc-row"><span className="jc-ic"><CalendarBlank size={16} /></span><span className="jc-x">Depuis une réservation Airbnb ou Booking<small>ouvre-la, puis « Ajouter le voyageur »</small></span><Link className="jc-b" href="/dashboard/reservations" aria-label="Ouvrir Mes réservations">Ouvrir</Link></div>
            <div className="jc-row"><span className="jc-ic"><FileText size={16} /></span><span className="jc-x">Avec une réservation directe<small>le voyageur, son séjour et son contrat en une fois</small></span><Link className="jc-b" href="/dashboard/contrats" aria-label="Ouvrir Contrats et paiements">Créer</Link></div>
          </section>
        ) : !hasTodo ? (
          <section className="jr-c">
            <div className="jc-row"><span className="jc-ic"><Check size={16} weight="bold" /></span><span className="jc-x" style={{ fontWeight: 600 }}>Tout est réglé<small style={{ fontWeight: 400 }}>{arrivees.length > 0 ? (arrivees.length > 1 ? 'tes prochaines arrivées' : 'ta prochaine arrivée') : 'aucune arrivée prévue pour le moment'}</small></span></div>
            {arrivees.map(v => (
              <div className="jc-row" key={v.id}><span className={`jv-av b${tone(v.id)}`} aria-hidden>{initials(v)}</span>
                <span className="jc-x">{fullName(v)}<small>{lower(whenLabel(v.sejours, today).main)}{momentOf(v.sejours, today).sejour?.logement && ` · ${momentOf(v.sejours, today).sejour!.logement}`}</small>
                  {v.notes && <span className="jv-note"><PushPin size={13} />{v.notes}</span>}</span>
                <Link className="jc-b" href={`/dashboard/voyageurs/${v.id}`} aria-label={`Ouvrir la fiche de ${fullName(v)}`}>Ouvrir</Link></div>
            ))}
            {arrivees.length === 0 && <Link className="jc-lnk" href="/dashboard/calendrier">Voir le calendrier</Link>}
          </section>
        ) : (
          <section className="jr-c">
            <div className="jc-lab">À régler</div>
            {trop.slice(0, 3).map(({ v, g }) => (
              <div className="jc-row" key={v.id}><span className="jc-ic r"><UsersThree size={16} /></span><span className="jc-x">{g.declares - g.attendus} voyageur{s(g.declares - g.attendus)} en trop chez {fullName(v)}<small>{g.declares} déclarés pour {g.attendus} attendu{s(g.attendus)}</small>
                <Passer onSkip={() => void garderNombre(v, g.declares)} skip="C'est prévu" /></span>
                <Link className="jc-b" href={`/dashboard/voyageurs/${v.id}`} aria-label={`Ouvrir la fiche de ${fullName(v)}`}>Voir</Link></div>
            ))}
            {liens.slice(0, 3).map(v => (
              <div className="jc-row" key={v.id}><span className="jc-ic w"><LinkIcon size={16} /></span><span className="jc-x">Lien d&apos;arrivée à envoyer à {fullName(v)}<small>{lower(whenLabel(v.sejours, today).main)}</small>
                <Passer onSkip={() => void passer(v, 'lien', 'non')} skip="Pas besoin" /></span>
                <Link className="jc-b" href={`/dashboard/voyageurs/${v.id}`} aria-label={`Envoyer le lien à ${fullName(v)}`}>Envoyer</Link></div>
            ))}
            {decls.slice(0, 3).map(d => (
              <div className="jc-row" key={d.id}><span className="jc-ic w"><IdentificationCard size={16} /></span>
                <span className="jc-x">Déclaration de {d.voyageur_nom}<small>{[d.logement_nom, `arrivée le ${frDate(d.date_arrivee)}`].filter(Boolean).join(' · ')}</small>
                  <Passer onDone={() => void passerDecl(d, true)} onSkip={() => void passerDecl(d, false)} skip="Je ne peux pas" /></span>
                <Link className="jc-b" href="/dashboard/voyageurs/declarations" aria-label={`Ouvrir la déclaration de ${d.voyageur_nom}`}>Ouvrir</Link></div>
            ))}
            {declCount > 3 && <Link className="jc-lnk" href="/dashboard/voyageurs/declarations">Voir les {declCount} déclarations</Link>}
            {noNat.slice(0, 3).map(v => (
              <div className="jc-row" key={v.id}><span className="jc-ic w"><Globe size={16} /></span><span className="jc-x">Nationalité de {fullName(v)}<small>{lower(whenLabel(v.sejours, today).main)}</small>
                <Passer onSkip={() => void passer(v, 'nationalite', 'inconnue')} skip="Je ne la connais pas" /></span>
                <NationaliteInput className="jv-nat" value={null} ariaLabel={`Nationalité de ${fullName(v)}`} onChange={c => { if (c) void saveNat(v, c) }} /></div>
            ))}
            {noNat.length > 3 && <button type="button" className="jc-lnk" onClick={() => showFilter('sans-nationalite')}>Voir les nationalités manquantes ({noNat.length})</button>}
            {flagged.slice(0, 3).map(v => (
              <div className="jc-row" key={v.id}><span className="jc-ic r"><Warning size={16} /></span><span className="jc-x">{fullName(v)}<small>signalé par d&apos;autres hôtes</small>
                <Passer onSkip={() => void passer(v, 'signale', flagSeen(v))} skip="J'ai vu" /></span>
                <button type="button" className="jc-b" onClick={() => setOpenId(v.id)}>Voir</button></div>
            ))}
            {flagged.length > 3 && <button type="button" className="jc-lnk" onClick={() => showFilter('signales')}>Voir les signalés ({flagged.length})</button>}
            {noContact.slice(0, 3).map(v => (
              <div className="jc-row" key={v.id}><span className="jc-ic"><AddressBook size={16} /></span><span className="jc-x">Vérifier {fullName(v)}<small>ni e-mail ni téléphone · {lower(whenLabel(v.sejours, today).main)}</small>
                <Passer onDone={() => void passer(v, 'contact', 'fait')} onSkip={() => void passer(v, 'contact', 'impossible')} skip="Je ne peux pas" /></span>
                <button type="button" className="jc-b" onClick={() => setForm({ id: v.id })}>Compléter</button></div>
            ))}
            {noContact.length > 3 && <button type="button" className="jc-lnk" onClick={() => showFilter('sans-contact')}>Voir les voyageurs sans contact ({noContact.length})</button>}
          </section>
        )}
      </div>

      {error && <p className="jc-err" role="alert" style={{ padding: '0 4px' }}>{error}</p>}

      <section className="jr-c" ref={listRef} style={{ scrollMarginTop: 'calc(var(--header-h) + 10px)' }}>
        {isNew ? (
          <>
            <div className="jr-ghost" aria-hidden>{examples(today).map(v => <Ligne key={v.id} v={v} today={today} />)}</div>
            <p className="jr-ex">Exemple : une ligne par voyageur, avec ses séjours et ses contacts.</p>
          </>
        ) : (
          <>
            <div className="jr-tb jv-tb">
              <label className="jv-srch"><MagnifyingGlass size={17} style={{ flex: 'none' }} />
                <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Nom, e-mail, téléphone, tag" aria-label="Rechercher un voyageur" />
                {search && <button type="button" className="jc-rb" onClick={() => setSearch('')} aria-label="Effacer la recherche"><X size={14} weight="bold" /></button>}
              </label>
              <div className="jr-tools" ref={toolsRef}>
                <div className="jc-seg" role="group" aria-label="Affichage">{VIEWS.map(x => <button type="button" key={x.key} className={view === x.key ? 'on' : ''} aria-pressed={view === x.key} onClick={() => pickView(x.key)}>{x.label}</button>)}</div>
                <button type="button" className={`jc-rb${pop === 'tri' || sortBy !== 'sejour' ? ' on' : ''}`} aria-expanded={pop === 'tri'} title="Trier" aria-label="Trier les voyageurs" onClick={() => setPop(p => (p === 'tri' ? null : 'tri'))}><SortAscending size={18} /></button>
                <button type="button" className={`jc-rb${pop === 'filtres' ? ' on' : ''}`} aria-expanded={pop === 'filtres'} title="Choisir les filtres affichés" aria-label="Choisir les filtres affichés" onClick={() => setPop(p => (p === 'filtres' ? null : 'filtres'))}><Faders size={18} /></button>
                <button type="button" className="jc-rb" title="Comment ça marche" aria-label="Comment ça marche" onClick={startTour}><Question size={18} /></button>
                {pop === 'tri' && (
                  <div className="jc-pop" style={{ width: 230 }}><h3>Trier par</h3>
                    {SORTS.map(o => <button type="button" key={o.value} className="jc-mi" aria-pressed={sortBy === o.value} onClick={() => { setSortBy(o.value); setPop(null) }}><span className="jc-x">{o.label}</span>{sortBy === o.value && <Check size={15} weight="bold" />}</button>)}
                  </div>
                )}
                {pop === 'filtres' && (
                  <div className="jc-pop"><h3>Filtres affichés</h3>
                    {FILTERS.map(d => <label key={d.key} className="jv-lb"><input type="checkbox" checked={visible.includes(d.key)} onChange={() => toggleFilter(d.key)} /><span>{d.label}<small>{d.desc}</small></span></label>)}
                  </div>
                )}
              </div>
            </div>
            <div className="jv-chips" role="group" aria-label="Filtrer">
              <button type="button" className={`jc-chip${filter === 'all' ? ' on' : ''}`} aria-pressed={filter === 'all'} onClick={() => setFilter('all')}>Tous <b>{voyageurs.length}</b></button>
              {FILTERS.filter(d => visible.includes(d.key) || filter === d.key).map(d => (
                <button type="button" key={d.key} title={d.desc} className={`jc-chip${filter === d.key ? ' on' : ''}`} aria-pressed={filter === d.key} onClick={() => setFilter(d.key)}>{d.label} <b>{voyageurs.filter(v => d.test(v, today)).length}</b></button>
              ))}
            </div>

            {matching.length === 0 ? (
              <p className="jr-ex">{search.trim() ? <>Aucun voyageur pour «&nbsp;{search.trim()}&nbsp;».</> : 'Aucun voyageur dans ce filtre.'}<br />
                <button type="button" className="jc-lnk" onClick={() => { setSearch(''); setFilter('all') }}>Voir tous les voyageurs</button></p>
            ) : view === 'tableau' ? (
              <div className="jr-tbl"><table>
                <thead><tr><th>Voyageur</th><th className="jr-hide">Contact</th><th>Séjour</th><th className="r jv-cn">Séjours</th><th className="r">Montant</th><th className="jr-hide">Statut</th></tr></thead>
                <tbody>{shown.map(v => {
                  const st = statusOf(v), w = whenLabel(v.sejours, today)
                  return (
                    <tr key={v.id} onClick={() => setOpenId(v.id)} className={v.bloque ? 'jv-off' : ''}>
                      <td><button type="button">{fullName(v)}</button><small style={{ display: 'block', color: missingNationality(v, today) ? 'var(--jc-amb)' : 'var(--text-3)' }}>{natName(v.nationalite) || 'Nationalité inconnue'}</small></td>
                      <td className="jr-hide">{v.email || <span style={{ color: 'var(--text-3)' }}>pas d&apos;e-mail</span>}{v.telephone && <small style={{ display: 'block', color: 'var(--text-3)' }}>{v.telephone}</small>}</td>
                      <td>{w.main}</td><td className="r jv-cn">{v.sejours.length}</td><td className="r">{totalOf(v) > 0 ? euros(totalOf(v)) : ''}</td>
                      <td className="jr-hide">{st ? <Badge st={st} /> : 'Nouveau'}</td>
                    </tr>
                  )
                })}</tbody>
              </table></div>
            ) : groups ? groups.map(g => (
              <div key={g.moment}><h2 className="jv-gh">{g.label}<small>{g.total}</small></h2>{renderItems(g.items)}</div>
            )) : <div style={{ marginTop: 14 }}>{renderItems(shown)}</div>}
            {matching.length > limit && <div className="jv-more"><button type="button" className="jc-cta l" onClick={() => setLimit(l => l + PAGE)}>Voir la suite ({matching.length - limit})</button></div>}
          </>
        )}
      </section>

      {!isNew && <NewsletterCard voyageurs={voyageurs} today={today} />}

      {opened && !form && (
        <VoyageurSheet v={opened} today={today} tone={tone(opened.id)} onClose={closeSheet}
          onEdit={() => setForm({ id: opened.id })} onDelete={() => void remove(opened)} onNat={c => void saveNat(opened, c)} onRemettre={k => void passer(opened, k, '')} />
      )}
      {form && (!form.id || editing) && <VoyageurForm key={form.id ?? 'new'} target={editing} onClose={closeForm} />}
    </div>
  )
}

const lower = (t: string) => t.charAt(0).toLowerCase() + t.slice(1)
/** Sortir une ligne de « À régler » sans la remplir */
function Passer({ onDone, onSkip, skip }: { onDone?: () => void; onSkip: () => void; skip: string }) {
  return (
    <span className="jv-do">
      {onDone && <button type="button" onClick={onDone}><Check size={12} weight="bold" />C&apos;est fait</button>}
      <button type="button" onClick={onSkip}>{skip}</button>
    </span>
  )
}
function Pips({ n }: { n: number }) {
  return <span className="jv-pips" aria-hidden>{Array.from({ length: Math.min(n, 6) }, (_, i) => <i key={i} />)}</span>
}
function Badge({ st }: { st: keyof typeof STATUS_LABEL }) {
  return <span className={`jv-st ${st}`}>{st === 'signale' ? <Warning size={12} weight="bold" /> : st === 'fidele' ? <Star size={12} weight="fill" /> : null}{STATUS_LABEL[st]}</span>
}
function Contact({ v }: { v: Voyageur }) {
  return (
    <span className="jv-q" onClick={e => e.stopPropagation()}>
      {v.telephone && <a className="jc-ok" href={`tel:${v.telephone.replace(/\s/g, '')}`} title={v.telephone} aria-label={`Appeler ${fullName(v)}`}><Phone size={15} weight="bold" /></a>}
      {v.email && <a className="jc-ok" href={`mailto:${v.email}`} title={v.email} aria-label={`Écrire à ${fullName(v)}`}><Envelope size={15} weight="bold" /></a>}
    </span>
  )
}
function Nat({ v, today }: { v: Voyageur; today: string }) {
  const src = sourceLabel(v.source)
  return <small>{natName(v.nationalite) || (missingNationality(v, today) ? <em>Nationalité à renseigner</em> : 'Nationalité inconnue')}{src && ` · ${src}`}</small>
}

interface ItemProps { v: Voyageur; today: string; onOpen?: (v: Voyageur) => void }
/** Une ligne de la liste. « Récurrent » se lit dans les points, sans badge */
function Ligne({ v, today, onOpen }: ItemProps) {
  const st = statusOf(v), w = whenLabel(v.sejours, today), n = v.sejours.length
  return (
    <div className={`jv-r${v.bloque ? ' jv-off' : ''}`} onClick={() => onOpen?.(v)}>
      <span className={`jv-av b${tone(v.id)}`} aria-hidden>{initials(v)}</span>
      <div className="jv-nm"><button type="button" tabIndex={onOpen ? undefined : -1}>{fullName(v)}</button>{st && st !== 'recurrent' && <Badge st={st} />}<Nat v={v} today={today} /></div>
      <div className="jv-wh">{w.main}{w.sub && <small>{w.sub}</small>}</div>
      <div className="jv-sj">{n > 1 && <Pips n={n} />}{n > 0 && `${n} séjour${s(n)}`}</div>
      <div className="jr-mt">{totalOf(v) > 0 ? euros(totalOf(v)) : ''}</div>
      <Contact v={v} />
    </div>
  )
}
function Carte({ v, today, onOpen }: ItemProps) {
  const st = statusOf(v), w = whenLabel(v.sejours, today), n = v.sejours.length, total = totalOf(v), tags = (v.tags ?? []).slice(0, 2)
  return (
    <article className={`jv-k${v.bloque ? ' jv-off' : ''}`} onClick={() => onOpen?.(v)}>
      <div className="hd"><span className={`jv-av b${tone(v.id)}`} aria-hidden>{initials(v)}</span>
        <div className="jv-nm"><button type="button">{fullName(v)}</button><Nat v={v} today={today} /></div><Contact v={v} /></div>
      <div className="jv-wh" style={{ color: momentOf(v.sejours, today).moment === 'passe' ? 'var(--text-2)' : undefined }}>{w.main}{w.sub && <small>{w.sub}</small>}</div>
      {(st || tags.length > 0) && <div className="bg">{st && <Badge st={st} />}{tags.map(t => <span key={t} className="jv-st">{t}</span>)}</div>}
      {(n > 0 || total > 0) && <div className="ft"><span><b>{n}</b>séjour{s(n)}</span>{total > 0 && <span style={{ textAlign: 'right' }}><b>{euros(total)}</b>au total</span>}</div>}
    </article>
  )
}

/** Lignes d'exemple d'un compte neuf */
function examples(today: string): Voyageur[] {
  const stay = (from: number, nights: number, montant: number) => ({ id: `ex${from}`, logement: 'Ton logement', date_arrivee: shiftDay(today, from), date_depart: shiftDay(today, from + nights), montant })
  const base = { telephone: '0', email: 'exemple', notes: null, tags: null, source: 'direct', bloque: null, checkin_expected_count: null, updated_at: '', motifs: [] }
  return [
    { ...base, id: 'ex-a', prenom: 'Exemple', nom: 'Un', nationalite: 'FR', sejours: [stay(-1, 4, 380), stay(-200, 3, 270), stay(-400, 7, 640), stay(-600, 2, 190)] },
    { ...base, id: 'ex-b', prenom: 'Exemple', nom: 'Deux', nationalite: 'BE', sejours: [stay(6, 5, 520), stay(-300, 3, 290)] },
    { ...base, id: 'ex-c', prenom: 'Exemple', nom: 'Trois', nationalite: 'ES', source: 'airbnb', sejours: [stay(-90, 4, 410)] },
  ]
}
