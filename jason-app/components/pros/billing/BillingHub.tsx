'use client'

// Page « Devis » des pros, 04/10/2026, refaite le 23/12/2026 (maquette validée
// par Jason) : montant accepté en grand, devis en petites feuilles rangées en
// trois colonnes (En attente, Acceptés, Brouillons), relance sur la feuille.
// Décision de Jason : l'app fait les devis, la facture se fait ensuite dans un
// outil agréé (Tiime, Indy ou celui du pro, InvoicingCard).
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import Link from 'next/link'
import { CaretRight, Plus, MagnifyingGlass, Check, Bell, Archive, IdentificationCard, Receipt, X } from '@phosphor-icons/react/dist/ssr'
import InlineStyle from '@/components/ui/InlineStyle'
import { HH_CSS } from '@/app/dashboard/hub-css'
import { sendDocument } from '@/lib/pros/billing-actions'
import {
  displayStatus, missingProfileFields, sellerDisplayName, yearStats,
  type BillingProfile, type DisplayStatus, type ProDocument, type ProKind,
} from '@/lib/pros/billing'
import { PP_CSS } from '../pages-css'
import { FEUILLE_CSS } from '../feuille-css'
import { EcrireFeuille } from '../clients/ClientsFenetres'
import { messageClient } from '@/lib/pros/carnet'
import { METIERS } from '@/lib/pros/metiers'
import BillingSettings from './BillingSettings'
import InvoicingCard from './InvoicingCard'

const pl = (n: number) => (n > 1 ? 's' : '')
const euros = (n: number) => (Number(n) || 0).toLocaleString('fr-FR', { style: 'currency', currency: 'EUR', minimumFractionDigits: Number.isInteger(Number(n)) ? 0 : 2 })
/** Date seule (validité, émission) ou horodatage (acceptation, création) */
const jour = (iso: string) => new Date(iso.length === 10 ? `${iso}T12:00:00Z` : iso).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', timeZone: 'Europe/Paris' })
const somme = (l: ProDocument[]) => l.reduce((n, d) => n + d.total_ttc, 0)
const PAR_COLONNE = 2

// Devis d'exemple du compte neuf (montants fictifs, marqué « Exemple »)
const EXEMPLE: Record<ProKind, Array<[string, number]>> = {
  photographer: [['Shooting photo du logement', 190], ['Vidéo courte pour les réseaux', 120]],
  cleaner: [['Ménage de fin de séjour', 55], ['Gestion du linge, 2 lits', 24]],
  depannage: [['Déplacement', 30], ["Main-d'œuvre, 2 heures", 90]],
}

type Colonne = 'en_attente' | 'accepte' | 'brouillon'
const COLONNES: Array<{ k: Colonne; titre: string; point: string; vide: string }> = [
  { k: 'en_attente', titre: 'En attente', point: '#FFC93C', vide: 'Aucun devis sans réponse' },
  { k: 'accepte', titre: 'Acceptés', point: '#2E7A66', vide: 'Ton premier devis accepté arrivera ici' },
  { k: 'brouillon', titre: 'Brouillons', point: 'var(--text-3)', vide: '' },
]

export default function BillingHub({ kind, base, guideHref, docs, profile: initialProfile, profileSaved, today, tableMissing }: {
  kind: ProKind
  base: string
  guideHref: string
  docs: ProDocument[]
  profile: BillingProfile
  profileSaved: boolean
  today: string
  tableMissing: boolean
}) {
  const [profile, setProfile] = useState(initialProfile)
  const [saved, setSaved] = useState(profileSaved)
  const [showSettings, setShowSettings] = useState(false)
  const [factures, setFactures] = useState(false)
  const [q, setQ] = useState('')
  const [tout, setTout] = useState<Partial<Record<Colonne, true>>>({})
  const [voirClos, setVoirClos] = useState(false)
  const [relances, setRelances] = useState<Record<string, 'ok'>>({})
  const [erreur, setErreur] = useState('')
  const [aRelancer, setARelancer] = useState<ProDocument | null>(null)

  const stats = useMemo(() => yearStats(docs, today), [docs, today])
  const missing = missingProfileFields(saved ? profile : null)
  const mot = q.trim().toLowerCase()
  const rows = useMemo(() => docs
    .filter(d => !mot || `${d.number ?? ''} ${d.client_name ?? ''} ${d.title ?? ''}`.toLowerCase().includes(mot))
    .map(d => ({ d, st: displayStatus(d, today) })), [docs, today, mot])
  const de = (...st: DisplayStatus[]) => rows.filter(r => st.includes(r.st)).map(r => r.d)
  const clos = de('refuse', 'expire')
  const brouillons = docs.filter(d => d.status === 'brouillon').length
  const fermer = useCallback(() => setFactures(false), [])

  // Le pro voit et ajuste le texte ; l'app envoie l'e-mail avec le bouton du devis
  async function relancer(d: ProDocument, texte: string): Promise<string | null> {
    const res = await sendDocument(kind, d.id, true, texte).catch(() => ({ ok: false as const, error: 'Connexion impossible. Réessaie.' }))
    if (!res.ok) return res.error
    setRelances(r => ({ ...r, [d.id]: 'ok' }))
    return null
  }

  const cadre = (n: React.ReactNode) => (
    <div style={{ padding: '20px var(--dash-page-px) 48px', width: '100%' }}>
      <InlineStyle css={HH_CSS} />
      <InlineStyle css={PP_CSS} />
      <InlineStyle css={FEUILLE_CSS} />
      <div className="pp">{n}</div>
    </div>
  )

  if (tableMissing) return cadre(
    <section className="hh-c">
      <h1 className="hh-ct" style={{ margin: 0 }}>Les devis arrivent très bientôt</h1>
      <p className="hh-note">L’outil est prêt, il reste une mise à jour technique à faire de mon côté. Reviens dans quelques heures.</p>
    </section>
  )

  const feuille = (d: ProDocument, st: DisplayStatus) => (
    <div key={d.id} className={`pp-doc${st === 'brouillon' ? ' dr' : ''}`}>
      <small>{d.number ?? 'Pas encore envoyé'}{d.number && d.issue_date ? ` · ${jour(d.issue_date)}` : ''}</small>
      <Link href={`${base}/${d.id}`} prefetch={false}>{d.client_name || 'Client à renseigner'}</Link>
      {d.title && <small>{d.title}</small>}
      <div className="m">{euros(d.total_ttc)}</div>
      <div className="pp-docf">
        <span>
          {st === 'en_attente' ? (d.valid_until ? `Expire le ${jour(d.valid_until)}` : 'Sans réponse')
            : st === 'accepte' ? (d.accepted_at ? `Accepté le ${jour(d.accepted_at)}` : 'Accepté')
            : st === 'refuse' ? (d.refused_at ? `Refusé le ${jour(d.refused_at)}` : 'Refusé')
            : st === 'expire' ? `Expiré le ${jour(d.valid_until!)}` : `Commencé le ${jour(d.created_at)}`}
        </span>
        {st === 'en_attente' && d.client_email ? (
          relances[d.id] === 'ok' ? <span role="status"><Check size={13} weight="bold" style={{ verticalAlign: -2 }} /> Relancé</span>
            : <button type="button" className="hh-btn" onClick={() => setARelancer(d)}><Bell size={13} weight="bold" /> Relancer</button>
        ) : <CaretRight size={16} weight="bold" color="var(--text-3)" aria-hidden />}
      </div>
    </div>
  )

  const nomOutil = profile.invoicing_tool
  const reglages = (
    <div className="pp-two">
      <section className="hh-c pp-ifo">
        <span className={`hh-ic${missing.length ? ' y' : ''}`}><IdentificationCard size={18} weight="bold" /></span>
        <div>
          <div className="hh-ct">Mes infos sur les devis</div>
          <span className="hh-note">{missing.length ? `Il manque : ${missing.join(', ')}` : `${sellerDisplayName(profile)} · validité ${profile.quote_validity_days} jours`}</span>
        </div>
        <button type="button" className="pp-va" onClick={() => setShowSettings(true)} aria-label={missing.length ? 'Compléter mes infos' : 'Modifier mes infos'}><CaretRight size={18} weight="bold" /></button>
      </section>
      <section className="hh-c pp-ifo">
        <span className="hh-ic"><Receipt size={18} weight="bold" /></span>
        <div>
          <div className="hh-ct">{profile.has_invoicing_tool ? 'Tes factures' : 'Et pour les factures ?'}</div>
          <span className="hh-note">{profile.has_invoicing_tool ? `Fais-les dans ${nomOutil || 'ton outil habituel'}` : 'Tiime ou Indy, avec une offre gratuite · Liens affiliés'}</span>
        </div>
        <button type="button" data-apercu-ok className="pp-va" onClick={() => setFactures(true)} aria-label="Voir les outils de facturation"><CaretRight size={18} weight="bold" /></button>
      </section>
    </div>
  )

  const fenetres = (
    <>
      {aRelancer && (
        <EcrireFeuille client={{ nom: aRelancer.client_name || 'ton client', email: aRelancer.client_email, telephone: null }} sujet="Votre devis"
          depart={messageClient('devis', { logement: null }, METIERS[kind].slug as never, sellerDisplayName(profile), { montant: aRelancer.total_ttc, envoye: aRelancer.sent_at ?? aRelancer.issue_date })}
          envoyer={t => relancer(aRelancer, t)} onEnvoi={() => undefined} onClose={() => setARelancer(null)} />
      )}
      {showSettings && <BillingSettings kind={kind} initial={profile} onClose={() => setShowSettings(false)} onSaved={p => { setProfile(p); setSaved(true) }} />}
      {factures && (
        <Fenetre onClose={fermer}>
          <InvoicingCard nu kind={kind} hasTool={profile.has_invoicing_tool} tool={nomOutil} guideHref={guideHref}
            onChange={has => setProfile(p => ({ ...p, has_invoicing_tool: has }))} />
        </Fenetre>
      )}
    </>
  )

  if (!docs.length) {
    const lignes = EXEMPLE[kind]
    return cadre(
      <>
        <section className="hh-c hh-hero pp-hero">
          <div>
            <h1 className="hh-h1">Ton premier <em>devis</em></h1>
            <p>Les prestations de ton métier sont déjà proposées. Ton client reçoit un lien et accepte en ligne.</p>
            <Link href={`${base}/nouveau`} prefetch={false} className="hh-cta y"><Plus size={15} weight="bold" /> Créer mon premier devis</Link>
          </div>
          <div className="pp-paper">
            <div className="r"><h2>Devis</h2><span>Exemple</span></div>
            {lignes.map(([l, p]) => <div key={l} className="r l"><span>{l}</span><b>{euros(p)}</b></div>)}
            <div className="r t"><span>Total</span><b>{euros(lignes.reduce((n, l) => n + l[1], 0))}</b></div>
            <span className="pp-stamp"><Check size={13} weight="bold" /> Accepté en ligne</span>
          </div>
        </section>
        {reglages}
        {fenetres}
      </>
    )
  }

  const grand = stats.montantAccepte > 0 ? { l: `Accepté en ${today.slice(0, 4)}`, n: stats.montantAccepte }
    : stats.montantEnAttente > 0 ? { l: 'En attente de réponse', n: stats.montantEnAttente } : null

  return cadre(
    <>
      <section className={`hh-c hh-hero pp-hero${grand ? '' : ' seul'}`}>
        <div>
          <h1 className="hh-h1">Mes <em>devis</em></h1>
          <p>{stats.enAttente ? `${stats.enAttente} client${pl(stats.enAttente)} ${stats.enAttente > 1 ? 'n’ont' : 'n’a'} pas encore répondu.`
            : brouillons ? `${brouillons} brouillon${pl(brouillons)} à terminer et à envoyer.` : 'Aucun devis en attente de réponse.'}</p>
          <Link href={`${base}/nouveau`} prefetch={false} className="hh-cta y"><Plus size={15} weight="bold" /> Nouveau devis</Link>
        </div>
        {grand && (
          <div className="pp-gl">
            <small>{grand.l}</small>
            <div className="pp-n">{euros(grand.n)}</div>
            <div className="pp-split" aria-hidden>
              {stats.montantAccepte > 0 && <i style={{ flex: stats.montantAccepte, background: '#7CE0B5' }} />}
              {stats.montantEnAttente > 0 && <i style={{ flex: stats.montantEnAttente, background: '#FFD56B' }} />}
            </div>
            <div className="pp-leg">
              {stats.acceptes > 0 && <span><i style={{ background: '#7CE0B5' }} />{stats.acceptes} accepté{pl(stats.acceptes)}</span>}
              {stats.enAttente > 0 && <span><i style={{ background: '#FFD56B' }} />{stats.montantAccepte > 0 ? `${euros(stats.montantEnAttente)} en attente` : `${stats.enAttente} devis envoyé${pl(stats.enAttente)}`}</span>}
            </div>
          </div>
        )}
      </section>

      <section className="hh-c">
        <div className="pp-bar">
          <div className="hh-ct">Où en sont tes devis</div>
          <label className="pp-find">
            <MagnifyingGlass size={15} weight="bold" />
            <input type="search" value={q} onChange={e => setQ(e.target.value)} placeholder="Client, numéro, objet" aria-label="Chercher un devis" />
          </label>
        </div>
        {erreur && <p className="hh-note" role="alert" style={{ color: 'var(--danger-text)' }}>{erreur}</p>}
        <div className="pp-kb">
          {COLONNES.map(({ k, titre, point, vide }) => {
            const l = de(k)
            const vus = tout[k] ? l : l.slice(0, PAR_COLONNE)
            return (
              <div key={k} className="pp-col">
                <div className="pp-colh"><i style={{ background: point }} />{titre}{l.length > 0 && <span>{k === 'brouillon' ? l.length : euros(somme(l))}</span>}</div>
                {vus.map(d => feuille(d, k))}
                {l.length > vus.length && <button type="button" data-apercu-ok className="pp-more" onClick={() => setTout(t => ({ ...t, [k]: true }))}>{l.length - vus.length > 1 ? `Voir les ${l.length - vus.length} autres` : 'Voir le dernier'}</button>}
                {k === 'brouillon' && !mot ? <Link href={`${base}/nouveau`} prefetch={false} className="pp-vide"><Plus size={15} weight="bold" /> Nouveau devis</Link>
                  : !l.length && <div className="pp-vide">{mot ? 'Rien avec cette recherche' : vide}</div>}
              </div>
            )
          })}
        </div>
        {clos.length > 0 && (
          <div className="pp-end">
            <button type="button" data-apercu-ok className="pp-more" aria-expanded={voirClos} onClick={() => setVoirClos(v => !v)}><Archive size={15} weight="bold" /> {voirClos ? 'Cacher les devis refusés ou expirés' : `${clos.length} devis refusé${pl(clos.length)} ou expiré${pl(clos.length)}`}</button>
            {voirClos && <div className="pp-clos">{clos.map(d => feuille(d, displayStatus(d, today)))}</div>}
          </div>
        )}
      </section>
      {reglages}
      {fenetres}
    </>
  )
}

function Fenetre({ onClose, children }: { onClose: () => void; children: React.ReactNode }) {
  const boite = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const avant = document.activeElement as HTMLElement | null
    boite.current?.focus()
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', esc)
    return () => { window.removeEventListener('keydown', esc); avant?.focus?.() }
  }, [onClose])
  return createPortal(
    <div className="hh-modal" onClick={onClose}>
      <div ref={boite} tabIndex={-1} role="dialog" aria-modal="true" aria-label="Outil de facturation" onClick={e => e.stopPropagation()} style={{ outline: 'none', position: 'relative' }}>
        <button type="button" data-apercu-ok onClick={onClose} aria-label="Fermer" className="hh-cta l" style={{ position: 'absolute', top: 14, right: 14, margin: 0, border: 'none', padding: 9, cursor: 'pointer' }}><X size={15} weight="bold" /></button>
        {children}
      </div>
    </div>,
    document.body
  )
}
