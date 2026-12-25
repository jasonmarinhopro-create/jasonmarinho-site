'use client'

// Petites saisies de « Mon argent » (25/12/2026) : montants qui manquent,
// objectif de l'année, premier montant d'un compte neuf, impôt à garder.
import { useEffect, useState, useTransition } from 'react'
import Link from 'next/link'
import { CaretRight, Check } from '@phosphor-icons/react/dist/ssr'
import { ajouterMontant, setObjectif } from '../actions'
import { createRevenusEntry } from '@/app/dashboard/revenus/actions'
import { Tete } from '@/components/mf/mf'
import { eur } from '../_ui/ui'

export const lireMontant = (v: string) => Number(v.replace(/[\s€]/g, '').replace(',', '.')) || 0

const TMI_CLE = 'jm-tranche-impot'
/** Tranche d'impôt choisie, gardée sur l'appareil (11 % tant qu'elle n'est pas choisie) */
export function useTranche(): [number, (t: number) => void] {
  const [tmi, setTmi] = useState(0.11)
  useEffect(() => {
    try { const v = Number(localStorage.getItem(TMI_CLE)); if (localStorage.getItem(TMI_CLE) !== null && [0, 0.11, 0.3, 0.41, 0.45].includes(v)) setTmi(v) } catch { /* stockage indisponible */ }
  }, [])
  return [tmi, t => { setTmi(t); try { localStorage.setItem(TMI_CLE, String(t)) } catch { /* ignore */ } }]
}

export interface Manquant { logementNom: string; arrivee: string; depart: string; canal: string; canalNom: string; dates: string }

export function MontantsManquants({ liste }: { liste: Manquant[] }) {
  const [faits, setFaits] = useState<string[]>([])
  const [tout, setTout] = useState(false)
  const reste = liste.filter(m => !faits.includes(`${m.logementNom}|${m.arrivee}`))
  if (!reste.length) return null
  const vus = tout ? reste : reste.slice(0, 3)
  return (
    <section className="mf-c mf-soft">
      <Tete t={reste.length > 1 ? `Il manque ${reste.length} montants` : 'Il manque un montant'} />
      <small>Airbnb et Booking ne donnent pas le prix à l&apos;app. Écris ce que le voyageur a payé, tes chiffres seront justes.</small>
      <div>{vus.map(m => <LigneMontant key={`${m.logementNom}|${m.arrivee}`} m={m} fait={() => setFaits(f => [...f, `${m.logementNom}|${m.arrivee}`])} />)}</div>
      {reste.length > vus.length && <button type="button" className="mf-lk" onClick={() => setTout(true)}>Voir les {reste.length - vus.length} autres</button>}
    </section>
  )
}

function LigneMontant({ m, fait }: { m: Manquant; fait: () => void }) {
  const [v, setV] = useState('')
  const [err, setErr] = useState<string | null>(null)
  const [pending, start] = useTransition()
  return (
    <form className="mf-li" style={{ flexWrap: 'wrap' }} onSubmit={e => {
      e.preventDefault()
      const montant = lireMontant(v)
      if (!(montant > 0)) { setErr('Écris un montant.'); return }
      setErr(null)
      start(async () => {
        const r = await ajouterMontant({ logementNom: m.logementNom, arrivee: m.arrivee, depart: m.depart, canal: m.canal, montant })
        if (r?.error) setErr(r.error); else fait()
      })
    }}>
      <span className="mf-x">{m.dates}<small>{m.logementNom}, {m.canalNom}</small></span>
      <input className="mf-in" style={{ width: 96 }} inputMode="decimal" placeholder="€" value={v} onChange={e => setV(e.target.value)} aria-label={`Montant du séjour du ${m.dates}`} />
      <button className="mf-ok" disabled={pending} aria-label="Enregistrer ce montant"><Check size={17} weight="bold" /></button>
      {err && <span className="mf-err" role="alert" style={{ width: '100%' }}>{err}</span>}
    </form>
  )
}

export function Objectif({ annee, objectif, realise, reserve, base, logementId, editable, aide }: {
  annee: number; objectif: number | null; realise: number; reserve: number
  /** Revenus de l'année d'avant : sert aux propositions */
  base: number
  logementId: string | null; editable: boolean; aide: string
}) {
  const [val, setVal] = useState(objectif)
  const [libre, setLibre] = useState(false)
  const [v, setV] = useState('')
  const [err, setErr] = useState<string | null>(null)
  const [, start] = useTransition()
  useEffect(() => setVal(objectif), [objectif])
  function fixer(n: number | null) {
    const avant = val
    setVal(n); setLibre(false); setErr(null)
    start(async () => { const r = await setObjectif(logementId, n); if (r?.error) { setVal(avant); setErr(r.error) } })
  }
  const total = realise + reserve
  const chips = base > 0
  return (
    <section className="mf-c">
      <Tete t={`Ton objectif ${annee}`} />
      {val ? (
        <>
          <span className="mf-big">{eur(val)}</span>
          <div className="mf-br" role="img" aria-label={`${Math.round((total / val) * 100)} % de l'objectif`}>
            <i style={{ width: `${Math.min(100, (realise / val) * 100)}%` }} /><i className="r" style={{ width: `${Math.min(100 - Math.min(100, (realise / val) * 100), (reserve / val) * 100)}%` }} />
          </div>
          <small>
            {total >= val ? 'Objectif atteint, bravo. ' : ''}
            {realise > 0 ? `${eur(realise)} reçus` : ''}{realise > 0 && reserve > 0 ? ', ' : ''}{reserve > 0 ? `${eur(reserve)} déjà réservés` : ''}{total > 0 ? '.' : "Rien de réservé pour l'instant."}
            {total < val && total > 0 ? ` Il manque ${eur(val - total)}.` : ''}
          </small>
          {editable && <button type="button" className="mf-lk" onClick={() => { setV(String(Math.round(val))); setVal(null); setLibre(true) }}>Changer</button>}
        </>
      ) : !editable ? <small>{aide}</small> : (
        <>
          <small>Choisis ce que tu veux gagner, je te dirai chaque mois où tu en es.</small>
          {libre || !chips ? (
            <form className="mf-wr" onSubmit={e => { e.preventDefault(); const n = lireMontant(v); if (n > 0) fixer(n); else if (objectif) fixer(null); else setErr('Écris un montant.') }}>
              <input className="mf-in" style={{ width: 150 }} inputMode="numeric" placeholder="20 000 €" value={v} onChange={e => setV(e.target.value)} aria-label={`Objectif ${annee} en euros`} />
              <button className="mf-cta">Valider</button>
            </form>
          ) : (
            <div className="mf-wr">
              <button type="button" className="mf-ch" onClick={() => fixer(Math.round(base))}>Comme {annee - 1}</button>
              <button type="button" className="mf-ch" onClick={() => fixer(Math.round(base * 1.1 / 100) * 100)}>10 % de plus</button>
              <button type="button" className="mf-ch" onClick={() => setLibre(true)}>Autre</button>
            </div>
          )}
        </>
      )}
      {err && <span className="mf-err" role="alert">{err}</span>}
    </section>
  )
}

export function ImpotAGarder({ base, ps, annee }: { base: number; ps: number; annee: number }) {
  const [tmi] = useTranche()
  return (
    <Link prefetch={false} href="/dashboard/finances/fiscalite" className="mf-c">
      <Tete t="À garder pour les impôts"><CaretRight size={16} /></Tete>
      <span className="mf-big">{eur(base * (tmi + ps))}</span>
      <small>Environ, pour la tranche à {Math.round(tmi * 100)} %. À déclarer au printemps {annee + 1}.</small>
    </Link>
  )
}

export function PremierMontant({ logementNom, today }: { logementNom: string; today: string }) {
  const [v, setV] = useState('')
  const [err, setErr] = useState<string | null>(null)
  const [pending, start] = useTransition()
  return (
    <form className="mf-wr" style={{ justifyContent: 'center' }} onSubmit={e => {
      e.preventDefault()
      const montant = lireMontant(v)
      if (!(montant > 0)) { setErr('Écris un montant.'); return }
      start(async () => {
        const r = await createRevenusEntry({ logement_nom: logementNom, montant, date_paiement: today, mode_paiement: 'virement', type_paiement: 'loyer', description: null })
        if (r?.error) setErr(r.error)
      })
    }}>
      <input className="mf-in" style={{ width: 150 }} inputMode="decimal" placeholder="420 €" value={v} onChange={e => setV(e.target.value)} aria-label="Montant payé par ton dernier voyageur" />
      <button className="mf-cta y" disabled={pending}>C&apos;est parti</button>
      {err && <span role="alert" style={{ width: '100%', fontSize: 14 }}>{err}</span>}
    </form>
  )
}
