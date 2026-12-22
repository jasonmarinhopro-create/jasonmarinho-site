'use client'

import { RuleSource } from '@/components/finances/FiscalGuide'
import Link from 'next/link'
import { useState, useTransition, useRef, useEffect } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import {
  ArrowLeft, Warning, Plus, X, Pencil, Check,
  Envelope, Phone, Note, CalendarBlank, House,
  CurrencyEur, Seal, Link as LinkIcon, ShieldWarning, Star, FileText, Lock,
  ListChecks, CheckSquare, Square, Bandaids, DownloadSimple,
  Prohibit, ArrowCounterClockwise, UsersThree,
  Tag, MapPin, ShieldCheck, ClockCounterClockwise, PaperPlaneTilt, SignIn, SignOut, UserPlus, PenNib, CheckCircle, Circle,
  DotsThreeVertical, Trash, CreditCard, Receipt,
} from '@phosphor-icons/react/dist/ssr'
import { updateVoyageur, addSejour, updateSejour, deleteSejour, cancelSejour, restoreSejour, generateCheckinLink, setCheckinExpectedCount, type VoyageurData, type SejourData } from '../actions'
import { updateContractChecklist } from '../../calendrier/actions'
import { reportGuest } from '../../securite/actions'
import { ALL_INCIDENT_TYPES, POSITIVE_TYPES as POSITIVE_TYPES_LIST } from '@/lib/securite/identifiers'
import IncidentsPanel from './IncidentsPanel'
import { useConfirm } from '@/components/ui/ConfirmDialog'
import ForeignGuestAlert from '@/components/voyageurs/ForeignGuestAlert'
import { PLATFORMS, suggestCommission, type PlatformKey } from '@/lib/platforms'
import { NATIONALITES } from '@/lib/nationalites'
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

function avatarColor(name: string) {
  const palette = ['#2D9A7B', '#B7791F', '#B83A7C', '#D4875A', '#6B8E6B', '#8B6D5E']
  let h = 0
  for (let i = 0; i < name.length; i++) h = name.charCodeAt(i) + ((h << 5) - h)
  return palette[Math.abs(h) % palette.length]
}

function formatDate(d: string) {
  return new Date(d).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' })
}

function nights(arrivee: string, depart: string) {
  const diff = new Date(depart).getTime() - new Date(arrivee).getTime()
  return Math.round(diff / 86400000)
}

const CONTRAT_LABELS: Record<string, { label: string; color: string; bg: string }> = {
  signe:       { label: 'Signé',       color: 'var(--accent-text)', bg: 'var(--accent-bg)' },
  en_attente:  { label: 'En attente',  color: 'var(--accent-text)', bg: 'var(--accent-bg-2)' },
  non_requis:  { label: 'Non requis',  color: 'var(--text-muted)', bg: 'var(--surface-2)' },
  nouveau:     { label: 'Nouveau',     color: 'var(--ton-brun)', bg: 'color-mix(in srgb, #6E5446 12%, transparent)' },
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

const COUNTRIES = NATIONALITES

const EMPTY_SEJOUR: Omit<SejourData, 'voyageur_id'> = {
  logement: '', date_arrivee: '', date_depart: '',
  montant: null, contrat_statut: 'nouveau',
  contrat_date_signature: null, contrat_lien: null,
  contrat_plateforme: null,
  commission_montant: null,
}

// Aesthetic calendar date picker (popup)
function CalendarInput({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const [open, setOpen] = useState(false)
  const [viewDate, setViewDate] = useState(() => {
    if (value) return new Date(value + 'T12:00:00')
    return new Date()
  })
  const [popupPos, setPopupPos] = useState<{ top: number; left: number; width: number } | null>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const popupRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (value) setViewDate(new Date(value + 'T12:00:00'))
  }, [value])

  useEffect(() => {
    if (!open) return
    function handleClick(e: MouseEvent) {
      if (
        triggerRef.current && !triggerRef.current.contains(e.target as Node) &&
        popupRef.current && !popupRef.current.contains(e.target as Node)
      ) {
        setOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClick)
    return () => document.removeEventListener('mousedown', handleClick)
  }, [open])

  function handleOpen() {
    if (!open && triggerRef.current) {
      const rect = triggerRef.current.getBoundingClientRect()
      setPopupPos({ top: rect.bottom + 6, left: rect.left, width: Math.max(rect.width, 280) })
    }
    setOpen(o => !o)
  }

  const selectedDate = value ? new Date(value + 'T12:00:00') : null
  const year = viewDate.getFullYear()
  const month = viewDate.getMonth()
  const daysInMonth = new Date(year, month + 1, 0).getDate()
  const firstDay = (() => { const d = new Date(year, month, 1).getDay(); return (d + 6) % 7 })()
  const monthName = viewDate.toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' })
  const today = new Date(); today.setHours(0, 0, 0, 0)
  const displayValue = selectedDate
    ? selectedDate.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })
    : 'Choisir une date'
  const DAYS = ['Lu', 'Ma', 'Me', 'Je', 'Ve', 'Sa', 'Di']

  function selectDay(day: number) {
    const d = new Date(year, month, day)
    onChange(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`)
    setOpen(false)
  }

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        onClick={handleOpen}
        style={{
          display: 'flex', alignItems: 'center', gap: '8px', width: '100%',
          background: 'var(--surface)',
          border: `1px solid ${open ? 'var(--text-3)' : 'var(--border)'}`,
          borderRadius: '10px', padding: '10px 12px',
          fontSize: '14px', color: selectedDate ? 'var(--text)' : 'var(--text-muted)',
          cursor: 'pointer', textAlign: 'left', fontFamily: 'inherit',
          transition: 'border-color 0.15s', boxSizing: 'border-box',
        }}
      >
        <CalendarBlank size={14} color="var(--text-muted)" style={{ flexShrink: 0 }} />
        <span style={{ flex: 1 }}>{displayValue}</span>
        <span style={{ color: 'var(--text-muted)', fontSize: '9px', marginLeft: '4px' }}>▼</span>
      </button>

      {open && popupPos && (
        <div
          ref={popupRef}
          style={{
            position: 'fixed', top: popupPos.top, left: popupPos.left,
            zIndex: 9999, minWidth: popupPos.width,
            background: 'var(--surface)', border: '1px solid var(--border)',
            borderRadius: '16px', padding: '14px 14px 10px',
            boxShadow: '0 20px 60px rgba(0,0,0,0.7)',
          }}
        >
          {/* Month navigation */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '10px' }}>
            <button type="button" onClick={() => setViewDate(d => new Date(d.getFullYear(), d.getMonth() - 1, 1))} style={calNavBtnStyle}>‹</button>
            <span style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text)', textTransform: 'capitalize' as const }}>
              {monthName}
            </span>
            <button type="button" onClick={() => setViewDate(d => new Date(d.getFullYear(), d.getMonth() + 1, 1))} style={calNavBtnStyle}>›</button>
          </div>

          {/* Weekday headers */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', marginBottom: '2px' }}>
            {DAYS.map(d => (
              <div key={d} style={{ textAlign: 'center', fontSize: '10px', fontWeight: 600, color: 'var(--text-3)', padding: '3px 0', letterSpacing: '0.5px' }}>{d}</div>
            ))}
          </div>

          {/* Days grid */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: '2px' }}>
            {Array.from({ length: firstDay }).map((_, i) => <div key={`e${i}`} style={{ height: '34px' }} />)}
            {Array.from({ length: daysInMonth }).map((_, i) => {
              const day = i + 1
              const d = new Date(year, month, day); d.setHours(0, 0, 0, 0)
              const isSel = selectedDate ? d.getTime() === selectedDate.getTime() : false
              const isToday2 = d.getTime() === today.getTime()
              return (
                <button key={day} type="button" onClick={() => selectDay(day)} style={{
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  height: '34px', borderRadius: '8px', border: 'none',
                  fontSize: '13px', fontWeight: isSel ? 700 : 400,
                  background: isSel ? 'var(--accent-bg-2)' : isToday2 ? 'color-mix(in srgb, var(--accent-text) 10%, transparent)' : 'transparent',
                  color: isSel ? 'var(--accent-text)' : isToday2 ? 'var(--accent-text)' : 'var(--text-2)',
                  cursor: 'pointer',
                  outline: isSel ? '1.5px solid var(--accent-border)' : 'none',
                  transition: 'background 0.1s',
                }}>{day}</button>
              )
            })}
          </div>
        </div>
      )}
    </>
  )
}

const calNavBtnStyle: React.CSSProperties = {
  background: 'var(--surface)', border: '1px solid var(--border)',
  borderRadius: '8px', color: 'var(--text-2)', fontSize: '18px',
  width: '32px', height: '32px',
  display: 'flex', alignItems: 'center', justifyContent: 'center',
  cursor: 'pointer', lineHeight: 1,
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
  today?: string
}

export default function VoyageurDetail({ voyageur, sejours, isFlagged, bailleur, logements = [], plan = 'decouverte', checkinCompanions = [], declarationStatutBySejour = {}, today }: Props) {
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

  // Profile inline edit
  const [editingProfile, setEditingProfile] = useState(false)
  const [profileForm, setProfileForm] = useState({
    prenom: voyageur.prenom,
    nom: voyageur.nom,
    email: voyageur.email ?? '',
    telephone: voyageur.telephone ?? '',
    nationalite: voyageur.nationalite ?? null as string | null,
  })
  const [profileNatOpen, setProfileNatOpen] = useState(false)
  const [profileNatSearch, setProfileNatSearch] = useState('')
  const [profileError, setProfileError] = useState('')

  // Notes inline edit
  const [editingNotes, setEditingNotes] = useState(false)
  const [notes, setNotes] = useState(voyageur.notes ?? '')

  // Phase 4, états locaux pour tags, source, vérification, blocage, note privée
  const [tags, setTags] = useState<string[]>(voyageur.tags ?? [])
  const [tagInput, setTagInput] = useState('')
  const [source, setSource] = useState<string | null>(voyageur.source ?? null)
  const [nationalite, setNationalite] = useState<string | null>(voyageur.nationalite ?? null)
  const [idVerifie, setIdVerifie] = useState<boolean>(voyageur.id_verifie ?? false)

  // ── Check-in en ligne (lien public à envoyer au voyageur)
  const [checkinUrl, setCheckinUrl] = useState<string | null>(
    voyageur.checkin_token
      ? `${typeof window !== 'undefined' ? window.location.origin : 'https://app.guidhote.fr'}/checkin/${voyageur.checkin_token}`
      : null
  )
  const [checkinCopied, setCheckinCopied] = useState(false)
  const [checkinLoading, setCheckinLoading] = useState(false)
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

  async function handleCheckinLink() {
    // Lien déjà connu → copie directe
    if (checkinUrl) {
      try {
        await navigator.clipboard.writeText(checkinUrl)
        setCheckinCopied(true)
        setTimeout(() => setCheckinCopied(false), 2000)
      } catch { /* clipboard bloqué : l'URL reste affichée, copiable à la main */ }
      return
    }
    setCheckinLoading(true)
    try {
      const res = await generateCheckinLink(voyageur.id)
      if (res.url) {
        setCheckinUrl(res.url)
        try {
          await navigator.clipboard.writeText(res.url)
          setCheckinCopied(true)
          setTimeout(() => setCheckinCopied(false), 2000)
        } catch { /* idem */ }
      }
    } finally {
      setCheckinLoading(false)
    }
  }
  const [idType, setIdType] = useState<string | null>(voyageur.id_type ?? null)
  const [idUrl, setIdUrl] = useState<string>(voyageur.id_url ?? '')
  const [bloque, setBloque] = useState<boolean>(voyageur.bloque ?? false)
  const [bloqueMotif, setBloqueMotif] = useState<string>(voyageur.bloque_motif ?? '')
  const [showBlockDialog, setShowBlockDialog] = useState(false)
  const [notePrivee, setNotePrivee] = useState<number | null>(voyageur.note_privee ?? null)

  async function persistField(patch: Partial<VoyageurData>) {
    startTransition(async () => {
      await updateVoyageur(voyageur.id, {
        prenom: voyageur.prenom, nom: voyageur.nom,
        email: voyageur.email ?? undefined,
        telephone: voyageur.telephone ?? undefined,
        notes: voyageur.notes ?? undefined,
        ...patch,
      })
    })
  }

  function handleAddTag(t: string) {
    const cleaned = t.trim()
    if (!cleaned || tags.includes(cleaned)) return
    const next = [...tags, cleaned]
    setTags(next); setTagInput('')
    persistField({ tags: next })
  }
  function handleRemoveTag(t: string) {
    const next = tags.filter(x => x !== t)
    setTags(next)
    persistField({ tags: next })
  }
  function handleSourceChange(s: string | null) {
    setSource(s)
    persistField({ source: s })
  }
  function handleNotePriveeChange(n: number | null) {
    setNotePrivee(n)
    persistField({ note_privee: n })
  }
  function handleBlockConfirm() {
    setBloque(true); setShowBlockDialog(false)
    persistField({ bloque: true, bloque_motif: bloqueMotif || null })
  }
  function handleUnblock() {
    setBloque(false); setBloqueMotif('')
    persistField({ bloque: false, bloque_motif: null })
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

  const initials = `${voyageur.prenom[0]}${voyageur.nom[0]}`.toUpperCase()
  const color = avatarColor(voyageur.prenom + voyageur.nom)

  // ─── Stats voyageur (CA, séjours, durée moyenne, dernière venue, statut auto) ──
  const todayISO = today ?? new Date().toISOString().slice(0, 10)
  // Les séjours annulés restent visibles (badge) mais sortent des décomptes
  const activeSejours = sejours.filter(s => !s.annule_at)
  const stats = (() => {
    const totalCA = activeSejours.reduce((sum, s) => sum + (s.montant ?? 0), 0)
    const nbSejours = activeSejours.length
    const totalNuits = activeSejours.reduce((sum, s) => sum + nights(s.date_arrivee, s.date_depart), 0)
    const dureeMoyenne = nbSejours > 0 ? Math.round(totalNuits / nbSejours) : 0

    // Dernière venue = date_depart la plus récente parmi les séjours passés
    const past = activeSejours.filter(s => s.date_depart < todayISO).sort((a, b) => b.date_depart.localeCompare(a.date_depart))
    const lastVisit = past[0]?.date_depart ?? null

    // Prochain séjour à venir
    const upcoming = activeSejours.filter(s => s.date_arrivee >= todayISO).sort((a, b) => a.date_arrivee.localeCompare(b.date_arrivee))
    const nextStay = upcoming[0] ?? null

    // Statut auto
    let statut: { label: string; color: string; bg: string; border: string }
    if (isFlagged) {
      statut = { label: 'Signalé', color: 'var(--danger)', bg: 'color-mix(in srgb, var(--danger) 10%, transparent)', border: 'color-mix(in srgb, var(--danger) 30%, transparent)' }
    } else if (totalCA >= 5000 || nbSejours >= 5) {
      statut = { label: 'VIP', color: 'var(--ton-ambre-fonce)', bg: 'rgba(255,213,107,0.22)', border: 'rgba(183,121,31,0.35)' }
    } else if (nbSejours >= 4) {
      statut = { label: 'Fidèle', color: 'var(--ton-ambre-fonce)', bg: 'rgba(255,213,107,0.16)', border: 'rgba(183,121,31,0.30)' }
    } else if (nbSejours >= 2) {
      statut = { label: 'Récurrent', color: 'var(--accent-text)', bg: 'var(--accent-bg)', border: 'var(--accent-border)' }
    } else {
      statut = { label: 'Nouveau', color: 'var(--text-muted)', bg: 'var(--surface)', border: 'var(--border)' }
    }

    return { totalCA, nbSejours, dureeMoyenne, lastVisit, nextStay, statut }
  })()

  // ─── Logements fréquentés (pour bouton "Voir le logement") ──
  const logementsFrequentes = (() => {
    const counts = new Map<string, number>()
    activeSejours.forEach(sj => {
      if (sj.logement) counts.set(sj.logement, (counts.get(sj.logement) ?? 0) + 1)
    })
    const sorted = Array.from(counts.entries()).sort((a, b) => b[1] - a[1])
    return sorted.map(([nom, count]) => ({ nom, count, logementId: logements.find(l => l.nom === nom)?.id }))
  })()

  // Date à utiliser pour le calendrier : prochain à venir, sinon dernier passé
  const calendrierTargetDate = stats.nextStay?.date_arrivee ?? stats.lastVisit ?? null

  // ─── Vérifications (faits, pas de score inventé) ──
  const hasSignedContract = activeSejours.some(sj => sj.contrat_statut === 'signe')
  const checks: Array<{ ok: boolean; label: string; hint?: string; tone?: 'danger' }> = [
    isFlagged
      ? { ok: false, label: 'Signalé par d\'autres hôtes', hint: 'Lis les faits dans Sécurité voyageur', tone: 'danger' }
      : { ok: !!(voyageur.email || voyageur.telephone), label: voyageur.email || voyageur.telephone ? 'Aucun signalement dans la base des hôtes' : 'Pas vérifiable', hint: voyageur.email || voyageur.telephone ? undefined : 'Ajoute un e-mail ou un téléphone' },
    { ok: idVerifie, label: 'Pièce d\'identité vérifiée', hint: idVerifie ? undefined : 'Coche la case ci-dessous une fois vérifiée' },
    { ok: !!voyageur.checkin_completed_at, label: 'Check-in en ligne rempli', hint: voyageur.checkin_completed_at ? undefined : voyageur.checkin_sent_at ? 'Lien envoyé, en attente du voyageur' : 'Envoie-lui le lien ci-dessous' },
    { ok: hasSignedContract, label: 'Contrat signé', hint: hasSignedContract ? undefined : 'Pour une réservation directe' },
  ]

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

  function openProfileEdit() {
    setProfileForm({
      prenom: voyageur.prenom,
      nom: voyageur.nom,
      email: voyageur.email ?? '',
      telephone: voyageur.telephone ?? '',
      nationalite: nationalite,
    })
    setProfileError('')
    setProfileNatOpen(false)
    setProfileNatSearch('')
    setEditingProfile(true)
  }

  function saveProfile() {
    if (!profileForm.prenom.trim() || !profileForm.nom.trim()) {
      setProfileError('Prénom et nom sont obligatoires.')
      return
    }
    setProfileError('')
    startTransition(async () => {
      // Vidage d'un champ optionnel : on envoie null (pas undefined) sinon
      // supabase-js retire la clé du payload JSON et le champ reste inchangé en base.
      const data: VoyageurData = {
        prenom: profileForm.prenom.trim(),
        nom: profileForm.nom.trim(),
        email: profileForm.email.trim() || null,
        telephone: profileForm.telephone.trim() || null,
        notes: notes.trim() || null,
        nationalite: profileForm.nationalite,
      }
      const res = await updateVoyageur(voyageur.id, data)
      if (res.error) { setProfileError(res.error); return }
      setNationalite(profileForm.nationalite)
      setEditingProfile(false)
    })
  }

  function saveNotes() {
    startTransition(async () => {
      // Save dédié au champ notes : on garde les autres champs intacts en
      // les relisant depuis le voyageur côté serveur (et null si vraiment vide).
      const data: VoyageurData = {
        prenom: voyageur.prenom,
        nom: voyageur.nom,
        email: voyageur.email || null,
        telephone: voyageur.telephone || null,
        notes: notes.trim() || null,
      }
      await updateVoyageur(voyageur.id, data)
      setEditingNotes(false)
    })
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

  return (
    <div style={s.page}>
      {confirmDialog}
      <style>{`
        /* Séjour row : hover lift + border highlight */
        .jm-sejour-row { transition: border-color var(--d-base) var(--ease-smooth), box-shadow var(--d-base) var(--ease-smooth); }
        .jm-sejour-row:hover { border-color: var(--border-2); box-shadow: var(--shadow-sm); }
        /* Boutons d action séjour : hover lift */
        .jm-sejour-action:hover { background: var(--surface-2); color: var(--text); border-color: var(--border-2); transform: translateY(-1px); }
        .sejour-actions {
          display: flex;
          gap: 6px;
          align-items: center;
          flex-wrap: wrap;
          flex-shrink: 0;
        }
        @media (max-width: 1100px) {
          .voyageur-layout {
            grid-template-columns: minmax(0, 1fr) !important;
          }
          .voyageur-left {
            position: static !important;
          }
        }
        @media (max-width: 600px) {
          .sejour-actions {
            width: 100%;
            justify-content: flex-start;
            border-top: 1px solid var(--border);
            padding-top: 10px;
            margin-top: 4px;
          }
        }
      `}</style>

      {/* Back */}
      <button onClick={() => router.push('/dashboard/voyageurs')} style={s.backBtn} className="fade-up">
        <ArrowLeft size={16} />
        Mes voyageurs
      </button>

      {/* Flag banner */}
      {isFlagged && (
        <div style={s.flagBanner} className="fade-up">
          <Warning size={18} weight="fill" color="var(--danger)" />
          <div>
            <strong>Ce voyageur est signalé par d&apos;autres hôtes.</strong>{' '}
            Lis les faits avant d&apos;accepter une réservation :{' '}
            <Link prefetch={false} href={`/dashboard/securite?q=${encodeURIComponent(voyageur.email || voyageur.telephone || `${voyageur.prenom} ${voyageur.nom}`)}`} style={{ color: 'var(--danger)', fontWeight: 600 }}>voir dans Sécurité voyageur</Link>.
          </div>
        </div>
      )}

      {/* Profile card.
          zIndex conditionnel : .fade-up (will-change) et .glass-card
          (backdrop-filter) créent un contexte d'empilement par carte → les
          sections suivantes (Notes privées, Tags) peignent AU-DESSUS du
          dropdown nationalité en position:absolute. Quand le dropdown est
          ouvert, on remonte toute la carte au-dessus de ses sœurs. */}
      <div
        style={{ ...s.profileCard, ...(profileNatOpen ? { position: 'relative' as const, zIndex: 60 } : {}) }}
        className="fade-up"
      >
        <div style={{ ...s.bigAvatar, background: color }}>
          <span style={s.bigAvatarText}>{initials}</span>
        </div>
        <div style={s.profileInfo}>
          {editingProfile ? (
            <div style={s.profileEditForm}>
              <div style={s.profileEditRow}>
                <div style={s.field}>
                  <label style={s.label}>Prénom *</label>
                  <div style={s.inputWrap} className="form-input-wrap">
                    <input
                      className="no-ring"
                      style={s.input} autoFocus
                      value={profileForm.prenom}
                      onChange={e => setProfileForm(f => ({ ...f, prenom: e.target.value }))}
                      placeholder="Jean"
                    />
                  </div>
                </div>
                <div style={s.field}>
                  <label style={s.label}>Nom *</label>
                  <div style={s.inputWrap} className="form-input-wrap">
                    <input
                      className="no-ring"
                      style={s.input}
                      value={profileForm.nom}
                      onChange={e => setProfileForm(f => ({ ...f, nom: e.target.value }))}
                      placeholder="Dupont"
                    />
                  </div>
                </div>
              </div>
              <div style={s.profileEditRow}>
                <div style={s.field}>
                  <label style={s.label}>E-mail</label>
                  <div style={s.inputWrap} className="form-input-wrap">
                    <Envelope size={14} color="var(--text-muted)" />
                    <input
                      className="no-ring"
                      style={s.input} type="email"
                      value={profileForm.email}
                      onChange={e => setProfileForm(f => ({ ...f, email: e.target.value }))}
                      placeholder="jean@email.com"
                    />
                  </div>
                </div>
                <div style={s.field}>
                  <label style={s.label}>Téléphone</label>
                  <div style={s.inputWrap} className="form-input-wrap">
                    <Phone size={14} color="var(--text-muted)" />
                    <input
                      className="no-ring"
                      style={s.input} type="tel"
                      value={profileForm.telephone}
                      onChange={e => setProfileForm(f => ({ ...f, telephone: e.target.value }))}
                      placeholder="+33 6 12 34 56 78"
                    />
                  </div>
                </div>
              </div>
              <div style={s.field}>
                <label style={s.label}>Nationalité</label>
                <div style={{ position: 'relative', zIndex: profileNatOpen ? 100 : 'auto' }}>
                  <button
                    type="button"
                    onClick={() => { setProfileNatOpen(o => !o); setProfileNatSearch('') }}
                    style={{
                      width: '100%', display: 'flex', alignItems: 'center', gap: '10px',
                      padding: '9px 12px', borderRadius: '10px', fontFamily: 'inherit',
                      border: `1px solid ${profileNatOpen ? 'var(--accent-border)' : 'var(--border)'}`,
                      background: profileNatOpen ? 'var(--accent-bg)' : 'var(--surface)',
                      cursor: 'pointer', textAlign: 'left' as const, transition: 'all 0.15s',
                      boxSizing: 'border-box' as const,
                    }}
                  >
                    {profileForm.nationalite ? (
                      <>
                        <span style={{
                          display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                          width: '28px', height: '20px', borderRadius: '4px', flexShrink: 0,
                          background: 'var(--accent-bg-2)', border: '1px solid var(--accent-border)',
                          fontSize: '10px', fontWeight: 700, letterSpacing: '0.5px',
                          color: 'var(--accent-text)', fontFamily: 'monospace',
                        }}>
                          {profileForm.nationalite}
                        </span>
                        <span style={{ fontSize: '13px', fontWeight: 500, color: 'var(--text)', flex: 1 }}>
                          {COUNTRIES.find(c => c.code === profileForm.nationalite)?.name ?? profileForm.nationalite}
                        </span>
                        <button
                          type="button"
                          onClick={e => { e.stopPropagation(); setProfileForm(f => ({ ...f, nationalite: null })) }}
                          style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)', padding: '0 2px', display: 'flex' }}
                        >
                          <X size={13} />
                        </button>
                      </>
                    ) : (
                      <>
                        <span style={{ fontSize: '13px', color: 'var(--text-muted)', flex: 1 }}>Sélectionner un pays…</span>
                        <span style={{ fontSize: '10px', color: 'var(--text-muted)' }}>▾</span>
                      </>
                    )}
                  </button>
                  {profileNatOpen && (
                    <div style={{
                      position: 'absolute' as const, top: 'calc(100% + 6px)', left: 0, right: 0, zIndex: 50,
                      // --surface est rgba(...,0.04) en mode sombre → invisible.
                      // --bg-2 est solide dans les deux modes.
                      background: 'var(--bg-2)', border: '1px solid var(--border-2)',
                      borderRadius: '12px', boxShadow: '0 12px 36px rgba(0,0,0,0.45)', overflow: 'hidden',
                    }}>
                      <div style={{ padding: '8px 10px', borderBottom: '1px solid var(--border)', background: 'var(--bg-3)' }}>
                        <input
                          autoFocus
                          value={profileNatSearch}
                          onChange={e => setProfileNatSearch(e.target.value)}
                          placeholder="Rechercher un pays…"
                          style={{
                            width: '100%', padding: '6px 10px', borderRadius: '7px',
                            border: '1px solid var(--border)', background: 'var(--bg)',
                            color: 'var(--text)', fontSize: '12.5px', fontFamily: 'inherit', outline: 'none',
                            boxSizing: 'border-box' as const,
                          }}
                        />
                      </div>
                      <div style={{ maxHeight: '200px', overflowY: 'auto' as const, background: 'var(--bg-2)' }}>
                        {COUNTRIES.filter(c =>
                          c.name.toLowerCase().includes(profileNatSearch.toLowerCase()) ||
                          c.code.toLowerCase().includes(profileNatSearch.toLowerCase())
                        ).map(c => {
                          const active = profileForm.nationalite === c.code
                          return (
                            <button
                              key={c.code}
                              type="button"
                              onClick={() => { setProfileForm(f => ({ ...f, nationalite: c.code })); setProfileNatOpen(false); setProfileNatSearch('') }}
                              style={{
                                width: '100%', display: 'flex', alignItems: 'center', gap: '10px',
                                padding: '8px 12px', border: 'none',
                                background: active ? 'var(--accent-bg)' : 'transparent',
                                cursor: 'pointer', textAlign: 'left' as const, fontFamily: 'inherit',
                              }}
                            >
                              <span style={{
                                display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                                width: '28px', height: '20px', borderRadius: '4px', flexShrink: 0,
                                background: active ? 'var(--accent-bg-2)' : 'var(--surface-2)',
                                border: `1px solid ${active ? 'var(--accent-border)' : 'var(--border)'}`,
                                fontSize: '10px', fontWeight: 700, letterSpacing: '0.5px',
                                color: active ? 'var(--accent-text)' : 'var(--text-muted)', fontFamily: 'monospace',
                              }}>
                                {c.code}
                              </span>
                              <span style={{ fontSize: '13px', color: active ? 'var(--accent-text)' : 'var(--text)', fontWeight: active ? 600 : 400 }}>
                                {c.name}
                              </span>
                            </button>
                          )
                        })}
                      </div>
                    </div>
                  )}
                </div>
              </div>
              {profileError && <p style={s.error}>{profileError}</p>}
              <div style={{ display: 'flex', gap: '8px' }}>
                <button onClick={() => { setEditingProfile(false); setProfileError('') }} className="btn-ghost">
                  Annuler
                </button>
                <button onClick={saveProfile} className="btn-primary" disabled={isPending}>
                  <Check size={14} />
                  {isPending ? 'Enregistrement…' : 'Sauvegarder'}
                </button>
              </div>
            </div>
          ) : (
            <>
              <div style={s.profileNameRow}>
                <h2 style={s.profileName}>{voyageur.prenom} {voyageur.nom}</h2>
                {nationalite && (
                  <span style={{
                    display: 'inline-flex', alignItems: 'center', gap: '6px',
                    padding: '3px 10px 3px 6px', borderRadius: '8px',
                    background: 'var(--accent-bg-2)', border: '1px solid var(--accent-border)',
                    fontSize: '12px', fontWeight: 600, color: 'var(--accent-text)',
                  }}>
                    <span style={{
                      display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                      width: '24px', height: '17px', borderRadius: '3px',
                      background: 'var(--accent-border)', fontSize: '9px', fontWeight: 700,
                      letterSpacing: '0.5px', color: 'var(--accent-text)', fontFamily: 'monospace',
                    }}>{nationalite}</span>
                    {COUNTRIES.find(c => c.code === nationalite)?.name ?? nationalite}
                  </span>
                )}
                <button onClick={() => openProfileEdit()} style={s.editBtn}>
                  <Pencil size={14} />
                  Modifier
                </button>
                <button onClick={() => openReportModal('report')} style={s.reportBtn} title="Signaler un incident">
                  <ShieldWarning size={14} />
                  Signaler
                </button>
                <button onClick={() => openReportModal('positive')} style={s.testimonyBtn} title="Laisser un témoignage positif">
                  <Star size={14} />
                  Témoigner
                </button>
              </div>
              <div style={s.contactList}>
                {voyageur.email ? (
                  <a href={`mailto:${voyageur.email}`} style={s.contactItem}>
                    <Envelope size={14} color="var(--text-muted)" />
                    {voyageur.email}
                  </a>
                ) : (
                  <button onClick={() => openProfileEdit()} style={s.addFieldBtn}>
                    <Envelope size={14} />
                    Ajouter un e-mail
                  </button>
                )}
                {voyageur.telephone ? (
                  <a href={`tel:${voyageur.telephone}`} style={s.contactItem}>
                    <Phone size={14} color="var(--text-muted)" />
                    {voyageur.telephone}
                  </a>
                ) : (
                  <button onClick={() => openProfileEdit()} style={s.addFieldBtn}>
                    <Phone size={14} />
                    Ajouter un téléphone
                  </button>
                )}
              </div>

              {/* Quick actions communication */}
              {(voyageur.email || voyageur.telephone) && (
                <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' as const, justifyContent: 'flex-start', marginTop: '4px' }}>
                  {voyageur.email && (
                    <a
                      href={`https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(voyageur.email)}&su=${encodeURIComponent(`Bonjour ${voyageur.prenom}`)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      style={{
                        display: 'inline-flex', alignItems: 'center', gap: '5px',
                        padding: '6px 12px', fontSize: '12px', fontWeight: 500,
                        background: 'var(--accent-bg)', color: 'var(--accent-text)',
                        border: '1px solid var(--accent-border)', borderRadius: '8px',
                        textDecoration: 'none' as const,
                      }}
                      title="Ouvre Gmail dans un nouvel onglet"
                    >
                      <Envelope size={13} weight="fill" />
                      Envoyer un e-mail
                    </a>
                  )}
                  {voyageur.telephone && (
                    <a
                      href={`sms:${voyageur.telephone}`}
                      style={{
                        display: 'inline-flex', alignItems: 'center', gap: '5px',
                        padding: '6px 12px', fontSize: '12px', fontWeight: 500,
                        background: 'var(--surface)', color: 'var(--text-2)',
                        border: '1px solid var(--border)', borderRadius: '8px',
                        textDecoration: 'none' as const,
                      }}
                    >
                      <Phone size={13} weight="fill" />
                      SMS
                    </a>
                  )}
                </div>
              )}

              {/* Liens inter-modules (calendrier + logement) */}
              {(calendrierTargetDate || logementsFrequentes.length > 0) && (
                <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' as const, justifyContent: 'flex-start', marginTop: '4px' }}>
                  {calendrierTargetDate && (
                    <Link
                      href={`/dashboard/calendrier`}
                      style={{
                        display: 'inline-flex', alignItems: 'center', gap: '5px',
                        padding: '6px 12px', fontSize: '12px', fontWeight: 500,
                        background: 'var(--surface)', color: 'var(--text-2)',
                        border: '1px solid var(--border)', borderRadius: '8px',
                        textDecoration: 'none' as const,
                      }}
                    >
                      <CalendarBlank size={13} weight="fill" />
                      Calendrier
                    </Link>
                  )}
                  {logementsFrequentes.length === 1 && logementsFrequentes[0].logementId && (
                    <Link
                      href={`/dashboard/logements/${logementsFrequentes[0].logementId}`}
                      style={{
                        display: 'inline-flex', alignItems: 'center', gap: '5px',
                        padding: '6px 12px', fontSize: '12px', fontWeight: 500,
                        background: 'var(--surface)', color: 'var(--text-2)',
                        border: '1px solid var(--border)', borderRadius: '8px',
                        textDecoration: 'none' as const,
                      }}
                    >
                      <House size={13} weight="fill" />
                      {logementsFrequentes[0].nom}
                    </Link>
                  )}
                  {logementsFrequentes.length > 1 && (
                    <span style={{
                      display: 'inline-flex', alignItems: 'center', gap: '5px',
                      padding: '6px 12px', fontSize: '12px', fontWeight: 500,
                      background: 'var(--surface)', color: 'var(--text-muted)',
                      border: '1px solid var(--border)', borderRadius: '8px',
                    }}>
                      <House size={13} weight="fill" />
                      {logementsFrequentes.length} logements visités
                    </span>
                  )}
                </div>
              )}
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginTop: '4px', flexWrap: 'wrap' as const, justifyContent: 'flex-start' }}>
                <span style={{ ...s.statutBadge, color: stats.statut.color, background: stats.statut.bg, borderColor: stats.statut.border }}>
                  {stats.statut.label}
                </span>
                {bloque && (
                  <span style={{ ...s.statutBadge, color: 'var(--text-3)', background: 'color-mix(in srgb, var(--text-3) 12%, transparent)', borderColor: 'color-mix(in srgb, var(--text-3) 30%, transparent)' }}>
                    <Prohibit size={12} weight="bold" /> Bloqué
                  </span>
                )}
                {source && SOURCE_LABELS[source] && (
                  <span style={{ ...s.statutBadge, color: 'var(--text-2)', background: 'var(--surface-2)', borderColor: 'var(--border)' }}>
                    {SOURCE_LABELS[source].label}
                  </span>
                )}
                <span style={s.since}>Ajouté le {formatDate(voyageur.created_at)}</span>
              </div>

              {/* Note privée (étoiles) */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginTop: '6px', justifyContent: 'flex-start' }}>
                <span style={{ fontSize: '11px', color: 'var(--text-muted)', fontWeight: 500, letterSpacing: '0.4px', textTransform: 'uppercase' as const }}>
                  Note
                </span>
                <div style={{ display: 'flex', gap: '2px' }}>
                  {[1, 2, 3, 4, 5].map(n => {
                    const filled = (notePrivee ?? 0) >= n
                    return (
                      <button
                        key={n} type="button"
                        onClick={() => handleNotePriveeChange(notePrivee === n ? null : n)}
                        style={{ background: 'transparent', border: 'none', cursor: 'pointer', padding: '2px', display: 'flex' }}
                        title={`${n} étoile${n > 1 ? 's' : ''}`}
                      >
                        <Star size={14} weight={filled ? 'fill' : 'regular'} color={filled ? '#B7791F' : 'var(--text-muted)'} />
                      </button>
                    )
                  })}
                </div>
              </div>

              {/* Mini-stats voyageur */}
              {sejours.length > 0 && (
                <div style={s.voyageurStats}>
                  <div style={s.voyageurStat}>
                    <span style={s.voyageurStatLabel}>Total des séjours</span>
                    <span style={s.voyageurStatValue}>{stats.totalCA.toLocaleString('fr-FR')} €</span>
                  </div>
                  <div style={s.voyageurStat}>
                    <span style={s.voyageurStatLabel}>Séjours</span>
                    <span style={s.voyageurStatValue}>{stats.nbSejours}</span>
                  </div>
                  <div style={s.voyageurStat}>
                    <span style={s.voyageurStatLabel}>Durée moyenne</span>
                    <span style={s.voyageurStatValue}>{stats.dureeMoyenne} nuit{stats.dureeMoyenne > 1 ? 's' : ''}</span>
                  </div>
                  <div style={s.voyageurStat}>
                    <span style={s.voyageurStatLabel}>Dernière venue</span>
                    <span style={s.voyageurStatValue}>{stats.lastVisit ? formatDate(stats.lastVisit) : '-'}</span>
                  </div>
                  {stats.nextStay && (
                    <div style={{ ...s.voyageurStat, gridColumn: 'span 2', background: 'var(--accent-bg)', borderColor: 'var(--accent-border)' }}>
                      <span style={{ ...s.voyageurStatLabel, color: 'var(--accent-text)' }}>Prochain séjour</span>
                      <span style={{ ...s.voyageurStatValue, color: 'var(--accent-text)' }}>
                        {formatDate(stats.nextStay.date_arrivee)}
                        {stats.nextStay.logement && ` · ${stats.nextStay.logement}`}
                      </span>
                    </div>
                  )}
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* Layout 2 colonnes : séjours à gauche, fiche à droite (1 colonne sous 1100 px) */}
      <div className="voyageur-layout" style={s.layoutGrid}>
        <div className="voyageur-left" style={s.leftColumn}>

      {/* Notes */}
      <div style={s.section} className="fade-up">
        <div style={s.sectionHeader}>
          <div style={s.sectionTitle}>
            <Note size={16} color="var(--accent-text)" />
            Notes privées
          </div>
          {!editingNotes && (
            <button onClick={() => setEditingNotes(true)} style={s.editBtn}>
              <Pencil size={14} />
              Modifier
            </button>
          )}
        </div>
        {editingNotes ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <textarea
              value={notes}
              onChange={e => setNotes(e.target.value)}
              style={s.notesTextarea}
              rows={4}
              placeholder="Préférences, habitudes, informations utiles…"
              autoFocus
            />
            <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
              <button onClick={() => { setNotes(voyageur.notes ?? ''); setEditingNotes(false) }} className="btn-ghost">
                Annuler
              </button>
              <button onClick={saveNotes} className="btn-primary" disabled={isPending}>
                <Check size={14} />
                Sauvegarder
              </button>
            </div>
          </div>
        ) : (
          <p style={s.notesText}>
            {notes || <em style={{ color: 'var(--text-muted)' }}>Aucune note pour l&apos;instant.</em>}
          </p>
        )}
      </div>

      {/* ── Tags ── */}
      <div style={s.section} className="fade-up">
        <div style={s.sectionHeader}>
          <div style={s.sectionTitle}>
            <Tag size={16} color="var(--accent-text)" />
            Tags
          </div>
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap' as const, gap: '6px', marginBottom: '8px' }}>
          {tags.length === 0 ? (
            <em style={{ color: 'var(--text-muted)', fontSize: '12px' }}>Aucun tag.</em>
          ) : tags.map(t => (
            <span key={t} style={{
              display: 'inline-flex', alignItems: 'center', gap: '4px',
              fontSize: '11.5px', fontWeight: 600,
              padding: '4px 4px 4px 10px',
              background: 'var(--accent-bg)', color: 'var(--accent-text)',
              border: '1px solid var(--accent-border)', borderRadius: '100px',
            }}>
              {t}
              <button
                onClick={() => handleRemoveTag(t)}
                style={{ background: 'transparent', border: 'none', cursor: 'pointer', color: 'inherit', padding: '0 2px', display: 'flex' }}
                title="Retirer ce tag"
              >
                <X size={11} weight="bold" />
              </button>
            </span>
          ))}
        </div>
        <div style={{ display: 'flex', gap: '6px' }}>
          <input
            value={tagInput}
            onChange={(e) => setTagInput(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); handleAddTag(tagInput) } }}
            placeholder="Famille, Business, VIP, À fidéliser…"
            style={{
              // minWidth 0 : sans lui le champ gardait sa largeur par défaut et
              // poussait « + Ajouter » hors de l'écran à 320 px (20/11/2026)
              flex: 1, minWidth: 0, padding: '7px 10px', fontSize: '12px',
              fontFamily: 'inherit', color: 'var(--text)',
              background: 'var(--surface)',
              border: '1px solid var(--border)', borderRadius: '8px', outline: 'none',
            }}
          />
          <button
            onClick={() => handleAddTag(tagInput)}
            disabled={!tagInput.trim()}
            style={{
              padding: '7px 12px', fontSize: '12px', fontWeight: 600, flexShrink: 0, whiteSpace: 'nowrap',
              background: 'var(--accent-bg)', color: 'var(--accent-text)',
              border: '1px solid var(--accent-border)', borderRadius: '8px',
              cursor: tagInput.trim() ? 'pointer' : 'not-allowed',
              opacity: tagInput.trim() ? 1 : 0.5, fontFamily: 'inherit',
            }}
          >
            + Ajouter
          </button>
        </div>
      </div>

      {/* ── Source d'acquisition ── */}
      <div style={s.section} className="fade-up">
        <div style={s.sectionHeader}>
          <div style={s.sectionTitle}>
            <MapPin size={16} color="var(--accent-text)" />
            D&apos;où vient ce voyageur
          </div>
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap' as const, gap: '6px' }}>
          {Object.entries(SOURCE_LABELS).map(([key, def]) => {
            const selected = source === key
            return (
              <button
                key={key}
                onClick={() => handleSourceChange(selected ? null : key)}
                style={{
                  display: 'inline-flex', alignItems: 'center', gap: '5px',
                  padding: '5px 10px',
                  fontSize: '11.5px', fontWeight: 500,
                  background: selected ? 'var(--accent-bg)' : 'var(--surface)',
                  color: selected ? 'var(--accent-text)' : 'var(--text-2)',
                  border: `1px solid ${selected ? 'var(--accent-border)' : 'var(--border)'}`,
                  borderRadius: '100px',
                  cursor: 'pointer', fontFamily: 'inherit',
                }}
              >
                {def.label}
              </button>
            )
          })}
        </div>
      </div>

      {/* ── Vérification & sécurité ── */}
      <div style={s.section} className="fade-up">
        <div style={s.sectionHeader}>
          <div style={s.sectionTitle}>
            <ShieldCheck size={16} color="var(--accent-text)" />
            Vérifications
          </div>
        </div>

        {/* Ce qui est vérifié pour ce voyageur */}
        <ul style={{ listStyle: 'none', margin: '0 0 14px', padding: 0, display: 'flex', flexDirection: 'column', gap: 8 }}>
          {checks.map(c => (
            <li key={c.label} style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
              {c.tone === 'danger'
                ? <Warning size={17} weight="fill" color="var(--danger)" style={{ flexShrink: 0, marginTop: 1 }} />
                : c.ok ? <CheckCircle size={17} weight="fill" color="var(--accent-text)" style={{ flexShrink: 0, marginTop: 1 }} />
                : <Circle size={17} color="var(--text-3)" style={{ flexShrink: 0, marginTop: 1 }} />}
              <span style={{ minWidth: 0 }}>
                <span style={{ fontSize: 13.5, fontWeight: 600, color: c.tone === 'danger' ? 'var(--danger)' : c.ok ? 'var(--text)' : 'var(--text-2)' }}>{c.label}</span>
                {c.hint && <span style={{ display: 'block', fontSize: 12, color: 'var(--text-3)' }}>
                  {c.tone === 'danger'
                    ? <Link prefetch={false} href={`/dashboard/securite?q=${encodeURIComponent(voyageur.email || voyageur.telephone || `${voyageur.prenom} ${voyageur.nom}`)}`} style={{ color: 'var(--danger)', fontWeight: 600 }}>{c.hint}</Link>
                    : c.hint}
                </span>}
              </span>
            </li>
          ))}
        </ul>

        {/* ID vérifiée */}
        <div style={{ marginBottom: '12px' }}>
          <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', marginBottom: '8px' }}>
            <input
              type="checkbox"
              checked={idVerifie}
              onChange={(e) => { setIdVerifie(e.target.checked); persistField({ id_verifie: e.target.checked }) }}
              style={{ width: '15px', height: '15px', accentColor: 'var(--accent-text)' }}
            />
            <span style={{ fontSize: '13px', color: 'var(--text-2)', fontWeight: 500 }}>
              J&apos;ai vérifié sa pièce d&apos;identité
            </span>
            {idVerifie && <Check size={12} weight="bold" color="var(--accent-text)" />}
          </label>

          {idVerifie && (
            <div style={{ display: 'flex', flexDirection: 'column' as const, gap: '6px', marginLeft: '23px' }}>
              <div style={{ display: 'flex', gap: '4px' }}>
                {(['cni', 'passeport', 'permis', 'autre'] as const).map(t => {
                  const sel = idType === t
                  const labels = { cni: 'CNI', passeport: 'Passeport', permis: 'Permis', autre: 'Autre' }
                  return (
                    <button
                      key={t}
                      onClick={() => { setIdType(t); persistField({ id_type: t }) }}
                      style={{
                        flex: 1,
                        padding: '5px 8px',
                        fontSize: '11px', fontWeight: 500,
                        background: sel ? 'var(--accent-bg)' : 'var(--surface)',
                        color: sel ? 'var(--accent-text)' : 'var(--text-2)',
                        border: `1px solid ${sel ? 'var(--accent-border)' : 'var(--border)'}`,
                        borderRadius: '7px', cursor: 'pointer', fontFamily: 'inherit',
                      }}
                    >
                      {labels[t]}
                    </button>
                  )
                })}
              </div>
              <input
                value={idUrl}
                onChange={(e) => setIdUrl(e.target.value)}
                onBlur={saveIdVerification}
                placeholder="URL de la pièce (optionnel)"
                style={{
                  padding: '7px 10px', fontSize: '12px',
                  fontFamily: 'inherit', color: 'var(--text)',
                  background: 'var(--surface)',
                  border: '1px solid var(--border)', borderRadius: '7px', outline: 'none',
                }}
              />
            </div>
          )}
        </div>

        {/* ── Check-in en ligne (inspiré Partee) ─────────────────────────
              Lien public à envoyer au voyageur : il remplit lui-même son
              identité (nationalité, date de naissance, document…) et la
              fiche + les déclarations obligatoires se mettent à jour. */}
        <div style={{
          padding: '12px 14px',
          background: 'var(--surface)',
          border: '1px solid var(--border)',
          borderRadius: '10px',
          marginBottom: '12px',
          display: 'flex', flexDirection: 'column' as const, gap: '8px',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', flexWrap: 'wrap' as const }}>
            <span style={{ fontSize: '12.5px', fontWeight: 600, color: 'var(--text-2)', display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
              <LinkIcon size={13} weight="bold" />
              Check-in en ligne
            </span>
            {voyageur.checkin_completed_at ? (
              <span style={{ fontSize: '11px', fontWeight: 600, color: 'var(--accent-text)', display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                <Check size={11} weight="bold" />
                Complété le {new Date(voyageur.checkin_completed_at).toLocaleDateString('fr-FR')}
              </span>
            ) : voyageur.checkin_sent_at ? (
              <span style={{ fontSize: '11px', fontWeight: 600, color: 'var(--ton-ambre)' }}>
                En attente du voyageur
              </span>
            ) : null}
          </div>
          <p style={{ fontSize: '11.5px', color: 'var(--text-muted)', margin: 0, lineHeight: 1.5 }}>
            Envoie ce lien au voyageur : il remplit lui-même son identité (nationalité,
            date de naissance, pièce d&apos;identité…) : la fiche se met à jour et, pour
            un logement portugais configuré, le boletim part automatiquement au SIBA.
          </p>

          {/* Nombre de voyageurs attendus : le lien pré-affiche alors le bon
              nombre de fiches accompagnant, pour que le groupe entier soit
              déclaré dès le premier envoi (et pas juste le voyageur principal). */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' as const }}>
            <span style={{ fontSize: '11.5px', color: 'var(--text-2)', display: 'inline-flex', alignItems: 'center', gap: '5px', fontWeight: 600 }}>
              <UsersThree size={13} weight="bold" />
              Voyageurs attendus pour ce séjour
            </span>
            <input
              type="number"
              min={1}
              max={20}
              value={expectedCount}
              onChange={e => {
                const raw = e.target.value
                persistExpectedCount(raw === '' ? '' : Math.max(1, Math.min(20, Number(raw))))
              }}
              placeholder="1"
              style={{
                width: '56px', padding: '5px 8px', fontSize: '12px',
                fontFamily: 'inherit', color: 'var(--text)',
                background: 'var(--bg)', border: '1px solid var(--border)',
                borderRadius: '7px', outline: 'none',
              }}
            />
            {expectedCountSaved && (
              <span style={{ fontSize: '11px', fontWeight: 600, color: 'var(--accent-text)', display: 'inline-flex', alignItems: 'center', gap: '3px' }}>
                <Check size={11} weight="bold" /> Enregistré
              </span>
            )}
          </div>
          {typeof expectedCount === 'number' && expectedCount > 1 && (
            <p style={{ fontSize: '11.5px', color: 'var(--accent-text)', margin: 0, lineHeight: 1.5 }}>
              Le lien affichera directement {expectedCount - 1} fiche{expectedCount - 1 > 1 ? 's' : ''} accompagnant
              à compléter, pour que {voyageur.prenom} comprenne qu&apos;il faut déclarer les {expectedCount} voyageurs
              du séjour, pas seulement une personne.
            </p>
          )}

          <button
            onClick={handleCheckinLink}
            disabled={checkinLoading}
            style={{
              alignSelf: 'flex-start',
              display: 'inline-flex', alignItems: 'center', gap: '6px',
              padding: '7px 12px', fontSize: '12px', fontWeight: 600,
              background: checkinCopied ? 'var(--success-bg, color-mix(in srgb, var(--accent-text) 12%, transparent))' : 'var(--accent-bg)',
              color: checkinCopied ? 'var(--accent-text)' : 'var(--accent-text)',
              border: `1px solid ${checkinCopied ? 'color-mix(in srgb, var(--accent-text) 30%, transparent)' : 'var(--accent-border)'}`,
              borderRadius: '8px', cursor: 'pointer', fontFamily: 'inherit',
              opacity: checkinLoading ? 0.6 : 1,
            }}
          >
            {checkinCopied
              ? <><Check size={12} weight="bold" /> Lien copié !</>
              : checkinLoading
                ? 'Génération…'
                : checkinUrl ? <><LinkIcon size={12} weight="bold" /> Copier le lien</> : <><Plus size={12} weight="bold" /> Générer le lien</>}
          </button>
          {checkinUrl && (
            <input
              readOnly
              value={checkinUrl}
              onFocus={e => e.currentTarget.select()}
              style={{
                padding: '7px 10px', fontSize: '11px',
                fontFamily: 'monospace', color: 'var(--text-3)',
                background: 'var(--bg)',
                border: '1px solid var(--border)', borderRadius: '7px', outline: 'none',
                width: '100%', boxSizing: 'border-box' as const,
              }}
            />
          )}
          {/* Groupe déclaré via le check-in : l'hôte voit qui est déclaré
              sans avoir à ouvrir le lien public. */}
          {checkinCompanions.length > 0 && (
            <div style={{ display: 'flex', flexDirection: 'column' as const, gap: '5px' }}>
              <span style={{
                fontSize: '10.5px', fontWeight: 600, letterSpacing: '0.4px', textTransform: 'uppercase' as const,
                color: (typeof voyageur.checkin_expected_count === 'number' && checkinCompanions.length + 1 < voyageur.checkin_expected_count)
                  ? '#B7791F' : 'var(--text-muted)',
              }}>
                Groupe déclaré · {checkinCompanions.length + 1} voyageur{checkinCompanions.length + 1 > 1 ? 's' : ''} (dont {voyageur.prenom})
                {typeof voyageur.checkin_expected_count === 'number' && ` / ${voyageur.checkin_expected_count} attendu${voyageur.checkin_expected_count > 1 ? 's' : ''}`}
              </span>
              {checkinCompanions.map(c => {
                const age = (() => {
                  if (!c.date_naissance) return null
                  const d = new Date(c.date_naissance + 'T12:00:00')
                  if (isNaN(d.getTime())) return null
                  const now = new Date()
                  let a = now.getFullYear() - d.getFullYear()
                  const m = now.getMonth() - d.getMonth()
                  if (m < 0 || (m === 0 && now.getDate() < d.getDate())) a--
                  return a
                })()
                return (
                  <div key={c.id} style={{
                    display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' as const,
                    fontSize: '12px', color: 'var(--text-2)',
                    background: 'var(--bg)', border: '1px solid var(--border)',
                    borderRadius: '8px', padding: '6px 10px',
                  }}>
                    <strong style={{ color: 'var(--text)' }}>{c.prenom} {c.nom}</strong>
                    {age !== null && (
                      <span style={{ color: age < 15 ? 'var(--ton-ambre)' : 'var(--text-muted)' }}>
                        {age} an{age > 1 ? 's' : ''}{age < 15 ? ' · enfant' : ''}
                      </span>
                    )}
                    {c.nationalite && <span style={{ color: 'var(--text-muted)' }}>{c.nationalite}</span>}
                    <span style={{ marginLeft: 'auto', display: 'inline-flex', gap: '8px', fontSize: '11px' }}>
                      <span style={{ color: c.id_numero ? 'var(--accent-text)' : 'var(--text-muted)' }} title="Pièce d'identité">
                        {c.id_numero ? 'pièce OK' : 'pièce manquante'}
                      </span>
                      <span style={{ color: c.signed_at ? 'var(--accent-text)' : 'var(--text-muted)' }} title="Signature électronique">
                        {c.signed_at ? 'signé' : 'pas signé'}
                      </span>
                    </span>
                  </div>
                )
              })}
            </div>
          )}
          {voyageur.checkin_completed_at && checkinCompanions.length === 0 && (
            <p style={{ fontSize: '11.5px', color: 'var(--ton-ambre)', margin: 0, lineHeight: 1.5 }}>
              {typeof voyageur.checkin_expected_count === 'number' && voyageur.checkin_expected_count > 1
                ? `Check-in complété SANS accompagnant alors que ${voyageur.checkin_expected_count} voyageurs étaient attendus : renvoie-lui le lien pour compléter le reste du groupe.`
                : <>Check-in complété SANS accompagnant : {voyageur.prenom} a déclaré voyager seul.
                   S&apos;il vient accompagné, renvoie-lui le lien pour ajouter le reste du groupe.</>}
            </p>
          )}

          {/* Signature électronique du voyageur (preuve du check-in) */}
          {voyageur.checkin_completed_at && voyageur.checkin_signature && (
            <div style={{ display: 'flex', flexDirection: 'column' as const, gap: '4px' }}>
              <span style={{ fontSize: '10.5px', fontWeight: 600, letterSpacing: '0.4px', textTransform: 'uppercase' as const, color: 'var(--text-muted)' }}>
                Signature du voyageur
              </span>
              {/* eslint-disable-next-line @next/next/no-img-element -- data URL, next/image inutile */}
              <img
                src={voyageur.checkin_signature}
                alt="Signature électronique du voyageur"
                style={{
                  width: '160px', height: 'auto',
                  background: '#fff', borderRadius: '7px',
                  border: '1px solid var(--border)',
                }}
              />
            </div>
          )}
        </div>

        {/* Blocage */}
        <div style={{ borderTop: '1px solid var(--border)', paddingTop: '12px' }}>
          {!bloque ? (
            <button
              onClick={() => setShowBlockDialog(true)}
              style={{
                display: 'inline-flex', alignItems: 'center', gap: '6px',
                padding: '6px 12px',
                fontSize: '12px', fontWeight: 500,
                background: 'color-mix(in srgb, var(--danger) 5%, transparent)',
                color: 'var(--danger)',
                border: '1px solid color-mix(in srgb, var(--danger) 20%, transparent)',
                borderRadius: '8px', cursor: 'pointer', fontFamily: 'inherit',
              }}
            >
              <Prohibit size={13} weight="bold" style={{ verticalAlign: '-2px', marginRight: 4 }} />Bloquer ce voyageur
            </button>
          ) : (
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px' }}>
                <span style={{ fontSize: '12px', fontWeight: 600, color: 'var(--danger)' }}>
                  <Prohibit size={13} weight="bold" style={{ verticalAlign: '-2px', marginRight: 4 }} />Voyageur bloqué
                </span>
              </div>
              {bloqueMotif && (
                <p style={{ fontSize: '12px', color: 'var(--text-2)', margin: '0 0 8px', lineHeight: 1.5 }}>
                  Motif : {bloqueMotif}
                </p>
              )}
              <button
                onClick={handleUnblock}
                style={{
                  padding: '5px 10px',
                  fontSize: '11.5px', fontWeight: 500,
                  background: 'var(--surface)',
                  color: 'var(--text-2)',
                  border: '1px solid var(--border)',
                  borderRadius: '7px', cursor: 'pointer', fontFamily: 'inherit',
                }}
              >
                Débloquer
              </button>
            </div>
          )}

          {showBlockDialog && (
            <div style={{ marginTop: '10px', padding: '12px', background: 'color-mix(in srgb, var(--danger) 6%, transparent)', border: '1px solid color-mix(in srgb, var(--danger) 18%, transparent)', borderRadius: '10px' }}>
              <p style={{ fontSize: '12px', color: 'var(--text-2)', margin: '0 0 8px', lineHeight: 1.5 }}>
                Bloquer un voyageur ne supprime pas son historique mais l&apos;empêche d&apos;avoir de nouveaux séjours. Donnez un motif (optionnel) :
              </p>
              <textarea
                value={bloqueMotif}
                onChange={(e) => setBloqueMotif(e.target.value)}
                placeholder="Dégradation, fraude, comportement inapproprié…"
                rows={2}
                style={{
                  width: '100%', boxSizing: 'border-box' as const,
                  padding: '7px 10px', fontSize: '12px',
                  fontFamily: 'inherit', color: 'var(--text)',
                  background: 'var(--surface)',
                  border: '1px solid var(--border)', borderRadius: '7px', outline: 'none',
                  resize: 'vertical' as const, marginBottom: '8px',
                }}
              />
              <div style={{ display: 'flex', gap: '6px', justifyContent: 'flex-end' }}>
                <button
                  onClick={() => { setShowBlockDialog(false); setBloqueMotif('') }}
                  style={{ padding: '5px 10px', fontSize: '12px', background: 'transparent', color: 'var(--text-2)', border: '1px solid var(--border)', borderRadius: '7px', cursor: 'pointer', fontFamily: 'inherit' }}
                >
                  Annuler
                </button>
                <button
                  onClick={handleBlockConfirm}
                  style={{ padding: '5px 12px', fontSize: '12px', fontWeight: 600, background: 'var(--danger)', color: '#fff', border: 'none', borderRadius: '7px', cursor: 'pointer', fontFamily: 'inherit' }}
                >
                  Confirmer le blocage
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

        </div>
        {/* ─── Colonne droite ─── */}
        <div style={s.rightColumn}>

      {/* Séjours */}
      <div style={s.section} className="fade-up">
        <div style={s.sectionHeader}>
          <div style={s.sectionTitle}>
            <CalendarBlank size={16} color="var(--text-3)" />
            Séjours ({sejours.length})
          </div>
          <button onClick={openAddSejour} className="btn-primary" style={{ padding: '7px 14px', fontSize: '13px' }}>
            <Plus size={14} weight="bold" />
            Ajouter
          </button>
        </div>

        {sejours.length === 0 && (
          <p style={{ ...s.notesText, textAlign: 'center', padding: '24px 0' }}>
            <em style={{ color: 'var(--text-muted)' }}>Aucun séjour enregistré.</em>
          </p>
        )}

        <div style={s.sejourList}>
          {sejours.map(sj => {
            const ct = CONTRAT_LABELS[sj.contrat_statut]
            const n = nights(sj.date_arrivee, sj.date_depart)
            const isExpanded = expandedSejourId === sj.id
            const cl = checklistData[sj.id]
            const phases = getChecklistPhases(sj.contrat_plateforme)
            const phaseKeys = phases.flatMap(p => p.items).map(it => it.key)
            const clTotal = phaseKeys.length
            const doneCount = cl ? phaseKeys.filter(k => cl.items[k]).length : 0
            const pct = cl && clTotal > 0 ? Math.round((doneCount / clTotal) * 100) : 0
            // Détermine le pays du logement de ce séjour (pour l'alerte voyageur étranger)
            const sejourLogement = sj.logement ? logements.find(l => l.nom === sj.logement) : undefined
            const sejourLogementPays = sejourLogement?.pays ?? 'FR'
            const isCancelled = !!sj.annule_at

            return (
              <div key={sj.id}>
              <div style={{ ...s.sejourCard, ...(isCancelled ? { opacity: 0.75 } : {}) }} className="jm-sejour-row">
                {/* Ligne 1 : dates, nuits, état, menu */}
                <div style={s.sejourTop}>
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <div style={{ ...s.sejourDates, ...(isCancelled ? { textDecoration: 'line-through' } : {}) }}>
                      {formatDate(sj.date_arrivee)} <span style={{ color: 'var(--text-3)', fontWeight: 400 }}>au</span> {formatDate(sj.date_depart)}
                    </div>
                    <div style={s.sejourMeta}>
                      <span style={s.nightsBadge}>{n} nuit{n > 1 ? 's' : ''}</span>
                      {sj.logement && <span style={s.metaChip}><House size={12} weight="fill" /> {sj.logement}</span>}
                      {sj.montant != null && <span style={s.metaChip}><CurrencyEur size={12} /> {sj.montant.toLocaleString('fr-FR')} €</span>}
                      {isCancelled ? (
                        <span style={{ ...s.metaChip, color: 'var(--danger)', background: 'color-mix(in srgb, var(--danger) 8%, transparent)', border: '1px solid color-mix(in srgb, var(--danger) 25%, transparent)' }}>
                          <Prohibit size={12} /> Annulé le {formatDate(sj.annule_at!.slice(0, 10))}
                        </span>
                      ) : (
                        <span style={{ ...s.metaChip, color: ct.color, background: ct.bg }}>
                          <Seal size={12} weight="fill" />
                          {sj.contrat_plateforme && PLATFORM_LABELS[sj.contrat_plateforme as PlatformKey]
                            ? `Contrat ${PLATFORM_LABELS[sj.contrat_plateforme as PlatformKey].label}`
                            : `Contrat : ${ct.label.toLowerCase()}`}
                        </span>
                      )}
                    </div>
                  </div>
                  <div style={{ position: 'relative', flexShrink: 0 }} data-sejour-menu>
                    <button
                      type="button"
                      onClick={() => setMenuSejourId(menuSejourId === sj.id ? null : sj.id)}
                      style={s.kebab}
                      aria-label="Autres actions du séjour"
                      aria-expanded={menuSejourId === sj.id}
                    >
                      <DotsThreeVertical size={18} weight="bold" />
                    </button>
                    {menuSejourId === sj.id && (
                      <div style={s.kebabMenu} role="menu">
                        {isCancelled ? (
                          <button type="button" role="menuitem" style={s.kebabItem} onClick={() => { setMenuSejourId(null); handleRestoreSejour(sj.id) }}>
                            <ArrowCounterClockwise size={15} /> Rétablir le séjour
                          </button>
                        ) : (
                          <>
                            <button type="button" role="menuitem" style={s.kebabItem} onClick={() => { setMenuSejourId(null); openEditSejour(sj) }}>
                              <Pencil size={15} /> Modifier le séjour
                            </button>
                            <button type="button" role="menuitem" style={{ ...s.kebabItem, color: 'var(--ton-ambre-fonce)' }} onClick={() => { setMenuSejourId(null); handleCancelSejour(sj.id) }}>
                              <Prohibit size={15} /> Annuler le séjour (garde l&apos;historique)
                            </button>
                          </>
                        )}
                        <button type="button" role="menuitem" style={{ ...s.kebabItem, color: 'var(--danger)' }} onClick={() => { setMenuSejourId(null); handleDeleteSejour(sj.id) }}>
                          <Trash size={15} /> Supprimer définitivement
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                {/* Ligne 2 : actions, regroupées par usage */}
                {isCancelled ? (
                  <div style={s.sejourActions}>
                    <button onClick={() => handleRestoreSejour(sj.id)} style={s.actPrimary} title="Rétablir ce séjour (il réintègre le calendrier, le CA et les déclarations)">
                      <ArrowCounterClockwise size={14} weight="bold" /> Rétablir
                    </button>
                  </div>
                ) : (
                  <div style={s.sejourActions}>
                    <div style={s.actGroup}>
                      {sj.contrat_plateforme ? (
                        <span style={s.platformNote}>
                          <Lock size={13} /> Contrat et paiement gérés par {PLATFORM_LABELS[sj.contrat_plateforme as PlatformKey]?.label ?? 'la plateforme'}
                        </span>
                      ) : isDecouverte ? (
                        <Link href="/dashboard/abonnement#offre-standard" style={{ ...s.actSecondary, textDecoration: 'none' }} title="Contrats disponibles en Standard">
                          <Lock size={14} /> Contrat en Standard
                        </Link>
                      ) : (
                        <>
                          <button
                            onClick={() => handleContractClick(sj)}
                            style={s.actPrimary}
                            disabled={contractLoading === sj.id}
                          >
                            <FileText size={14} weight="fill" />
                            {contractLoading === sj.id ? '…' : sj.contrat_statut === 'nouveau' ? 'Créer le contrat' : 'Voir le contrat'}
                          </button>
                          {sj.contrat_statut === 'signe' && (
                            <>
                              <button onClick={() => openDepositModal(sj.id)} disabled={depositLoading === sj.id} style={s.actSecondary}>
                                <CreditCard size={14} /> {depositLoading === sj.id ? '…' : 'Loyer et caution'}
                              </button>
                              <button onClick={() => setInvoiceSejour(sj)} style={s.actSecondary}>
                                <Receipt size={14} /> Facture
                              </button>
                              {sj.contrat_lien && (
                                <button
                                  onClick={() => {
                                    // Le PrintButton sur /sign/[token] détecte ?print=1
                                    const sep = sj.contrat_lien!.includes('?') ? '&' : '?'
                                    window.open(sj.contrat_lien + sep + 'print=1', '_blank', 'noopener,noreferrer')
                                  }}
                                  style={s.actSecondary}
                                  title="Télécharger le contrat signé en PDF"
                                >
                                  <DownloadSimple size={14} /> PDF
                                </button>
                              )}
                            </>
                          )}
                        </>
                      )}
                    </div>
                    <div style={s.actGroup}>
                      <button
                        onClick={() => toggleChecklist(sj.id)}
                        disabled={checklistLoading === sj.id}
                        style={{ ...s.actGhost, ...(isExpanded ? s.actGhostOn : {}) }}
                        aria-expanded={isExpanded}
                      >
                        <ListChecks size={14} />
                        {checklistLoading === sj.id ? '…' : cl ? `Checklist ${doneCount}/${clTotal}` : 'Checklist'}
                      </button>
                      {(() => {
                        const incExpanded = expandedIncidentsSejourId === sj.id
                        const counts = incidentCounts[sj.id]
                        const hasOpen = (counts?.open ?? 0) > 0
                        const total = counts?.total ?? 0
                        return (
                          <button
                            onClick={() => setExpandedIncidentsSejourId(incExpanded ? null : sj.id)}
                            style={{
                              ...s.actGhost,
                              ...(incExpanded ? s.actGhostOn : {}),
                              ...(hasOpen ? { color: 'var(--danger)', border: '1px solid color-mix(in srgb, var(--danger) 40%, transparent)' } : {}),
                            }}
                            aria-expanded={incExpanded}
                          >
                            <Bandaids size={14} />
                            {total > 0 ? `Incidents · ${total}` : 'Incidents'}
                          </button>
                        )
                      })()}
                    </div>
                  </div>
                )}
              </div>

              {/* Alerte légale voyageur étranger (SIBA PT, fiche police FR, etc.)
                  — pas pour un séjour annulé : plus rien à déclarer. */}
              {!isCancelled && declarationStatutBySejour[sj.id] !== 'ignoree' && (
                <ForeignGuestAlert
                  logementPays={sejourLogementPays}
                  voyageurNationalite={voyageur.nationalite}
                  dateArrivee={sj.date_arrivee}
                  voyageurNom={`${voyageur.prenom} ${voyageur.nom}`}
                  declared={declarationStatutBySejour[sj.id] === 'faite'}
                />
              )}

              {/* ── Checklist panel ────────────────────────────── */}
              {isExpanded && (
                <div style={s.clPanel}>
                  {cl === undefined ? (
                    <p style={s.clEmpty}>Chargement…</p>
                  ) : (() => {
                    const barColor = pct === 100 ? 'var(--accent-text)' : pct >= 50 ? '#B7791F' : 'var(--danger-text)'
                    return (
                      <>
                        {/* Progress bar */}
                        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '16px' }}>
                          <div style={{ flex: 1, height: '5px', background: 'var(--border)', borderRadius: '10px', overflow: 'hidden' }}>
                            <div style={{ height: '100%', width: `${pct}%`, background: barColor, borderRadius: '10px', transition: 'width 0.3s' }} />
                          </div>
                          <span style={{ fontSize: '12px', fontWeight: 600, color: barColor, whiteSpace: 'nowrap' }}>
                            {doneCount}/{clTotal} complétés
                          </span>
                        </div>

                        {/* Phases */}
                        {phases.map(phase => {
                          const phaseDone = phase.items.filter(it => cl.items[it.key]).length
                          return (
                            <div key={phase.label} style={{ marginBottom: '14px' }}>
                              <div style={s.clPhaseLabel}>
                                {phase.label}
                                <span style={{ ...s.clPhaseBadge, color: phaseDone === phase.items.length ? 'var(--accent-text)' : 'var(--text-muted)' }}>
                                  {phaseDone}/{phase.items.length}
                                </span>
                              </div>
                              <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                                {phase.items.map(it => {
                                  const checked = !!cl.items[it.key]
                                  return (
                                    <button
                                      key={it.key}
                                      onClick={() => handleChecklistToggle(sj.id, cl.contractId, it.key, !checked)}
                                      style={{ ...s.clItem, ...(checked ? s.clItemDone : {}) }}
                                    >
                                      {checked
                                        ? <CheckSquare size={15} color="var(--accent-text)" weight="fill" style={{ flexShrink: 0 }} />
                                        : <Square size={15} color="var(--text-muted)" style={{ flexShrink: 0 }} />}
                                      <span style={{ textDecoration: checked ? 'line-through' : 'none', color: checked ? 'var(--text-muted)' : 'var(--text-2)' }}>
                                        {it.label}
                                      </span>
                                    </button>
                                  )
                                })}
                              </div>
                            </div>
                          )
                        })}
                      </>
                    )
                  })()}
                </div>
              )}

              {/* ── Incidents panel ────────────────────────────── */}
              <IncidentsPanel
                sejourId={sj.id}
                voyageurId={voyageur.id}
                open={expandedIncidentsSejourId === sj.id}
                onCountChange={(open, total) => {
                  setIncidentCounts(prev => ({ ...prev, [sj.id]: { open, total } }))
                }}
              />
              </div>
            )
          })}
        </div>
      </div>

      {/* ── Timeline ── */}
      {timeline.length > 0 && (
        <div style={s.section} className="fade-up">
          <div style={s.sectionHeader}>
            <div style={s.sectionTitle}>
              <ClockCounterClockwise size={16} color="var(--accent-text)" />
              Historique
            </div>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column' as const, gap: '0' }}>
            {timeline.map((ev, i) => {
              const opacity = 1
              const accent = ev.tone === 'past' ? 'var(--text-3)' : 'var(--accent-text)'
              return (
                <div key={i} style={{ display: 'flex', gap: '12px', opacity, padding: '8px 0', borderBottom: i < timeline.length - 1 ? '1px dashed var(--border)' : 'none' }}>
                  <div style={{ display: 'flex', flexDirection: 'column' as const, alignItems: 'center', gap: '4px', flexShrink: 0, position: 'relative' as const }}>
                    <span style={{ width: 28, height: 28, borderRadius: 9, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', background: ev.tone === 'past' ? 'var(--bg-2)' : 'var(--accent-bg)', color: ev.icon === 'annule' ? 'var(--danger)' : ev.tone === 'past' ? 'var(--text-3)' : 'var(--accent-text)' }}>
                      {ev.icon === 'annule' ? <Prohibit size={15} /> : ev.icon === 'signe' ? <PenNib size={15} /> : ev.icon === 'envoye' ? <PaperPlaneTilt size={15} /> : ev.icon === 'arrivee' ? <SignIn size={15} /> : ev.icon === 'depart' ? <SignOut size={15} /> : <UserPlus size={15} />}
                    </span>
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: '11px', fontWeight: 600, color: accent, letterSpacing: '0.3px', textTransform: 'uppercase' as const, marginBottom: '2px' }}>
                      {formatDate(ev.date)}
                    </div>
                    <div style={{ fontSize: '13px', color: 'var(--text)', fontWeight: 500 }}>{ev.label}</div>
                    {ev.subtitle && (
                      <div style={{ fontSize: '11.5px', color: 'var(--text-muted)', marginTop: '1px' }}>{ev.subtitle}</div>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      )}

        </div>
      </div>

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
  page: { padding: '20px var(--dash-page-px) 48px', width: '100%' },
  layoutGrid: {
    display: 'grid',
    gridTemplateColumns: 'minmax(0, 1fr) minmax(300px, 400px)',
    gap: '20px',
    alignItems: 'flex-start',
  },
  leftColumn: {
    display: 'flex', flexDirection: 'column' as const, gap: '16px', minWidth: 0, order: 2,
  },
  rightColumn: {
    display: 'flex', flexDirection: 'column' as const, gap: '16px',
    minWidth: 0, order: 1,
  },

  // Stats voyageur
  voyageurStats: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 150px), 1fr))',
    gap: '8px',
    marginTop: '12px',
    width: '100%',
  },
  voyageurStat: {
    background: 'var(--surface)', border: '1px solid var(--border)',
    borderRadius: '10px', padding: '10px 12px',
    display: 'flex', flexDirection: 'column' as const, gap: '2px',
  },
  voyageurStatLabel: {
    fontSize: '10px', fontWeight: 600, letterSpacing: '0.4px',
    textTransform: 'uppercase' as const, color: 'var(--text-muted)',
  },
  voyageurStatValue: {
    fontFamily: 'var(--font-fraunces), serif',
    fontSize: '17px', fontWeight: 500, color: 'var(--text)',
    lineHeight: 1.2,
  },
  statutBadge: {
    display: 'inline-flex', alignItems: 'center', gap: '5px',
    fontSize: '11px', fontWeight: 700, letterSpacing: '0.4px',
    textTransform: 'uppercase' as const,
    padding: '4px 10px', borderRadius: '100px', border: '1px solid',
  },
  backBtn: {
    display: 'inline-flex', alignItems: 'center', gap: '6px',
    background: 'none', border: 'none', cursor: 'pointer',
    fontSize: '13px', color: 'var(--text-3)', marginBottom: '20px',
    padding: '6px 0', transition: 'color 0.15s',
  },
  flagBanner: {
    display: 'flex', alignItems: 'flex-start', gap: '12px',
    background: 'color-mix(in srgb, var(--danger) 8%, transparent)', border: '1px solid color-mix(in srgb, var(--danger) 20%, transparent)',
    borderRadius: '12px', padding: '14px 18px',
    fontSize: '14px', color: 'var(--text-2)', lineHeight: 1.6,
    marginBottom: '20px',
  },
  profileCard: {
    display: 'flex', flexWrap: 'wrap' as const, alignItems: 'flex-start', gap: '18px 22px',
    padding: 'clamp(18px,2.6vw,28px)', borderRadius: '20px', marginBottom: '20px',
    background: 'linear-gradient(135deg, var(--accent-bg) 0%, rgba(99,214,131,0.10) 55%, rgba(255,213,107,0.14) 100%)',
    border: '1px solid var(--accent-border)',
  },
  bigAvatar: {
    width: '68px', height: '68px', borderRadius: '50%', flexShrink: 0,
    display: 'flex', alignItems: 'center', justifyContent: 'center',
  },
  bigAvatarText: {
    fontFamily: 'var(--font-fraunces), serif', fontSize: '28px', fontWeight: 600, color: '#fff',
  },
  profileInfo: { flex: '1 1 420px', minWidth: 0, display: 'flex', flexDirection: 'column' as const, alignItems: 'flex-start', gap: '8px' },
  profileNameRow: { display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' as const, justifyContent: 'flex-start' },
  profileName: {
    fontFamily: 'var(--font-fraunces), serif', fontSize: 'clamp(24px,2.6vw,32px)', letterSpacing: '-0.4px',
    fontWeight: 400, color: 'var(--text)', margin: 0,
  },
  profileEditForm: { display: 'flex', flexDirection: 'column' as const, gap: '12px', width: '100%' },
  profileEditRow: { display: 'flex', gap: '12px', flexWrap: 'wrap' as const },
  contactList: { display: 'flex', flexWrap: 'wrap' as const, gap: '14px', justifyContent: 'flex-start' },
  contactItem: {
    display: 'inline-flex', alignItems: 'center', gap: '6px',
    fontSize: '13px', color: 'var(--text-2)', textDecoration: 'none',
  },
  addFieldBtn: {
    display: 'inline-flex', alignItems: 'center', gap: '6px',
    background: 'none', border: '1px dashed var(--border)',
    borderRadius: '8px', padding: '4px 10px',
    fontSize: '12px', color: 'var(--text-muted)', cursor: 'pointer',
    transition: 'all 0.15s',
  },
  since: { fontSize: '12px', color: 'var(--text-muted)', marginTop: '4px' },

  section: {
    background: 'var(--surface)', border: '1px solid var(--border)',
    borderRadius: 'var(--r-xl, 18px)', padding: 'clamp(16px, 2.2vw, 22px)', marginBottom: '16px',
  },
  sectionHeader: {
    display: 'flex', alignItems: 'center', justifyContent: 'space-between',
    marginBottom: '14px',
  },
  sectionTitle: {
    display: 'flex', alignItems: 'center', gap: '8px',
    fontFamily: 'var(--font-fraunces), serif', fontSize: '17px', fontWeight: 500, color: 'var(--text)',
  },
  editBtn: {
    display: 'flex', alignItems: 'center', gap: '5px',
    background: 'none', border: 'none', cursor: 'pointer',
    fontSize: '12px', color: 'var(--text-muted)',
  },
  reportBtn: {
    display: 'inline-flex', alignItems: 'center', gap: '5px',
    background: 'color-mix(in srgb, var(--danger) 8%, transparent)', border: '1px solid color-mix(in srgb, var(--danger) 20%, transparent)',
    borderRadius: '8px', padding: '4px 10px',
    fontSize: '12px', color: 'var(--danger)', cursor: 'pointer',
    transition: 'all 0.15s',
  },
  testimonyBtn: {
    display: 'inline-flex', alignItems: 'center', gap: '5px',
    background: 'var(--accent-bg)', border: '1px solid color-mix(in srgb, var(--accent-text) 20%, transparent)',
    borderRadius: '8px', padding: '4px 10px',
    fontSize: '12px', color: 'var(--accent-text)', cursor: 'pointer',
    transition: 'all 0.15s',
  },
  notesText: { fontSize: '14px', color: 'var(--text-2)', lineHeight: 1.7, margin: 0 },
  notesTextarea: {
    width: '100%', boxSizing: 'border-box',
    background: 'var(--bg)', border: '1px solid var(--border)',
    borderRadius: '10px', padding: '10px 12px',
    fontSize: '14px', color: 'var(--text)',
    fontFamily: 'inherit', resize: 'vertical',
  },

  sejourList: { display: 'flex', flexDirection: 'column', gap: 'var(--s-3)' },
  sejourCard: {
    display: 'flex', flexDirection: 'column', gap: '12px',
    background: 'var(--bg)', border: '1px solid var(--border)',
    borderRadius: '16px', padding: '14px 16px',
  },
  sejourTop: { display: 'flex', alignItems: 'flex-start', gap: '12px' },
  sejourActions: {
    display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '8px',
    paddingTop: '12px', borderTop: '1px solid var(--border)',
  },
  actGroup: { display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '6px' },
  actPrimary: {
    display: 'inline-flex', alignItems: 'center', gap: '6px', padding: '8px 13px', borderRadius: '10px',
    background: 'var(--accent-text)', color: 'var(--bg)', border: '1px solid var(--accent-text)',
    fontSize: '13px', fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit', whiteSpace: 'nowrap',
  },
  actSecondary: {
    display: 'inline-flex', alignItems: 'center', gap: '6px', padding: '8px 12px', borderRadius: '10px',
    background: 'var(--surface)', color: 'var(--accent-text)', border: '1px solid var(--accent-border)',
    fontSize: '13px', fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit', whiteSpace: 'nowrap',
  },
  actGhost: {
    display: 'inline-flex', alignItems: 'center', gap: '6px', padding: '8px 11px', borderRadius: '10px',
    background: 'transparent', color: 'var(--text-2)', border: '1px solid var(--border)',
    fontSize: '13px', fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit', whiteSpace: 'nowrap',
  },
  actGhostOn: { background: 'var(--accent-bg)', color: 'var(--accent-text)', border: '1px solid var(--accent-border)' },
  platformNote: { display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '12.5px', color: 'var(--text-3)' },
  kebab: {
    width: '34px', height: '34px', borderRadius: '10px', border: '1px solid var(--border)', background: 'var(--surface)',
    color: 'var(--text-2)', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
  },
  kebabMenu: {
    position: 'absolute', right: 0, top: 'calc(100% + 6px)', zIndex: 30, minWidth: '250px',
    background: 'var(--bg-2)', border: '1px solid var(--border-2)', borderRadius: '12px',
    boxShadow: '0 12px 32px rgba(0,0,0,0.16)', padding: '6px', display: 'flex', flexDirection: 'column',
  },
  kebabItem: {
    display: 'flex', alignItems: 'center', gap: '9px', padding: '10px 10px', borderRadius: '8px', border: 'none',
    background: 'transparent', color: 'var(--text)', fontSize: '13.5px', fontWeight: 500, cursor: 'pointer',
    fontFamily: 'inherit', textAlign: 'left',
  },
  sejourLeft: { flex: '1 1 260px', minWidth: 0 },
  sejourDates: {
    fontFamily: 'var(--font-fraunces), serif', fontSize: '17px', fontWeight: 500, color: 'var(--text)',
    marginBottom: '8px', letterSpacing: '-0.2px',
  },
  nightsBadge: {
    background: 'var(--accent-bg)', border: '1px solid var(--accent-border)',
    borderRadius: 'var(--r-pill)', padding: '2px 9px',
    fontSize: 'var(--t-xs)', fontWeight: 600, color: 'var(--accent-text)',
    whiteSpace: 'nowrap', flexShrink: 0,
  },
  sejourMeta: { display: 'flex', flexWrap: 'wrap', gap: 'var(--s-2)' },
  metaChip: {
    display: 'inline-flex', alignItems: 'center', gap: 'var(--s-1)',
    background: 'var(--surface)', border: '1px solid var(--border)',
    borderRadius: 'var(--r-pill)', padding: '3px 10px',
    fontSize: 'var(--t-xs)', color: 'var(--text-2)',
    transition: 'background var(--d-base) var(--ease-smooth)',
  },
  sejourActionBtn: {
    background: 'transparent', border: '1px solid var(--border)', cursor: 'pointer',
    color: 'var(--text-muted)', padding: '6px', borderRadius: 'var(--r-sm)',
    transition: 'background var(--d-base) var(--ease-smooth), color var(--d-base) var(--ease-smooth), border-color var(--d-base) var(--ease-smooth), transform var(--d-base) var(--ease-spring)',
    display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
  },
  contractBtn: {
    display: 'inline-flex', alignItems: 'center', gap: 'var(--s-1)',
    background: 'var(--accent-bg)', border: '1px solid var(--accent-border)',
    borderRadius: 'var(--r-sm)', padding: '6px 12px',
    fontSize: 'var(--t-xs)', fontWeight: 600, color: 'var(--accent-text)',
    cursor: 'pointer',
    transition: 'background var(--d-base) var(--ease-smooth), border-color var(--d-base) var(--ease-smooth), transform var(--d-base) var(--ease-spring)',
    flexShrink: 0,
  },
  depositBtn: {
    display: 'inline-flex', alignItems: 'center', gap: 'var(--s-1)',
    background: 'var(--accent-bg)', border: '1px solid var(--accent-border)',
    borderRadius: 'var(--r-sm)', padding: '6px 12px',
    fontSize: 'var(--t-xs)', fontWeight: 600, color: 'var(--accent-text)',
    cursor: 'pointer',
    transition: 'background var(--d-base) var(--ease-smooth), border-color var(--d-base) var(--ease-smooth), transform var(--d-base) var(--ease-spring)',
    flexShrink: 0,
  },
  checklistBtn: {
    display: 'inline-flex', alignItems: 'center', gap: '5px',
    background: 'var(--accent-bg)', border: '1px solid var(--accent-border)',
    borderRadius: 'var(--r-sm)', padding: '6px 12px',
    fontSize: 'var(--t-xs)', fontWeight: 600, color: 'var(--text-muted)',
    cursor: 'pointer',
    transition: 'background var(--d-base) var(--ease-smooth), border-color var(--d-base) var(--ease-smooth), color var(--d-base) var(--ease-smooth), transform var(--d-base) var(--ease-spring)',
    flexShrink: 0,
  },
  checklistBtnActive: {
    background: 'var(--accent-bg)', border: '1px solid var(--accent-text)', color: 'var(--accent-text)',
  },
  clPanel: {
    margin: '0 0 8px 0', padding: '18px 20px',
    background: 'rgba(0,76,63,0.06)', border: '1px solid color-mix(in srgb, var(--accent-text) 12%, transparent)',
    borderTop: 'none', borderRadius: '0 0 12px 12px',
  },
  clEmpty: { fontSize: '13px', color: 'var(--text-muted)', margin: 0, fontStyle: 'italic' },
  clPhaseLabel: {
    fontSize: '10px', fontWeight: 700, letterSpacing: '0.5px', textTransform: 'uppercase' as const,
    color: 'var(--text-3)', marginBottom: '6px',
    display: 'flex', alignItems: 'center', justifyContent: 'space-between',
  },
  clPhaseBadge: { fontSize: '10px', fontWeight: 600 },
  clItem: {
    display: 'flex', alignItems: 'center', gap: '9px', width: '100%',
    background: 'none', border: 'none', cursor: 'pointer', textAlign: 'left' as const,
    padding: '5px 6px', borderRadius: '7px', transition: 'background 0.12s',
    fontSize: '13px',
  },
  clItemDone: { background: 'color-mix(in srgb, var(--accent-text) 6%, transparent)' },

  /* Modal */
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
  formRow: { display: 'flex', gap: '14px' },
  field: { flex: 1, display: 'flex', flexDirection: 'column', gap: '6px' },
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
