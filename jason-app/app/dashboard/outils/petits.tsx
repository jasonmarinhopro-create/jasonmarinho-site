'use client'

import { useState } from 'react'
import { Minus, Plus } from '@phosphor-icons/react/dist/ssr'
import { computeTaxeSejour, type CategorieTaxe } from '@/lib/lcd/taxe-sejour'
import { useTranche } from '../finances/revenus/petits'

const eur = (n: number) => `${Math.round(n).toLocaleString('fr-FR')} €`
const cts = (n: number) => `${n.toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} €`

/** Même tranche que dans Mes finances, gardée dans le navigateur */
export function MontantImpot({ base, ps }: { base: number; ps: number }) {
  const [tmi] = useTranche()
  return <div className="mf-xl" style={{ fontSize: 'clamp(46px,5vw,64px)', margin: 0 }}>{eur(base * (tmi + ps))}</div>
}

export function TaxeRapide({ categorie, plafond, prixNuit, prixConnu, ileDeFrance }: { categorie: CategorieTaxe; plafond: number | null; prixNuit: number; prixConnu: boolean; ileDeFrance: boolean }) {
  const [adultes, setAdultes] = useState(2)
  const [nuits, setNuits] = useState(3)
  const r = computeTaxeSejour({ categorie, tarifCommune: plafond ?? 0, taux: 0.05, plafondCommune: 4.9, prixNuit, adultes, mineurs: 0, nuits, departementale: true, ileDeFrance })
  const pas = (label: string, v: number, set: (n: number) => void, max: number) => (
    <div className="mf-pl">{label}<span>
      <button type="button" aria-label={`${label} : moins`} disabled={v <= 1} onClick={() => set(v - 1)}><Minus size={16} weight="bold" /></button>
      <b aria-live="polite">{v}</b>
      <button type="button" aria-label={`${label} : plus`} disabled={v >= max} onClick={() => set(v + 1)}><Plus size={16} weight="bold" /></button>
    </span></div>
  )
  return (
    <>
      <div className="mf-ti"><span className="mf-big" aria-live="polite">{cts(r.total)}</span><small>{cts(r.totalParNuit)} par adulte et par nuit</small></div>
      <div style={{ display: 'grid', gap: 8 }}>{pas('Adultes', adultes, setAdultes, 20)}{pas('Nuits', nuits, setNuits, 90)}</div>
      <small>Au tarif le plus haut permis{categorie === 'nc' ? `, pour une nuit à ${eur(prixNuit)}${prixConnu ? '' : ' (exemple)'}` : ''}. Ta commune peut demander moins.</small>
    </>
  )
}
