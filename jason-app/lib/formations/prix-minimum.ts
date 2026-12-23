// Exercice « Trouve ton prix minimum » (leçon 1 de « Mettre le bon prix »).
// Même calcul que la leçon : (charges / nuits + ménage / durée) / (1 - frais).
// Frais Airbnb : 15,5 % + TVA = 18,6 % pour un hôte sans numéro de TVA
// (vérifié le 23/11/2026, voir content.ts de la formation). Calcul pur, testé.
export const FRAIS_AIRBNB_TTC = 0.186

export interface PrixMinimumEntree { charges: number; nuits: number; menage: number; duree: number }

export function prixMinimum(e: PrixMinimumEntree) {
  const charges = e.charges / Math.max(1, e.nuits)
  const menage = e.menage / Math.max(1, e.duree)
  const total = Math.round((charges + menage) / (1 - FRAIS_AIRBNB_TTC))
  const c = Math.round(charges)
  const m = Math.round(menage)
  // Les trois lignes affichées s'additionnent toujours au total affiché
  return { total, charges: c, menage: m, frais: total - c - m }
}

const LIGNE = /^Mon prix minimum sur Airbnb : (\d+) € la nuit$/m

/** Garde le prix dans la note de la leçon, sans toucher au reste de la note. */
export function noteAvecPrix(note: string, total: number): string {
  const ligne = `Mon prix minimum sur Airbnb : ${total} € la nuit`
  if (LIGNE.test(note)) return note.replace(LIGNE, ligne)
  return note.trim() ? `${ligne}\n${note}` : ligne
}

export function prixDepuisNote(note: string | null | undefined): number | null {
  const m = LIGNE.exec(note ?? '')
  return m ? Number(m[1]) : null
}
