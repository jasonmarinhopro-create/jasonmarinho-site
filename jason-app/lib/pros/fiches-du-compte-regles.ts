// Règles pures de l'arrêt des fiches à la suppression du compte (testées).

/** L'abonnement doit-il être annulé chez Stripe ? Non s'il est déjà terminé. */
export function abonnementAArreter(statut: string | null | undefined): boolean {
  return !['canceled', 'incomplete_expired'].includes(String(statut ?? ''))
}

/** Phrase d'avertissement de l'écran de suppression, pour une fiche. */
export function avertissementFiche(f: { nom: string; metier: string; abonnementId: string | null; abonnementStatut: string | null }): string {
  const nom = f.nom ? `« ${f.nom} »` : ''
  const abo = f.abonnementId && abonnementAArreter(f.abonnementStatut)
    ? ' et son abonnement arrêté tout de suite, sans remboursement de la période en cours'
    : ''
  return `Ta fiche ${f.metier} ${nom}`.replace(/\s+/g, ' ').trim() + ` sera retirée de l’annuaire${abo}.`
}
