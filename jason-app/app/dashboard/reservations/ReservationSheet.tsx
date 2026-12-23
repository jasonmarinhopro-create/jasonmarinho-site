'use client'

// Fiche d'une réservation : à droite sur ordinateur, en bas sur téléphone.
import { useEffect } from 'react'
import Link from 'next/link'
import { ArrowSquareOut, Broom, CalendarBlank, Envelope, FileText, Phone, User, UserPlus, X } from '@phosphor-icons/react/dist/ssr'
import { CANAL_LABEL, diffDays } from '@/lib/calendar/stays'
import { alertsOf, canal, contractLabel, euros, frDate, needsContract, nightsOf, paymentLabel, whenOf } from './resa'
import type { Reservation } from './types'

const SHORT: Intl.DateTimeFormatOptions = { weekday: 'short', day: 'numeric', month: 'short' }

export default function ReservationSheet({ r, today, logementId, onClose, onGuest }: {
  r: Reservation
  today: string
  logementId: string | null
  onClose: () => void
  onGuest: (r: Reservation) => void
}) {
  useEffect(() => {
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [onClose])

  const n = nightsOf(r)
  const passed = Math.max(0, Math.min(n, diffDays(r.date_arrivee, today)))
  const alerts = alertsOf(r, today)
  const createContract = needsContract(r, today)

  return (
    <>
      <div className="jr-veil" onClick={onClose} />
      <aside className="jr-sheet" role="dialog" aria-modal="true" aria-label={r.voyageur_name}>
        <div className="jc-pt">
          <div className="jc-x"><h3>{r.voyageur_name}</h3>
            <small>{logementId ? <Link prefetch={false} href={`/dashboard/logements/${logementId}`} style={{ color: 'inherit' }}>{r.logement_name}</Link> : r.logement_name} · {CANAL_LABEL[canal(r)]}</small>
          </div>
          <span className="jc-chip" style={{ cursor: 'default' }}>{whenOf(r, today)}</span>
          <button type="button" className="jc-rb" onClick={onClose} aria-label="Fermer" autoFocus><X size={16} weight="bold" /></button>
        </div>
        <div className="jc-pb">
          <div className="jc-stay">
            <span><small>Arrivée</small><b>{frDate(r.date_arrivee, SHORT)}</b></span>
            <span style={{ textAlign: 'center' }}><small>{n} nuit{n > 1 ? 's' : ''}</small><span className="jc-pr" style={{ display: 'block' }}><i style={{ width: `${n ? (passed / n) * 100 : 0}%` }} /></span></span>
            <span style={{ textAlign: 'right' }}><small>Départ</small><b>{frDate(r.date_depart, SHORT)}</b></span>
          </div>

          {alerts.map(a => <div className="jc-warn" key={a}>{a}</div>)}

          {r.source === 'ical' ? (
            <>
              <div className="jc-warn">{CANAL_LABEL[canal(r)]} ne transmet que les dates. Ajoute le voyageur pour garder son contact et préparer la déclaration s&apos;il est étranger.</div>
              <button type="button" className="jc-cta g" onClick={() => onGuest(r)}><UserPlus size={15} weight="bold" />Ajouter le voyageur</button>
            </>
          ) : (
            <div className="jc-two">
              <div className="jc-tl"><small>Montant</small><b>{r.montant != null ? euros(r.montant) : 'Inconnu'}</b></div>
              <div className="jc-tl"><small>Par nuit</small><b>{r.montant && n > 0 ? euros(Math.round(r.montant / n)) : 'Inconnu'}</b></div>
            </div>
          )}

          {createContract && <Link prefetch={false} href={`/dashboard/voyageurs/${r.voyageur_id}?contract=${r.sourceId}`} className="jc-cta g"><FileText size={15} weight="bold" />Créer le contrat</Link>}

          <div className="jc-ev">
            {(r.voyageur_email || r.voyageur_phone) && (
              <div className="jc-row"><span className="jc-ic"><User size={16} /></span>
                <span className="jc-x">{r.voyageur_email ?? r.voyageur_phone}{r.voyageur_email && r.voyageur_phone && <small>{r.voyageur_phone}</small>}</span>
                {r.voyageur_email && <a className="jc-ok" href={`mailto:${r.voyageur_email}`} aria-label="Écrire un e-mail" title="Écrire"><Envelope size={15} weight="bold" /></a>}
                {r.voyageur_phone && <a className="jc-ok" href={`tel:${r.voyageur_phone.replace(/\s/g, '')}`} aria-label="Appeler" title="Appeler"><Phone size={15} weight="bold" /></a>}
              </div>
            )}
            {(r.contract_status || r.payment_status) && (
              <div className="jc-row"><span className="jc-ic"><FileText size={16} /></span>
                <span className="jc-x">{r.contract_status ? `Contrat : ${contractLabel(r.contract_status).toLowerCase()}` : 'Paiement en ligne'}{r.payment_status && <small>Loyer en ligne : {paymentLabel(r.payment_status).toLowerCase()}</small>}</span>
                {r.source === 'contract' && <Link className="jc-ok" href="/dashboard/contrats" aria-label="Contrats et paiements" title="Contrats et paiements"><ArrowSquareOut size={15} weight="bold" /></Link>}
              </div>
            )}
            {r.date_depart >= today && <div className="jc-row"><span className="jc-ic"><Broom size={16} /></span><span className="jc-x">Ménage après le départ<small>{frDate(r.date_depart, SHORT)}</small></span></div>}
          </div>

          <div className="jc-acts">
            {r.voyageur_id && <Link className="jc-cta l" href={`/dashboard/voyageurs/${r.voyageur_id}`}><User size={15} weight="bold" />Fiche voyageur</Link>}
            <Link prefetch={false} className="jc-cta l" href={`/dashboard/calendrier?date=${r.date_arrivee}`}><CalendarBlank size={15} weight="bold" />Voir au calendrier</Link>
          </div>
        </div>
      </aside>
    </>
  )
}
