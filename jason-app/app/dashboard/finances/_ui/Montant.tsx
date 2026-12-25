'use client'

// Une valeur que l'hôte écrit une seule fois (taux, ménage, prix d'achat…)
import { useState, useTransition } from 'react'
import { lireMontant } from '../revenus/petits'

export default function Montant({ label, valeur, placeholder, bouton = 'Garder', suffixe, largeur = 96, zeroOk, enregistrer, clair }: {
  label: string; valeur?: number | null; placeholder?: string; bouton?: string; suffixe?: string; largeur?: number; zeroOk?: boolean
  /** Sur le bloc vert */
  clair?: boolean
  enregistrer: (n: number) => Promise<{ error?: string } | void>
}) {
  const [v, setV] = useState(valeur != null ? String(valeur).replace('.', ',') : '')
  const [etat, setEtat] = useState<{ err?: string; ok?: boolean }>({})
  const [pending, start] = useTransition()
  return (
    <form className="mf-wr" onSubmit={e => {
      e.preventDefault()
      const n = lireMontant(v)
      if (!(n > 0) && !(zeroOk && v.trim() !== '' && n === 0)) { setEtat({ err: 'Écris un nombre.' }); return }
      start(async () => { const r = await enregistrer(n); setEtat(r?.error ? { err: r.error } : { ok: true }) })
    }}>
      <span>{label}</span>
      <input className="mf-in" style={{ width: largeur }} inputMode="decimal" placeholder={placeholder} value={v} onChange={e => { setV(e.target.value); setEtat({}) }} aria-label={label} />
      {suffixe && <span>{suffixe}</span>}
      <button className={`mf-cta ${clair ? 'w' : 'l'}`} disabled={pending}>{pending ? 'Un instant…' : etat.ok ? 'C’est noté' : bouton}</button>
      {etat.err && <span className={clair ? undefined : 'mf-err'} role="alert" style={{ width: '100%', fontSize: 13.5 }}>{etat.err}</span>}
    </form>
  )
}
