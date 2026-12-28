// Objet de l'e-mail d'un message au voyageur : neutre, le texte appartient à
// l'hôte (qui tutoie ou vouvoie). Pur, testé dans afaire.test.ts.
export function objetMessage(m: { moment: string; lieu: string; titreMoment: string }): string {
  const debut = m.moment === 'veille-arrivee' ? 'Informations d’arrivée' : m.moment === 'avant-arrivee' ? 'Bientôt l’arrivée' : m.moment === 'arrivee' ? 'Tout va bien ?'
    : m.moment === 'veille-depart' ? 'Informations de départ' : m.moment === 'avis' ? 'Merci pour ce séjour' : m.titreMoment
  return (m.moment === 'arrivee' ? debut : `${debut} : ${m.lieu}`).replace(/\s+/g, ' ').slice(0, 120)
}
