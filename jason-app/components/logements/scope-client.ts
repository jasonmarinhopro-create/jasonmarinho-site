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
  return true
}
