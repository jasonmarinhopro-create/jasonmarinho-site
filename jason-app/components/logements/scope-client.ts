// Choisir le logement affiché, côté navigateur (23/12/2026). Un seul endroit
// écrit le cookie ; le menu et la pastille des pages écoutent SCOPE_EVENT pour
// montrer le même logement sans attendre un nouveau rendu du cadre.
export const SCOPE_EVENT = 'jm-logement-choisi'

export const announceScope = (id: string) => window.dispatchEvent(new CustomEvent(SCOPE_EVENT, { detail: id }))

/** Enregistre le choix. false : réseau indisponible, rien n'a changé */
export async function chooseLogement(id: string): Promise<boolean> {
  const res = await fetch('/api/me/active-property', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ propertyId: id }),
    cache: 'no-store',
  }).catch(() => null)
  if (!res?.ok) return false
  announceScope(id)
  if (id !== 'all') try { localStorage.setItem(RECENTS, JSON.stringify([id, ...recents().filter(x => x !== id)].slice(0, 4))) } catch { /* stockage indisponible */ }
  return true
}

const RECENTS = 'jm:logements-recents:v1'
/** Derniers logements choisis sur cet appareil */
export function recents(): string[] {
  try { const a = JSON.parse(localStorage.getItem(RECENTS) ?? '[]') as unknown; return Array.isArray(a) ? a.filter((x): x is string => typeof x === 'string') : [] } catch { return [] }
}

export interface LogementInfo { id: string; adresse: string | null; proprietaire_nom: string | null; proprietaire_email: string | null; proprietaire_telephone: string | null }
/** Propriétaires et adresses, pour la recherche. Liste vide si la lecture échoue : on cherche alors dans les noms */
export async function loadInfos(): Promise<LogementInfo[]> {
  const res = await fetch('/api/me/active-property', { cache: 'no-store' }).catch(() => null)
  if (!res?.ok) return []
  return ((await res.json().catch(() => ({}))) as { logements?: LogementInfo[] }).logements ?? []
}

export interface Situation { id: string; phrase: string; resume: string; nuits: Array<{ jour: number; prise: boolean }> }
/** Où en est chaque logement, lu à l'ouverture du panneau. Vide si la lecture échoue */
export async function loadSituations(): Promise<Situation[]> {
  const res = await fetch('/api/me/logements-situation', { cache: 'no-store' }).catch(() => null)
  if (!res?.ok) return []
  return ((await res.json().catch(() => ({}))) as { logements?: Situation[] }).logements ?? []
}
