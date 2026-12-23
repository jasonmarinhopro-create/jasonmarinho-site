'use client'

import { RuleSource } from '@/components/finances/FiscalGuide'
import Link from 'next/link'
import { useState, useTransition, useRef, useEffect } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import {
  ArrowCounterClockwise, ArrowLeft, Broom, CalendarBlank, CaretLeft, CaretRight, ChatCircleText, ChatTeardropText, Check, CheckCircle, CheckSquare, Circle, Clock,
  CreditCard, CurrencyEur, DotsThree, DownloadSimple, Envelope, FileText, GoogleLogo, Heart, House, IdentificationCard, Link as LinkIcon, Lock, MapPin, PaperPlaneTilt,
  PenNib, Pencil, Phone, Plus, Prohibit, PushPin, Receipt, ShieldWarning, SignIn, SignOut, Square, Star, Translate, Trash, UserPlus, UsersThree, Warning, WhatsappLogo, X,
} from '@phosphor-icons/react/dist/ssr'
import {
  updateVoyageur, addSejour, updateSejour, deleteSejour, cancelSejour, restoreSejour, generateCheckinLink, setCheckinExpectedCount, deleteVoyageur, saveSuivi, reunirVoyageurs, setARegler,
  type VoyageurData, type SejourData,
} from '../actions'
import VoyageurForm from '../VoyageurForm'
import { natName } from '../NationaliteInput'
import { VOY_CSS } from '../voy-css'
import { CANAL_CSS } from '../../calendrier/cal-css'
import { RESA_CSS } from '../../reservations/resa-css'
import { euros, frDate } from '../../reservations/resa'
import { garderInfoLogement, markMessageSent } from '../../gabarits/messages-actions'
import { BilanPanel, Revenir, jourLong } from './FicheParts'
import Envoyer, { waUrl } from '@/components/messages/Envoyer'
import BulleRemplir, { completer } from '@/components/messages/BulleRemplir'
import EditeurMessage from '@/components/messages/EditeurMessage'
import { MESSAGES_CSS } from '../../gabarits/messages-css'
import { FICHE_CSS } from './fiche-css'
import InlineStyle from '@/components/ui/InlineStyle'
import { CalendarInput } from '@/components/ui/CalendarInput'
import { shiftDay } from '@/lib/calendar/stays'
import { composer, coteDe, remplir, textesDe, valeurs, type MessageSources } from '@/lib/messages/compose'
import { champDe } from '@/lib/messages/champs'
import { LANGUES, nomInfo, type Langue } from '@/lib/messages/textes'
import type { FillLogement } from '@/lib/messages/auto-fill'
import { stayKey, type MomentKey } from '@/lib/messages/sequence'
import { ORDRE_KEY, momentOf, sourceLabel } from '@/lib/voyageurs/carnet'
import {
  AVIS_LABEL, canalDuSejour, compteur, estDirect, estPlateforme, groupeOf, messageEnTrop, messageLien, messageManque, phaseOf, type Suivi,
} from '@/lib/voyageurs/fiche'
import { updateContractChecklist } from '../../calendrier/actions'
import { reportGuest } from '../../securite/actions'
import { ALL_INCIDENT_TYPES, POSITIVE_TYPES as POSITIVE_TYPES_LIST } from '@/lib/securite/identifiers'
import IncidentsPanel from './IncidentsPanel'
import { useConfirm } from '@/components/ui/ConfirmDialog'
import ForeignGuestAlert from '@/components/voyageurs/ForeignGuestAlert'
import { PLATFORMS, suggestCommission, type PlatformKey } from '@/lib/platforms'
import dynamic from 'next/dynamic'

const ContractModal = dynamic(() => import('./ContractModal'), { ssr: false })
const DepositModal  = dynamic(() => import('./DepositModal'),  { ssr: false })
const InvoiceModal  = dynamic(() => import('./InvoiceModal'),  { ssr: false })

// Mêmes motifs que la page Sécurité voyageur (lib/securite/identifiers.ts)
const INCIDENT_TYPES = ALL_INCIDENT_TYPES
const POSITIVE_TYPES = POSITIVE_TYPES_LIST

type Voyageur = {
  id: string; prenom: string; nom: string
  email: string | null; telephone: string | null
  notes: string | null; created_at: string
  // Phase 1, enrichi
  tags?: string[] | null
  source?: string | null
  date_naissance?: string | null
  nationalite?: string | null
  adresse?: string | null
  code_postal?: string | null
  ville?: string | null
  pays?: string | null
  id_verifie?: boolean | null
  id_url?: string | null
  id_type?: string | null
  preferences?: string[] | null
  note_privee?: number | null
  bloque?: boolean | null
  bloque_motif?: string | null
  // Check-in en ligne
  checkin_token?: string | null
  checkin_sent_at?: string | null
  checkin_completed_at?: string | null
  checkin_signature?: string | null
  checkin_expected_count?: number | null
}

const SOURCE_LABELS: Record<string, { label: string }> = {
  airbnb:           { label: 'Airbnb' },
  booking:          { label: 'Booking.com' },
  vrbo:             { label: 'Vrbo' },
  abritel:          { label: 'Abritel' },
  gites_de_france:  { label: 'Gîtes de France' },
  driing:           { label: 'Driing' },
  direct:           { label: 'Direct' },
  recommandation:   { label: 'Recommandation' },
  autre:            { label: 'Autre' },
}

type Sejour = {
  id: string; voyageur_id: string; logement: string | null
  date_arrivee: string; date_depart: string
  montant: number | null
  contrat_statut: 'signe' | 'en_attente' | 'non_requis' | 'nouveau'
  contrat_date_signature: string | null; contrat_lien: string | null
  contrat_plateforme: string | null
  commission_montant: number | null
  /** Séjour annulé (non supprimé) : exclu des stats, badge sur la carte */
  annule_at?: string | null
}

type DepositContract = {
  id: string
  token: string
  statut: string
  locataire_prenom: string
  locataire_nom: string
  montant_loyer: number | null
  montant_caution: number | null
  modalites_paiement: string | null
  stripe_payment_enabled: boolean
  stripe_payment_status: 'pending' | 'paid' | 'refunded' | 'failed' | null
  stripe_deposit_status: 'pending' | 'held' | 'captured' | 'released' | 'expired' | 'failed' | null
  date_arrivee: string
  date_depart: string
}

function formatDate(d: string) {
  return new Date(d).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' })
}

function nights(arrivee: string, depart: string) {
  const diff = new Date(depart).getTime() - new Date(arrivee).getTime()
  return Math.round(diff / 86400000)
}

const CHECKLIST_PHASES = [
  {
    label: "Avant l'arrivée",
    items: [
      { key: 'contrat_envoye',       label: 'Contrat envoyé' },
      { key: 'contrat_signe',        label: 'Contrat signé' },
      { key: 'acompte_recu',         label: 'Acompte reçu' },
      { key: 'solde_recu',           label: 'Solde reçu' },
      { key: 'caution_recue',        label: 'Caution reçue' },
      { key: 'identite_verifiee',    label: "Pièce d'identité vérifiée" },
      { key: 'instructions_envoyees',label: "Instructions d'arrivée envoyées" },
      { key: 'menage_planifie',      label: 'Ménage planifié' },
    ],
  },
  {
    label: 'Pendant le séjour',
    items: [
      { key: 'checkin_effectue', label: 'Check-in effectué' },
    ],
  },
  {
    label: 'Après le départ',
    items: [
      { key: 'checkout_effectue',  label: 'Check-out effectué' },
      { key: 'etat_des_lieux',     label: 'État des lieux de sortie' },
      { key: 'caution_restituee',  label: 'Caution restituée' },
      { key: 'avis_demande',       label: 'Avis demandé' },
    ],
  },
]

// Items à masquer quand le séjour est géré par une plateforme externe
// (Booking, Airbnb…) : la plateforme s'occupe du contrat, du paiement,
// de la caution et de la vérification d'identité.
const PLATFORM_HIDDEN_KEYS = new Set([
  'contrat_envoye',
  'contrat_signe',
  'acompte_recu',
  'solde_recu',
  'caution_recue',
  'caution_restituee',
  'identite_verifiee',
])

function getChecklistPhases(contratPlateforme: string | null | undefined) {
  if (!contratPlateforme) return CHECKLIST_PHASES
  return CHECKLIST_PHASES
    .map(p => ({ ...p, items: p.items.filter(it => !PLATFORM_HIDDEN_KEYS.has(it.key)) }))
    .filter(p => p.items.length > 0)
}

// Alias local vers les défs partagées (lib/platforms.ts) :
// Driing + direct mis en avant, hors Gîtes de France.
const PLATFORM_LABELS = PLATFORMS

const EMPTY_SEJOUR: Omit<SejourData, 'voyageur_id'> = {
  logement: '', date_arrivee: '', date_depart: '',
  montant: null, contrat_statut: 'nouveau',
  contrat_date_signature: null, contrat_lien: null,
  contrat_plateforme: null,
  commission_montant: null,
}

type BailleurProfile = {
  prenom: string
  nom: string
  email: string
  iban: string | null
  bic: string | null
  adresse?: string | null
  stripeReady?: boolean
  cgv?: string | null
}

type LogementOption = {
  id: string
  nom: string
  adresse: string
  telephone: string | null
  description: string | null
  description_pt?: string | null
  description_en?: string | null
  capacite_max: number
  heure_arrivee?: string | null
  heure_depart?: string | null
  reglement_interieur: string | null
  conditions_annulation: string | null
  conditions_annulation_pt?: string | null
  conditions_annulation_en?: string | null
  reglement_interieur_pt?: string | null
  reglement_interieur_en?: string | null
  animaux_acceptes: boolean
  fumeur_accepte: boolean
  methodes_paiement?: string | null
  pays?: string | null
  numero_al?: string | null
  proprietaire_nom?: string | null
  proprietaire_email?: string | null
  proprietaire_telephone?: string | null
  frais_menage?: number | null
  caution?: number | null
  type_logement?: string | null
  surface_m2?: number | null
  nb_chambres?: number | null
  nb_lits?: number | null
  nb_sdb?: number | null
  equipements?: string[] | null
  classement_etoiles?: number | null
  numero_enregistrement?: string | null
  contrat_options?: unknown
  clauses_particulieres?: string | null
  clauses_particulieres_pt?: string | null
  clauses_particulieres_en?: string | null
}

type CheckinCompanion = {
  id: string
  prenom: string
  nom: string
  date_naissance: string | null
  nationalite: string | null
  id_numero: string | null
  signed_at: string | null
}

interface Props {
  voyageur: Voyageur
  sejours: Sejour[]
  isFlagged: boolean
  bailleur: BailleurProfile
  logements?: LogementOption[]
  plan?: string
  /** Groupe déclaré via le check-in en ligne (accompagnants) */
  checkinCompanions?: CheckinCompanion[]
  /** Statut guest_declarations ('a_faire' | 'faite' | 'ignoree') par sejour_id */
  declarationStatutBySejour?: Record<string, string>
  /** 'YYYY-MM-DD' à Paris, calculé côté serveur (évite l'écart serveur / navigateur) */
  today: string
  suivi?: Suivi
  /** Ligne « sans contact » déjà passée dans « À régler » (« C'est fait » ou « Je ne peux pas ») */
  contactPasse?: string | null
  /** Modèles, versions et réglages de « Mes messages » */
  messages?: MessageSources
  /** Accès de chaque logement, pour remplir les messages */
  acces?: FillLogement[]
  /** Moments déjà marqués envoyés pour le séjour en cours */
  envoyes?: string[]
  /** Autre fiche au même nom */
  double?: { id: string; nom: string; dernier: string | null } | null
}

type EtapeKey = 'resa' | 'lien' | 'contrat' | 'msg' | 'arr' | 'dep' | 'avis'
function ageDe(naissance: string | null, today: string): number | null {
  if (!naissance || !/^\d{4}-\d{2}-\d{2}/.test(naissance)) return null
  return Number(today.slice(0, 4)) - Number(naissance.slice(0, 4)) - (today.slice(5) < naissance.slice(5, 10) ? 1 : 0)
}

export default function VoyageurDetail({ voyageur, sejours, isFlagged, bailleur, logements = [], plan = 'decouverte', checkinCompanions = [], declarationStatutBySejour = {}, today: todayISO, suivi: suiviServeur = {}, contactPasse = null, messages, acces = [], envoyes: envoyesServeur = [], double = null }: Props) {
  const isDecouverte = plan === 'decouverte'
  const router = useRouter()
  const searchParams = useSearchParams()
  const [isPending, startTransition] = useTransition()
  const { confirm, dialog: confirmDialog } = useConfirm()

  // Contract modal
  const [contractSejour, setContractSejour] = useState<Sejour | null>(null)

  // Auto-open ContractModal si ?contract=SEJOUR_ID (depuis la modale rapide
  // de la fiche logement). On nettoie l'URL après ouverture pour éviter de
  // rouvrir au refresh.
  useEffect(() => {
    const sejourId = searchParams.get('contract')
    if (!sejourId) return
    // Formule Découverte : l'assistant ne s'ouvre pas (contrats en Standard,
    // le bouton « Contrat en Standard » du séjour mène à Mon abonnement)
    if (isDecouverte) return
    const target = sejours.find(sj => sj.id === sejourId)
    if (target) {
      setContractSejour(target)
      const url = new URL(window.location.href)
      url.searchParams.delete('contract')
      window.history.replaceState({}, '', url.toString())
    }
  }, [searchParams, sejours, isDecouverte])

  // Deposit modal
  const [depositContract, setDepositContract] = useState<DepositContract | null>(null)
  const [depositLoading, setDepositLoading] = useState<string | null>(null)
  const [forceSyncModal, setForceSyncModal] = useState<{ contractId: string; name: string } | null>(null)

  async function openDepositModal(sejourId: string) {
    setDepositLoading(sejourId)
    try {
      const { getContractsBySejour } = await import('../contract-actions')
      const res = await getContractsBySejour(sejourId)
      const signed = res.contracts?.find(c => c.statut === 'signe')
      if (signed) {
        setDepositContract(signed as DepositContract)
      } else {
        const pending = res.contracts?.[0]
        if (pending) {
          setForceSyncModal({ contractId: pending.id, name: `${pending.locataire_prenom} ${pending.locataire_nom}` })
        }
      }
    } finally {
      setDepositLoading(null)
    }
  }

  // Contract loading state (for fetching token when contrat_lien is null)
  const [contractLoading, setContractLoading] = useState<string | null>(null)

  async function handleContractClick(sj: Sejour) {
    // If a link already exists, open it directly
    if (sj.contrat_lien) {
      window.open(sj.contrat_lien, '_blank', 'noopener,noreferrer')
      return
    }
    // If there's an existing (en_attente) contract without link yet, fetch it
    if (sj.contrat_statut === 'en_attente') {
      setContractLoading(sj.id)
      try {
        const { getContractsBySejour } = await import('../contract-actions')
        const res = await getContractsBySejour(sj.id)
        const latest = res.contracts?.[0]
        if (latest?.token) {
          const APP_URL = process.env.NEXT_PUBLIC_APP_URL ?? 'https://app.guidhote.fr'
          window.open(`${APP_URL}/sign/${latest.token}`, '_blank', 'noopener,noreferrer')
          return
        }
      } finally {
        setContractLoading(null)
      }
    }
    // No contract yet, open creation modal
    setContractSejour(sj)
  }

  const [invoiceLoading, setInvoiceLoading] = useState<string | null>(null)
  // Fenêtre « Facture » (05/10/2026) : explique la facture de l'app et les
  // règles de la facture électronique avant d'attribuer un numéro
  const [invoiceSejour, setInvoiceSejour] = useState<Sejour | null>(null)
  // Menu « ⋮ » d'un séjour (modifier, annuler, supprimer)
  const [menuSejourId, setMenuSejourId] = useState<string | null>(null)
  useEffect(() => {
    if (!menuSejourId) return
    const onDown = (e: MouseEvent) => {
      if (!(e.target as Element | null)?.closest?.('[data-sejour-menu]')) setMenuSejourId(null)
    }
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setMenuSejourId(null) }
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onKey)
    return () => { document.removeEventListener('mousedown', onDown); document.removeEventListener('keydown', onKey) }
  }, [menuSejourId])

  async function handleInvoiceClick(sj: Sejour): Promise<string | null> {
    setInvoiceLoading(sj.id)
    // Onglet ouvert tout de suite (au clic) : ouvert après les appels serveur,
    // il était bloqué par Safari et certains navigateurs
    const win = window.open('', '_blank')
    try {
      const { getContractsBySejour, issueInvoice } = await import('../contract-actions')
      const res = await getContractsBySejour(sj.id)
      const latest = res.contracts?.find(c => c.statut === 'signe') ?? res.contracts?.[0]
      if (!latest?.id || !latest?.token) { win?.close(); return 'Contrat introuvable pour ce séjour.' }
      const inv = await issueInvoice(latest.id, voyageur.id)
      if (inv.error) { win?.close(); return inv.error }
      const url = `/invoice/${latest.token}`
      if (win) win.location.href = url
      else window.location.href = url
      return null
    } catch {
      win?.close()
      return 'La facture n\'a pas pu être ouverte. Réessaie.'
    } finally {
      setInvoiceLoading(null)
    }
  }

  // Notes inline edit
  const [editingNotes, setEditingNotes] = useState(false)
  const [notes, setNotes] = useState(voyageur.notes ?? '')
  // « Modifier la fiche » change aussi la note
  useEffect(() => { setNotes(voyageur.notes ?? '') }, [voyageur.notes])

  // Phase 4, états locaux pour tags, source, vérification, blocage, note privée
  const [tags, setTags] = useState<string[]>(voyageur.tags ?? [])
  const [tagInput, setTagInput] = useState('')
  const [source, setSource] = useState<string | null>(voyageur.source ?? null)
  const [idVerifie, setIdVerifie] = useState<boolean>(voyageur.id_verifie ?? false)

  // ── Check-in en ligne (lien public à envoyer au voyageur)
  const [checkinUrl, setCheckinUrl] = useState<string | null>(
    voyageur.checkin_token
      ? `${typeof window !== 'undefined' ? window.location.origin : 'https://app.guidhote.fr'}/checkin/${voyageur.checkin_token}`
      : null
  )
  // Nombre de voyageurs attendus (groupe Airbnb à 9 par ex.) : détermine
  // combien de fiches accompagnant sont pré-affichées sur le lien public.
  const [expectedCount, setExpectedCount] = useState<number | ''>(voyageur.checkin_expected_count ?? '')
  const [expectedCountSaved, setExpectedCountSaved] = useState(false)

  function persistExpectedCount(v: number | '') {
    setExpectedCount(v)
    startTransition(async () => {
      await setCheckinExpectedCount(voyageur.id, v === '' ? null : v)
      setExpectedCountSaved(true)
      setTimeout(() => setExpectedCountSaved(false), 1500)
    })
  }

  /** Le lien, créé au premier envoi (il reste ensuite le même) */
  async function lienArrivee(): Promise<string | null> {
    if (checkinUrl) return checkinUrl
    const res = await generateCheckinLink(voyageur.id)
    if (res.url) setCheckinUrl(res.url)
    return res.url ?? null
  }
  const [idType, setIdType] = useState<string | null>(voyageur.id_type ?? null)
  const [idUrl, setIdUrl] = useState<string>(voyageur.id_url ?? '')
  const [bloque, setBloque] = useState<boolean>(voyageur.bloque ?? false)
  const [bloqueMotif, setBloqueMotif] = useState<string>(voyageur.bloque_motif ?? '')
  const [showBlockDialog, setShowBlockDialog] = useState(false)
  const [notePrivee, setNotePrivee] = useState<number | null>(voyageur.note_privee ?? null)

  const [erreur, setErreur] = useState('')
  const RATE = "L'enregistrement n'est pas passé. Vérifie ta connexion et réessaie."
  function persistField(patch: Partial<VoyageurData>, undo?: () => void) {
    setErreur('')
    startTransition(async () => {
      try {
        // Seuls le nom et les champs changés partent : le reste n'est pas réécrit
        const res = await updateVoyageur(voyageur.id, { prenom: voyageur.prenom, nom: voyageur.nom, ...patch })
        if (res.error) { undo?.(); setErreur(RATE) }
      } catch { undo?.(); setErreur(RATE) }
    })
  }

  // Bilan, invitation, fiches distinctes (colonne suivi)
  const [suivi, setSuivi] = useState<Suivi>(suiviServeur)
  // Fiches réunies : les bilans de l'autre fiche arrivent du serveur
  const recu = JSON.stringify(suiviServeur)
  useEffect(() => { setSuivi(JSON.parse(recu)) }, [recu])
  async function patchSuivi(p: Suivi): Promise<boolean> {
    const avant = suivi
    setErreur('')
    setSuivi(x => ({ ...x, ...p, ...(p.bilans ? { bilans: { ...x.bilans, ...p.bilans } } : {}) }))
    try { if (!(await saveSuivi(voyageur.id, p)).error) return true } catch { /* message ci-dessous */ }
    setSuivi(avant); setErreur(RATE)
    return false
  }

  const [contactVu, setContactVu] = useState(contactPasse)
  async function remettreContact() {
    setErreur(''); setContactVu(null)
    try { if (!(await setARegler(voyageur.id, 'contact', null)).error) return } catch { /* message ci-dessous */ }
    setContactVu(contactPasse); setErreur(RATE)
  }

  // Messages d'arrivée, de départ et de remerciement
  const [langue, setLangue] = useState<Langue>('fr')
  const [brouillon, setBrouillon] = useState<Record<string, string>>({})
  const [edite, setEdite] = useState<string | null>(null)
  const [tape, setTape] = useState<Record<string, string>>({})
  const [garder, setGarder] = useState(true)
  const [manque, setManque] = useState('')
  const [envoyes, setEnvoyes] = useState(() => new Set(envoyesServeur))
  async function marquerEnvoye(moment: MomentKey, on: boolean) {
    const sj = momentOf(sejours.filter(x => !x.annule_at), todayISO).sejour
    if (!sj || envoyes.has(moment) === on) return
    const put = (v: boolean) => setEnvoyes(prev => { const n = new Set(prev); if (v) n.add(moment); else n.delete(moment); return n })
    put(on)
    try { if (!(await markMessageSent(stayKey(sj.logement?.trim() || 'Logement', sj.date_arrivee), moment, on)).error) return } catch { /* message ci-dessous */ }
    put(!on); setErreur("Le suivi de l'envoi n'a pas été enregistré. Réessaie.")
  }

  const [etapeChoisie, setEtapeChoisie] = useState<EtapeKey | null>(null)
  const [editing, setEditing] = useState(false)
  const [histo, setHisto] = useState(false)
  const [ajoutTag, setAjoutTag] = useState(false)
  const [doubleVu, setDoubleVu] = useState(false)
  const [menu, setMenu] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)
  const sourceRef = useRef<HTMLSelectElement>(null)
  useEffect(() => {
    if (!menu) return
    const down = (e: MouseEvent) => { if (!menuRef.current?.contains(e.target as Node)) setMenu(false) }
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') setMenu(false) }
    document.addEventListener('mousedown', down); document.addEventListener('keydown', key)
    return () => { document.removeEventListener('mousedown', down); document.removeEventListener('keydown', key) }
  }, [menu])
  // Précédent / suivant : l'ordre affiché dans la liste, gardé par la page Mes voyageurs
  const [ordre, setOrdre] = useState<string[]>([])
  useEffect(() => {
    try { const o = JSON.parse(sessionStorage.getItem(ORDRE_KEY) ?? '[]'); if (Array.isArray(o)) setOrdre(o) } catch { /* stockage indisponible */ }
  }, [])

  async function supprimer() {
    const n = sejours.length
    if (!(await confirm({
      title: `Supprimer ${voyageur.prenom} ${voyageur.nom} ?`, confirmLabel: 'Supprimer', danger: true,
      message: n > 0 ? `${n > 1 ? `Ses ${n} séjours et leurs contrats` : 'Son séjour et le contrat lié'} seront aussi supprimés, avec ${n > 1 ? 'leurs montants' : 'son montant'} dans tes revenus. C'est définitif.` : "C'est définitif.",
    }))) return
    setErreur('')
    try {
      if ((await deleteVoyageur(voyageur.id)).error) { setErreur(RATE); return }
      router.push('/dashboard/voyageurs')
    } catch { setErreur(RATE) }
  }
  async function reunir(autreId: string, nom: string) {
    if (!(await confirm({ title: 'Réunir les deux fiches ?', confirmLabel: 'Réunir', message: `Les séjours, les contrats et les notes de l'autre fiche (${nom}) passent sur celle-ci, puis l'autre fiche est supprimée. On ne peut pas revenir en arrière.` }))) return
    setErreur('')
    startTransition(async () => {
      try { const res = await reunirVoyageurs(voyageur.id, autreId); if (res.error) setErreur(res.error) } catch { setErreur(RATE) }
    })
  }

  function handleAddTag(t: string) {
    const cleaned = t.trim()
    if (!cleaned || tags.includes(cleaned)) return
    const next = [...tags, cleaned]
    setTags(next); setTagInput('')
    persistField({ tags: next }, () => setTags(tags))
  }
  function handleRemoveTag(t: string) {
    const next = tags.filter(x => x !== t)
    setTags(next)
    persistField({ tags: next }, () => setTags(tags))
  }
  function handleSourceChange(s: string | null) {
    setSource(s)
    persistField({ source: s }, () => setSource(source))
  }
  function handleNotePriveeChange(n: number | null) {
    setNotePrivee(n)
    persistField({ note_privee: n }, () => setNotePrivee(notePrivee))
  }
  function handleBlockConfirm() {
    setBloque(true); setShowBlockDialog(false)
    persistField({ bloque: true, bloque_motif: bloqueMotif || null }, () => setBloque(false))
  }
  function handleUnblock() {
    setBloque(false); setBloqueMotif('')
    persistField({ bloque: false, bloque_motif: null }, () => { setBloque(true); setBloqueMotif(bloqueMotif) })
  }
  function saveIdVerification() {
    persistField({ id_verifie: idVerifie, id_type: idType, id_url: idUrl || null })
  }

  // Report / Testimony modal
  const [reportModal, setReportModal] = useState<'report' | 'positive' | null>(null)
  const [reportForm, setReportForm] = useState({ incident_type: INCIDENT_TYPES[0], description: '' })
  const [positiveForm, setPositiveForm] = useState({ incident_type: POSITIVE_TYPES[0], description: '' })
  const [reportError, setReportError] = useState('')
  const [reportSuccess, setReportSuccess] = useState(false)
  const [isReporting, startReport] = useTransition()

  // Séjour modal
  const [sejourModal, setSejourModal] = useState<'add' | 'edit' | null>(null)
  const [editSejour, setEditSejour] = useState<Sejour | null>(null)
  const [sejourForm, setSejourForm] = useState<Omit<SejourData, 'voyageur_id'>>(EMPTY_SEJOUR)
  const [sejourError, setSejourError] = useState('')
  const [manualLogement, setManualLogement] = useState(false)

  // Checklist panel
  const [expandedSejourId, setExpandedSejourId] = useState<string | null>(null)
  const [checklistData, setChecklistData] = useState<
    Record<string, { contractId?: string; items: Record<string, boolean> }>
  >({})
  const [checklistLoading, setChecklistLoading] = useState<string | null>(null)

  // Incidents panel
  const [expandedIncidentsSejourId, setExpandedIncidentsSejourId] = useState<string | null>(null)
  const [incidentCounts, setIncidentCounts] = useState<Record<string, { open: number; total: number }>>({})

  async function toggleChecklist(sejourId: string) {
    if (expandedSejourId === sejourId) { setExpandedSejourId(null); return }
    setExpandedSejourId(sejourId)
    if (checklistData[sejourId] !== undefined) return
    setChecklistLoading(sejourId)
    try {
      const { getChecklistBySejour } = await import('../contract-actions')
      const res = await getChecklistBySejour(sejourId)
      setChecklistData(prev => ({
        ...prev,
        [sejourId]: { contractId: res.contractId, items: res.checklist ?? {} },
      }))
    } finally {
      setChecklistLoading(null)
    }
  }

  async function handleChecklistToggle(sejourId: string, contractId: string | undefined, key: string, value: boolean) {
    setChecklistData(prev => {
      const entry = prev[sejourId]
      if (!entry) return prev
      return { ...prev, [sejourId]: { ...entry, items: { ...entry.items, [key]: value } } }
    })
    if (contractId) {
      await updateContractChecklist(contractId, key, value)
    } else {
      const { updateSejourChecklist } = await import('../contract-actions')
      await updateSejourChecklist(sejourId, key, value)
    }
  }

  const initials = `${voyageur.prenom[0] ?? ''}${voyageur.nom[0] ?? ''}`.toUpperCase()

  // ─── Stats voyageur (CA, séjours, durée moyenne, dernière venue, statut auto) ──
  // Les séjours annulés restent visibles (badge) mais sortent des décomptes
  const activeSejours = sejours.filter(s => !s.annule_at)
  const stats = (() => {
    const totalCA = activeSejours.reduce((sum, s) => sum + (s.montant ?? 0), 0)
    const nbSejours = activeSejours.length
    const totalNuits = activeSejours.reduce((sum, s) => sum + nights(s.date_arrivee, s.date_depart), 0)
    return { totalCA, nbSejours, totalNuits }
  })()

  // ─── Vérifications (faits, pas de score inventé) ──
  // ─── Timeline d'événements (calculée depuis séjours + contrat) ──
  type TimelineEvent = { date: string; icon: 'annule' | 'signe' | 'envoye' | 'arrivee' | 'depart' | 'ajout'; label: string; subtitle?: string; tone: 'past' | 'today' | 'future' }
  const timeline: TimelineEvent[] = (() => {
    const events: TimelineEvent[] = []
    sejours.forEach(sj => {
      const tone = (d: string): TimelineEvent['tone'] =>
        d < todayISO ? 'past' : d === todayISO ? 'today' : 'future'

      // Séjour annulé : un seul événement, pas d'arrivée/départ fantômes
      if (sj.annule_at) {
        events.push({
          date: sj.annule_at.slice(0, 10),
          icon: 'annule',
          label: 'Séjour annulé',
          subtitle: `${formatDate(sj.date_arrivee)} → ${formatDate(sj.date_depart)}${sj.logement ? ` · ${sj.logement}` : ''}`,
          tone: 'past',
        })
        return
      }

      // Création (contrat envoyé / signé)
      if (sj.contrat_statut === 'signe' && sj.contrat_date_signature) {
        events.push({
          date: sj.contrat_date_signature,
          icon: 'signe',
          label: 'Contrat signé',
          subtitle: sj.logement ?? undefined,
          tone: tone(sj.contrat_date_signature),
        })
      } else if (sj.contrat_statut === 'en_attente') {
        events.push({
          date: sj.date_arrivee,
          icon: 'envoye',
          label: 'Contrat envoyé, en attente de signature',
          subtitle: sj.logement ?? undefined,
          tone: 'future',
        })
      }

      // Arrivée
      events.push({
        date: sj.date_arrivee,
        icon: 'arrivee',
        label: 'Arrivée',
        subtitle: sj.logement ? `${sj.logement}${sj.montant ? ` · ${sj.montant} €` : ''}` : undefined,
        tone: tone(sj.date_arrivee),
      })

      // Départ
      events.push({
        date: sj.date_depart,
        icon: 'depart',
        label: 'Départ',
        subtitle: `${nights(sj.date_arrivee, sj.date_depart)} nuit${nights(sj.date_arrivee, sj.date_depart) > 1 ? 's' : ''}`,
        tone: tone(sj.date_depart),
      })
    })

    // Ajout de la création du voyageur
    events.push({
      date: voyageur.created_at.slice(0, 10),
      icon: 'ajout',
      label: 'Voyageur ajouté',
      tone: 'past',
    })

    return events.sort((a, b) => b.date.localeCompare(a.date))
  })()

  function saveNotes() {
    setEditingNotes(false)
    persistField({ notes: notes.trim() || null }, () => setEditingNotes(true))
  }

  function openAddSejour() {
    setSejourForm(EMPTY_SEJOUR)
    setSejourError('')
    setEditSejour(null)
    setManualLogement(false)
    setSejourModal('add')
  }

  function openEditSejour(s: Sejour) {
    // En édition : si la valeur actuelle ne correspond à aucun logement enregistré, activer le mode manuel
    setManualLogement(logements.length === 0 || !logements.some(l => l.nom === s.logement))
    setSejourForm({
      logement: s.logement ?? '',
      date_arrivee: s.date_arrivee,
      date_depart: s.date_depart,
      montant: s.montant,
      contrat_statut: s.contrat_statut,
      contrat_date_signature: s.contrat_date_signature,
      contrat_lien: s.contrat_lien,
      contrat_plateforme: s.contrat_plateforme,
      commission_montant: s.commission_montant,
    })
    setSejourError('')
    setEditSejour(s)
    setSejourModal('edit')
  }

  function handleSejourSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!sejourForm.date_arrivee || !sejourForm.date_depart) {
      setSejourError('Les dates sont obligatoires.')
      return
    }
    if (sejourForm.date_depart <= sejourForm.date_arrivee) {
      setSejourError('La date de départ doit être après l\'arrivée.')
      return
    }
    setSejourError('')
    startTransition(async () => {
      const data: SejourData = { ...sejourForm, voyageur_id: voyageur.id }
      const res = sejourModal === 'edit' && editSejour
        ? await updateSejour(editSejour.id, voyageur.id, sejourForm)
        : await addSejour(data)
      if (res.error) { setSejourError(res.error); return }
      setSejourModal(null)
    })
  }

  // Les actions de cette page (updateVoyageur, addSejour, deleteSejour…) appellent
  // revalidatePath sur la fiche : pas de router.refresh() en plus (double rendu).
  async function handleDeleteSejour(id: string) {
    if (!(await confirm({ title: 'Supprimer ce séjour ?', message: 'Le contrat lié sera annulé. Pour garder une trace, préfère « Annuler » le séjour.', confirmLabel: 'Supprimer', danger: true }))) return
    startTransition(async () => {
      await deleteSejour(id, voyageur.id)
    })
  }

  async function handleCancelSejour(id: string) {
    if (!(await confirm({ title: 'Annuler ce séjour ?', message: 'Il reste visible dans l\u2019historique mais sort du calendrier, des revenus et des déclarations.', confirmLabel: 'Annuler le séjour', cancelLabel: 'Garder' }))) return
    startTransition(async () => {
      await cancelSejour(id, voyageur.id)
    })
  }

  function handleRestoreSejour(id: string) {
    startTransition(async () => {
      await restoreSejour(id, voyageur.id)
    })
  }

  function openReportModal(type: 'report' | 'positive') {
    setReportForm({ incident_type: INCIDENT_TYPES[0], description: '' })
    setPositiveForm({ incident_type: POSITIVE_TYPES[0], description: '' })
    setReportError('')
    setReportSuccess(false)
    setReportModal(type)
  }

  function handleReportSubmit(e: React.FormEvent) {
    e.preventDefault()
    const isPositive = reportModal === 'positive'
    const form = isPositive ? positiveForm : reportForm
    if (!form.description || form.description.trim().length < 20) {
      setReportError('La description doit faire au moins 20 caractères.')
      return
    }
    setReportError('')
    startReport(async () => {
      const res = await reportGuest({
        email: voyageur.email ?? undefined,
        phone: voyageur.telephone ?? undefined,
        full_name: `${voyageur.prenom} ${voyageur.nom}`,
        incident_type: form.incident_type,
        description: form.description.trim(),
      })
      if (res.error) { setReportError(res.error); return }
      setReportSuccess(true)
    })
  }

  const historique = timeline.map((ev, i) => (
    <div className="jf-hi" key={i}><span className={`jc-ic${ev.icon === 'annule' ? ' r' : ''}`}>{ev.icon === 'annule' ? <Prohibit size={15} /> : ev.icon === 'signe' ? <PenNib size={15} /> : ev.icon === 'envoye' ? <PaperPlaneTilt size={15} /> : ev.icon === 'arrivee' ? <SignIn size={15} /> : ev.icon === 'depart' ? <SignOut size={15} /> : <UserPlus size={15} />}</span>
      <span className="jc-x">{ev.label}<small>{[jourLong(ev.date), ev.subtitle].filter(Boolean).join(' · ')}</small></span></div>
  ))
  // ─── Le séjour qui compte aujourd'hui, étape par étape ──
  const courant = momentOf(activeSejours, todayISO).sejour as unknown as Sejour | null
  const autres = sejours.filter(x => x.id !== courant?.id)
  const phase = courant ? phaseOf(courant, todayISO) : null
  const passe = phase === 'apres' || phase === 'longtemps'
  const canal = canalDuSejour(courant?.contrat_plateforme, source)
  const direct = estDirect(canal), airbnb = canal === 'airbnb'
  const logementId = logements.find(l => l.nom === courant?.logement)?.id
  const heure = (k: 'heure_arrivee' | 'heure_depart') => logements.find(l => l.nom === courant?.logement)?.[k] ?? null
  const plateforme = estPlateforme(canal) ? sourceLabel(canal) || SOURCE_LABELS[canal]?.label || 'la plateforme' : null
  const nationalite = voyageur.nationalite ?? null
  const paysDe = (sj: Sejour) => (sj.logement ? logements.find(l => l.nom === sj.logement)?.pays : null) ?? 'FR'
  const fichePolice = !!courant && !!plateforme && !!nationalite && nationalite !== paysDe(courant)
  const groupe = groupeOf(expectedCount || null, voyageur.checkin_completed_at, checkinCompanions.length)
  // Le lien est par voyageur : rempli pour un séjour précédent, il est à renvoyer
  const dernierPasse = activeSejours.filter(x => x.date_depart < (courant?.date_arrivee ?? '')).map(x => x.date_depart).sort().pop()
  const lienAncien = !!voyageur.checkin_completed_at && !!dernierPasse && voyageur.checkin_completed_at.slice(0, 10) <= dernierPasse
  const bilan = (courant && suivi.bilans?.[courant.id]) || null
  const dernierBilan = [...activeSejours].sort((a, b) => b.date_arrivee.localeCompare(a.date_arrivee)).map(x => suivi.bilans?.[x.id]).find(Boolean) ?? null
  const nomLogement = courant?.logement?.trim() || ''
  const prenom = voyageur.prenom, nomComplet = `${voyageur.prenom} ${voyageur.nom}`.trim()
  const tel = voyageur.telephone?.trim() || null, email = voyageur.email?.trim() || null
  const statut = isFlagged ? 'Signalé' : stats.totalCA >= 5000 || stats.nbSejours >= 5 ? 'VIP' : stats.nbSejours >= 4 ? 'Fidèle' : stats.nbSejours >= 2 ? 'Récurrent' : 'Nouveau'
  const numeroSejour = courant ? activeSejours.filter(x => x.date_arrivee <= courant.date_arrivee).length : 0

  /** Un message prêt pour ce séjour : le texte, et le bouton pour l'envoyer (comme dans Mes messages) */
  const messagePret = (moment: MomentKey) => {
    if (!courant || !messages) return null
    const plat = canal === 'airbnb' || canal === 'booking' ? canal : canal === 'vrbo' || canal === 'abritel' ? 'vrbo' : 'direct'
    const lg = acces.find(x => x.nom.trim().toLowerCase() === nomLogement.toLowerCase()) ?? null
    const stay = { prenom, logementNom: nomLogement || 'Logement', dateArrivee: courant.date_arrivee, dateDepart: courant.date_depart, platform: plat } as const
    const m = composer(messages, moment, stay, lg, langue)
    if (!m) return null
    const l: Langue = m.langues.includes(langue) ? langue : 'fr', cle = `${moment}|${l}`
    const brut = brouillon[cle] ?? textesDe(messages, moment, plat)?.[l] ?? '', vals = valeurs(stay, lg, messages.hostFullName, coteDe(messages, moment), l)
    const morceaux = remplir(brut, vals), trous = [...new Set(morceaux.filter(x => x.t === 'trou').map(x => x.v))]
    const vides = trous.filter(t => !tape[t]?.trim()), gardables = lg && logementId ? trous.filter(t => champDe(t) && tape[t]?.trim()) : []
    const fait = envoyes.has(moment)
    const bulle = edite === moment ? (
      <div><EditeurMessage key={cle} brut={brut} valeurs={vals} label="Texte du message" onChange={v => setBrouillon(b => ({ ...b, [cle]: v }))} />
        <p className="me-sub" style={{ margin: '8px 2px 0' }}>Seulement pour {prenom}. Pour tout le monde : <Link prefetch={false} href="/dashboard/gabarits?vue=textes" style={{ color: 'var(--accent-text)' }}>Mes textes</Link>.</p></div>
    ) : (
      <div><BulleRemplir morceaux={morceaux} tape={tape} onTape={(k, v) => { setManque(''); setTape(t => ({ ...t, [k]: v })) }} />
        {gardables.length > 0 && <label className="me-kp"><input type="checkbox" checked={garder} onChange={e => setGarder(e.target.checked)} />Garder pour {nomLogement}</label>}</div>
    )
    const envoi = edite === moment ? <div className="me-one"><button type="button" className="jc-cta g" onClick={() => setEdite(null)}><Check size={17} />Terminé</button></div> : (
      <>
        <Envoyer key={cle} prenom={prenom} tel={tel} email={email} plateforme={plateforme} sujet={moment === 'avis' ? 'Merci pour votre séjour' : 'Votre séjour'} texte={completer(morceaux, tape)}
          avant={() => { if (!vides.length) return true; setManque(`Il manque : ${vides.map(nomInfo).join(', ')}. Complète le message, ou retire la ligne avec « … ».`); document.querySelector<HTMLInputElement>('.jf-pz input[data-trou]')?.focus(); return false }}
          onSent={() => { if (garder && logementId) for (const t of gardables) void garderInfoLogement(logementId, champDe(t)!, tape[t].trim()); void marquerEnvoye(moment, true) }}
          plus={[
            { label: 'Modifier le texte', Icon: Pencil, onClick: () => { setManque(''); setEdite(moment) } },
            ...LANGUES.filter(x => x.key !== l && m.langues.includes(x.key)).map(x => ({ label: x.key === 'fr' ? 'Revenir au français' : `Passer en ${x.nom}`, Icon: Translate, onClick: () => setLangue(x.key) })),
            ...(fait ? [] : [{ label: "Je l'ai déjà envoyé", Icon: Check, onClick: () => void marquerEnvoye(moment, true) }]),
          ]} />
        {manque && vides.length > 0 && <p className="jc-err" role="alert" style={{ margin: '10px 0 0' }}>{manque}</p>}
        {fait && <div className="me-ok" style={{ marginTop: 12, maxWidth: 420 }}><Check size={17} weight="bold" /><span>Noté comme envoyé</span><button type="button" className="jc-lnk" onClick={() => void marquerEnvoye(moment, false)}>Annuler</button></div>}
      </>
    )
    return { bulle, envoi }
  }

  type Etape = { key: EtapeKey; label: string; Icon: React.ElementType; etat: '' | 'ok' | 'now' | 'bad'; sous: string }
  const etapes: Etape[] = !courant ? [] : (() => {
    const cs = courant.contrat_statut, arrive = courant.date_arrivee <= todayISO, envoye = envoyes.has('veille-arrivee')
    const lien = groupe.etat !== 'vide' && !lienAncien
    return [
      { key: 'resa', label: 'Réservation', Icon: CalendarBlank, etat: 'ok', sous: `${nights(courant.date_arrivee, courant.date_depart)} nuit${nights(courant.date_arrivee, courant.date_depart) > 1 ? 's' : ''}` },
      { key: 'lien', label: fichePolice ? 'Fiche de police' : "Lien d'arrivée", Icon: fichePolice ? IdentificationCard : LinkIcon,
        etat: lien ? (groupe.etat === 'trop' ? 'bad' : groupe.etat === 'manque' ? 'now' : 'ok') : passe ? '' : voyageur.checkin_sent_at || !plateforme || fichePolice ? 'now' : '',
        sous: lien ? (groupe.etat === 'trop' ? `${groupe.declares - groupe.attendus} en trop` : groupe.etat === 'manque' ? `${groupe.declares} sur ${groupe.attendus}` : fichePolice ? 'remplie' : 'rempli') : passe ? (fichePolice ? 'non remplie' : 'non rempli') : voyageur.checkin_sent_at && !lienAncien ? 'en attente' : plateforme && !fichePolice ? 'facultatif' : 'à envoyer' },
      { key: 'contrat', label: 'Contrat', Icon: FileText, etat: courant.contrat_plateforme || cs === 'signe' || cs === 'non_requis' ? 'ok' : cs === 'en_attente' ? 'now' : '',
        sous: courant.contrat_plateforme ? `par ${PLATFORM_LABELS[courant.contrat_plateforme as PlatformKey]?.label ?? 'la plateforme'}` : cs === 'signe' ? 'signé' : cs === 'non_requis' ? 'non requis' : cs === 'en_attente' ? 'à signer' : passe ? 'aucun' : 'à créer' },
      { key: 'msg', label: "Message d'arrivée", Icon: ChatCircleText, etat: envoye ? 'ok' : '', sous: envoye ? 'envoyé' : passe ? '' : 'prêt' },
      { key: 'arr', label: 'Arrivée', Icon: SignIn, etat: arrive ? 'ok' : '', sous: frDate(courant.date_arrivee) },
      { key: 'dep', label: 'Départ', Icon: SignOut, etat: passe ? 'ok' : phase === 'place' ? 'now' : '', sous: frDate(courant.date_depart) },
      { key: 'avis', label: 'Bilan', Icon: Star, etat: bilan ? 'ok' : passe ? 'now' : '', sous: bilan ? AVIS_LABEL[bilan.avis].toLowerCase() : passe ? '20 secondes' : 'après le départ' },
    ]
  })()
  const parDefaut: EtapeKey = passe ? 'avis' : phase === 'place' ? 'dep'
    : (['lien', 'contrat'] as const).find(k => { const e = etapes.find(x => x.key === k); return e?.etat === 'now' || e?.etat === 'bad' }) ?? (envoyes.has('veille-arrivee') ? 'arr' : 'msg')
  const etape = etapeChoisie ?? parDefaut
  const parcoursRef = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const box = parcoursRef.current, on = box?.querySelector<HTMLElement>('.sel')
    if (box && on) box.scrollLeft = on.offsetLeft - box.clientWidth / 2 + on.offsetWidth / 2
  }, [etape])

  /** Contrat, loyer, caution et facture : comme avant, la page Contrats n'est pas touchée */
  const contratActions = (sj: Sejour, cl: 'jc-lnk' | 'jc-cta l') => sj.contrat_plateforme ? null : isDecouverte ? (
    <Link href="/dashboard/abonnement#offre-standard" className={cl} title="Contrats disponibles en Standard"><Lock size={14} />Contrat en Standard</Link>
  ) : (
    <>
      <button type="button" className={cl === 'jc-lnk' ? cl : 'jc-cta g'} onClick={() => handleContractClick(sj)} disabled={contractLoading === sj.id}>
        <FileText size={14} />{contractLoading === sj.id ? '…' : sj.contrat_statut === 'nouveau' ? 'Créer le contrat' : 'Voir le contrat'}</button>
      {sj.contrat_statut === 'signe' && (
        <>
          <button type="button" className={cl} onClick={() => openDepositModal(sj.id)} disabled={depositLoading === sj.id}><CreditCard size={14} />{depositLoading === sj.id ? '…' : 'Loyer et caution'}</button>
          <button type="button" className={cl} onClick={() => setInvoiceSejour(sj)}><Receipt size={14} />Facture</button>
          {sj.contrat_lien && (
            // Le PrintButton sur /sign/[token] détecte ?print=1
            <button type="button" className={cl} title="Télécharger le contrat signé en PDF" onClick={() => window.open(sj.contrat_lien + (sj.contrat_lien!.includes('?') ? '&' : '?') + 'print=1', '_blank', 'noopener,noreferrer')}><DownloadSimple size={14} />PDF</button>
          )}
        </>
      )}
    </>
  )
  const checklistBtn = (sj: Sejour, cl: string) => {
    const c = checklistData[sj.id], keys = getChecklistPhases(sj.contrat_plateforme).flatMap(p => p.items).map(i => i.key)
    return <button type="button" className={cl} aria-expanded={expandedSejourId === sj.id} disabled={checklistLoading === sj.id} onClick={() => toggleChecklist(sj.id)}>{checklistLoading === sj.id ? '…' : c ? `Checklist ${keys.filter(k => c.items[k]).length}/${keys.length}` : 'Checklist'}</button>
  }
  const incidentsBtn = (sj: Sejour, cl: string) => {
    const c = incidentCounts[sj.id]
    return <button type="button" className={cl} style={c?.open ? { color: 'var(--danger)' } : undefined} aria-expanded={expandedIncidentsSejourId === sj.id} onClick={() => setExpandedIncidentsSejourId(expandedIncidentsSejourId === sj.id ? null : sj.id)}>{c?.total ? `Incidents (${c.total})` : 'Incidents'}</button>
  }
  /** Ce qui s'ouvre sous un séjour : checklist et incidents */
  const sousSejour = (sj: Sejour) => {
    const c = checklistData[sj.id]
    return (
      <>
        {expandedSejourId === sj.id && c && (
          <div className="jf-ex jf-ck">{getChecklistPhases(sj.contrat_plateforme).map(p => (
            <div key={p.label}><div className="jc-lab">{p.label}</div>{p.items.map(it => {
              const on = !!c.items[it.key]
              return <button type="button" key={it.key} className={on ? 'on' : ''} aria-pressed={on} onClick={() => handleChecklistToggle(sj.id, c.contractId, it.key, !on)}>{on ? <CheckSquare size={18} weight="fill" /> : <Square size={18} />}{it.label}</button>
            })}</div>
          ))}</div>
        )}
        <IncidentsPanel sejourId={sj.id} voyageurId={voyageur.id} open={expandedIncidentsSejourId === sj.id}
          onCountChange={(open, total) => setIncidentCounts(prev => ({ ...prev, [sj.id]: { open, total } }))} />
      </>
    )
  }
  const alerteDeclaration = (sj: Sejour) => {
    const st = declarationStatutBySejour[sj.id]
    if (sj.annule_at || st === 'ignoree' || (st !== 'a_faire' && sj.date_depart < shiftDay(todayISO, -30))) return null
    return <ForeignGuestAlert logementPays={paysDe(sj)} voyageurNationalite={nationalite} dateArrivee={sj.date_arrivee} voyageurNom={nomComplet} declared={st === 'faite'} />
  }

  const blocMessage = (moment: MomentKey, titre: string, texteAide: string) => {
    const m = messagePret(moment)
    return <><div><h3>{titre}</h3><p>{texteAide}</p>{m?.envoi}</div>{m?.bulle}</>
  }

  const personnes = (
    <div>
      <div className="jc-lab jf-w">
        {groupe.etat === 'vide' ? 'Voyageurs attendus' : `${groupe.declares} déclaré${groupe.declares > 1 ? 's' : ''}, attendus :`}
        <input className="jf-num" type="number" min={1} max={20} aria-label="Voyageurs attendus" value={expectedCount} placeholder="1"
          onChange={e => { const raw = e.target.value; persistExpectedCount(raw === '' ? '' : Math.max(1, Math.min(20, Number(raw)))) }} />
        {expectedCountSaved && <span style={{ color: 'var(--accent-text)' }}>Enregistré</span>}
      </div>
      <div className="jf-gp">
        <div className={groupe.etat === 'vide' ? 'no' : ''}><i>{initials}</i>{prenom}<small>{groupe.etat === 'vide' ? 'à remplir' : 'reçu'}</small></div>
        {checkinCompanions.map((c, k) => {
          const age = ageDe(c.date_naissance, todayISO)
          return (
            <div key={c.id} className={groupe.etat === 'trop' && k + 1 >= groupe.attendus ? 'xt' : ''}><i>{`${c.prenom[0] ?? ''}${c.nom[0] ?? ''}`.toUpperCase()}</i>{c.prenom} {c.nom}
              <small>{[age !== null ? `${age} an${age > 1 ? 's' : ''}${age < 15 ? ', enfant' : ''}` : '', natName(c.nationalite) || ''].filter(Boolean).join(' · ')}</small>
              <small className={c.id_numero ? '' : 'w'}>{c.id_numero ? 'pièce OK' : 'pièce manquante'}</small><small>{c.signed_at ? 'signé' : 'pas signé'}</small></div>
          )
        })}
        {Array.from({ length: Math.max(0, Math.min(20, typeof expectedCount === 'number' ? expectedCount : 1) - 1 - checkinCompanions.length) }, (_, k) => <div key={k} className="no"><i><Plus size={15} /></i>À remplir</div>)}
      </div>
    </div>
  )
  const envoyerLien = (texte: (url: string) => string) => (
    <Envoyer prenom={prenom} tel={tel} email={email} plateforme={plateforme} sujet="Votre arrivée" texte={async () => { const u = await lienArrivee(); return u ? texte(u) : null }} />
  )
  const panneau = (sj: Sejour) => {
    if (etape === 'resa') return (
      <div><h3>{frDate(sj.date_arrivee, { day: 'numeric', month: 'long' })} au {jourLong(sj.date_depart)}</h3>
        <p>{[sj.logement, sj.montant != null ? euros(sj.montant) : 'montant non renseigné', PLATFORM_LABELS[sj.contrat_plateforme as PlatformKey]?.label].filter(Boolean).join(' · ')}</p>
        <div className="jf-w">
          <button type="button" className="jc-cta l" onClick={() => openEditSejour(sj)}><Pencil size={14} />Modifier</button>
          <Link className="jc-cta l" href="/dashboard/calendrier"><CalendarBlank size={14} />Calendrier</Link>
          {logementId && <Link className="jc-cta l" href={`/dashboard/logements/${logementId}`}><House size={14} />Logement</Link>}
        </div>
        <div className="jf-w" style={{ gap: '0 18px', marginTop: 8 }}>
          <button type="button" className="jc-lnk" onClick={() => handleCancelSejour(sj.id)}>Annuler le séjour</button>
          <button type="button" className="jc-lnk del" onClick={() => handleDeleteSejour(sj.id)}>Supprimer le séjour</button>
        </div></div>
    )
    if (etape === 'lien') {
      const g = lienAncien ? { ...groupe, etat: 'vide' as const } : groupe
      return (
        <>
          <div>
            {g.etat === 'trop' ? <>
              <div className="jf-al"><b>{g.declares - g.attendus} voyageur{g.declares - g.attendus > 1 ? 's' : ''} en trop.</b> {g.declares} personnes déclarées pour {g.attendus} attendue{g.attendus > 1 ? 's' : ''}.</div>
              <h3>Que veux-tu faire ?</h3><p>Demande à {prenom} de confirmer, ou garde le nouveau nombre.</p>
              <Envoyer prenom={prenom} tel={tel} email={email} plateforme={plateforme} sujet="Votre arrivée" texte={messageEnTrop(prenom, g)} />
              <button type="button" className="jc-lnk" onClick={() => persistExpectedCount(g.declares)}><Check size={14} weight="bold" />C&apos;est prévu, garder {g.declares} voyageurs</button>
            </> : g.etat === 'manque' ? <>
              <h3>Il manque {g.attendus - g.declares} personne{g.attendus - g.declares > 1 ? 's' : ''}</h3><p>{prenom} a rempli sa partie le {frDate(voyageur.checkin_completed_at!.slice(0, 10))}. Relance avec le même lien.</p>
              {envoyerLien(u => messageManque(prenom, g, u))}
            </> : g.etat === 'ok' ? <>
              <h3>{g.declares > 1 ? 'Tout le monde est déclaré' : `${prenom} a tout rempli`}</h3>
              <p>Rempli le {jourLong(voyageur.checkin_completed_at!.slice(0, 10))}.{checkinCompanions.length === 0 && ` ${prenom} a déclaré voyager seul : en cas de groupe, renvoie le lien.`}</p>
              {envoyerLien(u => messageLien(prenom, u, expectedCount || null))}
            </> : <>
              <h3>{fichePolice ? 'La fiche de police, remplie par ton voyageur' : `${prenom} remplit tout, tu n'as rien à taper`}</h3>
              <p>{lienAncien ? 'Ce lien a été rempli pour un séjour précédent : renvoie-le pour mettre à jour le groupe.' : voyageur.checkin_sent_at ? `Lien créé le ${frDate(voyageur.checkin_sent_at.slice(0, 10))}, pas encore rempli. Tu peux le renvoyer.` : 'Identité et personnes qui viennent. Sa fiche se met à jour toute seule.'}{paysDe(sj) === 'PT' && ' Pour un logement portugais configuré, le boletim part ensuite au SIBA.'}</p>
              {envoyerLien(u => messageLien(prenom, u, expectedCount || null))}
              {fichePolice && airbnb && <p style={{ fontSize: 13, margin: '10px 0 0' }}>Pense à annoncer cette fiche dans ton annonce Airbnb : Airbnb demande que le voyageur le sache avant de réserver.</p>}
            </>}
            {checkinUrl && <input className="jf-url" readOnly value={checkinUrl} aria-label="Lien d'arrivée" onFocus={e => e.currentTarget.select()} />}
          </div>
          <div>{personnes}
            {/* eslint-disable-next-line @next/next/no-img-element -- data URL, next/image inutile */}
            {voyageur.checkin_completed_at && voyageur.checkin_signature && <div style={{ marginTop: 12 }}><div className="jc-lab">Signature du voyageur</div><img src={voyageur.checkin_signature} alt="Signature électronique du voyageur" style={{ width: 160, height: 'auto', background: '#fff', borderRadius: 10 }} /></div>}
          </div>
        </>
      )
    }
    if (etape === 'contrat') return (
      <div><h3>{sj.contrat_plateforme ? 'Rien à faire ici' : sj.contrat_statut === 'signe' ? 'Contrat signé' : sj.contrat_statut === 'en_attente' ? 'En attente de sa signature' : sj.contrat_statut === 'non_requis' ? 'Pas de contrat pour ce séjour' : `Le contrat de ${prenom}`}</h3>
        <p>{sj.contrat_plateforme ? `Contrat et paiement gérés par ${PLATFORM_LABELS[sj.contrat_plateforme as PlatformKey]?.label ?? 'la plateforme'}.`
          : sj.contrat_statut === 'signe' ? `${sj.contrat_date_signature ? `Signé le ${jourLong(sj.contrat_date_signature.slice(0, 10))}. ` : ''}Le loyer, la caution et la facture se gèrent ici.`
            : 'Contrat, puis loyer, caution et facture. Si une plateforme s\'en occupe, indique-la en modifiant le séjour.'}</p>
        <div className="jf-w">{contratActions(sj, 'jc-cta l')}</div></div>
    )
    if (etape === 'msg') return blocMessage('veille-arrivee', "Le message d'arrivée est prêt", "Rempli avec la fiche du logement. À envoyer la veille de l'arrivée.")
    if (etape === 'arr') return (
      <>
        <div><h3>{sj.date_arrivee <= todayISO ? 'Arrivée le' : ''} {frDate(sj.date_arrivee, { weekday: 'long', day: 'numeric', month: 'long' })}{heure('heure_arrivee') && `, dès ${heure('heure_arrivee')}`}</h3>
          <p>{sj.date_arrivee > todayISO ? `La veille, tu reçois un rappel${voyageur.notes ? ' avec ta note' : ''}.` : 'Coche ce qui est fait dans la checklist du séjour.'}</p>
          <div className="jf-w">{checklistBtn(sj, 'jc-cta l')}<Link prefetch={false} className="jc-cta l" href="/dashboard/calendrier?menage=1"><Broom size={15} />Voir le ménage</Link></div></div>
        {voyageur.notes && <div className="jf-nt"><PushPin size={16} />{voyageur.notes}</div>}
      </>
    )
    if (etape === 'dep') return phase === 'place' || phase === 'avant'
      ? blocMessage('veille-depart', phase === 'place' ? `${prenom} part ${sj.date_depart === todayISO ? "aujourd'hui" : `le ${frDate(sj.date_depart, { day: 'numeric', month: 'long' })}`}${heure('heure_depart') ? `, avant ${heure('heure_depart')}` : ''}` : 'Les consignes de départ', 'Les consignes sont prêtes, à envoyer la veille du départ.')
      : <div><h3>Départ le {jourLong(sj.date_depart)}</h3><p>Un souci dans le logement ? Note-le ici, avec les photos et le montant.</p><div className="jf-w">{incidentsBtn(sj, 'jc-cta l')}{checklistBtn(sj, 'jc-cta l')}</div></div>
    if (!passe) return <div><h3>Une question, 20 secondes</h3><p style={{ margin: 0 }}>Après le départ, tu dis si tu accueillerais {prenom} à nouveau. {airbnb ? 'Ton avis Airbnb se prépare avec ta réponse.' : 'Le message de remerciement est prêt juste après.'}</p></div>
    const merci = airbnb ? null : messagePret('avis')
    return <BilanPanel prenom={prenom} bilan={bilan} airbnb={airbnb} depart={sj.date_depart} today={todayISO}
      onChange={b => void patchSuivi({ bilans: { [sj.id]: b } })} onIncident={() => setExpandedIncidentsSejourId(sj.id)} onBloquer={() => setShowBlockDialog(true)}
      merci={merci ? <><div className="jc-lab">Ton remerciement, avec la demande d&apos;avis</div><div style={{ marginBottom: 12 }}>{merci.bulle}</div>{merci.envoi}</> : null} />
  }

  const revenir = courant && phase && !bloque && !isFlagged ? (
    <Revenir prenom={prenom} sejour={courant} phase={phase} logement={courant.logement} canal={canal} bilan={dernierBilan} suivi={suivi} today={todayISO} tel={tel} email={email}
      peutInviter={direct} plateforme={plateforme} onSuivi={p => void patchSuivi(p)} onOrigine={() => { sourceRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' }); sourceRef.current?.focus({ preventScroll: true }) }} />
  ) : null
  const rang = ordre.indexOf(voyageur.id)
  const lienSecurite = `/dashboard/securite?q=${encodeURIComponent(email || tel || nomComplet)}`
  const cpt = courant ? compteur(courant, todayISO) : null

  return (
    <div className="jc-vars jr jf">
      <InlineStyle css={CANAL_CSS + RESA_CSS + VOY_CSS + FICHE_CSS + MESSAGES_CSS} />
      {confirmDialog}

      <div className="jf-bk">
        <Link href="/dashboard/voyageurs"><ArrowLeft size={15} />Mes voyageurs</Link>
        {rang >= 0 && ordre.length > 1 && (
          <span className="n">{rang + 1} sur {ordre.length}
            {[{ id: ordre[rang - 1], l: 'Voyageur précédent', I: CaretLeft }, { id: ordre[rang + 1], l: 'Voyageur suivant', I: CaretRight }].map(({ id, l, I }) => id
              ? <Link key={l} className="jc-rb" href={`/dashboard/voyageurs/${id}`} aria-label={l} title={l}><I size={16} weight="bold" /></Link>
              : <span key={l} className="jc-rb" style={{ opacity: .3, cursor: 'default' }} aria-hidden><I size={16} weight="bold" /></span>)}
          </span>
        )}
      </div>

      {isFlagged && <div className="jv-al" role="note"><b>Ce voyageur est signalé par d&apos;autres hôtes.</b> Lis les faits avant d&apos;accepter une réservation : <Link prefetch={false} href={lienSecurite} style={{ color: 'var(--danger)', fontWeight: 600 }}>voir dans Sécurité voyageur</Link>.</div>}
      {erreur && <p className="jc-err" role="alert" style={{ padding: '0 4px' }}>{erreur}</p>}

      <section className="jr-c jr-hero jf-h">
        <div className="in">
          <span className="jf-big" aria-hidden>{initials}</span>
          <div style={{ minWidth: 0 }}>
            <h1>{nomComplet}</h1>
            <div className="jf-tags">
              {(isFlagged || numeroSejour > 1) && <span className={`jf-t ${isFlagged ? 'r' : 'y'}`}>{isFlagged ? 'Signalé' : `${numeroSejour}e séjour`}</span>}
              {!isFlagged && statut !== 'Récurrent' && (statut !== 'Nouveau' || !courant) && <span className="jf-t y">{statut}</span>}
              {bloque && <span className="jf-t r"><Prohibit size={13} weight="bold" />Bloqué</span>}
              {nationalite ? <span className="jf-t">{natName(nationalite) || nationalite}</span> : <button type="button" className="jf-t" style={{ border: 'none', cursor: 'pointer' }} onClick={() => setEditing(true)}>Nationalité à renseigner</button>}
              {source && SOURCE_LABELS[source] && <span className="jf-t">{SOURCE_LABELS[source].label}</span>}
              {dernierBilan && <span className={`jf-t${dernierBilan.avis === 'oui' ? ' y' : ''}`}>{dernierBilan.avis === 'oui' ? 'À revoir avec plaisir' : dernierBilan.avis === 'bof' ? 'À revoir, pourquoi pas' : 'Plutôt non'}</span>}
            </div>
            {(tel || email) && <div className="jf-co1">{tel && <span>{tel}</span>}{email && <span>{email}</span>}</div>}
          </div>
          {cpt && <div className="jf-cd"><b className={cpt.n.length > 3 ? 't' : ''}>{cpt.n}</b>{cpt.label}</div>}
        </div>
        {courant && (activeSejours.length > 1 ? (
          <div className="jr-hs">
            <div><b>{stats.nbSejours}</b>séjours</div><div><b>{stats.totalNuits}</b>nuits</div>
            <div><b>{euros(stats.totalCA)}</b>au total</div><div><b>{euros(Math.round(stats.totalCA / stats.nbSejours))}</b>par séjour</div>
          </div>
        ) : (
          <div className="jf-sen">
            {courant.logement && <span><House size={17} />{logementId ? <Link href={`/dashboard/logements/${logementId}`}>{courant.logement}</Link> : courant.logement}</span>}
            <span><CalendarBlank size={17} />{frDate(courant.date_arrivee)} au {frDate(courant.date_depart)}</span>
            {expectedCount ? <span><UsersThree size={17} />{expectedCount} voyageur{expectedCount > 1 ? 's' : ''}</span> : null}
            {courant.montant != null && <b>{euros(courant.montant)}</b>}
          </div>
        ))}
        <div className="jf-ct" ref={menuRef}>
          {tel && <a className="jc-cta y" href={`tel:${tel.replace(/\s/g, '')}`} title={tel}><Phone size={16} weight="bold" />Appeler</a>}
          {tel && <a className="jc-cta gl" href={waUrl(tel)} target="_blank" rel="noopener noreferrer" aria-label="WhatsApp"><WhatsappLogo size={17} /><span>WhatsApp</span></a>}
          {tel && <a className="jc-cta gl" href={`sms:${tel.replace(/\s/g, '')}`} aria-label="SMS"><ChatTeardropText size={17} /><span>SMS</span></a>}
          {email && <a className={`jc-cta ${tel ? 'gl' : 'y'}`} href={`mailto:${email}`} title={email} aria-label="E-mail"><Envelope size={17} /><span>E-mail</span></a>}
          {email && <a className="jc-cta gl gm" href={`https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(email)}&su=${encodeURIComponent(`Bonjour ${prenom}`)}`} target="_blank" rel="noopener noreferrer" aria-label="Gmail" title="Ouvre Gmail dans un nouvel onglet"><GoogleLogo size={17} /><span>Gmail</span></a>}
          {!tel && !email && <button type="button" className="jc-cta y" onClick={() => setEditing(true)}><Plus size={15} weight="bold" />Ajouter un contact</button>}
          {!tel && !email && airbnb && <a className="jc-cta gl" href="https://www.airbnb.fr/hosting" target="_blank" rel="noopener noreferrer"><ChatCircleText size={17} />Airbnb</a>}
          <span className="sp" />
          <button type="button" className="jc-cta gl ac" aria-expanded={menu} aria-label="Actions" onClick={() => setMenu(m => !m)}><DotsThree size={19} weight="bold" /><span>Actions</span></button>
          {menu && (
            <div className="jc-pop" style={{ width: 260 }} onClick={() => setMenu(false)}>
              <button type="button" className="jc-mi" onClick={() => setEditing(true)}><Pencil size={16} />Modifier la fiche</button>
              {email && <a className="jc-mi" href={`https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(email)}&su=${encodeURIComponent(`Bonjour ${prenom}`)}`} target="_blank" rel="noopener noreferrer"><GoogleLogo size={16} />Écrire avec Gmail</a>}
              <button type="button" className="jc-mi" onClick={openAddSejour}><Plus size={16} />Ajouter un séjour</button>
              <button type="button" className="jc-mi" onClick={() => openReportModal('positive')}><Heart size={16} />Laisser un témoignage</button>
              <button type="button" className="jc-mi" onClick={() => openReportModal('report')}><Warning size={16} />Signaler aux autres hôtes</button>
              <button type="button" className="jc-mi" onClick={() => (bloque ? handleUnblock() : setShowBlockDialog(true))}><Prohibit size={16} />{bloque ? 'Débloquer' : 'Bloquer ce voyageur'}</button>
              <hr /><button type="button" className="jc-mi del" onClick={() => void supprimer()}><Trash size={16} />Supprimer ce voyageur</button>
            </div>
          )}
        </div>
      </section>

      {bloque && <div className="jv-al jf-w"><span style={{ flex: '1 1 220px' }}><b>Voyageur bloqué.</b>{bloqueMotif && ` Motif : ${bloqueMotif}`}</span><button type="button" className="jc-lnk" onClick={handleUnblock}>Débloquer</button></div>}

      {double && !doubleVu && (
        <section className="jr-c jf-ri"><span className="jc-ic"><UsersThree size={17} /></span>
          <span className="x"><strong style={{ fontWeight: 600, color: 'var(--text)' }}>{double.dernier ? `Un séjour existe déjà au nom de ${double.nom} (${frDate(double.dernier, { month: 'long', year: 'numeric' })}).` : `Une autre fiche s'appelle ${double.nom}.`}</strong> C&apos;est la même personne ?</span>
          <span className="jf-w"><button type="button" className="jc-cta g" disabled={isPending} onClick={() => void reunir(double.id, double.nom)}>Oui, réunir les fiches</button>
            <button type="button" className="jc-cta l" onClick={() => { setDoubleVu(true); void patchSuivi({ distincts: [double.id] }).then(ok => { if (!ok) setDoubleVu(false) }) }}>Non</button></span></section>
      )}

      {phase === 'longtemps' && revenir}

      {courant ? (
        <section className="jr-c">
          <div className="jf-hh"><h2>{phase === 'avant' ? 'Son prochain séjour' : phase === 'place' ? 'Son séjour en cours' : 'Son dernier séjour'}</h2>
            <div>{checklistBtn(courant, 'jc-lnk')}{incidentsBtn(courant, 'jc-lnk')}<button type="button" className="jc-lnk" aria-expanded={histo} onClick={() => setHisto(h => !h)}>Historique</button><button type="button" className="jc-lnk" onClick={openAddSejour}><Plus size={13} weight="bold" />Ajouter un séjour</button></div></div>
          {sousSejour(courant)}
          {histo && <div className="jf-ex">{historique}</div>}
          <div className="jf-pa" ref={parcoursRef} role="group" aria-label="Étapes du séjour">{etapes.map(e => (
            <button type="button" key={e.key} className={`${e.etat}${etape === e.key ? ' sel' : ''}`} aria-pressed={etape === e.key} onClick={() => { setEtapeChoisie(e.key); setBrouillon({}); setTape({}); setEdite(null) }}>
              <i>{e.etat === 'ok' ? <Check size={18} weight="bold" /> : <e.Icon size={19} />}</i>{e.label}<small>{e.sous}</small></button>
          ))}</div>
          <div key={etape} className={`jf-pz${['resa', 'contrat'].includes(etape) || (etape === 'arr' && !voyageur.notes) || (etape === 'dep' && passe) || (etape === 'avis' && !passe) ? ' solo' : ''}`}>{panneau(courant)}</div>
          {alerteDeclaration(courant) && <div className="jf-ex">{alerteDeclaration(courant)}</div>}
        </section>
      ) : (
        <section className="jr-c" style={{ textAlign: 'center', padding: '34px 20px' }}><CalendarBlank size={30} color="var(--accent-text)" />
          <h2 className="jf-t2" style={{ margin: '8px 0 6px' }}>Quand vient {prenom} ?</h2><p style={{ margin: '0 0 16px', color: 'var(--text-2)' }}>Ajoute son séjour : le message d&apos;arrivée et les rappels se préparent tout seuls.</p>
          <button type="button" className="jc-cta g" onClick={openAddSejour}><Plus size={15} weight="bold" />Ajouter un séjour</button></section>
      )}

      {phase !== 'longtemps' && revenir}

      <div className={`jf-co${autres.length ? '' : ' nw'}`}>
        {autres.length > 0 && (
          <div><section className="jr-c">
            <div className="jf-hh" style={{ marginBottom: 8 }}><h2>{courant ? 'Ses autres séjours' : 'Ses séjours'}</h2></div>
            {autres.map(sj => {
              const n = nights(sj.date_arrivee, sj.date_depart), b = suivi.bilans?.[sj.id]
              return (
                <div key={sj.id} className={`jf-sj${sj.annule_at ? ' off' : ''}`}>
                  <div className="l">
                    <span className="jc-dt"><b>{Number(sj.date_arrivee.slice(8, 10))}</b>{frDate(sj.date_arrivee, { month: 'short' })}</span>
                    <div style={{ minWidth: 0 }}><strong style={{ fontWeight: 600, overflowWrap: 'anywhere', textDecoration: sj.annule_at ? 'line-through' : undefined }}>{sj.logement || 'Logement non précisé'}</strong>
                      <small>{[`${n} nuit${n > 1 ? 's' : ''}`, `${sj.date_arrivee.slice(0, 4)}`, sj.annule_at ? `annulé le ${jourLong(sj.annule_at.slice(0, 10))}` : sj.date_arrivee > todayISO ? 'à venir' : '', b ? AVIS_LABEL[b.avis].toLowerCase() : '',
                        sj.annule_at ? '' : sj.contrat_plateforme ? `contrat ${PLATFORM_LABELS[sj.contrat_plateforme as PlatformKey]?.label ?? 'plateforme'}` : { signe: 'contrat signé', en_attente: 'contrat en attente', non_requis: 'contrat non requis', nouveau: '' }[sj.contrat_statut]].filter(Boolean).join(' · ')}</small></div>
                    <span className="m">{sj.montant != null ? euros(sj.montant) : ''}</span>
                    <span style={{ position: 'relative' }} data-sejour-menu>
                      <button type="button" className="jc-rb" onClick={() => setMenuSejourId(menuSejourId === sj.id ? null : sj.id)} aria-label="Autres actions du séjour" aria-expanded={menuSejourId === sj.id}><DotsThree size={18} weight="bold" /></button>
                      {menuSejourId === sj.id && <div className="jc-pop" style={{ width: 250 }} onClick={() => setMenuSejourId(null)}>
                        {!sj.annule_at && <button type="button" className="jc-mi" onClick={() => openEditSejour(sj)}><Pencil size={15} />Modifier le séjour</button>}
                        {!sj.annule_at && <button type="button" className="jc-mi" onClick={() => handleCancelSejour(sj.id)}><Prohibit size={15} />Annuler (garde l&apos;historique)</button>}
                        <button type="button" className="jc-mi del" onClick={() => handleDeleteSejour(sj.id)}><Trash size={15} />Supprimer définitivement</button>
                      </div>}
                    </span>
                  </div>
                  <div className="a">{sj.annule_at ? <button type="button" className="jc-lnk" onClick={() => handleRestoreSejour(sj.id)}><ArrowCounterClockwise size={14} />Rétablir</button>
                    : <>{contratActions(sj, 'jc-lnk')}{checklistBtn(sj, 'jc-lnk')}{incidentsBtn(sj, 'jc-lnk')}</>}</div>
                  {!sj.annule_at && sousSejour(sj)}
                  {alerteDeclaration(sj)}
                </div>
              )
            })}
          </section></div>
        )}
        <div>
          <section className="jr-c jf-pi">
            <div className="jc-lab"><span><PushPin size={15} />Ta note</span>{!editingNotes && <button type="button" className="jc-lnk" onClick={() => setEditingNotes(true)}>{notes ? 'Modifier' : 'Écrire'}</button>}</div>
            {editingNotes ? <>
              <textarea className="jf-ta" style={{ margin: '10px 0', minHeight: 110 }} rows={4} autoFocus aria-label="Ta note" value={notes} onChange={e => setNotes(e.target.value)} placeholder="Arrive tard, a un chien, préfère le lit double…" />
              <div className="jf-w"><button type="button" className="jc-cta g" disabled={isPending} onClick={saveNotes}>Enregistrer</button><button type="button" className="jc-lnk" onClick={() => { setNotes(voyageur.notes ?? ''); setEditingNotes(false) }}>Annuler</button></div>
            </> : <><p>{notes || `Ce que tu veux te rappeler de ${prenom}.`}</p><div className="sm">Rappelée la veille de son arrivée. Visible par toi seul.</div></>}
            <div className="et">{tags.map(t => <span key={t}>{t}<button type="button" aria-label={`Retirer l'étiquette ${t}`} onClick={() => handleRemoveTag(t)}><X size={11} weight="bold" /></button></span>)}
              {ajoutTag ? <input autoFocus aria-label="Nouvelle étiquette" placeholder="Famille, Vélo…" value={tagInput} onChange={e => setTagInput(e.target.value)} onBlur={() => { handleAddTag(tagInput); setTagInput(''); setAjoutTag(false) }}
                onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); handleAddTag(tagInput) } if (e.key === 'Escape') { setTagInput(''); setAjoutTag(false) } }} />
                : <button type="button" className="jc-lnk" style={{ fontSize: 12.5 }} onClick={() => setAjoutTag(true)}>+ étiquette</button>}</div>
          </section>

          <section className="jr-c">
            <div className="jc-lab jf-w" style={{ justifyContent: 'space-between' }}>Ses infos<button type="button" className="jc-lnk" onClick={() => setEditing(true)}>Modifier</button></div>
            <div className={`jf-vi${tel ? '' : ' no'}`}><Phone size={18} /><span className="jc-x">{tel ?? 'Pas de téléphone'}</span></div>
            <div className={`jf-vi${email ? '' : ' no'}`}><Envelope size={18} /><span className="jc-x">{email ?? "Pas d'e-mail"}{!email && !tel && contactVu && <small>{contactVu === 'fait' ? "tu as indiqué que c'est fait" : 'tu as indiqué que tu ne peux pas vérifier'}</small>}</span>
              {!email && !tel && contactVu && <button type="button" className="jc-lnk" onClick={() => void remettreContact()}>Remettre à régler</button>}</div>
            <label className="jf-vi"><MapPin size={18} /><span className="jc-x">Origine</span>
              <select ref={sourceRef} value={source ?? ''} onChange={e => handleSourceChange(e.target.value || null)}><option value="">À préciser</option>{Object.entries(SOURCE_LABELS).map(([k, d]) => <option key={k} value={k}>{d.label}</option>)}</select></label>
            <div className={`jf-vi${idVerifie ? '' : ' no'}`}>{idVerifie ? <CheckCircle size={18} weight="fill" /> : <Circle size={18} />}<span className="jc-x">{idVerifie ? "Pièce d'identité vérifiée" : "Pièce d'identité à vérifier"}</span>
              <button type="button" className="jc-lnk" onClick={() => { setIdVerifie(!idVerifie); persistField({ id_verifie: !idVerifie }, () => setIdVerifie(idVerifie)) }}>{idVerifie ? 'Annuler' : "C'est fait"}</button></div>
            {idVerifie && <div style={{ padding: '0 0 10px 28px' }}>
              <div className="jf-w" style={{ gap: 5 }}>{(['cni', 'passeport', 'permis', 'autre'] as const).map(t => <button type="button" key={t} className={`jc-chip${idType === t ? ' on' : ''}`} aria-pressed={idType === t} onClick={() => { setIdType(t); persistField({ id_type: t }) }}>{{ cni: 'CNI', passeport: 'Passeport', permis: 'Permis', autre: 'Autre' }[t]}</button>)}</div>
              <input className="jf-url" value={idUrl} onChange={e => setIdUrl(e.target.value)} onBlur={saveIdVerification} placeholder="Lien vers la pièce (facultatif)" aria-label="Lien vers la pièce d'identité" /></div>}
            <div className="jf-vi"><Star size={18} /><span className="jc-x">Tes étoiles<small>pour toi seul</small></span><span className="jf-st">{[1, 2, 3, 4, 5].map(n => <button type="button" key={n} className={(notePrivee ?? 0) >= n ? 'on' : ''} aria-label={`${n} étoile${n > 1 ? 's' : ''}`} aria-pressed={notePrivee === n} onClick={() => handleNotePriveeChange(notePrivee === n ? null : n)}><Star size={18} weight={(notePrivee ?? 0) >= n ? 'fill' : 'regular'} /></button>)}</span></div>
            {!courant && <div className="jf-vi no"><Clock size={18} /><span className="jc-x">Historique</span><button type="button" className="jc-lnk" onClick={() => setHisto(h => !h)}>{histo ? 'Masquer' : 'Voir'}</button></div>}
            {!courant && histo && historique}
          </section>
        </div>
      </div>

      <div className="jf-end"><button type="button" className="jc-lnk del" onClick={() => void supprimer()}><Trash size={14} />Supprimer ce voyageur</button></div>

      {editing && <VoyageurForm target={{ ...voyageur, tags: voyageur.tags ?? null, source, bloque, nationalite, checkin_expected_count: voyageur.checkin_expected_count ?? null, updated_at: '', sejours: [], motifs: [] }} onClose={() => setEditing(false)} />}

      {showBlockDialog && (
        <div style={s.overlay} onClick={() => setShowBlockDialog(false)}>
          <div style={s.modalBox} role="dialog" aria-modal="true" aria-label={`Bloquer ${nomComplet}`} onClick={e => e.stopPropagation()}>
            <div style={s.modalHeader}><h3 style={{ ...s.modalTitle, margin: 0 }}>Bloquer {nomComplet} ?</h3><button type="button" className="jc-rb" onClick={() => setShowBlockDialog(false)} aria-label="Fermer"><X size={16} weight="bold" /></button></div>
            <div style={s.form}><p style={{ margin: 0, color: 'var(--text-2)' }}>Son historique reste, et la fiche est marquée « Bloqué » dans ton carnet. Tu peux débloquer à tout moment.</p>
              <label className="jc-f">Motif (facultatif)<textarea className="jf-ta" style={{ minHeight: 80 }} rows={2} value={bloqueMotif} onChange={e => setBloqueMotif(e.target.value)} placeholder="Dégradation, fraude, bruit…" /></label>
              <div style={s.formActions}><button type="button" className="jc-cta l" onClick={() => { setShowBlockDialog(false); setBloqueMotif('') }}>Annuler</button><button type="button" className="jc-cta" style={{ background: 'var(--danger)', color: '#fff' }} onClick={handleBlockConfirm}>Bloquer</button></div></div>
          </div>
        </div>
      )}

      {/* Report / Testimony modal */}
      {reportModal && (
        <div style={s.overlay} onClick={() => setReportModal(null)}>
          <div style={s.modalBox} onClick={e => e.stopPropagation()}>
            <div style={s.modalHeader}>
              {reportModal === 'report' ? (
                <>
                  <h3 style={{ ...s.modalTitle, color: 'var(--danger)', display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <ShieldWarning size={20} weight="fill" color="var(--danger)" />
                    Signaler un incident
                  </h3>
                </>
              ) : (
                <h3 style={{ ...s.modalTitle, color: 'var(--accent-text)', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <Star size={20} weight="fill" color="var(--accent-text)" />
                  Témoignage positif
                </h3>
              )}
              <button onClick={() => setReportModal(null)} style={s.modalClose}><X size={18} /></button>
            </div>
            {reportSuccess ? (
              <div style={{ padding: '32px 24px', textAlign: 'center' }}>
                <div style={{ marginBottom: '12px' }}>{reportModal === 'positive' ? <Star size={40} weight="fill" color="var(--ton-ambre)" /> : <CheckCircle size={40} weight="fill" color="var(--accent-text)" />}</div>
                <p style={{ fontSize: '15px', color: 'var(--text-2)', margin: 0 }}>
                  {reportModal === 'positive'
                    ? 'Témoignage envoyé. Merci pour ton retour !'
                    : 'Signalement envoyé. Jason le relit avant qu\'il apparaisse dans les recherches des hôtes.'}
                </p>
                <button onClick={() => setReportModal(null)} className="btn-primary" style={{ marginTop: '20px' }}>
                  Fermer
                </button>
              </div>
            ) : (
              <form onSubmit={handleReportSubmit} style={s.form}>
                <div style={s.field}>
                  <label style={s.label}>Voyageur concerné</label>
                  <div style={{ ...s.inputWrap, opacity: 0.7, pointerEvents: 'none' as const }}>
                    <span style={{ fontSize: '14px', color: 'var(--text-2)' }}>
                      {voyageur.prenom} {voyageur.nom}
                      {voyageur.email && ` · ${voyageur.email}`}
                      {voyageur.telephone && ` · ${voyageur.telephone}`}
                    </span>
                  </div>
                </div>
                <div style={s.field}>
                  <label style={s.label}>Type</label>
                  <select
                    value={reportModal === 'positive' ? positiveForm.incident_type : reportForm.incident_type}
                    onChange={e => reportModal === 'positive'
                      ? setPositiveForm(f => ({ ...f, incident_type: e.target.value }))
                      : setReportForm(f => ({ ...f, incident_type: e.target.value }))
                    }
                    style={{ ...s.inputWrap, cursor: 'pointer' }}
                  >
                    {(reportModal === 'positive' ? POSITIVE_TYPES : INCIDENT_TYPES).map(t => (
                      <option key={t} value={t}>{t}</option>
                    ))}
                  </select>
                </div>
                <div style={s.field}>
                  <label style={s.label}>Description <span style={{ color: 'var(--text-muted)' }}>(min. 20 caractères)</span></label>
                  <textarea
                    value={reportModal === 'positive' ? positiveForm.description : reportForm.description}
                    onChange={e => reportModal === 'positive'
                      ? setPositiveForm(f => ({ ...f, description: e.target.value }))
                      : setReportForm(f => ({ ...f, description: e.target.value }))
                    }
                    rows={4}
                    style={s.notesTextarea}
                    placeholder={reportModal === 'positive'
                      ? 'Décris ce qui s\'est bien passé avec ce voyageur…'
                      : "Décris les faits, précisément et sans supposition…"
                    }
                  />
                </div>
                {reportError && <p style={s.error}>{reportError}</p>}
                <div style={s.formActions}>
                  <button type="button" onClick={() => setReportModal(null)} className="btn-ghost">Annuler</button>
                  <button
                    type="submit"
                    disabled={isReporting}
                    style={{
                      display: 'inline-flex', alignItems: 'center', gap: '6px',
                      padding: '9px 18px', borderRadius: '10px', border: 'none',
                      cursor: isReporting ? 'not-allowed' : 'pointer',
                      fontSize: '13px', fontWeight: 500,
                      background: reportModal === 'positive' ? 'var(--accent-border)' : 'color-mix(in srgb, var(--danger) 12%, transparent)',
                      color: reportModal === 'positive' ? 'var(--accent-text)' : 'var(--danger)',
                    }}
                  >
                    {reportModal === 'positive' ? <Star size={14} /> : <ShieldWarning size={14} />}
                    {isReporting ? 'Envoi…' : reportModal === 'positive' ? 'Envoyer le témoignage' : 'Envoyer le signalement'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* Contract modal */}
      {contractSejour && (
        <ContractModal
          sejour={contractSejour}
          voyageur={voyageur}
          bailleur={bailleur}
          logements={logements}
          onClose={() => { setContractSejour(null); router.refresh() }}
          onSuccess={() => router.refresh()}
        />
      )}

      {/* Deposit modal */}
      {depositContract && (
        <DepositModal
          contract={depositContract}
          hostIban={bailleur.iban}
          hostBic={bailleur.bic}
          onClose={() => setDepositContract(null)}
        />
      )}

      {/* Facture d'un séjour */}
      {invoiceSejour && (
        <InvoiceModal
          guest={`${voyageur.prenom} ${voyageur.nom}`}
          logement={invoiceSejour.logement}
          dateArrivee={invoiceSejour.date_arrivee}
          dateDepart={invoiceSejour.date_depart}
          montant={invoiceSejour.montant}
          pays={(invoiceSejour.logement ? logements.find(l => l.nom === invoiceSejour.logement)?.pays : null) ?? 'FR'}
          loading={invoiceLoading === invoiceSejour.id}
          onOpen={() => handleInvoiceClick(invoiceSejour)}
          onClose={() => setInvoiceSejour(null)}
        />
      )}

      {/* Séjour modal */}
      {sejourModal && (
        <div style={s.overlay} onClick={() => setSejourModal(null)}>
          <div style={s.modalBox} onClick={e => e.stopPropagation()}>
            <div style={s.modalHeader}>
              <h3 style={s.modalTitle}>{sejourModal === 'edit' ? 'Modifier le séjour' : 'Nouveau séjour'}</h3>
              <button onClick={() => setSejourModal(null)} style={s.modalClose}><X size={18} /></button>
            </div>
            <form onSubmit={handleSejourSubmit} style={s.form}>
              <div style={s.field}>
                <label style={s.label}>Logement</label>
                {logements.length > 0 && !manualLogement ? (
                  /* Sélecteur carte style */
                  <div style={{ display: 'flex', flexDirection: 'column' as const, gap: '6px' }}>
                    {logements.map(l => {
                      const isSel = sejourForm.logement === l.nom
                      return (
                        <button
                          key={l.id}
                          type="button"
                          onClick={() => setSejourForm(f => ({ ...f, logement: isSel ? '' : l.nom }))}
                          style={{
                            display: 'flex', alignItems: 'center', gap: '10px',
                            padding: '9px 12px', borderRadius: '10px', cursor: 'pointer',
                            textAlign: 'left' as const, fontFamily: 'inherit',
                            background: isSel ? 'color-mix(in srgb, var(--accent-text) 10%, transparent)' : 'var(--surface)',
                            border: `1px solid ${isSel ? 'color-mix(in srgb, var(--accent-text) 35%, transparent)' : 'var(--border)'}`,
                            transition: 'all 0.15s',
                          }}
                        >
                          <div style={{
                            width: '28px', height: '28px', flexShrink: 0, borderRadius: '7px',
                            background: isSel ? 'var(--accent-border)' : 'var(--surface-2)',
                            border: '1px solid var(--border)',
                            display: 'flex', alignItems: 'center', justifyContent: 'center',
                          }}>
                            {isSel
                              ? <Check size={13} color="var(--accent-text)" weight="bold" />
                              : <House size={13} color="var(--text-muted)" />
                            }
                          </div>
                          <span style={{ flex: 1, fontSize: '13px', fontWeight: isSel ? 600 : 400, color: isSel ? 'var(--accent-text)' : 'var(--text)' }}>
                            {l.nom}
                          </span>
                        </button>
                      )
                    })}
                    <button
                      type="button"
                      onClick={() => { setManualLogement(true); setSejourForm(f => ({ ...f, logement: '' })) }}
                      style={{ fontSize: '12px', color: 'var(--text-3)', background: 'none', border: 'none', cursor: 'pointer', textAlign: 'left' as const, padding: '4px 0 0' }}
                    >
                      + Saisir manuellement
                    </button>
                  </div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column' as const, gap: '6px' }}>
                    <div style={s.inputWrap} className="form-input-wrap">
                      <House size={15} color="var(--text-muted)" style={{ flexShrink: 0 }} />
                      <input
                        className="no-ring"
                        style={s.input}
                        value={sejourForm.logement ?? ''}
                        onChange={e => setSejourForm(f => ({ ...f, logement: e.target.value }))}
                        placeholder="Studio Paris 11e"
                      />
                    </div>
                    {logements.length > 0 && (
                      <button
                        type="button"
                        onClick={() => { setManualLogement(false); setSejourForm(f => ({ ...f, logement: '' })) }}
                        style={{ fontSize: '12px', color: 'var(--text-3)', background: 'none', border: 'none', cursor: 'pointer', textAlign: 'left' as const, padding: '0' }}
                      >
                        ← Choisir parmi mes logements
                      </button>
                    )}
                  </div>
                )}
              </div>
              <div style={s.formRow}>
                <div style={s.field}>
                  <label style={s.label}>Arrivée *</label>
                  <CalendarInput value={sejourForm.date_arrivee} onChange={v => setSejourForm(f => ({ ...f, date_arrivee: v }))} />
                </div>
                <div style={s.field}>
                  <label style={s.label}>Départ *</label>
                  <CalendarInput value={sejourForm.date_depart} onChange={v => setSejourForm(f => ({ ...f, date_depart: v }))} />
                </div>
              </div>
              <div style={s.field}>
                <label style={s.label}>Montant total (€)</label>
                <div style={s.inputWrap} className="form-input-wrap">
                  <CurrencyEur size={15} color="var(--text-muted)" />
                  <input className="no-ring" style={s.input} type="number" min="0" step="0.01" value={sejourForm.montant ?? ''} onChange={e => setSejourForm(f => ({ ...f, montant: e.target.value ? Number(e.target.value) : null }))} placeholder="450" />
                </div>
                <span style={{ display: 'block', fontSize: '11px', color: 'var(--text-muted)', marginTop: '5px', lineHeight: 1.45 }}>
                  Montant brut : nuits et frais de ménage, avant la commission de la plateforme (elle se saisit à part). <RuleSource k="brut" style={{ fontSize: '11px' }} />
                </span>
              </div>
              <div style={s.field}>
                <label style={s.label}>Statut contrat</label>
                <div style={{ display: 'flex', gap: '6px' }}>
                  {(['nouveau', 'en_attente', 'signe'] as const).map(val => {
                    const labels = { nouveau: 'Nouveau', en_attente: 'En attente', signe: 'Signé' }
                    const active = sejourForm.contrat_statut === val
                    return (
                      <button
                        key={val}
                        type="button"
                        onClick={() => setSejourForm(f => ({
                          ...f,
                          contrat_statut: val,
                          // Découverte : on force toujours via plateforme quand signé
                          // Standard : on garde le choix existant (null si pas encore défini)
                          contrat_plateforme: val === 'signe'
                            ? (isDecouverte ? (f.contrat_plateforme ?? 'booking') : f.contrat_plateforme)
                            : null,
                        }))}
                        style={{
                          flex: 1, padding: '8px 4px', fontSize: '12.5px', fontWeight: 600,
                          borderRadius: '9px', border: `1px solid ${active ? 'var(--accent-border)' : 'var(--border)'}`,
                          background: active ? 'var(--accent-bg)' : 'var(--surface)',
                          color: active ? 'var(--accent-text)' : 'var(--text-2)',
                          cursor: 'pointer', fontFamily: 'inherit', transition: 'all 0.15s',
                        }}
                      >
                        {labels[val]}
                      </button>
                    )
                  })}
                </div>
              </div>
              {sejourForm.contrat_statut === 'signe' && (
                <>
                  {!isDecouverte && (
                    <div style={s.field}>
                      <label style={s.label}>Signé via</label>
                      <div style={{ display: 'flex', gap: '6px' }}>
                        {(['jason', 'plateforme'] as const).map(via => {
                          const active = via === 'plateforme' ? !!sejourForm.contrat_plateforme : !sejourForm.contrat_plateforme
                          return (
                            <button
                              key={via}
                              type="button"
                              onClick={() => setSejourForm(f => ({
                                ...f,
                                contrat_plateforme: via === 'plateforme' ? (f.contrat_plateforme ?? 'booking') : null,
                              }))}
                              style={{
                                flex: 1, padding: '8px 4px', fontSize: '12.5px', fontWeight: 600,
                                borderRadius: '9px', border: `1px solid ${active ? 'var(--accent-border)' : 'var(--border)'}`,
                                background: active ? 'var(--accent-bg)' : 'var(--surface)',
                                color: active ? 'var(--accent-text)' : 'var(--text-2)',
                                cursor: 'pointer', fontFamily: 'inherit', transition: 'all 0.15s',
                              }}
                            >
                              {via === 'jason' ? 'Contrat de l\'app' : 'Plateforme'}
                            </button>
                          )
                        })}
                      </div>
                    </div>
                  )}
                  {isDecouverte && (
                    <div style={{
                      padding: '10px 12px', borderRadius: '10px',
                      background: 'var(--accent-bg)', border: '1px solid var(--accent-border)',
                      fontSize: '12px', color: 'var(--accent-text)', lineHeight: 1.55,
                    }}>
                      <Lock size={12} style={{ verticalAlign: '-2px', marginRight: '5px' }} weight="fill" />
                      Sur l&apos;offre Découverte, les contrats Jason ne sont pas disponibles. Tu peux uniquement
                      indiquer la plateforme qui a géré le contrat (Booking, Airbnb, …). <Link href="/dashboard/abonnement" style={{ color: 'var(--accent-text)', textDecoration: 'underline' }}>Passer en Standard</Link>
                    </div>
                  )}
                  {((isDecouverte ? true : (sejourForm.contrat_plateforme !== undefined && sejourForm.contrat_plateforme !== null))) ? (
                    <div style={s.field}>
                      <label style={s.label}>Plateforme</label>
                      <div style={{ display: 'flex', flexWrap: 'wrap' as const, gap: '6px' }}>
                        {Object.entries(PLATFORM_LABELS).map(([key, def]) => {
                          const active = sejourForm.contrat_plateforme === key
                          // Quand on choisit une plateforme, auto-suggérer la commission
                          // (le user peut toujours l'écraser ensuite).
                          const onPick = () => setSejourForm(f => {
                            const suggested = f.montant ? suggestCommission(f.montant, key) : null
                            return {
                              ...f,
                              contrat_plateforme: key,
                              // Pré-remplit uniquement si le champ commission est vide
                              commission_montant: f.commission_montant ?? (suggested && suggested > 0 ? suggested : (def.isDirect ? 0 : null)),
                            }
                          })
                          return (
                            <button
                              key={key}
                              type="button"
                              onClick={onPick}
                              style={{
                                display: 'inline-flex', alignItems: 'center', gap: '5px',
                                padding: '5px 10px', fontSize: '12px',
                                // L'état SÉLECTIONNÉ est le seul "rempli" + ring + gras.
                                // Les canaux directs (Driing/En direct) gardent juste un
                                // liseré vert léger sur fond transparent quand NON
                                // sélectionnés, pour ne pas paraître pré-cochés.
                                fontWeight: active ? 700 : 500,
                                borderRadius: '100px', fontFamily: 'inherit', cursor: 'pointer',
                                border: active
                                  ? '1px solid var(--accent-text)'
                                  : (def.isDirect ? '1px solid color-mix(in srgb, var(--accent-text) 35%, transparent)' : '1px solid var(--border)'),
                                background: active
                                  ? 'var(--accent-bg)'
                                  : 'transparent',
                                color: active
                                  ? 'var(--accent-text)'
                                  : (def.isDirect ? 'var(--accent-text)' : 'var(--text-2)'),
                                boxShadow: active ? '0 0 0 2px var(--accent-bg)' : 'none',
                                transition: 'all 0.12s',
                              }}
                              title={def.isDirect ? 'Canal direct, 0 % de commission' : `Commission par défaut ${def.defaultCommissionPct} %`}
                            >
                              {active && <Check size={11} weight="bold" />}
                              <span>{def.icon}</span>{def.label}
                            </button>
                          )
                        })}
                      </div>
                      {/* Champ commission affiché uniquement pour les plateformes payantes */}
                      {sejourForm.contrat_plateforme && !PLATFORM_LABELS[sejourForm.contrat_plateforme as PlatformKey]?.isDirect && (
                        <div style={{ marginTop: '10px' }}>
                          <label style={{ ...s.label, fontSize: '11px' }}>
                            Commission plateforme (€)
                            {sejourForm.montant && sejourForm.commission_montant != null && sejourForm.commission_montant > 0 && (
                              <span style={{ color: 'var(--text-muted)', fontWeight: 400, marginLeft: '6px' }}>
                                soit {((sejourForm.commission_montant / sejourForm.montant) * 100).toFixed(1)} % du brut · net {(sejourForm.montant - sejourForm.commission_montant).toFixed(2)} €
                              </span>
                            )}
                          </label>
                          <div style={s.inputWrap} className="form-input-wrap">
                            <CurrencyEur size={15} color="var(--text-muted)" />
                            <input
                              className="no-ring"
                              style={s.input}
                              type="number" min="0" step="0.01"
                              value={sejourForm.commission_montant ?? ''}
                              onChange={e => setSejourForm(f => ({ ...f, commission_montant: e.target.value ? Number(e.target.value) : null }))}
                              placeholder={sejourForm.montant ? String(suggestCommission(sejourForm.montant, sejourForm.contrat_plateforme)) : '0'}
                            />
                          </div>
                          {/* Raccourci "net réel" : Airbnb/Booking varient selon la
                              résa. L'hôte connaît son net exact (Airbnb "Vous gagnez",
                              Booking "Montant du versement"). On le laisse le saisir et
                              on calcule la commission = montant − net. */}
                          {sejourForm.montant ? (
                            <div style={{ marginTop: '8px', display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' as const }}>
                              <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                                Ou saisis ton <strong style={{ color: 'var(--text-2)' }}>net réel</strong> (Airbnb « Vous gagnez ») :
                              </span>
                              <div style={{ ...s.inputWrap, flex: '0 0 130px' }} className="form-input-wrap">
                                <CurrencyEur size={13} color="var(--text-muted)" />
                                <input
                                  className="no-ring"
                                  style={{ ...s.input, fontSize: '13px', padding: '7px 10px 7px 30px' }}
                                  type="number" min="0" step="0.01"
                                  placeholder="ex : 890.92"
                                  onChange={e => {
                                    const net = e.target.value ? Number(e.target.value) : null
                                    setSejourForm(f => {
                                      if (net == null || !f.montant) return { ...f, commission_montant: f.commission_montant }
                                      const commission = Math.max(0, Math.round((f.montant - net) * 100) / 100)
                                      return { ...f, commission_montant: commission }
                                    })
                                  }}
                                />
                              </div>
                            </div>
                          ) : null}
                          <p style={{ fontSize: '10.5px', color: 'var(--text-3)', margin: '6px 0 0', lineHeight: 1.4 }}>
                            Airbnb varie (~15-18 % selon la résa). Le plus fiable : entre directement ton net affiché côté plateforme.
                          </p>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div style={s.formRow}>
                      <div style={s.field}>
                        <label style={s.label}>Date de signature</label>
                        <CalendarInput value={sejourForm.contrat_date_signature ?? ''} onChange={v => setSejourForm(f => ({ ...f, contrat_date_signature: v || null }))} />
                      </div>
                      <div style={s.field}>
                        <label style={s.label}>Lien contrat</label>
                        <div style={s.inputWrap} className="form-input-wrap">
                          <LinkIcon size={15} color="var(--text-muted)" />
                          <input className="no-ring" style={s.input} type="url" value={sejourForm.contrat_lien ?? ''} onChange={e => setSejourForm(f => ({ ...f, contrat_lien: e.target.value || null }))} placeholder="https://…" />
                        </div>
                      </div>
                    </div>
                  )}
                </>
              )}
              {sejourError && <p style={s.error}>{sejourError}</p>}
              <div style={s.formActions}>
                <button type="button" onClick={() => setSejourModal(null)} className="btn-ghost">Annuler</button>
                <button type="submit" className="btn-primary" disabled={isPending}>
                  {isPending ? 'Enregistrement…' : sejourModal === 'edit' ? 'Enregistrer' : 'Ajouter'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}

const s: Record<string, React.CSSProperties> = {
  notesTextarea: {
    width: '100%', boxSizing: 'border-box',
    background: 'var(--bg)', border: '1px solid var(--border)',
    borderRadius: '10px', padding: '10px 12px',
    fontSize: '14px', color: 'var(--text)',
    fontFamily: 'inherit', resize: 'vertical',
  },
  overlay: {
    position: 'fixed', inset: 0, zIndex: 300,
    background: 'rgba(0,0,0,0.55)', backdropFilter: 'blur(6px)',
    display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px',
  },
  modalBox: {
    background: 'var(--bg-2)', border: '1px solid var(--border-2)',
    borderRadius: '20px', width: '100%', maxWidth: '560px',
    boxShadow: '0 24px 80px rgba(0,0,0,0.35)',
    animation: 'fadeIn 0.18s ease', maxHeight: '90vh', overflowY: 'auto',
  },
  modalHeader: {
    display: 'flex', alignItems: 'center', justifyContent: 'space-between',
    padding: '20px 24px 16px', borderBottom: '1px solid var(--border)',
  },
  modalTitle: {
    fontFamily: 'var(--font-fraunces), serif', fontSize: '18px',
    fontWeight: 400, color: 'var(--text)',
  },
  modalClose: { background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-3)', padding: '4px' },
  form: { padding: '20px 24px 24px', display: 'flex', flexDirection: 'column', gap: '16px' },
  formRow: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 170px), 1fr))', gap: '14px' },
  field: { flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: '6px' },
  label: { fontSize: '12px', fontWeight: 500, color: 'var(--text-2)' },
  inputWrap: {
    display: 'flex', alignItems: 'center', gap: '10px',
    background: 'var(--surface)', border: '1px solid var(--border)',
    borderRadius: '10px', padding: '10px 12px',
    fontSize: '14px', color: 'var(--text)',
  },
  input: { flex: 1, background: 'none', border: 'none', outline: 'none', fontSize: '14px', color: 'var(--text)' },
  error: { fontSize: '13px', color: 'var(--danger)', margin: 0 },
  formActions: { display: 'flex', justifyContent: 'flex-end', gap: '10px', paddingTop: '4px' },
}
