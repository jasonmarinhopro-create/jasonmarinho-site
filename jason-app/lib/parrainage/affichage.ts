// Parrainage : ce qui sert aussi dans le navigateur (aucune dépendance serveur)
export const PCT_PAR_FILLEUL = 20
export const FILLEULS_MAX = 5

/** Réduction du parrain pour n filleuls payants dans la période */
export const pctParrain = (n: number) => Math.min(Math.max(0, n), FILLEULS_MAX) * PCT_PAR_FILLEUL

export const euros = (centimes: number) => (centimes / 100).toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

export type Etape = 'refuse' | 'inscrit' | 'fiche_complete' | 'payant'
export const ETAPES: Array<{ cle: Exclude<Etape, 'refuse'>; label: string }> = [
  { cle: 'inscrit', label: 'Inscrit' }, { cle: 'fiche_complete', label: 'Fiche complète' }, { cle: 'payant', label: 'Payant' },
]

export function texteBarre(n: number): string {
  const k = Math.min(n, FILLEULS_MAX)
  return `${k} / ${FILLEULS_MAX} filleuls · -${pctParrain(k)} % sur ton prochain renouvellement`
}
