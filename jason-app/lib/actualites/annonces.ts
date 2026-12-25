// Petites annonces du journal de l'hôte (24/12/2026, Jason : « mettre des
// petites annonces, des petites pubs sur le reste de l'appli »). Uniquement des
// pages et des fonctions qui existent ; adresses vérifiées par annonces.test.ts.
export interface Annonce { id: string; titre: string; texte: string; lien: string; href: string }

const PRO = 'https://guidhote.fr/trouver-un-pro?utm_source=app&utm_medium=journal&metier='

export const COURRIER: Annonce = {
  id: 'courrier', titre: 'Une nouvelle te concerne\u00a0?', texte: 'Tu ne sais pas quoi faire : pose ta question, je te réponds, ou un autre hôte.',
  lien: 'Poser ma question', href: '/dashboard/entre-hotes/forum?ask=1&cat=reglementation',
}

export const ANNONCES: Annonce[] = [
  { id: 'menage', titre: 'Cherche équipe de ménage', texte: 'Décris ton logement, les équipes de ton secteur peuvent te répondre.', lien: 'Faire ma demande', href: `${PRO}menage` },
  { id: 'messages', titre: 'Messages déjà écrits', texte: 'Arrivée, départ, remerciement : le bon message t’attend le bon jour.', lien: 'Voir mes messages', href: '/dashboard/gabarits' },
  { id: 'calcul', titre: 'Impôts, prix, rentabilité', texte: 'Les simulateurs font le calcul avec tes propres chiffres.', lien: 'Faire un calcul', href: '/dashboard/outils' },
  { id: 'photo', titre: 'Photographe demandé', texte: 'De belles photos changent une annonce. Trouve quelqu’un près de chez toi.', lien: 'Faire ma demande', href: `${PRO}photographe` },
  { id: 'google', titre: 'Une fiche Google, ou pas ?', texte: 'Tous les logements n’y ont pas droit. Vérifie le tien en un geste.', lien: 'Vérifier', href: '/dashboard/visibilite/google' },
  { id: 'formations', titre: 'Cours pour hôtes', texte: 'Prix, annonce, avis, impôts : des leçons courtes, à ton rythme.', lien: 'Voir les formations', href: '/dashboard/apprendre/formations' },
  { id: 'verifier', titre: 'Voyageur inconnu\u00a0?', texte: 'Fais une vérification avant d’accepter la réservation.', lien: 'Vérifier un voyageur', href: '/dashboard/securite' },
  { id: 'driing', titre: 'Louer sans commission', texte: 'Driing est une plateforme de réservation en direct. J’en suis co-fondateur.', lien: 'Découvrir Driing', href: 'https://guidhote.fr/blog/driing-plateforme-vacances-sans-commissions' },
]

/** `n` annonces, différentes chaque jour (`jour` : AAAA-MM-JJ), le courrier des lecteurs en premier */
export function annoncesDuJour(jour: string, n: number): Annonce[] {
  const debut = Math.floor(Date.parse(`${jour}T00:00:00Z`) / 86_400_000) * Math.max(1, n - 1)
  return [COURRIER, ...Array.from({ length: Math.min(n - 1, ANNONCES.length) }, (_, i) => ANNONCES[(debut + i) % ANNONCES.length])]
}
