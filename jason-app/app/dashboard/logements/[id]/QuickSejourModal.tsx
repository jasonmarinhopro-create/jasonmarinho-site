'use client'

import { RuleSource } from '@/components/finances/FiscalGuide'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import { AddressBook, ArrowRight, Check, EnvelopeSimple, Globe, MagnifyingGlass, MoonStars, Phone, User, UserPlus } from '@phosphor-icons/react/dist/ssr'
import { Erreur, Fenetre, Grand, Jour, Lieu, Ligne } from '@/components/mf/form'
import { useConfirm } from '@/components/ui/ConfirmDialog'
import { addVoyageur, addSejour, verifierDates } from '@/app/dashboard/voyageurs/actions'
import NationaliteInput from '@/app/dashboard/voyageurs/NationaliteInput'

export type VoyageurOption = {
  id: string
  prenom: string
  nom: string
  email: string | null
  telephone: string | null
}

interface Props {
  /** Logement imposé (fiche logement). Sinon l'hôte choisit dans `logements`. */
  logementId?: string
  logementNom?: string
  /** Choix du logement (page Contrats & paiements). */
  logements?: Array<{ id: string; nom: string }>
  voyageurs: VoyageurOption[]
  onClose: () => void
  /** Ne propose que « Créer + contrat » (depuis « Nouveau contrat »). */
  contractOnly?: boolean
  /** Dates et logement préremplis (réservation Airbnb/Booking synchronisée). */
  defaults?: { logementNom?: string; dateArrivee?: string; dateDepart?: string }
  /**
   * Réservation venue d'une plateforme : le séjour est enregistré comme
   * « contrat géré par la plateforme » (pas de contrat ni de paiement proposé),
   * pour rattacher le voyageur (déclaration, carnet). Mes réservations, sept. 2026.
   */
  platform?: 'airbnb' | 'booking' | 'vrbo'
  /** Sans contrat : rester sur la page (ajout depuis l'Accueil) au lieu d'ouvrir la fiche voyageur. */
  onSaved?: () => void
}

const PLATFORM_NAMES = { airbnb: 'Airbnb', booking: 'Booking', vrbo: 'Vrbo' } as const

type Mode = 'existing' | 'new'

export default function QuickSejourModal({ logementNom: fixedLogementNom, logements = [], voyageurs, onClose, contractOnly = false, defaults, platform, onSaved }: Props) {
  const router = useRouter()
  const [mode, setMode] = useState<Mode>(voyageurs.length > 0 ? 'existing' : 'new')
  const [search, setSearch] = useState('')
  const [selectedVoyageurId, setSelectedVoyageurId] = useState<string | null>(null)

  const [newPrenom, setNewPrenom] = useState('')
  const [newNom, setNewNom] = useState('')
  const [newEmail, setNewEmail] = useState('')
  const [newTel, setNewTel] = useState('')
  const [newNationalite, setNewNationalite] = useState('')

  const [chosenLogement, setChosenLogement] = useState(defaults?.logementNom ?? (logements.length === 1 ? logements[0].nom : ''))
  const logementNom = fixedLogementNom ?? chosenLogement
  const [dateArrivee, setDateArrivee] = useState(defaults?.dateArrivee ?? '')
  const [dateDepart, setDateDepart] = useState(defaults?.dateDepart ?? '')
  const [montant, setMontant] = useState('')

  const [submitting, setSubmitting] = useState<null | 'sejour' | 'sejour-contract'>(null)
  const [error, setError] = useState<string | null>(null)
  const [essaye, setEssaye] = useState(false)

  // Fermeture protégée (05/10/2026, Jason : « à peine je clique sur le côté,
  // ça ferme tout ») : plus de fermeture au clic à côté, et Échap / croix /
  // Annuler demandent confirmation dès qu'une saisie serait perdue
  const { confirm, dialog } = useConfirm()
  const dirty = !!(selectedVoyageurId || newPrenom || newNom || newEmail || newTel || newNationalite || montant
    || (!fixedLogementNom && chosenLogement !== (defaults?.logementNom ?? (logements.length === 1 ? logements[0].nom : '')))
    || dateArrivee !== (defaults?.dateArrivee ?? '') || dateDepart !== (defaults?.dateDepart ?? ''))
  const requestClose = useCallback(async () => {
    if (submitting) return
    if (dirty && !(await confirm({
      title: 'Fermer sans enregistrer ?',
      message: 'Ce que tu as saisi pour cette réservation sera perdu.',
      confirmLabel: 'Fermer sans enregistrer',
      danger: true,
    }))) return
    onClose()
  }, [dirty, submitting, confirm, onClose])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.preventDefault(); requestClose() } }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [requestClose])

  const filtered = useMemo(() => {
    if (!search.trim()) return voyageurs.slice(0, 8)
    const q = search.toLowerCase()
    return voyageurs.filter(v =>
      v.prenom.toLowerCase().includes(q) ||
      v.nom.toLowerCase().includes(q) ||
      v.email?.toLowerCase().includes(q),
    ).slice(0, 8)
  }, [voyageurs, search])

  const datesValid = !!dateArrivee && !!dateDepart && dateArrivee <= dateDepart
  const voyageurValid = mode === 'existing'
    ? !!selectedVoyageurId
    : !!newPrenom.trim() && !!newNom.trim()

  const canSubmit = datesValid && voyageurValid && !!logementNom && submitting === null
  const nights = datesValid
    ? Math.round((Date.parse(`${dateDepart}T12:00:00Z`) - Date.parse(`${dateArrivee}T12:00:00Z`)) / 86400000)
    : 0
  const montantNum = montant.trim() ? Number(montant.replace(',', '.')) : NaN
  const missing = [
    !voyageurValid && (mode === 'existing' ? 'le voyageur' : 'son prénom et son nom'),
    !logementNom && 'le logement',
    !datesValid && (dateArrivee && dateDepart ? 'des dates valides' : 'les dates'),
  ].filter(Boolean) as string[]

  // Dates déjà prises : dit tout de suite, avant de créer le voyageur
  const [refus, setRefus] = useState<string | null>(null)
  useEffect(() => {
    setRefus(null)
    if (!logementNom || !dateArrivee || !dateDepart || dateDepart <= dateArrivee) return
    let actif = true
    verifierDates({ logement: logementNom, date_arrivee: dateArrivee, date_depart: dateDepart, contrat_plateforme: platform })
      .then(m => { if (actif) setRefus(m) }).catch(() => {})
    return () => { actif = false }
  }, [logementNom, dateArrivee, dateDepart, platform])

  async function ensureVoyageurId(): Promise<string | null> {
    if (mode === 'existing') return selectedVoyageurId
    const res = await addVoyageur({
      prenom: newPrenom.trim(),
      nom: newNom.trim(),
      email: newEmail.trim() || undefined,
      telephone: newTel.trim() || undefined,
      nationalite: newNationalite || null,
      ...(platform ? { source: platform } : {}),
    })
    if (res.error || !res.id) {
      setError(res.error ?? 'Impossible de créer le voyageur')
      return null
    }
    return res.id
  }

  async function handleSubmit(withContract: boolean) {
    if (!canSubmit) { setEssaye(true); return }
    setSubmitting(withContract ? 'sejour-contract' : 'sejour')
    setError(null)

    try {
      const pris = await verifierDates({ logement: logementNom, date_arrivee: dateArrivee, date_depart: dateDepart, contrat_plateforme: platform })
      if (pris) { setRefus(pris); setSubmitting(null); return }
      const voyageurId = await ensureVoyageurId()
      if (!voyageurId) { setSubmitting(null); return }

      const montantNum = montant.trim() ? parseFloat(montant.replace(',', '.')) : null
      const sejourRes = await addSejour({
        voyageur_id: voyageurId,
        logement: logementNom,
        date_arrivee: dateArrivee,
        date_depart: dateDepart,
        montant: Number.isFinite(montantNum) ? montantNum : null,
        // Plateforme : contrat et paiement gérés par Airbnb/Booking
        ...(platform
          ? { contrat_statut: 'signe' as const, contrat_plateforme: platform }
          : { contrat_statut: 'nouveau' as const }),
      })
      if (sejourRes.error || !sejourRes.id) {
        setError(sejourRes.error ?? 'Impossible de créer le séjour')
        setSubmitting(null)
        return
      }

      if (withContract) {
        router.push(`/dashboard/voyageurs/${voyageurId}?contract=${sejourRes.id}`)
      } else if (onSaved) {
        onSaved()
        router.refresh()
      } else {
        router.push(`/dashboard/voyageurs/${voyageurId}`)
      }
    } catch (e: any) {
      setError(e?.message ?? 'Erreur inattendue')
      setSubmitting(null)
    }
  }

  const frDay = (iso: string) => new Date(`${iso}T12:00:00Z`).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', timeZone: 'UTC' })
  const eur = (n: number) => n.toLocaleString('fr-FR', { minimumFractionDigits: 0, maximumFractionDigits: 2 })
  const occupe = submitting !== null

  return (
    <>
    <Fenetre width={960} onClose={requestClose}
      title={platform ? `Ton voyageur ${PLATFORM_NAMES[platform]}` : contractOnly ? 'Une réservation directe' : 'Une réservation'}
      sous={platform
        ? 'Son nom et sa nationalité suffisent pour préparer sa déclaration et garder le contact.'
        : 'Qui vient, et quand. Le contrat reprend ensuite tout ça.'}>
      <form noValidate onSubmit={e => { e.preventDefault(); if (!occupe) handleSubmit(!platform) }}>
        <div className="fm-2">
          <div>
            <h3>Qui vient ?</h3>
            {voyageurs.length > 0 && (
              <div className="mf-seg">
                <button type="button" className={mode === 'existing' ? 'on' : ''} aria-pressed={mode === 'existing'} onClick={() => setMode('existing')}><AddressBook size={17} />Mon carnet</button>
                <button type="button" className={mode === 'new' ? 'on' : ''} aria-pressed={mode === 'new'} onClick={() => setMode('new')}><UserPlus size={17} />Nouveau</button>
              </div>
            )}
            {mode === 'existing' ? (
              <>
                <Ligne Icon={MagnifyingGlass} label="Chercher"><input value={search} onChange={e => setSearch(e.target.value)} placeholder="Prénom, nom ou e-mail" /></Ligne>
                {filtered.length === 0 && (
                  <div className="fm-a">Personne à ce nom.{' '}
                    <button type="button" className="mf-lk" onClick={() => { setMode('new'); const [p, ...n] = search.trim().split(/\s+/); setNewPrenom(p ?? ''); setNewNom(n.join(' ')) }}>Ajouter {search.trim()}</button>
                  </div>
                )}
                <div className="fm-v">
                  {filtered.map(v => {
                    const on = v.id === selectedVoyageurId
                    const meta = v.email && !/@guest\.(booking|airbnb)\.com$/i.test(v.email) ? v.email : v.telephone ?? v.email
                    return (
                      <button key={v.id} type="button" className={on ? 'on' : ''} aria-pressed={on} onClick={() => setSelectedVoyageurId(on ? null : v.id)}>
                        <i>{((v.prenom[0] ?? '') + (v.nom[0] ?? '')) || '?'}</i>
                        <span>{v.prenom} {v.nom}{meta && <small>{meta}</small>}</span>
                        {on && <Check size={17} weight="bold" />}
                      </button>
                    )
                  })}
                </div>
                {!search.trim() && voyageurs.length > filtered.length && <p className="fm-a">Tes {filtered.length} derniers voyageurs. Cherche pour retrouver les autres.</p>}
              </>
            ) : (
              <div className="fm">
                <Ligne Icon={User} label="Prénom"><input value={newPrenom} onChange={e => setNewPrenom(e.target.value)} autoFocus autoComplete="off" /></Ligne>
                <Ligne label="Nom"><input value={newNom} onChange={e => setNewNom(e.target.value)} autoComplete="off" /></Ligne>
                <Ligne Icon={EnvelopeSimple} label={platform ? 'E-mail' : 'E-mail, pour lui envoyer le contrat'} large><input type="email" inputMode="email" value={newEmail} onChange={e => setNewEmail(e.target.value)} placeholder="Facultatif" autoComplete="off" /></Ligne>
                <Ligne Icon={Phone} label="Téléphone" large><input type="tel" inputMode="tel" value={newTel} onChange={e => setNewTel(e.target.value)} placeholder="Facultatif" autoComplete="off" /></Ligne>
                <Ligne Icon={Globe} label="Nationalité, pour sa déclaration" large><NationaliteInput value={newNationalite || null} onChange={c => setNewNationalite(c ?? '')} ariaLabel="Nationalité" placeholder="Choisir un pays" /></Ligne>
              </div>
            )}
          </div>

          <div>
            <h3>{fixedLogementNom ? `Quand vient-il à ${fixedLogementNom} ?` : 'Où et quand ?'}</h3>
            <div className="fm">
              {!fixedLogementNom && (logements.length === 0
                ? <p className="fm-a">Ajoute d’abord ton logement dans Mes logements.</p>
                : <Lieu noms={logements.map(l => l.nom)} value={chosenLogement} onChange={setChosenLogement} />)}
              <Jour label="Arrivée" value={dateArrivee} placeholder="Choisir" onChange={v => { setDateArrivee(v); if (dateDepart && v && dateDepart < v) setDateDepart(v) }} />
              <Jour label="Départ" value={dateDepart} placeholder="Choisir" min={dateArrivee || undefined} onChange={setDateDepart} />
              {refus ? <Erreur>{refus}</Erreur> : datesValid && nights > 0 && <div className="fm-ok"><MoonStars size={20} /><span><b>{nights} nuit{nights > 1 ? 's' : ''}</b>, du {frDay(dateArrivee)} au {frDay(dateDepart)}</span></div>}
              <Grand xl large label="Prix du séjour, si tu le connais" value={null} onChange={() => {}} texte={{ value: montant, onChange: setMontant }}
                suffixe={Number.isFinite(montantNum) && montantNum > 0 && nights > 0 ? `soit ${eur(Math.round(montantNum / nights * 100) / 100)} € la nuit` : undefined} />
              {platform && <p className="fm-a">Écris le <b>montant brut</b> : les nuits et le ménage, avant la commission de la plateforme. C’est ce qui se déclare. <RuleSource k="brut" /></p>}
            </div>
          </div>
        </div>

        <div style={{ marginTop: 18 }}>
          {error ? <Erreur>{error}</Erreur> : essaye && missing.length > 0 && <Erreur>Il manque encore : {missing.join(', ')}.</Erreur>}
          <div className="fm-b">
            {platform
              ? <button type="submit" className="mf-cta" disabled={occupe || !!refus}>{occupe ? 'Enregistrement…' : 'Enregistrer le voyageur'}</button>
              : <button type="submit" className="mf-cta" disabled={occupe || !!refus}>{submitting === 'sejour-contract' ? 'Création…' : 'Continuer vers le contrat'}<ArrowRight size={16} weight="bold" /></button>}
            {!contractOnly && !platform && <button type="button" className="mf-lk" disabled={occupe || !!refus} onClick={() => handleSubmit(false)}>{submitting === 'sejour' ? 'Enregistrement…' : 'Enregistrer sans contrat'}</button>}
          </div>
        </div>
      </form>
    </Fenetre>
    {dialog}
    </>
  )
}
