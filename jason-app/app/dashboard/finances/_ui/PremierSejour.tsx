'use client'

// « Que te laisse vraiment ton dernier voyageur ? » (25/12/2026) : la réponse
// s'affiche pendant qu'il écrit, puis le séjour est gardé.
import { useState, useTransition } from 'react'
import { createCharge } from '@/app/dashboard/revenus/actions'
import { CalendarInput } from '@/components/ui/CalendarInput'
import { ajouterMontant } from '../actions'
import { reglerLogement } from '../reglages-actions'
import { TAUX_DEPART } from '@/lib/finances/reglages'
import { addDays } from '@/lib/finances/engine'
import { lireMontant } from '../revenus/petits'
import { eur } from './ui'

const CANAUX = [['airbnb', 'Airbnb'], ['booking', 'Booking'], ['direct', 'En direct']] as const

export default function PremierSejour({ logementNom, logementId, today }: { logementNom: string; logementId: string | null; today: string }) {
  const [montant, setMontant] = useState('')
  const [menage, setMenage] = useState('')
  const [canal, setCanal] = useState<(typeof CANAUX)[number][0]>('airbnb')
  const [arrivee, setArrivee] = useState('')
  const [depart, setDepart] = useState('')
  const [dates, setDates] = useState(false)
  const [err, setErr] = useState<string | null>(null)
  const [pending, start] = useTransition()
  const v = lireMontant(montant), m = lireMontant(menage), taux = TAUX_DEPART[canal] ?? 0, garde = v * taux / 100
  const reste = v - garde - m
  function garder(e: React.FormEvent) {
    e.preventDefault()
    if (!(v > 0)) { setErr('Écris ce que ton voyageur a payé.'); return }
    if (!dates) { setErr(null); setDates(true); return }
    if (!arrivee || !depart || depart <= arrivee) { setErr('Choisis le jour d’arrivée, puis le jour de départ.'); return }
    setErr(null)
    start(async () => {
      const r = await ajouterMontant({ logementNom, arrivee, depart, canal, montant: v })
      if (r?.error) { setErr(r.error); return }
      if (m > 0) {
        if (depart <= today) await createCharge({ logement_nom: logementNom, logement_id: logementId, montant: m, date_charge: depart, categorie: 'menage', description: null, deductible: true })
        if (logementId) await reglerLogement(logementId, { menage: m })
      }
    })
  }
  return (
    <form className="mf-c mf-hero" onSubmit={garder}>
      <div className="mf-hh mid">
        <div style={{ display: 'grid', gap: 16 }}>
          <h1>Que te laisse vraiment ton dernier voyageur ?</h1>
          <div className="mf-wr"><span>Il a payé</span><input className="mf-in" style={{ width: 120 }} inputMode="decimal" placeholder="240" value={montant} onChange={e => setMontant(e.target.value)} aria-label="Montant payé par ton voyageur" /><span>€</span></div>
          <div className="mf-seg" role="group" aria-label="Par où il a réservé" style={{ justifySelf: 'start' }}>{CANAUX.map(([k, l]) => <button key={k} type="button" className={canal === k ? 'on' : ''} aria-pressed={canal === k} onClick={() => setCanal(k)}>{l}</button>)}</div>
          <div className="mf-wr"><span>Mon ménage coûte</span><input className="mf-in" style={{ width: 90 }} inputMode="decimal" placeholder="40" value={menage} onChange={e => setMenage(e.target.value)} aria-label="Coût du ménage" /><span>€</span></div>
        </div>
        <div>
          <div aria-live="polite">
            <div className="mf-lab">{reste < 0 ? 'Il te manque environ' : 'Il te reste environ'}</div>
            <div className="mf-xl">{v > 0 ? eur(Math.abs(reste)) : '… €'}</div>
            <p>{canal === 'direct' ? 'En direct, aucune plateforme ne garde de part.' : `${canal === 'airbnb' ? 'Airbnb' : 'Booking'} garde environ ${v > 0 ? eur(garde) : `${String(taux).replace('.', ',')} %`}. Vérifie le taux sur ton relevé.`}</p>
          </div>
          {dates && (
            <div className="mf-g2" style={{ marginTop: 16, color: 'var(--text)' }}>
              <CalendarInput value={arrivee} onChange={d => { setArrivee(d); if (!depart || depart <= d) setDepart(addDays(d, 1)) }} ariaLabel="Jour d’arrivée" placeholder="Arrivée" />
              <CalendarInput value={depart} onChange={setDepart} ariaLabel="Jour de départ" placeholder="Départ" min={arrivee || undefined} />
            </div>
          )}
          <button className="mf-cta y" style={{ marginTop: 18 }} disabled={pending}>{pending ? 'Un instant…' : 'Garder ce séjour'}</button>
          {err && <p role="alert" style={{ marginTop: 10, color: '#FFD56B' }}>{err}</p>}
        </div>
      </div>
    </form>
  )
}
