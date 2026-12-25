'use client'

// État commun à « Cette semaine » et « Groupes » : ce que l'hôte vient de faire
// s'affiche tout de suite, avant le serveur ; retour en arrière si ça échoue.
import { useCallback, useEffect, useMemo, useState } from 'react'
import { noterFait } from '../actions'
import type { ActionFaite } from '@/lib/voyageurs-direct/plan'
import type { Nuits } from '@/lib/voyageurs-direct/nuits'
import type { DonneesTv } from './donnees'

export interface Cible { type: 'groupe' | 'voyageur'; id: string }
/** Message copié, réponse attendue : l'app Facebook peut fermer cette page sur téléphone */
export interface Attente { cible: Cible; logementId: string; sel: Nuits | null; texte: string; t: number }
const CLE = 'tv:attente'
const UN_JOUR = 86_400_000

export function useVoyageurs(d: DonneesTv) {
  const [ajouts, setAjouts] = useState<ActionFaite[]>([])
  const [rejointsPlus, setRejointsPlus] = useState<string[]>([])
  const [cible, setCible] = useState<Cible | null>(null)
  const [reprise, setReprise] = useState<Attente | null>(null)
  const [erreur, setErreur] = useState('')

  const actions = useMemo(() => {
    const cle = (a: ActionFaite) => `${a.type}:${a.groupId ?? a.voyageurId}:${a.jour}`
    const vus = new Set(d.actions.map(cle))
    return [...ajouts.filter(a => !vus.has(cle(a))), ...d.actions]
  }, [ajouts, d.actions])
  const rejoints = useMemo(() => [...new Set([...d.rejoints, ...rejointsPlus])], [d.rejoints, rejointsPlus])

  useEffect(() => {
    try {
      const a = JSON.parse(localStorage.getItem(CLE) ?? 'null') as Attente | null
      if (!a?.cible) return
      const connue = a.cible.type === 'groupe' ? !!d.groupes[a.cible.id] : d.anciens.some(x => x.id === a.cible.id)
      if (Date.now() - a.t < UN_JOUR && connue && d.logements.some(l => l.id === a.logementId)) { setReprise(a); setCible(a.cible) }
      else localStorage.removeItem(CLE)
    } catch { /* stockage indisponible */ }
    // Une seule fois, à l'ouverture
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const ouvrir = useCallback((c: Cible) => { setErreur(''); setReprise(null); setCible(c) }, [])
  const fermer = useCallback(() => { setCible(null); setReprise(null); try { localStorage.removeItem(CLE) } catch { /* rien */ } }, [])
  const attendre = useCallback((a: Omit<Attente, 't'>) => { try { localStorage.setItem(CLE, JSON.stringify({ ...a, t: Date.now() })) } catch { /* rien */ } }, [])

  const fait = useCallback(async (c: Cible, logementId: string, sel: Nuits | null) => {
    const a: ActionFaite = { type: c.type, groupId: c.type === 'groupe' ? c.id : null, voyageurId: c.type === 'voyageur' ? c.id : null, logementId: logementId || null, du: sel?.du ?? null, au: sel?.au ?? null, jour: d.today }
    setAjouts(l => [a, ...l]); setErreur(''); fermer()
    const r = await noterFait({ type: c.type, id: c.id, logementId: logementId || null, du: a.du, au: a.au }).catch(() => ({ error: 'Pas enregistré. Vérifie ta connexion et réessaie.' }))
    if (r.error) { setAjouts(l => l.filter(x => x !== a)); setErreur(r.error) }
  }, [d.today, fermer])

  const rejoindre = useCallback((id: string, on: boolean) => setRejointsPlus(l => (on ? [...l, id] : l.filter(x => x !== id))), [])
  return { actions, rejoints, cible, reprise, erreur, setErreur, ouvrir, fermer, attendre, fait, rejoindre }
}
