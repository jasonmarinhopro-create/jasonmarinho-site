'use client'

// Cadre commun des pages Estimer un bien, Comparer les villes, Rentabilité et
// fiscalité : styles, choix du bien, fenêtre d'ajout.
import { useState, type ReactNode } from 'react'
import InlineStyle from '@/components/ui/InlineStyle'
import { Erreur } from '@/components/mf/form'
import { MF_CSS } from '@/components/mf/mf-css'
import { FORM_CSS } from '@/components/mf/form-css'
import type { BienEtMarche } from '@/lib/investor/charger'
import { HH_CSS } from '../hub-css'
import { ACHAT_CSS } from './achat-css'
import { FenetreBien, FenetreSources } from './Fenetres'

export function Cadre({ children, indisponible }: { children: ReactNode; indisponible?: boolean }) {
  const [src, setSrc] = useState(false)
  return <>
    <InlineStyle css={MF_CSS + FORM_CSS + HH_CSS + ACHAT_CSS} />
    <div className="mf">
      {indisponible && <Erreur>Tes données ne répondent pas pour le moment. Réessaie dans un instant.</Erreur>}
      {children}
      <div className="iv-src"><button type="button" className="mf-lk" onClick={() => setSrc(true)}>D’où viennent les chiffres</button></div>
    </div>
    {src && <FenetreSources onClose={() => setSrc(false)} />}
  </>
}

/** Bien affiché et fenêtre pour en ajouter ou en corriger un */
export function useBien(biens: BienEtMarche[]) {
  const [choisi, setChoisi] = useState<string | null>(null), [fen, setFen] = useState<'nouveau' | 'bien' | null>(null)
  const x = biens.find(b => b.bien.id === choisi) ?? biens.find(b => b.bien.vise) ?? biens[0] ?? null
  const choix = biens.length > 1 && <div className="fm-p" role="group" aria-label="Bien affiché">{biens.map(({ bien: b }) => <button key={b.id} type="button" className={b.id === x?.bien.id ? 'on' : ''} aria-pressed={b.id === x?.bien.id} onClick={() => setChoisi(b.id)}>{b.nom}</button>)}</div>
  const fenetre = fen && <FenetreBien b={fen === 'bien' ? x?.bien ?? null : null} onClose={() => setFen(null)} onFait={() => { if (fen === 'nouveau') setChoisi(null); setFen(null) }} />
  return { x, choix, fenetre, ajouter: () => setFen('nouveau'), corriger: () => setFen('bien') }
}
