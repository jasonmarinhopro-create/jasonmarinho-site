'use client'

// Fiche d'un logement (refonte 29/09/2026, demande de Jason : « plus visuel
// en UI et en UX »). Bandeau vert (photos retirées le 05/10/2026),
// les chiffres clés et ce qui manque à la fiche ; puis 2 colonnes : à gauche
// la vie du logement (réservations à venir, y compris Airbnb / Booking,
// calendriers, caractéristiques, tarifs, textes du contrat), à droite ce
// qu'on consulte au quotidien (arrivée des voyageurs, contacts, voyageurs
// récents, informations, propriétaire). Chaque carte s'édite sur place ;
// `#modifier-<carte>` ouvre directement son formulaire.

import { useSupprimerLogement } from '@/components/logements/useSupprimerLogement'
import ProprietaireInput from '@/components/logements/ProprietaireInput'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import ScopedLink from '@/components/logements/ScopedLink'
import dynamic from 'next/dynamic'
import {
  ArrowRight, ArrowSquareOut, Bathtub, Bed, Broom, CalendarBlank, Campfire, Car, CaretLeft, CaretRight, Chair, ChatText, Check, CheckCircle, Cigarette, Clock, Copy, CurrencyEur, Door, DotsThree, Elevator, Eye, FileText, Fire, ForkKnife, Globe, Handshake, House, Info, Key, LinkSimple, ListChecks, MapPin, Pause, PawPrint, Phone, Plant, Play, Plus, Printer, Ruler, Scroll, ShieldCheck, Shower, SignIn, SignOut, Snowflake, Sparkle, Star, Storefront, SwimmingPool, Tag, Television, TextAlignLeft, Translate, Trash, Tree, TrendUp, User, Users, Warning, WashingMachine, Wheelchair, WifiHigh,
} from '@phosphor-icons/react/dist/ssr'
import { EditableCard, EditDirect } from './EditableCard'
import { useFermerDehors } from '@/components/mf/useFermerDehors'
import { MfPage, Tete, Bande14, DessinLogement } from '@/components/mf/mf'
import { extractCity } from '@/lib/lcd/market-benchmarks'
import IcalSyncSection, { SOURCE_FG } from './IcalSyncSection'
import type { VoyageurOption } from './QuickSejourModal'
import { contratOptions, soldeDelai, soldeDelaiLabel, SOLDE_DELAIS, type RegimeAvance } from '@/lib/contracts/details'
import { updateLogement, type LogementIcalFeedStatus } from '../actions'

const QuickSejourModal = dynamic(() => import('./QuickSejourModal'), { ssr: false })

const AMBER = 'var(--ton-ambre)'
const AMBER_DARK = 'var(--ton-ambre-fonce)'
const BROWN = 'var(--ton-brun)'

/** Textarea avec onglets FR / PT / EN pour les textes libres (description,
 *  clauses) : le sélecteur de langue du contrat ne peut pas traduire un
 *  texte libre, le bailleur saisit lui-même les versions traduites. */
function LangTextarea({
  fr, pt, en, onChangeFr, onChangePt, onChangeEn, placeholder, rows = 5,
}: {
  fr: string; pt: string; en: string
  onChangeFr: (v: string) => void; onChangePt: (v: string) => void; onChangeEn: (v: string) => void
  placeholder?: string
  rows?: number
}) {
  const [tab, setTab] = useState<'fr' | 'pt' | 'en'>('fr')
  const value = tab === 'fr' ? fr : tab === 'pt' ? pt : en
  const onChange = tab === 'fr' ? onChangeFr : tab === 'pt' ? onChangePt : onChangeEn
  const names = { fr: 'Français', pt: 'Portugais', en: 'Anglais' }
  return (
    <div>
      <div style={{ display: 'flex', gap: '6px', marginBottom: '8px', flexWrap: 'wrap' }}>
        {(['fr', 'pt', 'en'] as const).map(l => {
          const on = tab === l
          const empty = l !== 'fr' && !(l === 'pt' ? pt : en)
          return (
            <button
              key={l}
              type="button"
              onClick={() => setTab(l)}
              style={{
                ...s.langTab,
                background: on ? 'var(--accent-bg)' : 'var(--surface)',
                border: `1px solid ${on ? 'var(--accent-text)' : 'var(--border)'}`,
                color: on ? 'var(--accent-text)' : 'var(--text-2)',
              }}
            >
              {names[l]}
              {empty && <span style={{ opacity: 0.6, fontWeight: 500 }}> (vide)</span>}
            </button>
          )
        })}
      </div>
      <textarea
        style={s.editTextarea}
        value={value}
        onChange={e => onChange(e.target.value)}
        placeholder={tab === 'fr' ? placeholder : `Traduction en ${tab === 'pt' ? 'portugais' : 'anglais'} (facultative : sinon le texte français s'affiche)`}
        rows={rows}
      />
    </div>
  )
}

// ─── Types ────────────────────────────────────────────────────────────────────

type Logement = {
  id: string
  nom: string
  adresse: string
  telephone: string | null
  description: string | null
  description_pt: string | null
  description_en: string | null
  type_logement: string | null
  capacite_max: number
  surface_m2: number | null
  nb_chambres: number | null
  nb_lits: number | null
  nb_sdb: number | null
  numero_enregistrement: string | null
  classement_etoiles: number | null
  dpe: string | null
  tarif_nuitee_moyen: number | null
  frais_menage: number | null
  caution: number | null
  equipements: string[] | null
  lien_airbnb: string | null
  lien_booking: string | null
  lien_gmb: string | null
  lien_site_direct: string | null
  lien_driing: string | null
  ical_airbnb: string | null
  ical_booking: string | null
  ical_vrbo: string | null
  ical_autre: string | null
  photo_couverture_url: string | null
  photos_urls: string[] | null
  contact_urgence_nom: string | null
  contact_urgence_tel: string | null
  contact_menage_nom: string | null
  contact_menage_tel: string | null
  actif: boolean | null
  proprietaire_nom: string | null
  proprietaire_email: string | null
  proprietaire_telephone: string | null
  honoraires_pct: number | null
  gere_conciergerie?: boolean | null
  iban: string | null
  bic: string | null
  reglement_interieur: string | null
  conditions_annulation: string | null
  conditions_annulation_pt: string | null
  conditions_annulation_en: string | null
  reglement_interieur_pt: string | null
  reglement_interieur_en: string | null
  contrat_options?: unknown
  clauses_particulieres?: string | null
  clauses_particulieres_pt?: string | null
  clauses_particulieres_en?: string | null
  animaux_acceptes: boolean
  fumeur_accepte: boolean
  methodes_paiement: string | null
  heure_arrivee: string | null
  heure_depart: string | null
  code_acces: string | null
  wifi_nom: string | null
  wifi_mdp: string | null
  pays: string | null
  numero_al: string | null
}

type Sejour = {
  id: string
  voyageur_id: string
  logement: string | null
  date_arrivee: string
  date_depart: string
  montant: number | null
  contrat_statut: string | null
  contrat_date_signature: string | null
  contrat_lien: string | null
  voyageurs: { id: string; prenom: string; nom: string; email: string | null; telephone: string | null } | null
}

/** Réservation Airbnb / Booking / Vrbo de ce logement (flux iCal, départ = dernière nuit + 1). */
export type IcalResa = {
  id: string
  label: string
  platform: 'airbnb' | 'booking' | 'vrbo' | null
  dateArrivee: string
  dateDepart: string
}

interface Props {
  logement: Logement
  sejours: Sejour[]
  contractsCount: number
  icalStatus: LogementIcalFeedStatus[]
  voyageurs: VoyageurOption[]
  /** Date du jour à Paris, calculée par le serveur (évite l'heure UTC et un écart serveur / navigateur) */
  today?: string
  icalResas?: IcalResa[]
  /** Carte en plus en bas de la colonne de droite (configuration SIBA au Portugal) */
  sideExtra?: React.ReactNode
  /** Avec un seul logement, la liste mène ici : pas de lien de retour */
  nbLogements?: number
  /** Année en cours : payé par les voyageurs, et ce qu'il reste (moteur des finances) */
  bilan?: { recu: number; reste: number } | null
}

const TYPE_LABELS: Record<string, string> = {
  'gite': 'Gîte',
  'chambres-hotes': "Chambres d'hôtes",
  'appartement': 'Appartement',
  'studio': 'Studio',
  'maison': 'Maison',
  'villa': 'Villa',
  'autre': 'Autre',
}

const EQUIPEMENT_LABELS: Record<string, { label: string; Icon: React.ElementType }> = {
  'wifi':           { label: 'Wi-Fi',          Icon: WifiHigh },
  'parking':        { label: 'Parking',        Icon: Car },
  'piscine':        { label: 'Piscine',        Icon: SwimmingPool },
  'climatisation':  { label: 'Climatisation',  Icon: Snowflake },
  'chauffage':      { label: 'Chauffage',      Icon: Fire },
  'lave-linge':     { label: 'Lave-linge',     Icon: WashingMachine },
  'lave-vaisselle': { label: 'Lave-vaisselle', Icon: ForkKnife },
  'tv':             { label: 'TV',             Icon: Television },
  'jardin':         { label: 'Jardin',         Icon: Tree },
  'terrasse':       { label: 'Terrasse',       Icon: Chair },
  'balcon':         { label: 'Balcon',         Icon: Plant },
  'pmr':            { label: 'Accès PMR',      Icon: Wheelchair },
  'ascenseur':      { label: 'Ascenseur',      Icon: Elevator },
  'cheminee':       { label: 'Cheminée',       Icon: Campfire },
  'spa':            { label: 'Spa / jacuzzi',  Icon: Bathtub },
}

const PLATFORM_LABEL: Record<string, string> = { airbnb: 'Airbnb', booking: 'Booking', vrbo: 'Vrbo' }

// ─── Dates (chaînes AAAA-MM-JJ, calculs en UTC : pas d'écart de fuseau) ─────

function toUtc(iso: string): number {
  const [y, m, d] = iso.split('-').map(Number)
  return Date.UTC(y, m - 1, d)
}
function addDays(iso: string, n: number): string {
  return new Date(toUtc(iso) + n * 86400000).toISOString().slice(0, 10)
}
function daysBetween(a: string, b: string): number {
  return Math.round((toUtc(b) - toUtc(a)) / 86400000)
}
function fmtDate(iso: string, withYear = false): string {
  return new Date(toUtc(iso)).toLocaleDateString('fr-FR', {
    day: 'numeric', month: 'short', ...(withYear ? { year: 'numeric' } : {}), timeZone: 'UTC',
  })
}
function fmtEur(n: number): string {
  return n.toLocaleString('fr-FR', { maximumFractionDigits: 0 }) + ' €'
}

// Échelle officielle du DPE : ne pas la recolorer aux couleurs de la marque
function dpeColor(letter: string): { bg: string; fg: string; border: string } {
  switch (letter) {
    case 'A': return { bg: 'rgba(34,197,94,0.12)',  fg: '#16a34a', border: 'rgba(34,197,94,0.30)' }
    case 'B': return { bg: 'rgba(132,204,22,0.12)', fg: '#65a30d', border: 'rgba(132,204,22,0.30)' }
    case 'C': return { bg: 'rgba(234,179,8,0.12)',  fg: '#ca8a04', border: 'rgba(234,179,8,0.30)' }
    case 'D': return { bg: 'rgba(245,158,11,0.12)', fg: '#d97706', border: 'rgba(245,158,11,0.30)' }
    case 'E': return { bg: 'rgba(249,115,22,0.12)', fg: '#ea580c', border: 'rgba(249,115,22,0.30)' }
    case 'F': return { bg: 'rgba(239,68,68,0.12)',  fg: 'var(--danger)', border: 'rgba(239,68,68,0.30)' }
    case 'G': return { bg: 'rgba(127,29,29,0.18)',  fg: '#991b1b', border: 'rgba(127,29,29,0.40)' }
    default:  return { bg: 'var(--surface)',        fg: 'var(--text-2)', border: 'var(--border)' }
  }
}
const DPE_SCALE = ['A', 'B', 'C', 'D', 'E', 'F', 'G']

// ─── Petits composants ───────────────────────────────────────────────────────

function CopyButton({ value, label = 'Copier' }: { value: string; label?: string }) {
  const [copied, setCopied] = useState(false)
  async function onClick() {
    try {
      await navigator.clipboard.writeText(value)
      setCopied(true)
      setTimeout(() => setCopied(false), 1800)
    } catch { /* presse-papiers indisponible */ }
  }
  return (
    <button type="button" onClick={onClick} style={s.copyBtn} aria-label={`${label} : ${value}`}>
      {copied ? <Check size={12} weight="bold" /> : <Copy size={12} weight="bold" />}
      {copied ? 'Copié' : label}
    </button>
  )
}

/** Une info qu'on donne tous les jours : une touche, elle est copiée */
function Rapide({ Icon, t, v, copie, action, vide, fait = 'Copié' }: { Icon: React.ElementType; t: string; v: string | null; copie: string | null; action: string; fait?: string; vide: () => void }) {
  const [ok, setOk] = useState(false)
  async function copier() {
    if (!copie) { vide(); return }
    try { await navigator.clipboard.writeText(copie); setOk(true); setTimeout(() => setOk(false), 1800) } catch { /* presse-papiers indisponible */ }
  }
  return (
    <button type="button" onClick={copier} aria-live="polite">
      <Icon size={20} />{t}
      <b>{v || 'À remplir'}</b>
      <em>{!v ? <><Plus size={15} />Ajouter</> : <>{ok ? <Check size={15} /> : copie ? <Copy size={15} /> : <Plus size={15} />}{ok ? fait : action}</>}</em>
    </button>
  )
}

function Field({ label, children, wide }: { label: string; children: React.ReactNode; wide?: boolean }) {
  return (
    <label style={{ ...s.editLabel, ...(wide ? { gridColumn: '1 / -1' } : {}) }}>
      <span>{label}</span>
      {children}
    </label>
  )
}

// ─── Composant principal ─────────────────────────────────────────────────────

export default function LogementDetail({ logement: l, sejours, icalStatus, voyageurs, today: todayProp, icalResas = [], sideExtra, nbLogements = 2, bilan }: Props) {
  const today = todayProp ?? new Date().toISOString().slice(0, 10)
  const isPT = (l.pays ?? 'FR') === 'PT'

  // ─── Brouillons de l'édition sur place ───
  const [draftCapacite, setDraftCapacite] = useState(l.capacite_max)
  const [draftSurface, setDraftSurface] = useState<number | null>(l.surface_m2)
  const [draftChambres, setDraftChambres] = useState<number | null>(l.nb_chambres)
  const [draftLits, setDraftLits] = useState<number | null>(l.nb_lits)
  const [draftSdb, setDraftSdb] = useState<number | null>(l.nb_sdb)
  const [draftNumeroEnreg, setDraftNumeroEnreg] = useState(l.numero_enregistrement ?? '')
  const [draftClassement, setDraftClassement] = useState<number | null>(l.classement_etoiles)
  const [draftDpe, setDraftDpe] = useState(l.dpe ?? '')
  const [draftDescription, setDraftDescription] = useState(l.description ?? '')
  const [draftDescriptionPt, setDraftDescriptionPt] = useState(l.description_pt ?? '')
  const [draftDescriptionEn, setDraftDescriptionEn] = useState(l.description_en ?? '')
  const [draftConditions, setDraftConditions] = useState(l.conditions_annulation ?? '')
  const [draftConditionsPt, setDraftConditionsPt] = useState(l.conditions_annulation_pt ?? '')
  const [draftConditionsEn, setDraftConditionsEn] = useState(l.conditions_annulation_en ?? '')
  const [draftReglement, setDraftReglement] = useState(l.reglement_interieur ?? '')
  const [draftReglementPt, setDraftReglementPt] = useState(l.reglement_interieur_pt ?? '')
  const [draftReglementEn, setDraftReglementEn] = useState(l.reglement_interieur_en ?? '')
  const contratOpts = contratOptions(l.contrat_options)
  const [draftRegime, setDraftRegime] = useState<RegimeAvance>(contratOpts.regime)
  const [draftDelaiCaution, setDraftDelaiCaution] = useState(contratOpts.delai_caution_jours)
  const [draftCharges, setDraftCharges] = useState(contratOpts.charges_incluses)
  const [draftAutonome, setDraftAutonome] = useState(contratOpts.arrivee_autonome)
  const [draftSolde, setDraftSolde] = useState(contratOpts.solde_avant_heures)
  const [draftClauses, setDraftClauses] = useState(l.clauses_particulieres ?? '')
  const [draftClausesPt, setDraftClausesPt] = useState(l.clauses_particulieres_pt ?? '')
  const [draftClausesEn, setDraftClausesEn] = useState(l.clauses_particulieres_en ?? '')
  const [draftTarifNuit, setDraftTarifNuit] = useState<number | null>(l.tarif_nuitee_moyen)
  const [draftFraisMenage, setDraftFraisMenage] = useState<number | null>(l.frais_menage)
  const [draftCaution, setDraftCaution] = useState<number | null>(l.caution)
  const [draftMethodesPaiement, setDraftMethodesPaiement] = useState(l.methodes_paiement ?? '')
  const [draftEquipements, setDraftEquipements] = useState<string[]>(l.equipements ?? [])
  const [draftAnimaux, setDraftAnimaux] = useState(l.animaux_acceptes ?? false)
  const [draftFumeur, setDraftFumeur] = useState(l.fumeur_accepte ?? false)
  const [draftLienAirbnb, setDraftLienAirbnb] = useState(l.lien_airbnb ?? '')
  const [draftLienBooking, setDraftLienBooking] = useState(l.lien_booking ?? '')
  const [draftLienGmb, setDraftLienGmb] = useState(l.lien_gmb ?? '')
  const [draftLienSiteDirect, setDraftLienSiteDirect] = useState(l.lien_site_direct ?? '')
  const [draftLienDriing, setDraftLienDriing] = useState(l.lien_driing ?? '')
  const [draftIcalAirbnb, setDraftIcalAirbnb] = useState(l.ical_airbnb ?? '')
  const [draftIcalBooking, setDraftIcalBooking] = useState(l.ical_booking ?? '')
  const [draftIcalVrbo, setDraftIcalVrbo] = useState(l.ical_vrbo ?? '')
  const [draftIcalAutre, setDraftIcalAutre] = useState(l.ical_autre ?? '')
  const [draftPropNom, setDraftPropNom] = useState(l.proprietaire_nom ?? '')
  const [draftPropEmail, setDraftPropEmail] = useState(l.proprietaire_email ?? '')
  const [draftPropTel, setDraftPropTel] = useState(l.proprietaire_telephone ?? '')
  const [draftHonoraires, setDraftHonoraires] = useState<number | null>(l.honoraires_pct)
  const [draftIban, setDraftIban] = useState(l.iban ?? '')
  const [draftBic, setDraftBic] = useState(l.bic ?? '')
  const [draftNom, setDraftNom] = useState(l.nom)
  const [draftType, setDraftType] = useState(l.type_logement ?? '')
  const [draftAdresse, setDraftAdresse] = useState(l.adresse)
  const [draftTelephone, setDraftTelephone] = useState(l.telephone ?? '')
  const [draftPays, setDraftPays] = useState(l.pays ?? 'FR')
  const [draftNumeroAl, setDraftNumeroAl] = useState(l.numero_al ?? '')
  const [draftHeureArrivee, setDraftHeureArrivee] = useState(l.heure_arrivee ?? '')
  const [draftHeureDepart, setDraftHeureDepart] = useState(l.heure_depart ?? '')
  const [draftWifiNom, setDraftWifiNom] = useState(l.wifi_nom ?? '')
  const [draftWifiMdp, setDraftWifiMdp] = useState(l.wifi_mdp ?? '')
  const [draftCodeAcces, setDraftCodeAcces] = useState(l.code_acces ?? '')
  const [draftUrgenceNom, setDraftUrgenceNom] = useState(l.contact_urgence_nom ?? '')
  const [draftUrgenceTel, setDraftUrgenceTel] = useState(l.contact_urgence_tel ?? '')
  const [draftMenageNom, setDraftMenageNom] = useState(l.contact_menage_nom ?? '')
  const [draftMenageTel, setDraftMenageTel] = useState(l.contact_menage_tel ?? '')

  // Modale « Nouvelle réservation » (vide, ou préremplie depuis une réservation Airbnb / Booking)
  const [quick, setQuick] = useState<null | { defaults?: { logementNom?: string; dateArrivee?: string; dateDepart?: string }; platform?: 'airbnb' | 'booking' | 'vrbo' }>(null)

  // ─── Enregistrement ───
  const saveCaracteristiques = () => updateLogement(l.id, {
    capacite_max: draftCapacite,
    surface_m2: draftSurface,
    nb_chambres: draftChambres,
    nb_lits: draftLits,
    nb_sdb: draftSdb,
    numero_enregistrement: draftNumeroEnreg || null,
    classement_etoiles: draftClassement,
    dpe: draftDpe || null,
  })
  const saveDescription = () => updateLogement(l.id, {
    description: draftDescription,
    description_pt: draftDescriptionPt || null,
    description_en: draftDescriptionEn || null,
  })
  const saveConditions = () => updateLogement(l.id, {
    conditions_annulation: draftConditions.trim() || null,
    conditions_annulation_pt: draftConditionsPt || null,
    conditions_annulation_en: draftConditionsEn || null,
  })
  const saveReglement = () => updateLogement(l.id, {
    reglement_interieur: draftReglement.trim() || null,
    reglement_interieur_pt: draftReglementPt || null,
    reglement_interieur_en: draftReglementEn || null,
  })
  const saveContrat = () => updateLogement(l.id, {
    contrat_options: { regime: draftRegime, delai_caution_jours: draftDelaiCaution, charges_incluses: draftCharges, arrivee_autonome: draftAutonome, solde_avant_heures: draftSolde },
    clauses_particulieres: draftClauses.trim() || null,
    clauses_particulieres_pt: draftClausesPt.trim() || null,
    clauses_particulieres_en: draftClausesEn.trim() || null,
  })
  const resetContrat = () => {
    setDraftRegime(contratOpts.regime); setDraftDelaiCaution(contratOpts.delai_caution_jours); setDraftCharges(contratOpts.charges_incluses); setDraftAutonome(contratOpts.arrivee_autonome); setDraftSolde(contratOpts.solde_avant_heures)
    setDraftClauses(l.clauses_particulieres ?? ''); setDraftClausesPt(l.clauses_particulieres_pt ?? ''); setDraftClausesEn(l.clauses_particulieres_en ?? '')
  }
  const saveTarifs = () => updateLogement(l.id, {
    tarif_nuitee_moyen: draftTarifNuit,
    frais_menage: draftFraisMenage,
    caution: draftCaution,
    methodes_paiement: draftMethodesPaiement || undefined,
  })
  const saveEquipements = () => updateLogement(l.id, {
    equipements: draftEquipements,
    animaux_acceptes: draftAnimaux,
    fumeur_accepte: draftFumeur,
  })
  const saveLiens = () => updateLogement(l.id, {
    lien_airbnb: draftLienAirbnb || null,
    lien_booking: draftLienBooking || null,
    lien_gmb: draftLienGmb || null,
    lien_site_direct: draftLienSiteDirect || null,
    lien_driing: draftLienDriing || null,
  })
  async function saveCalendriers() {
    const urls = [draftIcalAirbnb, draftIcalBooking, draftIcalVrbo, draftIcalAutre].map(u => u.trim())
    if (urls.some(u => u && !/^(https?|webcal):\/\//i.test(u))) {
      return { error: 'Un lien de calendrier commence par https:// (ou webcal://).' }
    }
    const r = await updateLogement(l.id, {
      ical_airbnb: urls[0] || null,
      ical_booking: urls[1] || null,
      ical_vrbo: urls[2] || null,
      ical_autre: urls[3] || null,
    })
    // Lien enregistré mais illisible : la carte reste ouverte et le dit
    return r.warning ? { error: r.warning } : r
  }
  const [gere, setGere] = useState(l.gere_conciergerie === true)
  const [gereErr, setGereErr] = useState<string | null>(null)
  async function choisirGere(v: boolean) {
    if (v === gere && l.gere_conciergerie != null) return
    const avant = gere
    setGere(v); setGereErr(null)
    const r = await updateLogement(l.id, { gere_conciergerie: v })
    if (r.error) { setGere(avant); setGereErr('Ton choix n’a pas été gardé. Réessaie dans un instant.') }
  }
  const saveProprietaire = () => updateLogement(l.id, {
    proprietaire_nom: draftPropNom || null,
    proprietaire_email: draftPropEmail || null,
    proprietaire_telephone: draftPropTel || null,
    honoraires_pct: draftHonoraires,
    iban: draftIban.trim() || null,
    bic: draftBic.trim() || null,
  })
  async function saveInfosGenerales() {
    if (!draftNom.trim()) return { error: 'Le nom du logement est requis.' }
    if (!draftAdresse.trim()) return { error: "L'adresse est requise." }
    return updateLogement(l.id, {
      nom: draftNom.trim(),
      type_logement: draftType || null,
      adresse: draftAdresse.trim(),
      telephone: draftTelephone,
      pays: draftPays,
      numero_al: draftPays === 'PT' ? (draftNumeroAl || null) : null,
    })
  }
  const saveInfosPratiques = () => updateLogement(l.id, {
    heure_arrivee: draftHeureArrivee || undefined,
    heure_depart: draftHeureDepart || undefined,
    wifi_nom: draftWifiNom,
    wifi_mdp: draftWifiMdp,
    code_acces: draftCodeAcces,
  })
  const saveContacts = () => updateLogement(l.id, {
    contact_urgence_nom: draftUrgenceNom || null,
    contact_urgence_tel: draftUrgenceTel || null,
    contact_menage_nom: draftMenageNom || null,
    contact_menage_tel: draftMenageTel || null,
  })

  // ─── Réservations : séjours saisis + réservations Airbnb / Booking non encore complétées ───
  const sejourArrivals = new Set(sejours.map(sj => sj.date_arrivee))
  const icalFree = icalResas.filter(r => !sejourArrivals.has(r.dateArrivee))

  type Stay = {
    key: string
    kind: 'sejour' | 'ical'
    arrive: string
    depart: string
    name: string
    amount: number | null
    sejour?: Sejour
    ical?: IcalResa
  }
  const stays: Stay[] = [
    ...sejours.map(sj => ({
      key: `s-${sj.id}`, kind: 'sejour' as const, arrive: sj.date_arrivee, depart: sj.date_depart,
      name: sj.voyageurs ? `${sj.voyageurs.prenom} ${sj.voyageurs.nom}`.trim() : 'Séjour privé',
      amount: sj.montant, sejour: sj,
    })),
    ...icalFree.map(r => ({
      key: `i-${r.id}`, kind: 'ical' as const, arrive: r.dateArrivee, depart: r.dateDepart,
      name: r.label, amount: null, ical: r,
    })),
  ]
  const upcoming = stays
    .filter(st => st.depart > today)
    .sort((a, b) => a.arrive.localeCompare(b.arrive))
  const current = upcoming.find(st => st.arrive <= today)
  const nextArrival = upcoming.find(st => st.arrive >= today)
  const nextApres = current ? upcoming.find(st => st !== current && st.arrive >= current.depart) : undefined

  // ─── Chiffres de l'année (date du jour à Paris) ───
  const year = today.slice(0, 4)
  const yearStart = `${year}-01-01`
  const elapsed = Math.max(1, daysBetween(yearStart, today))
  const nights = new Set<string>()
  for (const st of stays) {
    let d = st.arrive < yearStart ? yearStart : st.arrive
    const end = st.depart < today ? st.depart : today
    let guard = 0
    while (d < end && guard++ < 400) { nights.add(d); d = addDays(d, 1) }
  }
  const occupation = Math.min(100, Math.round((nights.size / elapsed) * 100))

  const recentVoyageurs = (() => {
    const seen = new Set<string>()
    return [...sejours]
      .filter(sj => sj.date_arrivee <= today)
      .sort((a, b) => b.date_arrivee.localeCompare(a.date_arrivee))
      .filter(sj => {
        if (!sj.voyageurs || seen.has(sj.voyageur_id)) return false
        seen.add(sj.voyageur_id)
        return true
      })
      .slice(0, 5)
  })()

  // ─── Ce qui manque à la fiche ───
  const numeroOk = isPT ? !!l.numero_al : !!l.numero_enregistrement
  const checklist: Array<{ key: string; label: string; done: boolean; href: string }> = [
    { key: 'calendriers', label: 'Calendrier Airbnb / Booking', done: icalStatus.length > 0, href: '#modifier-calendriers' },
    { key: 'numero', label: isPT ? 'Numéro AL' : "Numéro d'enregistrement", done: numeroOk, href: isPT ? '#modifier-infos' : '#modifier-caracteristiques' },
    { key: 'accueil', label: 'Arrivée des voyageurs', done: !!(l.heure_arrivee && (l.wifi_nom || l.code_acces)), href: '#modifier-accueil' },
    { key: 'tarifs', label: 'Tarifs', done: !!l.tarif_nuitee_moyen, href: '#modifier-tarifs' },
    { key: 'description', label: 'Description', done: !!l.description, href: '#modifier-description' },
    { key: 'annulation', label: "Conditions d'annulation", done: !!l.conditions_annulation, href: '#modifier-annulation' },
    { key: 'reglement', label: 'Règlement intérieur', done: !!l.reglement_interieur, href: '#modifier-reglement' },
  ]
  // Annulation et règlement vides : l'assistant de contrat met les textes par défaut, rien ne manque
  const missing = checklist.filter(c => !c.done && c.key !== 'annulation' && c.key !== 'reglement')

  // ── Ta fiche en sections (19/11/2026) : statut de chaque section du rail.
  // done : true (fait), false (à compléter), null (facultatif, sans badge).
  const ficheSections: Array<{ key: string; group: string; label: string; done: boolean | null }> = [
    { key: 'infos', group: 'L’essentiel', label: 'Informations générales', done: !!(l.nom && l.adresse) },
    { key: 'caracteristiques', group: 'L’essentiel', label: 'Caractéristiques et conformité', done: numeroOk },
    { key: 'calendriers', group: 'L’essentiel', label: 'Calendriers connectés', done: icalStatus.length > 0 },
    { key: 'accueil', group: 'Pour tes voyageurs', label: 'Arrivée des voyageurs', done: !!(l.heure_arrivee && (l.wifi_nom || l.code_acces)) },
    { key: 'equipements', group: 'Pour tes voyageurs', label: 'Équipements et règles', done: (l.equipements ?? []).length > 0 },
    { key: 'description', group: 'Pour tes voyageurs', label: 'Description', done: !!l.description },
    { key: 'contacts', group: 'Pour tes voyageurs', label: 'Contacts utiles', done: null },
    { key: 'tarifs', group: 'Pour tes contrats', label: 'Tarifs', done: !!l.tarif_nuitee_moyen },
    { key: 'regles', group: 'Pour tes contrats', label: 'Annulation et règlement', done: !!(l.conditions_annulation && l.reglement_interieur) },
    { key: 'contrat', group: 'Pour tes contrats', label: 'Contrat', done: null },
    { key: 'annonces', group: 'Le reste', label: 'Annonces en ligne', done: null },
    { key: 'proprietaire', group: 'Le reste', label: 'Propriétaire', done: null },
  ]
  // Ancre d'une carte (#modifier-<id> ou #<id>) → section du rail
  const sectionOf = (cardId: string) => (cardId === 'annulation' || cardId === 'reglement' ? 'regles' : cardId)
  const [active, setActive] = useState<string>('')
  const [menu, setMenu] = useState(false)
  useFermerDehors(menu, () => setMenu(false))
  // Téléphone : la rubrique s'ouvre sous sa ligne, pas dans une 2e colonne
  const [tel, setTel] = useState(false)
  useEffect(() => {
    const mq = window.matchMedia('(max-width: 860px)')
    const lire = () => setTel(mq.matches)
    lire()
    mq.addEventListener('change', lire)
    return () => mq.removeEventListener('change', lire)
  }, [])
  useEffect(() => {
    const fromHash = () => {
      const id = window.location.hash.replace(/^#(modifier-)?/, '')
      const key = sectionOf(id)
      if (ficheSections.some(x => x.key === key)) {
        setActive(key)
        setTimeout(() => document.getElementById(`ligne-${key}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 60)
      }
    }
    fromHash()
    window.addEventListener('hashchange', fromHash)
    return () => window.removeEventListener('hashchange', fromHash)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  function openSection(key: string) {
    if (window.location.hash) window.history.replaceState(null, '', window.location.pathname + window.location.search)
    setActive(key)
    // La rubrique ouverte au-dessus se referme : on garde la ligne touchée à l'écran
    if (tel) setTimeout(() => document.getElementById(`ligne-${key}`)?.scrollIntoView({ block: 'start' }), 0)
    else if ((document.getElementById('fiche')?.getBoundingClientRect().top ?? 0) > window.innerHeight * 0.6) document.getElementById('fiche')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }
  // Une rubrique s'ouvre prête à modifier ; celles qui montrent déjà quelque
  // chose d'utile (liens, état des calendriers, longs textes) s'ouvrent en lecture.
  const direct = active === 'calendriers' ? icalStatus.length === 0
    : active === 'annonces' ? !(l.lien_airbnb || l.lien_booking || l.lien_gmb || l.lien_driing || l.lien_site_direct)
      : active === 'contacts' ? !(l.contact_menage_nom || l.contact_urgence_nom)
        : active !== 'regles'

  const annonces = [
    { key: 'airbnb', label: 'Airbnb', url: l.lien_airbnb, color: SOURCE_FG.airbnb, letter: 'A' },
    { key: 'booking', label: 'Booking.com', url: l.lien_booking, color: SOURCE_FG.booking, letter: 'B' },
    { key: 'gmb', label: 'Fiche Google', url: l.lien_gmb, color: 'var(--accent-text)', letter: 'G' },
    { key: 'driing', label: 'Driing', url: l.lien_driing, color: BROWN, letter: 'D' },
    { key: 'site', label: 'Site de réservation directe', url: l.lien_site_direct, color: AMBER, letter: '' },
  ].filter(a => !!a.url)

  type Contact = { key: string; role: string; Icon: React.ElementType; color: string; name: string; tel: string | null }
  const contacts: Contact[] = []
  if (l.contact_menage_nom) contacts.push({ key: 'menage', role: 'Ménage', Icon: Broom, color: 'var(--ton-rose)', name: l.contact_menage_nom, tel: l.contact_menage_tel })
  if (l.contact_urgence_nom) contacts.push({ key: 'urgence', role: 'Urgence', Icon: Warning, color: 'var(--danger)', name: l.contact_urgence_nom, tel: l.contact_urgence_tel })
  if (l.telephone) contacts.push({ key: 'logement', role: 'Logement', Icon: House, color: 'var(--accent-text)', name: 'Téléphone du logement', tel: l.telephone })

  const { supprimer, busy: deleting, dialog: deleteDialog } = useSupprimerLogement()
  const [deleteError, setDeleteError] = useState('')

  const typeLabel = l.type_logement ? (TYPE_LABELS[l.type_logement] ?? l.type_logement) : 'Logement'
  const ville = extractCity(l.adresse)
  async function pause() {
    const r = await updateLogement(l.id, { actif: l.actif === false })
    if (r?.error) setDeleteError(r.error)
  }
  const mapsHref = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(l.adresse)}`

  // ── Une ligne par rubrique, avec ce qu'elle contient déjà ──
  const h = (v: string | null) => (v ? v.slice(0, 5).replace(/^0/, '').replace(':00', ' h').replace(':', ' h ') : '')
  const liste = (...v: Array<string | false | null | undefined | 0>) => v.filter(Boolean).join(', ')
  const nbEq = (l.equipements ?? []).length
  const flux = [l.ical_airbnb && 'Airbnb', l.ical_booking && 'Booking', l.ical_vrbo && 'Abritel', l.ical_autre && 'autre'].filter(Boolean).join(', ')
  const GROUPES: Array<[string, Array<{ key: string; Icon: React.ElementType; t: string; s: string; vide?: boolean }>]> = [
    ['Accueillir', [
      { key: 'accueil', Icon: Clock, t: 'Arrivée et départ', s: liste(l.heure_arrivee && `arrivée ${h(l.heure_arrivee)}`, l.heure_depart && `départ ${h(l.heure_depart)}`, l.wifi_nom && 'Wi-Fi', l.code_acces && 'code') || 'Horaires, Wi-Fi, code d’entrée', vide: !(l.heure_arrivee && (l.wifi_nom || l.code_acces)) },
      { key: 'equipements', Icon: ListChecks, t: 'Équipements et règles', s: nbEq ? liste(`${nbEq} ${nbEq > 1 ? 'équipements' : 'équipement'}`, l.animaux_acceptes && 'animaux acceptés', l.fumeur_accepte && 'fumeurs acceptés') : 'Aucun équipement coché', vide: !nbEq },
      { key: 'contacts', Icon: Phone, t: 'Contacts utiles', s: liste(l.contact_menage_nom && `${l.contact_menage_nom}, ménage`, l.contact_urgence_nom && `${l.contact_urgence_nom}, urgence`) || 'Ménage, urgence' },
    ]],
    ['Le logement', [
      { key: 'infos', Icon: MapPin, t: 'Nom et adresse', s: liste(typeLabel, l.adresse) },
      { key: 'caracteristiques', Icon: Ruler, t: 'Taille et numéro officiel', s: liste(`${l.capacite_max} ${l.capacite_max > 1 ? 'personnes' : 'personne'}`, l.surface_m2 && `${l.surface_m2} m²`, l.nb_chambres && `${l.nb_chambres} ${l.nb_chambres > 1 ? 'chambres' : 'chambre'}`, !isPT && l.dpe && `DPE ${l.dpe}`), vide: !numeroOk },
      { key: 'description', Icon: TextAlignLeft, t: 'Description', s: l.description ? `${l.description.slice(0, 60).trim()}${l.description.length > 60 ? '…' : ''}` : 'Le texte qui le présente', vide: !l.description },
      { key: 'proprietaire', Icon: User, t: 'Propriétaire', s: l.proprietaire_nom ? liste(l.proprietaire_nom, gere && l.honoraires_pct != null && `${l.honoraires_pct} % d’honoraires`) : gere ? 'Géré en conciergerie' : 'Toi, ou une conciergerie' },
    ]],
    ['Louer', [
      { key: 'calendriers', Icon: LinkSimple, t: 'Calendriers', s: flux ? `Reliés : ${flux}` : 'Relie Airbnb ou Booking', vide: icalStatus.length === 0 },
      { key: 'tarifs', Icon: CurrencyEur, t: 'Tarifs', s: liste(l.tarif_nuitee_moyen && `${fmtEur(l.tarif_nuitee_moyen)} la nuit`, l.frais_menage && `${fmtEur(l.frais_menage)} de ménage`, l.caution && `${fmtEur(l.caution)} de caution`) || 'La nuit, le ménage, la caution', vide: !l.tarif_nuitee_moyen },
      { key: 'annonces', Icon: Storefront, t: 'Annonces en ligne', s: annonces.map(a => a.label).join(', ') || 'Tes liens Airbnb, Booking, Driing' },
    ]],
    ['Contrat', [
      { key: 'regles', Icon: Scroll, t: 'Annulation et règlement', s: l.conditions_annulation || l.reglement_interieur ? 'Tes textes, repris dans tes contrats' : 'Textes par défaut' },
      { key: 'contrat', Icon: FileText, t: 'Options du contrat', s: 'Régime, caution, clauses' },
    ]],
  ]

  const ligneCourte = (st: Stay) => {
    const prix = st.amount != null && st.amount > 0 ? fmtEur(st.amount) : null
    const statut = st.sejour?.voyageurs ? (st.sejour.contrat_statut === 'en_attente' ? ', contrat à signer' : st.sejour.contrat_statut === 'signe' && st.sejour.contrat_lien ? ', contrat signé' : '') : ''
    const quand = st.arrive <= today ? `jusqu’au ${fmtDate(st.depart)}` : `${fmtDate(st.arrive)} au ${fmtDate(st.depart)}`
    const corps = <span className="mf-x">{st.name}<small>{quand}{st.ical?.platform && !st.name.toLowerCase().includes(st.ical.platform) ? `, ${PLATFORM_LABEL[st.ical.platform]}` : ''}{statut}</small></span>
    if (st.kind === 'ical' && st.ical) {
      const r = st.ical
      return (
        <button key={st.key} type="button" className="mf-li" title="Ajoute le voyageur et le montant"
          onClick={() => setQuick({ defaults: { logementNom: l.nom, dateArrivee: r.dateArrivee, dateDepart: r.dateDepart }, platform: r.platform ?? undefined })}>
          {corps}<span className="mf-lk">Compléter</span>
        </button>
      )
    }
    const fin = <>{corps}{prix && <b>{prix}</b>}<CaretRight size={15} /></>
    return st.sejour?.voyageurs
      ? <Link key={st.key} href={`/dashboard/voyageurs/${st.sejour.voyageurs.id}`} className="mf-li">{fin}</Link>
      : <ScopedLink key={st.key} logementId={l.id} href={`/dashboard/calendrier?date=${st.arrive}`} className="mf-li">{fin}</ScopedLink>
  }

  const enLettres = (iso: string) => new Date(toUtc(iso)).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', timeZone: 'UTC' })
  const situation = l.actif === false
    ? 'En pause. Le menu « … » en haut à droite le remet en service.'
    : current
      ? `${current.name} est là jusqu’au ${enLettres(current.depart)}.${nextApres ? ` Ensuite, ${nextApres.name} le ${enLettres(nextApres.arrive)}.` : ''}`
      : nextArrival
        ? `Libre ce soir. ${nextArrival.name} arrive le ${enLettres(nextArrival.arrive)}.`
        : 'Libre, aucune arrivée prévue pour le moment.'

  const panneau = (
    <EditDirect.Provider value={direct}>
      <div className="mf-st">
            {active === 'infos' && (
              <>
              {/* Informations générales */}
              <EditableCard
                id="infos"
                title="Informations générales"
                subtitle="Nom, type, adresse et pays"
                icon={<Info size={17} weight="fill" />}
                onSave={saveInfosGenerales}
                onCancel={() => { setDraftNom(l.nom); setDraftType(l.type_logement ?? ''); setDraftAdresse(l.adresse); setDraftTelephone(l.telephone ?? ''); setDraftPays(l.pays ?? 'FR'); setDraftNumeroAl(l.numero_al ?? '') }}
                view={
                  <div style={s.rows}>
                    <Row k="Nom" v={l.nom} />
                    <Row k="Type" v={typeLabel} />
                    <Row k="Adresse" v={l.adresse} />
                    <Row k="Pays" v={isPT ? 'Portugal' : 'France'} />
                    {isPT && <Row k="N° Alojamento Local" v={l.numero_al || 'À renseigner'} muted={!l.numero_al} />}
                  </div>
                }
                edit={
                  <div style={s.editGrid}>
                    <Field label="Nom du logement" wide><input style={s.editInput} type="text" value={draftNom} onChange={e => setDraftNom(e.target.value)} /></Field>
                    <Field label="Type">
                      <select style={s.editInput} value={draftType} onChange={e => setDraftType(e.target.value)}>
                        <option value="">Non renseigné</option>
                        {Object.entries(TYPE_LABELS).map(([slug, label]) => <option key={slug} value={slug}>{label}</option>)}
                      </select>
                    </Field>
                    <Field label="Pays">
                      <select style={s.editInput} value={draftPays} onChange={e => setDraftPays(e.target.value)}>
                        <option value="FR">France</option>
                        <option value="PT">Portugal</option>
                      </select>
                    </Field>
                    <Field label="Adresse complète" wide><input style={s.editInput} type="text" value={draftAdresse} onChange={e => setDraftAdresse(e.target.value)} /></Field>
                    <Field label="Téléphone du logement"><input style={s.editInput} type="tel" value={draftTelephone} onChange={e => setDraftTelephone(e.target.value)} placeholder="06 00 00 00 00" /></Field>
                    {draftPays === 'PT' && (
                      <Field label="N° Alojamento Local"><input style={s.editInput} type="text" value={draftNumeroAl} onChange={e => setDraftNumeroAl(e.target.value)} placeholder="12345/AL" /></Field>
                    )}
                    <p style={{ ...s.hintText, gridColumn: '1 / -1' }}>
                      Si tu renommes le logement, tout l&apos;historique (séjours, contrats, déclarations, revenus) suit automatiquement.
                    </p>
                  </div>
                }
              />

              </>
            )}
            {active === 'caracteristiques' && (
              <>
              {/* Caractéristiques & conformité */}
              <EditableCard
                id="caracteristiques"
                title="Caractéristiques et conformité"
                subtitle={isPT ? 'Capacité et pièces, reprises dans tes contrats' : "Capacité, numéro d'enregistrement, classement et DPE, repris dans tes contrats"}
                icon={<ShieldCheck size={17} weight="fill" />}
                onSave={saveCaracteristiques}
                onCancel={() => {
                  setDraftCapacite(l.capacite_max); setDraftSurface(l.surface_m2); setDraftChambres(l.nb_chambres)
                  setDraftLits(l.nb_lits); setDraftSdb(l.nb_sdb); setDraftNumeroEnreg(l.numero_enregistrement ?? '')
                  setDraftClassement(l.classement_etoiles); setDraftDpe(l.dpe ?? '')
                }}
                view={
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                    <div style={s.tiles}>
                      <div style={s.tile}>
                        <span style={s.tileLabel}>{isPT ? 'Numéro AL' : "Numéro d'enregistrement"}</span>
                        {numeroOk
                          ? <span style={{ ...s.tileValue, fontSize: '15px', wordBreak: 'break-all' }}>{isPT ? l.numero_al : l.numero_enregistrement}</span>
                          : <a href={isPT ? '#modifier-infos' : '#modifier-caracteristiques'} style={s.tileMissing}><Warning size={13} weight="fill" /> À renseigner</a>}
                      </div>
                      <div style={s.tile}>
                        <span style={s.tileLabel}>Classement</span>
                        {l.classement_etoiles
                          ? <span style={{ ...s.tileValue, color: AMBER, display: 'flex', gap: '2px' }}>{Array.from({ length: l.classement_etoiles }).map((_, i) => <Star key={i} size={16} weight="fill" />)}</span>
                          : <span style={{ ...s.tileValue, fontSize: '15px', color: 'var(--text-3)' }}>Non classé</span>}
                      </div>
                      {!isPT && (
                        <div style={{ ...s.tile, flex: '2 1 260px' }}>
                          <span style={s.tileLabel}>Diagnostic de performance énergétique</span>
                          <div style={s.dpeScale} aria-label={l.dpe ? `DPE ${l.dpe}` : 'DPE non renseigné'}>
                            {DPE_SCALE.map(letter => {
                              const dc = dpeColor(letter)
                              const on = l.dpe === letter
                              return (
                                <span key={letter} style={{
                                  ...s.dpeCell, background: on ? dc.fg : dc.bg, color: on ? '#fff' : dc.fg,
                                  transform: on ? 'scale(1.12)' : undefined, fontWeight: on ? 800 : 600,
                                  boxShadow: on ? '0 2px 8px rgba(0,0,0,0.18)' : undefined,
                                }}>{letter}</span>
                              )
                            })}
                          </div>
                          {!l.dpe && <span style={{ fontSize: '12px', color: 'var(--text-3)' }}>Non renseigné</span>}
                        </div>
                      )}
                    </div>
                    <div style={s.inlineFacts}>
                      <span><Users size={14} weight="duotone" /> {l.capacite_max} voyageur{l.capacite_max > 1 ? 's' : ''}</span>
                      <span><Door size={14} weight="duotone" /> {l.nb_chambres ?? '?'} chambre{(l.nb_chambres ?? 0) > 1 ? 's' : ''}</span>
                      <span><Bed size={14} weight="duotone" /> {l.nb_lits ?? '?'} lit{(l.nb_lits ?? 0) > 1 ? 's' : ''}</span>
                      <span><Shower size={14} weight="duotone" /> {l.nb_sdb ?? '?'} salle{(l.nb_sdb ?? 0) > 1 ? 's' : ''} de bain</span>
                      <span><Ruler size={14} weight="duotone" /> {l.surface_m2 ? `${l.surface_m2} m²` : 'surface ?'}</span>
                    </div>
                  </div>
                }
                edit={
                  <div style={s.editGrid}>
                    <Field label="Capacité (personnes)"><input style={s.editInput} type="number" min={1} value={draftCapacite} onChange={e => setDraftCapacite(parseInt(e.target.value) || 1)} /></Field>
                    <Field label="Surface (m²)"><input style={s.editInput} type="number" min={0} value={draftSurface ?? ''} onChange={e => setDraftSurface(e.target.value ? parseFloat(e.target.value) : null)} /></Field>
                    <Field label="Chambres"><input style={s.editInput} type="number" min={0} value={draftChambres ?? ''} onChange={e => setDraftChambres(e.target.value ? parseInt(e.target.value) : null)} /></Field>
                    <Field label="Lits"><input style={s.editInput} type="number" min={0} value={draftLits ?? ''} onChange={e => setDraftLits(e.target.value ? parseInt(e.target.value) : null)} /></Field>
                    <Field label="Salles de bain"><input style={s.editInput} type="number" min={0} value={draftSdb ?? ''} onChange={e => setDraftSdb(e.target.value ? parseInt(e.target.value) : null)} /></Field>
                    {!isPT && (
                      <Field label="Numéro d'enregistrement"><input style={s.editInput} type="text" value={draftNumeroEnreg} onChange={e => setDraftNumeroEnreg(e.target.value)} placeholder="Délivré par ta mairie" /></Field>
                    )}
                    <Field label={isPT ? 'Classement (étoiles)' : 'Classement Atout France'}>
                      <select style={s.editInput} value={draftClassement ?? ''} onChange={e => setDraftClassement(e.target.value ? parseInt(e.target.value) : null)}>
                        <option value="">Non classé</option>
                        {[1, 2, 3, 4, 5].map(n => <option key={n} value={n}>{n} étoile{n > 1 ? 's' : ''}</option>)}
                      </select>
                    </Field>
                    {!isPT && (
                      <Field label="DPE">
                        <select style={s.editInput} value={draftDpe} onChange={e => setDraftDpe(e.target.value)}>
                          <option value="">Non renseigné</option>
                          {DPE_SCALE.map(x => <option key={x} value={x}>{x}</option>)}
                        </select>
                      </Field>
                    )}
                    {isPT && <p style={{ ...s.hintText, gridColumn: '1 / -1' }}>Le numéro d&apos;Alojamento Local se renseigne dans Informations générales.</p>}
                  </div>
                }
              />

              </>
            )}
            {active === 'calendriers' && (
              <>
              {/* Calendriers connectés */}
              <EditableCard
                id="calendriers"
                title="Calendriers connectés"
                subtitle="Tes réservations Airbnb, Booking et Vrbo arrivent toutes seules, les ménages se planifient"
                icon={<LinkSimple size={17} weight="bold" />}
                onSave={saveCalendriers}
                onCancel={() => {
                  setDraftIcalAirbnb(l.ical_airbnb ?? '')
                  setDraftIcalBooking(l.ical_booking ?? '')
                  setDraftIcalVrbo(l.ical_vrbo ?? '')
                  setDraftIcalAutre(l.ical_autre ?? '')
                }}
                hasValue={icalStatus.length > 0}
                addLabel="Connecter"
                emptyView={
                  <div style={s.emptyBox}>
                    <CalendarBlank size={26} weight="duotone" color="var(--accent-text)" />
                    <strong style={{ fontSize: '14px', color: 'var(--text)' }}>Aucun calendrier connecté</strong>
                    <span style={{ fontSize: '12.5px', color: 'var(--text-3)', lineHeight: 1.5, maxWidth: '440px' }}>
                      Colle le lien d&apos;export de ton annonce Airbnb ou Booking : tes réservations s&apos;affichent ici,
                      dans le calendrier et dans le planning de ton équipe de ménage.
                    </span>
                    <a href="#modifier-calendriers" style={s.btnSoft}><LinkSimple size={13} weight="bold" /> Connecter un calendrier</a>
                  </div>
                }
                view={<IcalSyncSection logementId={l.id} status={icalStatus} />}
                edit={
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                    <div style={s.editGrid2}>
                      <Field label="Airbnb"><input style={s.editInput} type="url" value={draftIcalAirbnb} onChange={e => setDraftIcalAirbnb(e.target.value)} placeholder="https://www.airbnb.fr/calendar/ical/…" /></Field>
                      <Field label="Booking.com"><input style={s.editInput} type="url" value={draftIcalBooking} onChange={e => setDraftIcalBooking(e.target.value)} placeholder="https://admin.booking.com/…/ical.html?…" /></Field>
                      <Field label="Vrbo / Abritel"><input style={s.editInput} type="url" value={draftIcalVrbo} onChange={e => setDraftIcalVrbo(e.target.value)} placeholder="https://www.vrbo.com/icalendar/…" /></Field>
                      <Field label="Autre (site, logiciel…)"><input style={s.editInput} type="url" value={draftIcalAutre} onChange={e => setDraftIcalAutre(e.target.value)} placeholder="https://…" /></Field>
                    </div>
                    <div style={s.tip}>
                      <Info size={15} weight="fill" style={{ flexShrink: 0, marginTop: '1px' }} />
                      <span>
                        <strong>Airbnb</strong> : Calendrier, ton annonce, Disponibilités, Synchroniser les calendriers, Exporter le calendrier.{' '}
                        <strong>Booking.com</strong> : extranet, Tarifs et disponibilités, Synchroniser les calendriers, Exporter.{' '}
                        <Link href="/dashboard/aide/logements-voyageurs/synchroniser-airbnb-ical" style={{ color: 'var(--accent-text)', fontWeight: 600 }}>Guide pas à pas</Link>
                      </span>
                    </div>
                  </div>
                }
              />

              </>
            )}
            {active === 'accueil' && (
              <>
              {/* Arrivée des voyageurs */}
              <EditableCard
                id="accueil"
                title="Arrivée des voyageurs"
                subtitle="Horaires, Wi-Fi et code, repris dans tes messages"
                icon={<Key size={17} weight="fill" />}
                onSave={saveInfosPratiques}
                onCancel={() => { setDraftHeureArrivee(l.heure_arrivee ?? ''); setDraftHeureDepart(l.heure_depart ?? ''); setDraftWifiNom(l.wifi_nom ?? ''); setDraftWifiMdp(l.wifi_mdp ?? ''); setDraftCodeAcces(l.code_acces ?? '') }}
                hasValue={!!(l.heure_arrivee || l.heure_depart || l.code_acces || l.wifi_nom)}
                addLabel="Ajouter"
                emptyView={<p style={s.emptyHint}>Horaires d&apos;arrivée et de départ, Wi-Fi, code de la boîte à clés.</p>}
                view={
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                    <div style={s.timeRow}>
                      <div style={s.timeTile}>
                        <SignIn size={18} weight="duotone" color="var(--accent-text)" />
                        <span style={s.tileLabel}>Arrivée</span>
                        <span style={s.timeValue}>{l.heure_arrivee ? `dès ${l.heure_arrivee.slice(0, 5)}` : '?'}</span>
                      </div>
                      <div style={s.timeTile}>
                        <SignOut size={18} weight="duotone" color={AMBER} />
                        <span style={s.tileLabel}>Départ</span>
                        <span style={s.timeValue}>{l.heure_depart ? `avant ${l.heure_depart.slice(0, 5)}` : '?'}</span>
                      </div>
                    </div>
                    {l.wifi_nom && (
                      <div style={s.secretRow}>
                        <WifiHigh size={18} weight="bold" color="var(--accent-text)" />
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div style={s.secretLabel}>Wi-Fi : {l.wifi_nom}</div>
                          {l.wifi_mdp && <div style={s.secretValue}>{l.wifi_mdp}</div>}
                        </div>
                        <CopyButton value={l.wifi_mdp || l.wifi_nom} />
                      </div>
                    )}
                    {l.code_acces && (
                      <div style={s.secretRow}>
                        <Key size={18} weight="bold" color="var(--accent-text)" />
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div style={s.secretLabel}>Code d&apos;accès</div>
                          <div style={s.secretValue}>{l.code_acces}</div>
                        </div>
                        <CopyButton value={l.code_acces} />
                      </div>
                    )}
                    <Link href="/dashboard/outils-impression#affiche" style={s.linkRow}>
                      <Printer size={16} weight="bold" />
                      <span style={{ flex: 1 }}>Imprimer l&apos;affiche Wi-Fi et accueil</span>
                      <ArrowRight size={13} weight="bold" />
                    </Link>
                  </div>
                }
                edit={
                  <div style={s.editGrid}>
                    <Field label="Heure d'arrivée"><input style={s.editInput} type="time" value={draftHeureArrivee} onChange={e => setDraftHeureArrivee(e.target.value)} /></Field>
                    <Field label="Heure de départ"><input style={s.editInput} type="time" value={draftHeureDepart} onChange={e => setDraftHeureDepart(e.target.value)} /></Field>
                    <Field label="Nom du Wi-Fi"><input style={s.editInput} type="text" value={draftWifiNom} onChange={e => setDraftWifiNom(e.target.value)} placeholder="MaBox-5G" /></Field>
                    <Field label="Mot de passe Wi-Fi"><input style={s.editInput} type="text" value={draftWifiMdp} onChange={e => setDraftWifiMdp(e.target.value)} /></Field>
                    <Field label="Code d'accès (boîte à clés, porte)" wide><input style={s.editInput} type="text" value={draftCodeAcces} onChange={e => setDraftCodeAcces(e.target.value)} placeholder="1234A" /></Field>
                  </div>
                }
              />

              </>
            )}
            {active === 'equipements' && (
              <>
              {/* Équipements */}
              <EditableCard
                id="equipements"
                title="Équipements et règles"
                subtitle="Ce que trouvent tes voyageurs, animaux et tabac compris"
                icon={<Sparkle size={17} weight="fill" />}
                onSave={saveEquipements}
                onCancel={() => { setDraftEquipements(l.equipements ?? []); setDraftAnimaux(l.animaux_acceptes ?? false); setDraftFumeur(l.fumeur_accepte ?? false) }}
                hasValue={!!(l.equipements && l.equipements.length > 0) || l.animaux_acceptes || l.fumeur_accepte}
                addLabel="Ajouter"
                emptyView={<p style={s.emptyHint}>Aucun équipement renseigné pour l&apos;instant.</p>}
                view={
                  <div style={s.equipGrid}>
                    {(l.equipements ?? []).map(eq => {
                      const def = EQUIPEMENT_LABELS[eq] ?? { label: eq, Icon: Check }
                      return <span key={eq} style={s.equipTile}><def.Icon size={20} weight="duotone" color="var(--accent-text)" />{def.label}</span>
                    })}
                    <span style={{ ...s.equipTile, ...(l.animaux_acceptes ? {} : s.equipOff) }}><PawPrint size={20} weight="duotone" color={l.animaux_acceptes ? 'var(--accent-text)' : 'var(--text-3)'} />{l.animaux_acceptes ? 'Animaux acceptés' : 'Pas d\'animaux'}</span>
                    <span style={{ ...s.equipTile, ...(l.fumeur_accepte ? {} : s.equipOff) }}><Cigarette size={20} weight="duotone" color={l.fumeur_accepte ? 'var(--accent-text)' : 'var(--text-3)'} />{l.fumeur_accepte ? 'Fumeur autorisé' : 'Non-fumeur'}</span>
                  </div>
                }
                edit={
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                    <div style={s.equipGrid}>
                      {Object.entries(EQUIPEMENT_LABELS).map(([slug, { label, Icon }]) => {
                        const on = draftEquipements.includes(slug)
                        return (
                          <button
                            key={slug}
                            type="button"
                            aria-pressed={on}
                            onClick={() => setDraftEquipements(prev => on ? prev.filter(e => e !== slug) : [...prev, slug])}
                            style={{ ...s.equipTile, ...s.equipToggle, ...(on ? s.equipToggleOn : {}) }}
                          >
                            <Icon size={20} weight={on ? 'fill' : 'duotone'} />{label}
                            {on && <Check size={12} weight="bold" style={{ position: 'absolute', top: '7px', right: '8px' }} />}
                          </button>
                        )
                      })}
                    </div>
                    <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                      {([
                        { on: draftAnimaux, set: setDraftAnimaux, Icon: PawPrint, label: 'Animaux acceptés' },
                        { on: draftFumeur, set: setDraftFumeur, Icon: Cigarette, label: 'Fumeur autorisé' },
                      ]).map(t => (
                        <button key={t.label} type="button" aria-pressed={t.on} onClick={() => t.set(!t.on)} style={{ ...s.toggleChip, ...(t.on ? s.toggleChipOn : {}) }}>
                          <t.Icon size={15} weight={t.on ? 'fill' : 'duotone'} /> {t.label}
                          <span style={{ ...s.switch, ...(t.on ? s.switchOn : {}) }}><span style={{ ...s.switchDot, ...(t.on ? s.switchDotOn : {}) }} /></span>
                        </button>
                      ))}
                    </div>
                  </div>
                }
              />

              </>
            )}
            {active === 'description' && (
              <>
              {/* Description */}
              <EditableCard
                id="description"
                title="Description"
                subtitle="Présentation du logement, reprise dans le contrat (en français, portugais ou anglais)"
                icon={<FileText size={17} weight="fill" />}
                onSave={saveDescription}
                onCancel={() => { setDraftDescription(l.description ?? ''); setDraftDescriptionPt(l.description_pt ?? ''); setDraftDescriptionEn(l.description_en ?? '') }}
                hasValue={!!l.description}
                addLabel="Rédiger"
                emptyView={<p style={s.emptyHint}>Présente ton logement en quelques lignes : son ambiance, ses atouts, le quartier.</p>}
                view={
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                    <p style={s.descText}>{l.description}</p>
                    <LangBadges pt={!!l.description_pt} en={!!l.description_en} />
                  </div>
                }
                edit={
                  <LangTextarea
                    fr={draftDescription} pt={draftDescriptionPt} en={draftDescriptionEn}
                    onChangeFr={setDraftDescription} onChangePt={setDraftDescriptionPt} onChangeEn={setDraftDescriptionEn}
                    placeholder="Décris ton logement, son ambiance, ses atouts…"
                    rows={6}
                  />
                }
              />

              </>
            )}
            {active === 'contacts' && (
              <>
              {/* Contacts utiles */}
              <EditableCard
                id="contacts"
                title="Contacts utiles"
                subtitle="Ménage et urgence, à portée de main"
                icon={<Phone size={17} weight="fill" />}
                onSave={saveContacts}
                onCancel={() => { setDraftUrgenceNom(l.contact_urgence_nom ?? ''); setDraftUrgenceTel(l.contact_urgence_tel ?? ''); setDraftMenageNom(l.contact_menage_nom ?? ''); setDraftMenageTel(l.contact_menage_tel ?? '') }}
                hasValue={!!(l.contact_urgence_nom || l.contact_menage_nom || l.telephone)}
                addLabel="Ajouter"
                emptyView={<p style={s.emptyHint}>Ta personne de ménage, un voisin ou un artisan à appeler en cas d&apos;urgence.</p>}
                view={
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    {contacts.map(c => (
                      <div key={c.key} style={s.contact}>
                        <span style={{ ...s.contactIcon, color: c.color, background: `color-mix(in srgb, ${c.color} 12%, transparent)` }}><c.Icon size={16} weight="fill" /></span>
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div style={s.tileLabel}>{c.role}</div>
                          <div style={{ fontSize: '13.5px', fontWeight: 600, color: 'var(--text)' }}>{c.name}</div>
                          {c.tel && <div style={{ fontSize: '12.5px', color: 'var(--text-2)' }}>{c.tel}</div>}
                        </div>
                        {c.tel && <a href={`tel:${c.tel.replace(/\s/g, '')}`} style={s.callBtn} aria-label={`Appeler ${c.name}`}><Phone size={14} weight="fill" /></a>}
                      </div>
                    ))}
                  </div>
                }
                edit={
                  <div style={s.editGrid}>
                    <Field label="Ménage : nom"><input style={s.editInput} type="text" value={draftMenageNom} onChange={e => setDraftMenageNom(e.target.value)} placeholder="Personne ou société" /></Field>
                    <Field label="Ménage : téléphone"><input style={s.editInput} type="tel" value={draftMenageTel} onChange={e => setDraftMenageTel(e.target.value)} placeholder="06 00 00 00 00" /></Field>
                    <Field label="Urgence : nom"><input style={s.editInput} type="text" value={draftUrgenceNom} onChange={e => setDraftUrgenceNom(e.target.value)} placeholder="Voisin, artisan…" /></Field>
                    <Field label="Urgence : téléphone"><input style={s.editInput} type="tel" value={draftUrgenceTel} onChange={e => setDraftUrgenceTel(e.target.value)} placeholder="06 00 00 00 00" /></Field>
                  </div>
                }
              />

              </>
            )}
            {active === 'tarifs' && (
              <>
              {/* Tarifs */}
              <EditableCard
                id="tarifs"
                title="Tarifs"
                subtitle="Prix de base repris dans tes contrats et tes calculs"
                icon={<Tag size={17} weight="fill" />}
                onSave={saveTarifs}
                onCancel={() => { setDraftTarifNuit(l.tarif_nuitee_moyen); setDraftFraisMenage(l.frais_menage); setDraftCaution(l.caution); setDraftMethodesPaiement(l.methodes_paiement ?? '') }}
                hasValue={!!(l.tarif_nuitee_moyen || l.frais_menage || l.caution || l.methodes_paiement)}
                addLabel="Ajouter"
                emptyView={<p style={s.emptyHint}>Aucun tarif renseigné pour l&apos;instant.</p>}
                view={
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                    <div style={s.tiles}>
                      <div style={{ ...s.tile, background: 'var(--accent-bg)', borderColor: 'var(--accent-border)' }}>
                        <span style={s.tileLabel}>Nuitée moyenne</span>
                        <span style={{ ...s.tileValue, color: 'var(--accent-text)' }}>{l.tarif_nuitee_moyen ? fmtEur(l.tarif_nuitee_moyen) : '?'}</span>
                      </div>
                      <div style={s.tile}>
                        <span style={s.tileLabel}>Frais de ménage</span>
                        <span style={s.tileValue}>{l.frais_menage ? fmtEur(l.frais_menage) : '?'}</span>
                      </div>
                      <div style={s.tile}>
                        <span style={s.tileLabel}>Caution</span>
                        <span style={s.tileValue}>{l.caution ? fmtEur(l.caution) : '?'}</span>
                      </div>
                    </div>
                    {l.methodes_paiement && (
                      <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', alignItems: 'center' }}>
                        <span style={s.tileLabel}>Paiements acceptés</span>
                        {l.methodes_paiement.split(',').map(m => m.trim()).filter(Boolean).map(m => <span key={m} style={s.pill}>{m}</span>)}
                      </div>
                    )}
                    <Link prefetch={false} href={`/dashboard/calculateurs?logement=${l.id}#mes-prix`} style={s.linkRow}>
                      <TrendUp size={16} weight="bold" />
                      <span style={{ flex: 1 }}>Prix par plateforme et par saison</span>
                      <ArrowRight size={13} weight="bold" />
                    </Link>
                  </div>
                }
                edit={
                  <div style={s.editGrid}>
                    <Field label="Nuitée moyenne (€)"><input style={s.editInput} type="number" min={0} value={draftTarifNuit ?? ''} onChange={e => setDraftTarifNuit(e.target.value ? parseFloat(e.target.value) : null)} /></Field>
                    <Field label="Frais de ménage (€)"><input style={s.editInput} type="number" min={0} value={draftFraisMenage ?? ''} onChange={e => setDraftFraisMenage(e.target.value ? parseFloat(e.target.value) : null)} /></Field>
                    <Field label="Caution (€)"><input style={s.editInput} type="number" min={0} value={draftCaution ?? ''} onChange={e => setDraftCaution(e.target.value ? parseFloat(e.target.value) : null)} /></Field>
                    <Field label="Paiements acceptés"><input style={s.editInput} type="text" value={draftMethodesPaiement} onChange={e => setDraftMethodesPaiement(e.target.value)} placeholder="Virement, carte, espèces" /></Field>
                  </div>
                }
              />

              </>
            )}
            {active === 'regles' && (
              <>
              {/* Conditions & règlement */}
              <div style={s.pair}>
                <EditableCard
                  id="annulation"
                  title="Conditions d'annulation"
                  subtitle="Article du contrat"
                  icon={<Scroll size={17} weight="fill" />}
                  onSave={saveConditions}
                  onCancel={() => { setDraftConditions(l.conditions_annulation ?? ''); setDraftConditionsPt(l.conditions_annulation_pt ?? ''); setDraftConditionsEn(l.conditions_annulation_en ?? '') }}
                  hasValue={!!l.conditions_annulation}
                  addLabel="Rédiger"
                  emptyView={<p style={s.emptyHint}>Sans texte ici, le contrat reprend les conditions par défaut.</p>}
                  view={
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                      <p style={{ ...s.descText, whiteSpace: 'pre-wrap' }}>{l.conditions_annulation}</p>
                      <LangBadges pt={!!l.conditions_annulation_pt} en={!!l.conditions_annulation_en} />
                    </div>
                  }
                  edit={
                    <LangTextarea
                      fr={draftConditions} pt={draftConditionsPt} en={draftConditionsEn}
                      onChangeFr={setDraftConditions} onChangePt={setDraftConditionsPt} onChangeEn={setDraftConditionsEn}
                      placeholder="Ex. : annulation gratuite jusqu'à 30 jours avant l'arrivée, 50 % entre 30 et 7 jours, 100 % après."
                    />
                  }
                />
                <EditableCard
                  id="reglement"
                  title="Règlement intérieur"
                  subtitle="Les règles de la maison, dans le contrat"
                  icon={<ListChecks size={17} weight="bold" />}
                  onSave={saveReglement}
                  onCancel={() => { setDraftReglement(l.reglement_interieur ?? ''); setDraftReglementPt(l.reglement_interieur_pt ?? ''); setDraftReglementEn(l.reglement_interieur_en ?? '') }}
                  hasValue={!!l.reglement_interieur}
                  addLabel="Rédiger"
                  emptyView={<p style={s.emptyHint}>Sans texte ici, le contrat reprend le règlement par défaut.</p>}
                  view={
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                      <p style={{ ...s.descText, whiteSpace: 'pre-wrap' }}>{l.reglement_interieur}</p>
                      <LangBadges pt={!!l.reglement_interieur_pt} en={!!l.reglement_interieur_en} />
                    </div>
                  }
                  edit={
                    <LangTextarea
                      fr={draftReglement} pt={draftReglementPt} en={draftReglementEn}
                      onChangeFr={setDraftReglement} onChangePt={setDraftReglementPt} onChangeEn={setDraftReglementEn}
                      placeholder={'- Pas de fête\n- Non-fumeur à l\'intérieur\n- Arrivée après 16 h'}
                    />
                  }
                />
              </div>

              </>
            )}
            {active === 'contrat' && (
              <>
              {/* Contrat : réglages repris par l'assistant de contrat */}
              <EditableCard
                id="contrat"
                title="Contrat"
                subtitle="Tes règles, reprises dans chaque contrat de ce logement"
                icon={<FileText size={17} weight="fill" />}
                onSave={saveContrat}
                onCancel={resetContrat}
                hasValue
                view={
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                    <div style={s.tiles}>
                      {(l.pays ?? 'FR') === 'FR' && (
                        <div style={s.tile}>
                          <span style={s.tileLabel}>Sommes versées à la réservation</span>
                          <span style={s.tileValue}>{contratOpts.regime === 'acompte' ? 'Acompte' : 'Arrhes'}</span>
                        </div>
                      )}
                      <div style={s.tile}>
                        <span style={s.tileLabel}>Caution rendue sous</span>
                        <span style={s.tileValue}>{contratOpts.delai_caution_jours} jours</span>
                      </div>
                      <div style={s.tile}>
                        <span style={s.tileLabel}>Charges</span>
                        <span style={s.tileValue}>{contratOpts.charges_incluses ? 'Comprises' : 'En plus'}</span>
                      </div>
                      <div style={s.tile}>
                        <span style={s.tileLabel}>Arrivée</span>
                        <span style={s.tileValue}>{contratOpts.arrivee_autonome ? 'Autonome' : 'Pièce d\u2019identité montrée'}</span>
                      </div>
                      <div style={s.tile}>
                        <span style={s.tileLabel}>Solde à régler</span>
                        <span style={s.tileValue}>{soldeDelaiLabel(contratOpts.solde_avant_heures)}</span>
                      </div>
                    </div>
                    {l.clauses_particulieres
                      ? <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                          <span style={s.tileLabel}>Clauses particulières</span>
                          <p style={{ ...s.descText, whiteSpace: 'pre-wrap' }}>{l.clauses_particulieres}</p>
                          <LangBadges pt={!!l.clauses_particulieres_pt} en={!!l.clauses_particulieres_en} />
                        </div>
                      : <p style={s.emptyHint}>Pas de clause particulière. Ajoute ici ce qui est propre à ce logement : linge fourni, accès piscine, bois de chauffage…</p>}
                    <Link href={`/apercu-contrat/${l.id}`} style={s.linkRow}>
                      <Eye size={16} weight="bold" />
                      <span style={{ flex: 1 }}><strong>Voir le contrat de ce logement</strong>, tel que ton voyageur le recevra, avec un lien « Modifier » sur chaque article</span>
                      <ArrowRight size={13} weight="bold" />
                    </Link>
                    <p style={{ ...s.emptyHint, margin: 0 }}>Le contrat reprend aussi tout seul l&apos;état descriptif du logement (type, surface, pièces, couchages, équipements, classement, numéro d&apos;enregistrement) depuis Caractéristiques et Équipements.</p>
                  </div>
                }
                edit={
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                    <div style={s.editGrid2}>
                      {(l.pays ?? 'FR') === 'FR' && (
                        <Field label="Sommes versées à la réservation">
                          <select style={s.editInput} value={draftRegime} onChange={e => setDraftRegime(e.target.value === 'acompte' ? 'acompte' : 'arrhes')}>
                            <option value="arrhes">Arrhes (conseillé) : le voyageur qui annule les perd, tu rends le double si tu annules</option>
                            <option value="acompte">Acompte : réservation ferme, le voyageur reste redevable du prix</option>
                          </select>
                        </Field>
                      )}
                      <Field label="Caution rendue au plus tard (jours après le départ)">
                        <input style={s.editInput} type="number" min={1} max={60} value={draftDelaiCaution} onChange={e => setDraftDelaiCaution(Math.max(1, Math.min(60, parseInt(e.target.value) || 7)))} />
                      </Field>
                      <Field label="Charges (eau, électricité, chauffage, internet)">
                        <select style={s.editInput} value={draftCharges ? 'oui' : 'non'} onChange={e => setDraftCharges(e.target.value === 'oui')}>
                          <option value="oui">Comprises dans le prix</option>
                          <option value="non">En plus du prix</option>
                        </select>
                      </Field>
                      <Field label="Arrivée des voyageurs">
                        <select style={s.editInput} value={draftAutonome ? 'autonome' : 'piece'} onChange={e => setDraftAutonome(e.target.value === 'autonome')}>
                          <option value="piece">Le voyageur montre une pièce d&apos;identité à l&apos;arrivée</option>
                          <option value="autonome">Arrivée autonome : pas de pièce d&apos;identité demandée sur place</option>
                        </select>
                      </Field>
                      <Field label="Échéance du solde (après l'acompte ou les arrhes)">
                        <select style={s.editInput} value={draftSolde} onChange={e => setDraftSolde(soldeDelai(e.target.value))}>
                          {SOLDE_DELAIS.map(h => <option key={h} value={h}>{soldeDelaiLabel(h)}</option>)}
                        </select>
                      </Field>
                    </div>
                    <div>
                      <span style={{ ...s.tileLabel, display: 'block', marginBottom: '6px' }}>Clauses particulières</span>
                      <LangTextarea
                        fr={draftClauses} pt={draftClausesPt} en={draftClausesEn}
                        onChangeFr={setDraftClauses} onChangePt={setDraftClausesPt} onChangeEn={setDraftClausesEn}
                        placeholder={'Ex. : linge de lit et serviettes fournis.\nAccès à la piscine de 9 h à 20 h.\nBois de chauffage en supplément : 15 € le stère.'}
                      />
                      <p style={{ ...s.emptyHint, marginTop: '6px' }}>Une clause ne peut pas retirer au voyageur un droit que la loi lui donne.</p>
                    </div>
                  </div>
                }
              />

              </>
            )}
            {active === 'annonces' && (
              <>
              {/* Annonces */}
              <EditableCard
                id="annonces"
                title="Annonces en ligne"
                subtitle="Tes pages Airbnb, Booking, Google et ton site, utilisées par les outils de visibilité"
                icon={<Globe size={17} weight="fill" />}
                onSave={saveLiens}
                onCancel={() => { setDraftLienAirbnb(l.lien_airbnb ?? ''); setDraftLienBooking(l.lien_booking ?? ''); setDraftLienGmb(l.lien_gmb ?? ''); setDraftLienSiteDirect(l.lien_site_direct ?? ''); setDraftLienDriing(l.lien_driing ?? '') }}
                hasValue={annonces.length > 0}
                addLabel="Ajouter"
                emptyView={<p style={s.emptyHint}>Aucun lien d&apos;annonce pour l&apos;instant.</p>}
                view={
                  <div style={s.annonceGrid}>
                    {annonces.map(a => (
                      <a key={a.key} href={a.url!} target="_blank" rel="noopener noreferrer" style={s.annonce}>
                        <span style={{ ...s.annonceLogo, background: `color-mix(in srgb, ${a.color} 14%, transparent)`, color: a.color }}>
                          {a.letter || <Globe size={16} weight="bold" />}
                        </span>
                        <span style={{ flex: 1, minWidth: 0, fontSize: '13.5px', fontWeight: 600, color: 'var(--text)' }}>{a.label}</span>
                        <ArrowSquareOut size={13} color="var(--text-3)" />
                      </a>
                    ))}
                  </div>
                }
                edit={
                  <div style={s.editGrid2}>
                    <Field label="Airbnb"><input style={s.editInput} type="url" value={draftLienAirbnb} onChange={e => setDraftLienAirbnb(e.target.value)} placeholder="https://www.airbnb.fr/rooms/…" /></Field>
                    <Field label="Booking.com"><input style={s.editInput} type="url" value={draftLienBooking} onChange={e => setDraftLienBooking(e.target.value)} placeholder="https://www.booking.com/…" /></Field>
                    <Field label="Fiche Google"><input style={s.editInput} type="url" value={draftLienGmb} onChange={e => setDraftLienGmb(e.target.value)} placeholder="https://maps.google.com/…" /></Field>
                    <Field label="Driing"><input style={s.editInput} type="url" value={draftLienDriing} onChange={e => setDraftLienDriing(e.target.value)} placeholder="https://driing.co/…" /></Field>
                    <Field label="Site de réservation directe" wide><input style={s.editInput} type="url" value={draftLienSiteDirect} onChange={e => setDraftLienSiteDirect(e.target.value)} placeholder="https://…" /></Field>
                  </div>
                }
              />
              </>
            )}
            {active === 'proprietaire' && (
              <>
              <section className="mf-c">
                <Tete t="Tu gères ce logement en conciergerie ?" />
                <div className="mf-seg" role="group" aria-label="Gestion en conciergerie" style={{ alignSelf: 'flex-start' }}>
                  <button type="button" className={gere ? undefined : 'on'} aria-pressed={!gere} onClick={() => choisirGere(false)}>Non</button>
                  <button type="button" className={gere ? 'on' : undefined} aria-pressed={gere} onClick={() => choisirGere(true)}>Oui</button>
                </div>
                <small>{gere ? 'Tu touches des honoraires. Dans Mes finances, seuls tes honoraires comptent comme ton argent.' : 'L’argent est à toi, même si un proche est écrit comme propriétaire. Tout compte dans Mes finances.'}</small>
                {gereErr && <span className="mf-err" role="alert">{gereErr}</span>}
              </section>
              {/* Propriétaire : nom des contrats, IBAN, honoraires */}
              <EditableCard
                id="proprietaire"
                title="Propriétaire"
                subtitle="Si les contrats sont à un autre nom que le tien"
                icon={<Handshake size={17} weight="fill" />}
                onSave={saveProprietaire}
                onCancel={() => { setDraftPropNom(l.proprietaire_nom ?? ''); setDraftPropEmail(l.proprietaire_email ?? ''); setDraftPropTel(l.proprietaire_telephone ?? ''); setDraftHonoraires(l.honoraires_pct); setDraftIban(l.iban ?? ''); setDraftBic(l.bic ?? '') }}
                hasValue={!!(l.proprietaire_nom || l.proprietaire_email || l.proprietaire_telephone || l.honoraires_pct != null || l.iban)}
                addLabel="Ajouter"
                emptyView={<p style={s.emptyHint}>Tout est à ton nom ? Rien à remplir ici. Sinon, les contrats seront au nom écrit ici.</p>}
                view={
                  <div style={s.rows}>
                    {l.proprietaire_nom && <Row k="Nom" v={l.proprietaire_nom} />}
                    {l.proprietaire_email && <Row k="E-mail" v={<a href={`mailto:${l.proprietaire_email}`} style={{ color: 'var(--accent-text)', textDecoration: 'none' }}>{l.proprietaire_email}</a>} />}
                    {l.proprietaire_telephone && <Row k="Téléphone" v={<a href={`tel:${l.proprietaire_telephone.replace(/\s/g, '')}`} style={{ color: 'var(--accent-text)', textDecoration: 'none' }}>{l.proprietaire_telephone}</a>} />}
                    {gere && l.honoraires_pct != null && <Row k="Honoraires" v={<strong style={{ color: AMBER_DARK }}>{l.honoraires_pct} %</strong>} />}
                    {l.iban && <Row k="IBAN" v={<span style={{ fontFamily: 'monospace', letterSpacing: '0.4px', wordBreak: 'break-all' }}>{l.iban}</span>} />}
                    {l.bic && <Row k="BIC" v={<span style={{ fontFamily: 'monospace' }}>{l.bic}</span>} />}
                  </div>
                }
                edit={
                  <div style={s.editGrid}>
                    <Field label="Nom du propriétaire" wide><ProprietaireInput style={s.editInput} value={draftPropNom} onChange={setDraftPropNom} onKnown={p => { if (!draftPropEmail) setDraftPropEmail(p.email); if (!draftPropTel) setDraftPropTel(p.tel) }} /></Field>
                    <Field label="E-mail"><input style={s.editInput} type="email" value={draftPropEmail} onChange={e => setDraftPropEmail(e.target.value)} /></Field>
                    <Field label="Téléphone"><input style={s.editInput} type="tel" value={draftPropTel} onChange={e => setDraftPropTel(e.target.value)} /></Field>
                    {gere && <Field label="Honoraires (%)"><input style={s.editInput} type="number" min={0} max={100} value={draftHonoraires ?? ''} onChange={e => setDraftHonoraires(e.target.value ? parseFloat(e.target.value) : null)} placeholder="20" /></Field>}
                    <Field label="BIC"><input style={{ ...s.editInput, fontFamily: 'monospace' }} type="text" value={draftBic} onChange={e => setDraftBic(e.target.value)} /></Field>
                    <Field label="IBAN du propriétaire" wide><input style={{ ...s.editInput, fontFamily: 'monospace' }} type="text" value={draftIban} onChange={e => setDraftIban(e.target.value)} placeholder="FR76 …" /></Field>
                    <p style={{ ...s.hintText, gridColumn: '1 / -1' }}>
                      Si tu le renseignes, c&apos;est cet IBAN qui s&apos;affiche au locataire pour le virement (pas le tien) : l&apos;argent va directement au propriétaire.
                    </p>
                  </div>
                }
              />

              </>
            )}
      </div>
    </EditDirect.Provider>
  )

  return (
    <MfPage>
      <div className="mf-ti" style={{ position: 'relative' }}>
        <span className="mf-wr" style={{ gap: 18 }}>
          {nbLogements > 1 && <Link href="/dashboard/logements" className="mf-lk"><CaretLeft size={15} weight="bold" />Mes logements</Link>}
          <Link href="/dashboard/logements?new=1" prefetch={false} className="mf-lk"><Plus size={15} weight="bold" />Ajouter un logement</Link>
        </span>
        <button type="button" className="mf-rb" aria-label="Plus d’actions" aria-expanded={menu} onClick={() => setMenu(!menu)}><DotsThree size={24} weight="bold" /></button>
        {menu && (
          <div className="mf-menu" onClick={() => setMenu(false)}>
            <ScopedLink logementId={l.id} href="/dashboard/calendrier/menage"><Broom size={18} />Ses ménages</ScopedLink>
            <ScopedLink logementId={l.id} href="/dashboard/gabarits"><ChatText size={18} />Ses messages</ScopedLink>
            <Link href={`/dashboard/calculateurs?logement=${l.id}#mes-prix`} prefetch={false}><CurrencyEur size={18} />Ses prix par plateforme</Link>
            <a href={mapsHref} target="_blank" rel="noopener noreferrer"><MapPin size={18} />Voir sur la carte</a>
            {annonces.map(a => <a key={a.key} href={a.url!} target="_blank" rel="noopener noreferrer"><ArrowSquareOut size={18} />{a.key === 'site' ? 'Ouvrir ton site' : `Ouvrir sur ${a.label === 'Fiche Google' ? 'Google' : a.label}`}</a>)}
            <button type="button" onClick={pause}>{l.actif === false ? <Play size={18} /> : <Pause size={18} />}{l.actif === false ? 'Remettre en service' : 'Mettre en pause'}</button>
          </div>
        )}
      </div>

      <section className="mf-hero mf-c">
        <div className="mf-hh mid">
          <div>
            <div className="mf-lab">{typeLabel}{ville ? `, ${ville}` : ''}</div>
            <h1 style={{ margin: '10px 0 14px', overflowWrap: 'anywhere' }}>{l.nom}</h1>
            <p style={{ fontSize: 16 }}>{situation}</p>
            {(l.actif === false || !!l.classement_etoiles) && (
              <div className="mf-wr" style={{ marginTop: 14 }}>
                {l.actif === false && <span className="mf-tag">En pause</span>}
                {!!l.classement_etoiles && <span className="mf-tag"><Star size={13} weight="fill" />Classé {l.classement_etoiles} {l.classement_etoiles > 1 ? 'étoiles' : 'étoile'}</span>}
              </div>
            )}
            <div className="mf-wr" style={{ marginTop: 24 }}>
              <button type="button" className="mf-cta y" onClick={() => setQuick({})}><Plus size={17} weight="bold" />Réservation</button>
              <ScopedLink logementId={l.id} href="/dashboard/calendrier" className="mf-cta w"><CalendarBlank size={17} />Calendrier</ScopedLink>
            </div>
          </div>
          <DessinLogement type={l.type_logement} />
        </div>
      </section>

      <div className="mf-pm">
        <Rapide Icon={WifiHigh} t="Wi-Fi" v={l.wifi_nom || l.wifi_mdp} copie={l.wifi_mdp || l.wifi_nom} action="Copier" fait={l.wifi_mdp ? 'Mot de passe copié' : 'Copié'} vide={() => openSection('accueil')} />
        <Rapide Icon={Key} t="Code d’entrée" v={l.code_acces} copie={l.code_acces} action="Copier" vide={() => openSection('accueil')} />
        <Rapide Icon={MapPin} t="Adresse" v={l.adresse} copie={l.adresse} action="Copier" vide={() => openSection('infos')} />
        {l.contact_menage_nom && l.contact_menage_tel
          ? <a href={`tel:${l.contact_menage_tel.replace(/\s/g, '')}`}><Broom size={20} />Ménage<b>{l.contact_menage_nom}</b><em><Phone size={15} />Appeler</em></a>
          : <Rapide Icon={Broom} t="Ménage" v={l.contact_menage_nom} copie={null} action="Ajouter son numéro" vide={() => openSection('contacts')} />}
      </div>

      <div className="mf-g2">
        <section className="mf-c" id="reservations">
          <Tete t="Les 14 prochaines nuits">{upcoming.length > 4 && <ScopedLink logementId={l.id} href="/dashboard/reservations" className="mf-lk">Tout voir</ScopedLink>}</Tete>
          <Bande14 stays={upcoming} today={today} />
          {upcoming.length > 0 ? <div style={{ marginTop: 6 }}>{upcoming.slice(0, 4).map(ligneCourte)}</div> : icalStatus.length > 0
            ? <p className="mf-p">Rien de prévu. Tes réservations Airbnb et Booking arrivent ici toutes seules.</p>
            : <><p className="mf-p">Relie ton calendrier Airbnb ou Booking, tes réservations arriveront toutes seules.</p><button type="button" className="mf-lk" onClick={() => openSection('calendriers')}><LinkSimple size={16} />Relier un calendrier</button></>}
        </section>
        <div className="mf-st">
          <Link href={`/dashboard/finances/logement/${l.id}`} prefetch={false} className="mf-c">
            <Tete t="Ce que ce logement te laisse"><CaretRight size={17} /></Tete>
            {bilan && bilan.recu > 0 ? <>
              <span className="mf-big">{fmtEur(bilan.reste)}</span>
              <small>en {year}, sur {fmtEur(bilan.recu)} payés par les voyageurs. Loué {occupation} % du temps.</small>
              <div className="mf-br" aria-hidden="true"><i style={{ width: `${Math.max(0, Math.min(100, Math.round((bilan.reste / bilan.recu) * 100)))}%` }} /></div>
            </> : <small>{nights.size > 0 ? `Loué ${nights.size} ${nights.size > 1 ? 'nuits' : 'nuit'} en ${year}. Écris les montants pour voir ce qu’il te reste.` : 'Le calcul se fait tout seul dès ton premier voyageur.'}</small>}
          </Link>
          {recentVoyageurs.length > 0 && (
            <section className="mf-c">
              <Tete t="Ils sont venus" />
              <div className="mf-wr">
                {recentVoyageurs.map(sj => <Link key={sj.voyageurs!.id} href={`/dashboard/voyageurs/${sj.voyageurs!.id}`} className="mf-ch" title={`Venu le ${fmtDate(sj.date_arrivee, true)}`}>{sj.voyageurs!.prenom} {sj.voyageurs!.nom}</Link>)}
              </div>
            </section>
          )}
        </div>
      </div>

      {sideExtra}

      <div className="mf-fi" id="fiche">
        <section className="mf-c" aria-label="Sa fiche">
          <Tete t="Sa fiche" />
          <small>Remplie une fois, reprise dans tes messages et tes contrats.</small>
          <div>
            {GROUPES.map(([g, rows]) => (
              <div key={g}>
                <div className="mf-gp">{g}</div>
                {rows.map(r => (
                  <div key={r.key} id={`ligne-${r.key}`} className="mf-rw" style={{ scrollMarginTop: 90 }}>
                    <button type="button" className={`mf-li${active === r.key ? ' on' : ''}`} aria-expanded={active === r.key} onClick={() => (active === r.key ? setActive('') : openSection(r.key))}>
                      <span className="mf-ic"><r.Icon size={19} /></span>
                      <span className="mf-x">{r.t}<small className="mf-1l">{r.s}</small></span>
                      {r.vide && (tel || active) && <span className="mf-tag am">À remplir</span>}
                      <CaretRight size={15} />
                    </button>
                    {tel && active === r.key && <div style={{ margin: '10px 0 14px' }}>{panneau}</div>}
                  </div>
                ))}
              </div>
            ))}
          </div>
          <button type="button" className="mf-lk del" disabled={deleting}
            onClick={async () => { setDeleteError(''); const r = await supprimer({ id: l.id, nom: l.nom }, true); if (r?.error) setDeleteError(r.error) }}>
            <Trash size={16} />{deleting ? 'Suppression…' : 'Supprimer ce logement'}
          </button>
          {deleteError && <p role="alert" className="mf-err">{deleteError}</p>}
        </section>
        {!tel && (
          <div className="mf-pan">
            {active ? panneau : missing.length > 0 ? (
              <section className="mf-c mf-soft">
                <Tete t={missing.length > 1 ? `Il manque ${missing.length} choses` : 'Il ne manque qu’une chose'} />
                <small>Avec elles, tes messages et tes contrats se remplissent tout seuls.</small>
                <div>
                  {missing.map(m => <button key={m.key} type="button" className="mf-li" onClick={() => openSection(sectionOf(m.href.replace('#modifier-', '')))}><span className="mf-x">{m.label}</span><CaretRight size={15} /></button>)}
                </div>
              </section>
            ) : (
              <section className="mf-c" style={{ alignItems: 'center', textAlign: 'center', padding: '56px 30px' }}>
                <CheckCircle size={34} color="var(--accent-text)" />
                <h2>Sa fiche est complète</h2>
                <small>Touche une ligne à gauche pour la modifier.</small>
              </section>
            )}
          </div>
        )}
      </div>

      {deleteDialog}
      {quick && (
        <QuickSejourModal
          logementId={l.id}
          logementNom={l.nom}
          voyageurs={voyageurs}
          defaults={quick.defaults}
          platform={quick.platform}
          onClose={() => setQuick(null)}
        />
      )}
    </MfPage>
  )
}

function LangBadges({ pt, en }: { pt: boolean; en: boolean }) {
  return (
    <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', alignItems: 'center' }}>
      <Translate size={13} weight="bold" color="var(--text-3)" />
      <span style={{ ...s.pill, ...s.pillOn }}>FR</span>
      <span style={pt ? { ...s.pill, ...s.pillOn } : { ...s.pill, opacity: 0.55 }}>PT{pt ? '' : ' à traduire'}</span>
      <span style={en ? { ...s.pill, ...s.pillOn } : { ...s.pill, opacity: 0.55 }}>EN{en ? '' : ' à traduire'}</span>
    </div>
  )
}

function Row({ k, v, muted }: { k: string; v: React.ReactNode; muted?: boolean }) {
  return (
    <div style={s.row}>
      <span style={s.rowKey}>{k}</span>
      <span style={{ ...s.rowVal, ...(muted ? { color: 'var(--text-3)', fontWeight: 500 } : {}) }}>{v}</span>
    </div>
  )
}

// ─── Styles ──────────────────────────────────────────────────────────────────

// Groupes du rail, dans l'ordre d'affichage

const s: Record<string, React.CSSProperties> = {
  // ── Ta fiche en sections (19/11/2026) ──


  // Bandeau
  btnSoft: {
    display: 'inline-flex', alignItems: 'center', gap: '6px', padding: '8px 12px', borderRadius: '10px', flexShrink: 0,
    background: 'var(--accent-bg)', color: 'var(--accent-text)', border: '1px solid var(--accent-border)',
    fontSize: '12.5px', fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit', textDecoration: 'none',
  },

  // Chiffres

  // Complétude

  // Colonnes
  pair: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 320px), 1fr))', gap: '18px' },

  // Sections non éditables (même en-tête que EditableCard)

  // Réservations
  pill: {
    display: 'inline-flex', alignItems: 'center', gap: '4px', padding: '2px 9px', borderRadius: '999px', fontSize: '11px', fontWeight: 700,
    color: 'var(--text-2)', background: 'var(--surface)', border: '1px solid var(--border)',
  },
  pillOn: { color: 'var(--accent-text)', background: 'var(--accent-bg)', border: '1px solid var(--accent-border)' },
  emptyBox: {
    display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px', textAlign: 'center', padding: '22px 16px',
    borderRadius: '14px', border: '1.5px dashed var(--accent-border)', background: 'color-mix(in srgb, var(--accent-bg) 50%, transparent)',
  },

  // Tuiles
  tiles: { display: 'flex', flexWrap: 'wrap', gap: '10px' },
  tile: { flex: '1 1 150px', minWidth: 0, display: 'flex', flexDirection: 'column', gap: '6px', padding: '12px 14px', borderRadius: '14px', background: 'var(--bg)', border: '1px solid var(--border)' },
  tileLabel: { fontSize: '11.5px', fontWeight: 700, color: 'var(--text-3)', textTransform: 'uppercase', letterSpacing: '0.4px' },
  tileValue: { fontFamily: 'var(--font-fraunces), serif', fontSize: '22px', color: 'var(--text)', lineHeight: 1.15 },
  tileMissing: { display: 'inline-flex', alignItems: 'center', gap: '5px', fontSize: '13px', fontWeight: 700, color: AMBER_DARK, textDecoration: 'none' },
  dpeScale: { display: 'flex', gap: '4px', alignItems: 'center', padding: '2px 0' },
  dpeCell: { flex: 1, minWidth: '22px', height: '26px', borderRadius: '7px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '12px', transition: 'transform .15s ease' },
  inlineFacts: { display: 'flex', flexWrap: 'wrap', gap: '8px 16px', fontSize: '13px', color: 'var(--text-2)' },

  // Équipements
  equipGrid: { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 118px), 1fr))', gap: '8px' },
  equipTile: {
    position: 'relative', display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: '8px', padding: '12px',
    borderRadius: '13px', background: 'var(--bg)', border: '1px solid var(--border)', fontSize: '12.5px', fontWeight: 600, color: 'var(--text)',
  },
  equipOff: { color: 'var(--text-3)', border: '1px dashed var(--border)' },
  equipToggle: { cursor: 'pointer', fontFamily: 'inherit', textAlign: 'left', color: 'var(--text-2)' },
  equipToggleOn: { background: 'var(--accent-bg)', border: '1px solid var(--accent-text)', color: 'var(--accent-text)' },
  toggleChip: {
    display: 'inline-flex', alignItems: 'center', gap: '8px', padding: '8px 10px 8px 12px', borderRadius: '12px', cursor: 'pointer', fontFamily: 'inherit',
    background: 'var(--bg)', border: '1px solid var(--border)', fontSize: '13px', fontWeight: 600, color: 'var(--text-2)',
  },
  toggleChipOn: { background: 'var(--accent-bg)', border: '1px solid var(--accent-border)', color: 'var(--accent-text)' },
  switch: { width: '30px', height: '18px', borderRadius: '999px', background: 'var(--border)', position: 'relative', flexShrink: 0, transition: 'background .15s' },
  switchOn: { background: 'var(--accent-text)' },
  switchDot: { position: 'absolute', top: '2px', left: '2px', width: '14px', height: '14px', borderRadius: '50%', background: '#fff', transition: 'left .15s' },
  switchDotOn: { left: '14px' },

  // Arrivée
  timeRow: { display: 'flex', gap: '8px', flexWrap: 'wrap' },
  timeTile: { flex: '1 1 120px', display: 'flex', flexDirection: 'column', gap: '4px', padding: '12px 14px', borderRadius: '14px', background: 'var(--bg)', border: '1px solid var(--border)' },
  timeValue: { fontFamily: 'var(--font-fraunces), serif', fontSize: '20px', color: 'var(--text)', lineHeight: 1.15 },
  secretRow: { display: 'flex', alignItems: 'center', gap: '12px', padding: '10px 12px', borderRadius: '14px', background: 'var(--bg)', border: '1px solid var(--border)' },
  secretLabel: { fontSize: '12px', color: 'var(--text-3)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' },
  secretValue: { fontSize: '15px', fontWeight: 700, color: 'var(--text)', fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace', letterSpacing: '0.3px', wordBreak: 'break-all' },
  copyBtn: {
    display: 'inline-flex', alignItems: 'center', gap: '5px', padding: '6px 10px', borderRadius: '9px', flexShrink: 0, cursor: 'pointer', fontFamily: 'inherit',
    fontSize: '12px', fontWeight: 700, color: 'var(--accent-text)', background: 'var(--accent-bg)', border: '1px solid var(--accent-border)',
  },
  linkRow: {
    display: 'flex', alignItems: 'center', gap: '10px', padding: '11px 14px', borderRadius: '12px', textDecoration: 'none',
    background: 'var(--accent-bg)', border: '1px solid var(--accent-border)', color: 'var(--accent-text)', fontSize: '13px', fontWeight: 700,
  },

  // Contacts
  contact: { display: 'flex', alignItems: 'center', gap: '12px', padding: '10px 12px', borderRadius: '14px', background: 'var(--bg)', border: '1px solid var(--border)' },
  contactIcon: { width: '34px', height: '34px', borderRadius: '10px', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  callBtn: { width: '34px', height: '34px', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, background: 'var(--accent-text)', color: 'var(--bg)' },

  // Voyageurs

  // Lignes clé / valeur
  rows: { display: 'flex', flexDirection: 'column' },
  row: { display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: '14px', padding: '8px 0', borderBottom: '1px solid var(--border)', fontSize: '13.5px' },
  rowKey: { color: 'var(--text-3)', flexShrink: 0 },
  rowVal: { color: 'var(--text)', fontWeight: 600, textAlign: 'right', minWidth: 0, overflowWrap: 'anywhere' },

  // Annonces
  annonceGrid: { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 220px), 1fr))', gap: '8px' },
  annonce: { display: 'flex', alignItems: 'center', gap: '10px', padding: '10px 12px', borderRadius: '13px', background: 'var(--bg)', border: '1px solid var(--border)', textDecoration: 'none' },
  annonceLogo: { width: '32px', height: '32px', borderRadius: '10px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'var(--font-fraunces), serif', fontSize: '17px', fontWeight: 600, flexShrink: 0 },

  // Édition
  editGrid: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 150px), 1fr))', gap: '12px' },
  editGrid2: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 260px), 1fr))', gap: '12px' },
  editLabel: { display: 'flex', flexDirection: 'column', gap: '5px', fontSize: '12px', fontWeight: 600, color: 'var(--text-2)', minWidth: 0 },
  editInput: {
    width: '100%', padding: '9px 11px', fontSize: '14px', background: 'var(--bg)', color: 'var(--text)',
    border: '1px solid var(--border)', borderRadius: '10px', fontFamily: 'inherit', boxSizing: 'border-box',
  },
  editTextarea: {
    width: '100%', padding: '11px 13px', fontSize: '14px', lineHeight: 1.55, background: 'var(--bg)', color: 'var(--text)',
    border: '1px solid var(--border)', borderRadius: '10px', fontFamily: 'inherit', boxSizing: 'border-box', resize: 'vertical', minHeight: '120px',
  },
  langTab: { padding: '5px 12px', borderRadius: '8px', fontSize: '12px', fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit', border: '1px solid var(--border)' },
  tip: { display: 'flex', gap: '8px', padding: '10px 12px', borderRadius: '12px', background: 'var(--accent-bg)', color: 'var(--text-2)', fontSize: '12.5px', lineHeight: 1.55 },
  hintText: { fontSize: '12px', color: 'var(--text-3)', margin: 0, lineHeight: 1.5 },
  emptyHint: { fontSize: '13px', color: 'var(--text-3)', margin: 0, lineHeight: 1.55 },
  descText: { fontSize: '14px', color: 'var(--text-2)', lineHeight: 1.65, margin: 0 },
}
