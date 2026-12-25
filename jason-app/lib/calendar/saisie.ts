// Formulaire d'ajout du Calendrier (25/12/2026) : calculs purs.
import type { Stay } from './stays'

const norm = (n: string) => n.trim().toLowerCase()

/** Un séjour du logement touche ces nuits. Le jour d'un départ reste libre pour une arrivée. */
export function isTaken(stays: Array<Pick<Stay, 'logement' | 'start' | 'end'>>, nom: string, start: string, end: string): boolean {
  return stays.some(s => norm(s.logement) === norm(nom) && start < s.end && end > s.start)
}

/** « Marie Petit Durand » : prénom Marie, nom Petit Durand */
export function splitName(full: string): { prenom: string; nom: string } {
  const [prenom = '', ...rest] = full.trim().split(/\s+/)
  return { prenom, nom: rest.join(' ') }
}

/** Jours d'un mois (m de 0 à 11), précédés des cases vides jusqu'au lundi */
export function monthDays(y: number, m: number): Array<string | null> {
  const before = (new Date(Date.UTC(y, m, 1)).getUTCDay() + 6) % 7
  const n = new Date(Date.UTC(y, m + 1, 0)).getUTCDate()
  const p = (v: number) => String(v).padStart(2, '0')
  return [...Array<null>(before).fill(null), ...Array.from({ length: n }, (_, i) => `${y}-${p(m + 1)}-${p(i + 1)}`)]
}
