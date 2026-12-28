'use client'
// État partagé de la cloche, de la page Notifications et de l'accueil
// (28/12/2026). Au niveau du module : l'envoi continue si la cloche se ferme ou
// si on change de page. Un envoi attend 8 secondes (« Annuler ») ; si l'app
// passe en arrière-plan avant, il part tout de suite.
import { useSyncExternalStore } from 'react'
import type { EnvoiType, Todo } from '@/lib/notifications/afaire'
import type { FeedItem } from '@/lib/notifications/present'

export const ANNULER_MS = 8000
const FRAIS_MS = 30_000

/** ouvert : détail déplié ; parti : annulable ; envoi : en cours ; fait : confirmé à l'écran ; regle : disparu */
export type Etat = { s: 'ouvert' | 'parti' | 'envoi' | 'fait' | 'regle'; texte?: string } | { s: 'erreur'; texte: string }
export interface Cloche { todos: Todo[] | null; feed: FeedItem[]; today: string; calme: string; at: number; etats: Record<string, Etat> }

const CLE_NOMBRE = 'notif-a-faire'
export const nombreMemorise = () => { try { return Number(sessionStorage.getItem(CLE_NOMBRE) ?? 0) || 0 } catch { return 0 } }

const VIDE: Cloche = { todos: null, feed: [], today: '', calme: '', at: 0, etats: {} }
let etat: Cloche = VIDE
const abonnes = new Set<() => void>()
const poser = (p: Partial<Cloche>) => {
  etat = { ...etat, ...p }
  // Seulement un chiffre : la cloche l'affiche tout de suite à la prochaine ouverture
  if (etat.todos) try { sessionStorage.setItem(CLE_NOMBRE, String(nombre(etat))) } catch { /* navigation privée */ }
  abonnes.forEach(f => f())
}
const marquer = (key: string, e: Etat | null) => { const etats = { ...etat.etats }; if (e) etats[key] = e; else delete etats[key]; poser({ etats }) }

export const useCloche = () => useSyncExternalStore(f => { abonnes.add(f); return () => { abonnes.delete(f) } }, () => etat, () => VIDE)
export const restants = (c: Pick<Cloche, 'etats'>, todos: Todo[]) => todos.filter(t => c.etats[t.key]?.s !== 'regle')
/** Le chiffre de la cloche : seulement ce qui reste à faire */
export const nombre = (c: Cloche) => restants(c, c.todos ?? []).filter(t => !['parti', 'envoi', 'fait'].includes(c.etats[t.key]?.s ?? '')).length

let enCours: Promise<void> | null = null
export function charger(force = false): Promise<void> {
  if (enCours) return enCours
  if (!force && Date.now() - etat.at < FRAIS_MS) return Promise.resolve()
  enCours = fetch('/api/notifications/list?limit=20', { cache: 'no-store' })
    .then(r => (r.ok ? r.json() : null))
    .then(j => { if (j) poser({ todos: j.todos ?? [], feed: j.items ?? [], today: j.today ?? '', calme: j.calme ?? '', at: Date.now() }) })
    .catch(() => undefined)
    .finally(() => { enCours = null })
  return enCours
}
/** Changement de page, retour sur l'onglet : au plus toutes les 5 minutes */
export const chargerSiVieux = () => { if (Date.now() - etat.at > 300_000) void charger() }
/** Données déjà lues par la page Notifications : pas de nouvel appel */
export function amorcer(p: { todos: Todo[]; feed: FeedItem[]; today: string; calme: string }) { poser({ ...p, at: Date.now() }) }
export function lus(keys: Set<string>) { poser({ feed: etat.feed.map(i => (keys.has(i.key) ? { ...i, read: true } : i)) }) }

export const ouvrir = (key: string) => marquer(key, { s: 'ouvert' })
export const fermer = (key: string) => marquer(key, null)

type Envoi = { key: string; type: EnvoiType; ids: string[]; texte: string; timer: number }
const attente = new Map<string, Envoi>()

async function partir(e: Envoi) {
  if (!attente.delete(e.key)) return
  window.clearTimeout(e.timer)
  marquer(e.key, { s: 'envoi', texte: e.texte })
  try {
    const r = await fetch('/api/notifications/agir', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ type: e.type, ids: e.ids }), keepalive: true })
    const j = await r.json().catch(() => ({})) as { faits?: number; echecs?: Array<{ error: string }>; error?: string }
    const erreur = j.error ?? j.echecs?.[0]?.error ?? (r.ok ? null : 'Ce n’est pas passé. Réessaie.')
    if (erreur) { marquer(e.key, { s: 'erreur', texte: j.faits ? `${j.faits} parti${j.faits > 1 ? 's' : ''}, mais : ${erreur}` : erreur }); if (j.faits) void charger(true); return }
    marquer(e.key, { s: 'fait', texte: e.texte })
    window.setTimeout(() => { marquer(e.key, { s: 'regle' }); void charger(true) }, e.type === 'caution' ? 5000 : 1200)
  } catch { marquer(e.key, { s: 'erreur', texte: 'Pas de connexion. Rien n’est parti, réessaie.' }) }
}

/** Lance un envoi. `direct` : sans délai d'annulation (caution, déjà confirmée). */
export function agir(todo: Todo, ids: string[], texte: string, opts: { type?: EnvoiType; direct?: boolean } = {}) {
  const type = opts.type ?? todo.envoi
  if (!type || !ids.length || attente.has(todo.key) || etat.etats[todo.key]?.s === 'envoi') return
  const e: Envoi = { key: todo.key, type, ids, texte, timer: 0 }
  attente.set(todo.key, e)
  if (opts.direct) { void partir(e); return }
  marquer(todo.key, { s: 'parti', texte })
  e.timer = window.setTimeout(() => void partir(e), ANNULER_MS)
}
export function annuler(key: string) {
  const e = attente.get(key)
  if (!e) return
  window.clearTimeout(e.timer)
  attente.delete(key)
  marquer(key, null)
}

if (typeof window !== 'undefined') {
  const vite = () => { for (const e of [...attente.values()]) void partir(e) }
  window.addEventListener('pagehide', vite)
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') vite() })
}
