'use client'

// « À regarder » (25/12/2026) : trois choses au plus, une alerte fermée ne
// revient pas. Aucun e-mail.
import { useState, useTransition } from 'react'
import Link from 'next/link'
import { ArrowRight, CurrencyEur, Gauge, HandCoins, TrendUp, UserCircle } from '@phosphor-icons/react/dist/ssr'
import { Tete } from '@/components/mf/mf'
import { fermerAlerte } from '../reglages-actions'
import { LigneMontant, type Manquant } from './petits'

export interface Alerte { cle: string; icone: 'taxe' | 'hausse' | 'limite' | 'proprietaire'; titre: string; texte: string; lien?: { href: string; label: string }; fermer?: string }
const ICONES = { taxe: HandCoins, hausse: TrendUp, limite: Gauge, proprietaire: UserCircle }

export default function ARegarder({ manquants, alertes }: { manquants: Manquant[]; alertes: Alerte[] }) {
  const [faits, setFaits] = useState<string[]>([])
  const [fermees, setFermees] = useState<string[]>([])
  const [tout, setTout] = useState(false)
  const [err, setErr] = useState<string | null>(null)
  const [, start] = useTransition()
  const cle = (m: Manquant) => `${m.logementNom}|${m.arrivee}`
  const reste = manquants.filter(m => !faits.includes(cle(m)))
  const vues = alertes.filter(a => !fermees.includes(a.cle)).slice(0, reste.length ? 2 : 3)
  function fermer(c: string) {
    setFermees(f => [...f, c]); setErr(null)
    start(async () => { const r = await fermerAlerte(c); if (r.error) { setFermees(f => f.filter(x => x !== c)); setErr(r.error) } })
  }
  if (!reste.length && !vues.length) return (
    <section className="mf-c"><Tete t="Tout est à jour" /><small>Rien à compléter. Je te le dirai ici si un prix manque ou si une dépense sort de l&apos;ordinaire.</small></section>
  )
  return (
    <section className="mf-c">
      <Tete t="À regarder" />
      <div>
        {reste.length > 0 && (
          <div className="mf-li" style={{ alignItems: 'flex-start' }}>
            <span className="mf-ic w"><CurrencyEur size={19} /></span>
            <div className="mf-x">
              <b style={{ fontWeight: 600 }}>{reste.length > 1 ? `${reste.length} séjours sans prix` : 'Un séjour sans prix'}</b>
              <small>Airbnb et Booking ne donnent pas le prix à l&apos;app. Écris ce que le voyageur a payé.</small>
              <div style={{ marginTop: 10 }}>{(tout ? reste : reste.slice(0, 1)).map(m => <LigneMontant key={cle(m)} m={m} fait={() => setFaits(f => [...f, cle(m)])} />)}</div>
              {reste.length > 1 && !tout && <button type="button" className="mf-lk" style={{ marginTop: 6 }} onClick={() => setTout(true)}>{reste.length === 2 ? 'Voir l’autre' : `Voir les ${reste.length - 1} autres`}</button>}
            </div>
          </div>
        )}
        {vues.map(a => {
          const Icone = ICONES[a.icone]
          return (
            <div key={a.cle} className="mf-li" style={{ alignItems: 'flex-start' }}>
              <span className="mf-ic w"><Icone size={19} /></span>
              <div className="mf-x">
                <b style={{ fontWeight: 600 }}>{a.titre}</b><small>{a.texte}</small>
                <div className="mf-wr" style={{ gap: '0 18px', marginTop: 2 }}>
                  {a.lien && <Link prefetch={false} href={a.lien.href} className="mf-lk">{a.lien.label}<ArrowRight size={15} /></Link>}
                  {a.fermer && <button type="button" className="mf-lk" onClick={() => fermer(a.cle)}>{a.fermer}</button>}
                </div>
              </div>
            </div>
          )
        })}
      </div>
      {err && <span className="mf-err" role="alert">{err}</span>}
    </section>
  )
}
