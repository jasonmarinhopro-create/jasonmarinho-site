'use client'

import { useTranche } from '../finances/revenus/petits'
import { eur } from './_ui/ui'

/** Même tranche que dans Mes finances, gardée dans le navigateur */
export function MontantImpot({ base, ps }: { base: number; ps: number }) {
  const [tmi] = useTranche()
  return <div className="mf-xl" style={{ fontSize: 'clamp(46px,5vw,64px)', margin: 0 }}>{eur(base * (tmi + ps))}</div>
}
