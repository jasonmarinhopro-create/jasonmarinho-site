'use client'

// Mes logements (refonte 25/12/2026, maquette validée par Jason) : la situation
// de chaque logement et ses 14 prochaines nuits. Avec un seul logement, la page
// ouvre directement sa fiche (page.tsx). La création passe par NewLogementWizard,
// la modification par la fiche ; « … » garde les raccourcis (copier, prix, annonces).
import Link from 'next/link'
import { useEffect, useMemo, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import {
  ArrowRight, ArrowSquareOut, CalendarBlank, CaretRight, ChatCircleText, Check, CurrencyEur, DotsThree, House, Key,
  MagnifyingGlass, Plus, Rows, SquaresFour, Trash, Wallet, Warning, WifiHigh, X,
} from '@phosphor-icons/react/dist/ssr'
import { Bande14, DessinLogement, MfPage } from '@/components/mf/mf'
import { useFermerDehors } from '@/components/mf/useFermerDehors'
import { useSupprimerLogement } from '@/components/logements/useSupprimerLogement'
import TourTrigger from '@/components/dashboard/TourTrigger'
import NewLogementWizard from '@/components/logements/NewLogementWizard'
import { situationLogement, type SejourCourt } from '@/lib/logements/situation'
import type { LogementData } from './actions'

const DEFAULT_ANNULATION =
  `En cas d'annulation par le locataire plus de 30 jours avant l'arrivée, l'acompte versé est remboursé intégralement. En cas d'annulation moins de 30 jours avant l'arrivée, l'acompte reste acquis au bailleur.`
const DEFAULT_REGLEMENT =
  `- Respecter le calme et la tranquillité du voisinage.\n- Interdiction de fumer à l'intérieur du logement.\n- Les animaux de compagnie ne sont pas admis sauf accord préalable du bailleur.\n- Toute fête ou rassemblement est interdit sans autorisation écrite du bailleur.\n- Le locataire s'engage à laisser le logement dans l'état dans lequel il l'a trouvé.`

type TypeLogement = 'gite' | 'chambres-hotes' | 'appartement' | 'studio' | 'maison' | 'villa' | 'autre'

const TYPE_LOGEMENT_LABELS: Record<TypeLogement, string> = {
  'gite': 'Gîte',
  'chambres-hotes': "Chambres d'hôtes",
  'appartement': 'Appartement',
  'studio': 'Studio',
  'maison': 'Maison',
  'villa': 'Villa',
  'autre': 'Autre',
}

// Ce qui manque à une fiche pour que l'app travaille à ta place
type Manque = 'calendrier' | 'numero'
function manques(l: { ical_airbnb?: string | null; ical_booking?: string | null; ical_vrbo?: string | null; ical_autre?: string | null; pays?: string | null; numero_enregistrement?: string | null; numero_al?: string | null; photo_couverture_url?: string | null; actif?: boolean | null }): Manque[] {
  if (l.actif === false) return []
  const out: Manque[] = []
  if (!l.ical_airbnb && !l.ical_booking && !l.ical_vrbo && !l.ical_autre) out.push('calendrier')
  if ((l.pays ?? 'FR') === 'PT' ? !l.numero_al : !l.numero_enregistrement) out.push('numero')
  return out
}
const MANQUE_LABELS: Record<Manque, [string, string]> = {
  calendrier: ['sans calendrier Airbnb ou Booking connecté', 'sans calendrier connecté'],
  numero: ['sans numéro d’enregistrement', 'sans numéro d’enregistrement'],
}

function emptyForm(): LogementData {
  return {
    nom: '',
    adresse: '',
    telephone: '',
    description: '',
    type_logement: null,
    capacite_max: 1,
    surface_m2: null,
    nb_chambres: null,
    nb_lits: null,
    nb_sdb: null,
    numero_enregistrement: null,
    classement_etoiles: null,
    dpe: null,
    tarif_nuitee_moyen: null,
    frais_menage: null,
    caution: null,
    equipements: [],
    lien_airbnb: null,
    lien_booking: null,
    lien_gmb: null,
    lien_site_direct: null,
    lien_driing: null,
    photo_couverture_url: null,
    photos_urls: [],
    contact_urgence_nom: null,
    contact_urgence_tel: null,
    contact_menage_nom: null,
    contact_menage_tel: null,
    actif: true,
    proprietaire_nom: null,
    proprietaire_email: null,
    proprietaire_telephone: null,
    honoraires_pct: null,
    reglement_interieur: DEFAULT_REGLEMENT,
    conditions_annulation: DEFAULT_ANNULATION,
    animaux_acceptes: false,
    fumeur_accepte: false,
    methodes_paiement: 'virement',
    heure_arrivee: '15:00',
    heure_depart: '11:00',
    code_acces: '',
    wifi_nom: '',
    wifi_mdp: '',
    ical_airbnb:  null,
    ical_booking: null,
    ical_vrbo:    null,
    ical_autre:   null,
    pays:         'FR',
    numero_al:    null,
    infos_pratiques: {},
  }
}

export interface LogementCarte {
  id: string; nom: string; adresse: string; type_logement: string | null; capacite_max: number
  tarif_nuitee_moyen: number | null; actif: boolean | null; pays: string | null
  numero_enregistrement: string | null; numero_al: string | null; proprietaire_nom: string | null
  wifi_nom: string | null; wifi_mdp: string | null; code_acces: string | null
  ical_airbnb: string | null; ical_booking: string | null; ical_vrbo: string | null; ical_autre: string | null
  lien_airbnb: string | null; lien_booking: string | null; lien_gmb: string | null; lien_driing: string | null; lien_site_direct: string | null
}

const ATOUTS = [
  [CalendarBlank, 'Ton calendrier se remplit', 'Airbnb et Booking arrivent tout seuls.'],
  [ChatCircleText, 'Tes messages sont prêts', 'Horaires, Wi-Fi et code déjà écrits dedans.'],
  [Wallet, 'Tes chiffres sont là', 'Ce que ce logement te laisse, mois par mois.'],
] as const

export default function LogementsPage({ logements: initial, stays, today }: { logements: LogementCarte[]; stays: Record<string, SejourCourt[]>; today: string }) {
  const router = useRouter()
  const params = useSearchParams()
  const [supprimes, setSupprimes] = useState<string[]>([])
  const logements = initial.filter(l => !supprimes.includes(l.id))
  const [creer, setCreer] = useState<null | { nom: string; adresse: string }>(null)
  const [menu, setMenu] = useState<string | null>(null)
  useFermerDehors(menu !== null, () => setMenu(null))
  const [message, setMessage] = useState<{ ok: boolean; t: string } | null>(null)
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState('all')
  const [vue, setVue] = useState<'cards' | 'table'>(initial.length >= 5 ? 'table' : 'cards')
  const [nom, setNom] = useState('')
  const [adresse, setAdresse] = useState('')
  const { supprimer, busy, dialog } = useSupprimerLogement()

  // ?new=1 (barre latérale, fiche) ouvre la création ; ?edit=<id> (ancien lien) mène à la fiche
  const nouveau = params.get('new') === '1', edit = params.get('edit')
  useEffect(() => {
    if (edit) router.replace(initial.some(l => l.id === edit) ? `/dashboard/logements/${edit}#modifier-infos` : '/dashboard/logements')
    else if (nouveau) setCreer({ nom: '', adresse: '' })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [nouveau, edit])
  function fermer() {
    setCreer(null)
    if (nouveau) router.replace('/dashboard/logements')
  }

  const visibles = useMemo(() => {
    const q = search.trim().toLowerCase()
    return logements.filter(l => {
      if (filter === 'actifs' ? l.actif === false : filter === 'en-pause' ? l.actif !== false
        : filter.startsWith('manque:') ? !manques(l).includes(filter.slice(7) as Manque)
          : filter !== 'all' && l.type_logement !== filter) return false
      return !q || [l.nom, l.adresse, l.proprietaire_nom, l.numero_enregistrement].join(' ').toLowerCase().includes(q)
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initial, supprimes, search, filter])

  function dire(ok: boolean, t: string) { setMessage({ ok, t }); setTimeout(() => setMessage(null), 3500) }
  async function retirer(l: LogementCarte) {
    setMenu(null)
    const r = await supprimer({ id: l.id, nom: l.nom })
    if (!r) return
    if (r.error) { dire(false, r.error); return }
    setSupprimes(x => [...x, l.id])
    dire(true, `« ${l.nom} » est supprimé.`)
    router.refresh()
  }
  async function copier(v: string, quoi: string) {
    setMenu(null)
    try { await navigator.clipboard.writeText(v); dire(true, `${quoi} copié.`) } catch { dire(false, 'La copie n’a pas marché.') }
  }

  const wizard = creer && <NewLogementWizard base={{ ...emptyForm(), ...creer }} typeLabels={TYPE_LOGEMENT_LABELS} onClose={fermer} />

  if (logements.length === 0) return (
    <MfPage>
      {dialog}{wizard}
      <section className="mf-hero mf-c">
        <div className="mf-hh mid">
          <div>
            <h1 style={{ marginBottom: 12 }}>Où accueilles‑tu tes voyageurs ?</h1>
            <p style={{ fontSize: 16 }}>Donne son nom et son adresse. Tu compléteras le reste plus tard.</p>
            <form data-tour="logement-create" style={{ display: 'grid', gap: 10, marginTop: 22 }} onSubmit={e => { e.preventDefault(); setCreer({ nom: nom.trim(), adresse: adresse.trim() }) }}>
              <input className="mf-in" value={nom} onChange={e => setNom(e.target.value)} placeholder="Son nom, par exemple Studio du Port" aria-label="Nom du logement" />
              <input className="mf-in" value={adresse} onChange={e => setAdresse(e.target.value)} placeholder="Son adresse" aria-label="Adresse du logement" autoComplete="street-address" />
              <span className="mf-wr" style={{ gap: 18 }}>
                <button className="mf-cta y">Créer mon logement</button>
                <Link href="/dashboard/aide/logements-voyageurs/ajouter-logement" className="mf-lk">Comment ça marche ?</Link>
              </span>
            </form>
          </div>
          <DessinLogement type="maison" />
        </div>
      </section>
      <div className="mf-g3">
        {ATOUTS.map(([Icon, t, d]) => <section key={t} className="mf-c"><span className="mf-ic"><Icon size={20} /></span><h2>{t}</h2><small>{d}</small></section>)}
      </div>
    </MfPage>
  )

  const aCompleter = (['calendrier', 'numero'] as Manque[]).map(m => [m, logements.filter(l => manques(l).includes(m)).length] as const).filter(([, n]) => n > 0)
  const types = Array.from(new Set(logements.map(l => l.type_logement).filter(Boolean))) as string[]
  const pauses = logements.filter(l => l.actif === false).length
  const puces: Array<[string, string]> = [
    ['all', `Tous (${logements.length})`],
    ...(pauses ? [['actifs', `Actifs (${logements.length - pauses})`], ['en-pause', `En pause (${pauses})`]] as Array<[string, string]> : []),
    ...(logements.length > 3 ? aCompleter.map(([m, n]) => [`manque:${m}`, `${m === 'calendrier' ? 'Sans calendrier' : 'Sans numéro officiel'} (${n})`] as [string, string]) : []),
    ...(types.length > 1 && logements.length > 3 ? types.map(t => [t, TYPE_LOGEMENT_LABELS[t as TypeLogement] ?? t] as [string, string]) : []),
  ]
  const etat = (l: LogementCarte) => {
    if (l.actif === false) return <span className="mf-tag">En pause</span>
    const m = manques(l)
    return m.length === 0
      ? <span className="mf-tag"><Check size={13} weight="bold" />Tout est rempli</span>
      : <Link prefetch={false} href={`/dashboard/logements/${l.id}#modifier-${m[0] === 'calendrier' ? 'calendriers' : l.pays === 'PT' ? 'infos' : 'caracteristiques'}`} className="mf-tag am"><Warning size={13} weight="bold" />{m[0] === 'calendrier' ? 'Calendrier à relier' : 'Numéro à ajouter'}</Link>
  }
  const plus = (l: LogementCarte) => (
    <span style={{ position: 'relative' }}>
      <button type="button" className="mf-rb" aria-label={`Plus d’actions pour ${l.nom}`} aria-expanded={menu === l.id} onClick={() => setMenu(menu === l.id ? null : l.id)}><DotsThree size={22} weight="bold" /></button>
      {menu === l.id && (
        <span className="mf-menu" style={{ display: 'block', ...(vue === 'cards' ? { top: 'auto', bottom: 46 } : {}) }}>
          {(l.wifi_mdp || l.wifi_nom) && <button type="button" onClick={() => copier((l.wifi_mdp || l.wifi_nom)!, 'Wi-Fi')}><WifiHigh size={18} />Copier le Wi-Fi</button>}
          {l.code_acces && <button type="button" onClick={() => copier(l.code_acces!, 'Code')}><Key size={18} />Copier le code d’entrée</button>}
          <Link href={`/dashboard/calculateurs?logement=${l.id}#mes-prix`} prefetch={false}><CurrencyEur size={18} />Ses prix par plateforme</Link>
          {([['Airbnb', l.lien_airbnb], ['Booking', l.lien_booking], ['Driing', l.lien_driing], ['Google', l.lien_gmb], ['ton site', l.lien_site_direct]] as const).map(([n, u]) => u && <a key={n} href={u} target="_blank" rel="noopener noreferrer"><ArrowSquareOut size={18} />Ouvrir {n === 'ton site' ? n : `sur ${n}`}</a>)}
          <button type="button" disabled={busy} onClick={() => retirer(l)} style={{ color: 'var(--danger)' }}><Trash size={18} />Supprimer</button>
        </span>
      )}
    </span>
  )

  const outils = puces.length > 1 || logements.length > 3
  const bascule = (
    <span className="mf-seg" style={{ width: 'auto' }}>
      <button type="button" className={vue === 'cards' ? 'on' : ''} aria-label="Voir en cartes" aria-pressed={vue === 'cards'} onClick={() => setVue('cards')} style={{ padding: '7px 13px', display: 'grid' }}><SquaresFour size={18} /></button>
      <button type="button" className={vue === 'table' ? 'on' : ''} aria-label="Voir en liste" aria-pressed={vue === 'table'} onClick={() => setVue('table')} style={{ padding: '7px 13px', display: 'grid' }}><Rows size={18} /></button>
    </span>
  )

  return (
    <MfPage>
      {dialog}{wizard}
      <div className="mf-ti">
        <h1>Mes logements</h1>
        <span className="mf-wr" style={{ gap: 10 }}>
          {!outils && bascule}
          <span className="mf-pc"><TourTrigger compact /></span>
          <button type="button" className="mf-cta" data-tour="logement-create" onClick={() => setCreer({ nom: '', adresse: '' })}><Plus size={16} weight="bold" />Ajouter</button>
        </span>
      </div>
      {message && <p role="status" className={message.ok ? 'mf-tag' : 'mf-err'} style={{ alignSelf: 'flex-start' }}>{message.t}</p>}

      {outils && <div className="mf-ti">
        <span className="mf-wr">
          {puces.length > 1 && puces.map(([k, t]) => <button key={k} type="button" className={`mf-ch${filter === k ? ' on' : ''}`} aria-pressed={filter === k} onClick={() => setFilter(k)}>{t}</button>)}
        </span>
        <span className="mf-wr">
          {logements.length > 3 && (
            <span style={{ position: 'relative', width: 230, maxWidth: '100%' }}>
              <MagnifyingGlass size={16} style={{ position: 'absolute', left: 13, top: 14, color: 'var(--text-3)' }} />
              <input className="mf-in" style={{ paddingLeft: 38 }} value={search} onChange={e => setSearch(e.target.value)} placeholder="Chercher" aria-label="Chercher un logement" />
              {search && <button type="button" className="mf-rb" style={{ position: 'absolute', right: 2, top: 2 }} aria-label="Effacer" onClick={() => setSearch('')}><X size={15} /></button>}
            </span>
          )}
          {bascule}
        </span>
      </div>}

      {visibles.length === 0 && (
        <section className="mf-c" style={{ alignItems: 'center', textAlign: 'center', padding: '40px 24px' }}>
          <p>Aucun logement ne correspond.</p>
          <button type="button" className="mf-cta l" onClick={() => { setSearch(''); setFilter('all') }}>Tout revoir</button>
        </section>
      )}

      {visibles.length > 0 && vue === 'cards' && (
        <div className={logements.length > 4 ? 'mf-g3' : 'mf-g2'} data-tour="logement-list">
          {visibles.map(l => (
            <section key={l.id} className="mf-c" style={{ padding: 12, gap: 0, ...(menu === l.id ? { position: 'relative', zIndex: 5 } : {}) }}>
              <Link href={`/dashboard/logements/${l.id}`} aria-label={`Ouvrir ${l.nom}`} style={l.actif === false ? { opacity: 0.5 } : undefined}><DessinLogement type={l.type_logement} /></Link>
              <div style={{ padding: '18px 12px 10px', display: 'flex', flexDirection: 'column', gap: 16, flex: 1 }}>
                <Link href={`/dashboard/logements/${l.id}`}>
                  <h2 style={{ fontSize: 26, overflowWrap: 'anywhere' }}>{l.nom}</h2>
                  <small>{l.adresse}</small>
                </Link>
                <div>
                  <p style={{ marginBottom: 10 }}>{l.actif === false ? 'En pause' : situationLogement(stays[l.nom] ?? [], today)}</p>
                  <Bande14 stays={stays[l.nom] ?? []} today={today} />
                </div>
                <div className="mf-ti" style={{ marginTop: 'auto', flexWrap: 'nowrap' }}>
                  {etat(l)}
                  <span className="mf-wr" style={{ gap: 4, flexWrap: 'nowrap' }}>{plus(l)}<Link href={`/dashboard/logements/${l.id}`} className="mf-lk" style={{ alignSelf: 'center' }}>Ouvrir<ArrowRight size={15} /></Link></span>
                </div>
              </div>
            </section>
          ))}
        </div>
      )}

      {visibles.length > 0 && vue === 'table' && (
        <section className="mf-c" data-tour="logement-list" style={{ gap: 0 }}>
          {visibles.map(l => (
            <div key={l.id} className="mf-li" style={menu === l.id ? { position: 'relative', zIndex: 5 } : undefined}>
              <span className="mf-ic mf-pc"><House size={19} /></span>
              <Link href={`/dashboard/logements/${l.id}`} className="mf-x"><b style={{ fontWeight: 600 }}>{l.nom}</b><small className="mf-1l">{l.adresse}</small></Link>
              <span className="mf-x mf-pc"><span className="mf-1l" style={{ display: 'block' }}>{l.actif === false ? 'En pause' : situationLogement(stays[l.nom] ?? [], today)}</span><small>{l.capacite_max} {l.capacite_max > 1 ? 'personnes' : 'personne'}{l.tarif_nuitee_moyen ? `, ${l.tarif_nuitee_moyen} € la nuit` : ''}</small></span>
              <span className="mf-pc" style={{ width: 240, textAlign: 'right' }}>{etat(l)}</span>
              {plus(l)}
              <Link href={`/dashboard/logements/${l.id}`} aria-label={`Ouvrir ${l.nom}`} style={{ color: 'var(--text-3)', display: 'grid' }}><CaretRight size={16} /></Link>
            </div>
          ))}
        </section>
      )}
    </MfPage>
  )
}
