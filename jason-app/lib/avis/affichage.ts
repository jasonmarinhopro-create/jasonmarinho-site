// Avis : ce qui sert aussi dans le navigateur (aucune dépendance serveur)
export const MENTION_AVIS = 'Avis vérifié : mission obtenue via jasonmarinho.com'

export interface Resume { moyenne: number; nombre: number }

/** Note moyenne arrondie au dixième et nombre d'avis */
export function resumeAvis(notes: number[]): Resume | null {
  if (!notes.length) return null
  return { moyenne: Math.round((notes.reduce((a, b) => a + b, 0) / notes.length) * 10) / 10, nombre: notes.length }
}

export const noteFr = (n: number) => n.toLocaleString('fr-FR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })
