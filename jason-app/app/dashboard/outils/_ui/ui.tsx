'use client'

// Petits éléments communs aux pages Outils (26/12/2026)
import { useState, type ReactNode } from 'react'
import Link from 'next/link'
import { ArrowLeft, Check, Copy } from '@phosphor-icons/react/dist/ssr'
import { MfPage } from '@/components/mf/mf'
import { Lieu } from '@/components/mf/form'
import { OUTILS_CSS } from '@/components/mf/outils-css'
import InlineStyle from '@/components/ui/InlineStyle'

export * from './formats'

export function OutilsPage({ children, retour = true }: { children: ReactNode; retour?: boolean }) {
  return <MfPage><InlineStyle css={OUTILS_CSS} />{retour && <div className="ot-ret"><Link href="/dashboard/outils" prefetch={false} className="mf-lk"><ArrowLeft size={15} />Outils</Link></div>}{children}</MfPage>
}

/** Le logement concerné, quand l'hôte en a plusieurs */
export function Choix<T extends { id: string; nom: string }>({ logements, id, onChange }: { logements: T[]; id: string | null; onChange: (id: string) => void }) {
  const [v, setV] = useState(logements.find(l => l.id === id)?.nom ?? '')
  if (logements.length < 2) return null
  return <Lieu noms={logements.map(l => l.nom)} value={v} onChange={n => { setV(n); const l = logements.find(x => x.nom === n); if (l) onChange(l.id) }} />
}

export function Copier({ texte, t, className = 'mf-cta y' }: { texte: string; t: string; className?: string }) {
  const [ok, setOk] = useState(false)
  return <button type="button" className={className} onClick={async () => { try { await navigator.clipboard.writeText(texte); setOk(true); setTimeout(() => setOk(false), 1800) } catch { /* presse-papiers indisponible */ } }}>{ok ? <Check size={17} weight="bold" /> : <Copy size={17} />}<span aria-live="polite">{ok ? 'Copié' : t}</span></button>
}
