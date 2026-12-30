'use client'

// Les quatre semaines à remplir : on touche l'arrivée puis le départ, ou on glisse
// de l'une à l'autre (Jason, 30/12/2026). Le jour du départ est marqué à part.
import { useEffect, useRef, useState, type PointerEvent as Pointeur } from 'react'
import { glisser, jourLong, joursAffiches, nuitsTexte, periodesLibres, type Nuits } from '@/lib/voyageurs-direct/nuits'

const jourSous = (x: number, y: number) => document.elementFromPoint(x, y)?.closest<HTMLElement>('[data-j]')?.dataset.j ?? null

export default function Calendrier({ prises, today, sel, arrivee, onJour, onTrait }: { prises: string[]; today: string; sel: Nuits | null; arrivee: string | null; onJour: (d: string) => void; onTrait: (n: Nuits) => void }) {
  const [ancre, setAncre] = useState<string | null>(null)
  const [trait, setTrait] = useState<Nuits | null>(null)
  const dernier = useRef<Nuits | null>(null)
  const libres = periodesLibres(prises, today)
  const depuis = ancre ?? arrivee
  const vu = trait ?? sel

  // Le doigt ou la souris peut être relâché hors du calendrier
  useEffect(() => {
    if (!ancre) return
    const fin = (garder: boolean) => { const n = dernier.current; dernier.current = null; setAncre(null); setTrait(null); if (garder && n) onTrait(n) }
    const leve = () => fin(true), annule = () => fin(false)
    window.addEventListener('pointerup', leve); window.addEventListener('pointercancel', annule)
    return () => { window.removeEventListener('pointerup', leve); window.removeEventListener('pointercancel', annule) }
  }, [ancre, onTrait])

  function debut(e: Pointeur) {
    if (e.button) return
    const j = jourSous(e.clientX, e.clientY)
    dernier.current = null
    if (j && libres.some(p => p.du <= j && j < p.au)) setAncre(j)
  }
  function bouge(e: Pointeur) {
    if (!ancre && !(arrivee && e.pointerType === 'mouse')) return
    const j = jourSous(e.clientX, e.clientY)
    if (!j) return
    // Sans bouton appuyé : simple aperçu, seulement vers la suite
    const n = ancre ? glisser(ancre, j, prises, today) : j > arrivee! ? glisser(arrivee!, j, prises, today) : null
    if (ancre) dernier.current = n
    if (n?.du !== trait?.du || n?.au !== trait?.au) setTrait(n)
  }

  return (
    <div className="tv-cal" onPointerDown={debut} onPointerMove={bouge} onPointerLeave={() => { if (!ancre) setTrait(null) }}>
      {['L', 'M', 'M', 'J', 'V', 'S', 'D'].map((x, i) => <span key={i} aria-hidden>{x}</span>)}
      {joursAffiches(today).map(j => {
        const libre = libres.some(p => p.du <= j && j < p.au)
        const nuit = vu ? vu.du <= j && j < vu.au : arrivee === j
        const part = vu?.au === j
        // Le jour du départ se touche même s'il est déjà loué : la nuit d'après ne compte pas
        const depart = !!depuis && libres.some(p => p.du <= depuis && depuis < p.au && p.au === j)
        return <button key={j} type="button" data-j={j} className={nuit ? 'sel' : part ? 'dep' : libre ? 'lib' : j <= today ? 'pas' : ''} disabled={!libre && !depart} aria-pressed={nuit} aria-label={`${jourLong(j)}${nuit ? ', à remplir' : part ? ', départ' : libre ? ', libre' : ''}`} onClick={() => { setTrait(null); onJour(j) }}>{Number(j.slice(8))}</button>
      })}
    </div>
  )
}

/** Arrivée et départ en clair : une nuit se compte du soir au lendemain */
export function Dates({ sel, arrivee, onChange }: { sel: Nuits | null; arrivee?: string | null; onChange?: () => void }) {
  const du = sel?.du ?? arrivee
  const court = (d: string) => new Date(`${d}T12:00:00Z`).toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' })
  return (
    <div className="tv-da" aria-live="polite">
      <span className={du ? 'on' : ''}><small>Arrivée</small>{du ? court(du) : 'À choisir'}</span>
      <span className={sel ? 'on' : ''}><small>Départ</small>{sel ? court(sel.au) : 'À choisir'}</span>
      {sel && <b>{nuitsTexte(sel)}</b>}
      {onChange && <button type="button" className="tv-t" onClick={onChange}>Changer</button>}
    </div>
  )
}
