'use client'

// « Que paies-tu chaque mois ? » (25/12/2026) : ce qui revient, écrit une fois
import { useState, useTransition } from 'react'
import { Bank, Check, Lightning, ShieldCheck, WifiHigh } from '@phosphor-icons/react/dist/ssr'
import { Tete } from '@/components/mf/mf'
import { createCharge } from '@/app/dashboard/revenus/actions'
import { fermerAlerte } from '../reglages-actions'
import { eur } from '../_ui/ui'
import { lireMontant } from './petits'

const LIGNES = [
  { k: 'credit', nom: 'Crédit', Icone: Bank },
  { k: 'assurance', nom: 'Assurance', Icone: ShieldCheck },
  { k: 'energie', nom: 'Énergie', Icone: Lightning },
  { k: 'abonnement', nom: 'Internet', Icone: WifiHigh },
]

export default function ChaqueMois({ logement, today }: { logement: { id: string | null; nom: string }; today: string }) {
  const [vals, setVals] = useState<Record<string, string>>({})
  const [notes, setNotes] = useState<Record<string, number>>({})
  const [err, setErr] = useState<string | null>(null)
  const [cache, setCache] = useState(false)
  const [pending, start] = useTransition()
  if (cache) return null
  function ajouter(k: string) {
    const m = lireMontant(vals[k] ?? ''), interets = lireMontant(vals.interets ?? '')
    if (!(m > 0)) { setErr('Écris un montant.'); return }
    if (k === 'credit' && interets >= m) { setErr('Les intérêts sont une partie de la mensualité : ils doivent être plus petits.'); return }
    setErr(null)
    start(async () => {
      const partage = k === 'credit' && interets > 0
      const r = await createCharge({
        logement_nom: logement.nom, logement_id: logement.id, categorie: k, date_charge: today, frequence: 'mensuelle', date_fin: null, description: null,
        montant: partage ? interets : m, capital: partage ? Math.round((m - interets) * 100) / 100 : null,
        // Mensualité entière sans la part d'intérêts : rien à déduire tant qu'elle n'est pas écrite
        deductible: k !== 'credit' || partage,
      })
      if (r?.error) setErr(r.error); else setNotes(n => ({ ...n, [k]: m }))
    })
  }
  const champ = (k: string, placeholder: string, label: string) => <input className="mf-in" style={{ width: 116 }} inputMode="decimal" placeholder={placeholder} value={vals[k] ?? ''} onChange={e => setVals(v => ({ ...v, [k]: e.target.value }))} aria-label={label} />
  return (
    <section className="mf-c">
      <Tete t="Que paies-tu chaque mois ?"><button type="button" className="mf-lk" onClick={() => { setCache(true); start(async () => { await fermerAlerte('chaque-mois') }) }}>{Object.keys(notes).length ? 'J’ai fini' : 'Plus tard'}</button></Tete>
      <div>{LIGNES.map(({ k, nom, Icone }) => (
        <form key={k} className="mf-li" style={{ flexWrap: 'wrap' }} onSubmit={e => { e.preventDefault(); ajouter(k) }}>
          <span className="mf-ic">{notes[k] ? <Check size={19} /> : <Icone size={19} />}</span>
          <span className="mf-x" style={{ minWidth: 90 }}>{nom}{k === 'credit' && !notes[k] && <small>La part d&apos;intérêts est sur ton tableau de prêt.</small>}</span>
          {notes[k] ? <b>− {eur(notes[k])}</b> : (
            <span className="mf-wr">{champ(k, 'par mois', `${nom}, montant par mois`)}{k === 'credit' && champ('interets', 'dont intérêts', 'Dont intérêts, facultatif')}<button className="mf-lk" disabled={pending}>Ajouter</button></span>
          )}
        </form>
      ))}</div>
      {err && <span className="mf-err" role="alert">{err}</span>}
      <small>Une seule fois : ces dépenses se répètent ensuite toutes seules.</small>
    </section>
  )
}
