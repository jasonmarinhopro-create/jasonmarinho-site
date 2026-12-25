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

/** Prix de la prochaine année du parrain avec n filleuls, en centimes */
export const prixAvecFilleuls = (normal: number, n: number) => Math.round((normal * (100 - pctParrain(n))) / 100)
/** Standard, en centimes : prix montré à un pro sans abonnement */
export const PRIX_STANDARD = 7998

/** « 47,99 € », « 0 € » */
export const prixCourt = (centimes: number) => `${centimes % 100 ? euros(centimes) : (centimes / 100).toLocaleString('fr-FR')}\u00a0€`

const EN_LETTRES = ['', 'Un', 'Deux', 'Trois', 'Quatre']
export function titreParrainage(n: number): string {
  if (n <= 0) return `Invite ${FILLEULS_MAX} pros, ton année est offerte`
  if (n >= FILLEULS_MAX) return 'Bravo, ta prochaine année est offerte'
  return `${EN_LETTRES[n]} filleul${n > 1 ? 's' : ''}, ton année baisse déjà`
}

export const messageInvitation = (lien: string) =>
  `Salut ! J'ai ma fiche sur Guidhôte, l'annuaire où les hôtes trouvent leur équipe de ménage, leur photographe ou leur artisan, sans commission. Avec mon lien, tu as 20\u00a0% de réduction sur ta première année Standard\u00a0: ${lien}`

/** Petit rappel à un filleul qui n'a pas terminé */
export const messageRappel = (etape: Etape) => etape === 'inscrit'
  ? "Salut ! Ta fiche Guidhôte est commencée. Il te reste à la compléter pour que les hôtes te trouvent. Tes 20\u00a0% de réduction t'attendent sur la formule Standard\u00a0: https://app.guidhote.fr"
  : "Salut ! Ta fiche Guidhôte est prête. Avec la formule Standard, tu reçois toutes tes demandes en entier, et tes 20\u00a0% de réduction t'attendent\u00a0: https://app.guidhote.fr"
