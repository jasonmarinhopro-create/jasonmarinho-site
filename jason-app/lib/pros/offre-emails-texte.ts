// Textes de l'e-mail « paiement confirmé » (offre des pros, 06/12/2026). Pur, testé.
export function deblocageTexte(debloquees: number): { titre: string; preview: string; intro: string; suite: string; fiche: string } {
  const n = Math.max(0, Math.floor(debloquees))
  return {
    titre: 'Ton abonnement est actif',
    preview: n ? `${n} demande${n > 1 ? 's' : ''} débloquée${n > 1 ? 's' : ''}` : 'Les prochaines demandes t’arrivent en entier',
    intro: n
      ? `Paiement bien reçu. ${n > 1 ? `Tes ${n} demandes verrouillées sont débloquées` : 'Ta demande verrouillée est débloquée'} : les coordonnées des hôtes sont dans « Demandes reçues ».`
      : 'Paiement bien reçu. Tu n’avais pas de demande verrouillée encore déblocable (moins de 30 jours et pas fermée par l’hôte).',
    suite: 'Désormais, chaque demande d’hôte de ta zone t’arrive en entier, avec ses coordonnées, par e-mail et dans ton espace.',
    fiche: 'Tu peux aussi afficher ton téléphone et ton site sur ta fiche, depuis Ma fiche. Ton abonnement est annuel et se résilie à tout moment depuis ton espace.',
  }
}
