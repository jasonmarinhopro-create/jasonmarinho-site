// Écriture des sommes et des communes dans l'espace investisseur
export const eur = (n: number) => `${Math.round(n).toLocaleString('fr-FR').replace(/[\u202f\s]/g, '\u00a0')}\u00a0€`
export const mille = (n: number) => eur(Math.round(n / 1000) * 1000)
/** Loyers d'une année, à la centaine : le même arrondi dans tous les onglets */
export const cent = (n: number) => eur(Math.round(n / 100) * 100)
export const signe = (n: number) => `${n > 0 ? '+\u00a0' : n < 0 ? '-\u00a0' : ''}${eur(Math.abs(n))}`
export const villeSeule = (n: string) => n.replace(/ \d+er? Arrondissement$/, '')
