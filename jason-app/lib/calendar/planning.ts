// Planning du Calendrier : une ligne par logement, les jours en colonnes
// (23/12/2026). Calcul pur, testé dans planning.test.ts.
import { diffDays, type Stay } from './stays'
import { normNom } from '@/lib/logements/scope'

export interface PlanBar {
  stay: Stay
  /** Position en jours depuis le premier jour affiché (milieu du jour d'arrivée au milieu du départ) */
  x0: number
  x1: number
  /** Rang dans la ligne : plus de 0 = deux séjours en même temps */
  row: number
  openStart: boolean
  openEnd: boolean
}

export interface PlanRow {
  bars: PlanBar[]
  rows: number
  /** Deux séjours se chevauchent dans les jours affichés */
  conflit: boolean
}

/** Séjours d'un logement placés sur `days` jours à partir de `from` */
export function planRow(stays: Stay[], from: string, days: number): PlanRow {
  const bars: PlanBar[] = []
  const ends: number[] = []
  for (const stay of [...stays].sort((a, b) => a.start.localeCompare(b.start) || a.end.localeCompare(b.end))) {
    const a = diffDays(from, stay.start) + 0.5
    const b = Math.max(diffDays(from, stay.end) + 0.5, a + 0.5)
    if (b <= 0 || a >= days) continue
    let row = ends.findIndex(e => e <= a)
    if (row < 0) row = ends.length
    ends[row] = b
    bars.push({ stay, x0: Math.max(0, a), x1: Math.min(days, b), row, openStart: a < 0, openEnd: b > days })
  }
  return { bars, rows: Math.max(1, ends.length), conflit: ends.length > 1 }
}

/** Séjours rangés par logement (nom normalisé). Clé '' : sans logement connu */
export function staysByLogement(stays: Stay[]): Map<string, Stay[]> {
  const m = new Map<string, Stay[]>()
  for (const s of stays) {
    const k = normNom(s.logement)
    const l = m.get(k)
    if (l) l.push(s); else m.set(k, [s])
  }
  return m
}
