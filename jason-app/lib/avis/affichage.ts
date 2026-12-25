// Avis : ce qui sert aussi dans le navigateur (aucune dépendance serveur)
export const MENTION_AVIS = 'Avis vérifié : mission obtenue via guidhote.fr'

export interface Resume { moyenne: number; nombre: number }

/** Note moyenne arrondie au dixième et nombre d'avis */
export function resumeAvis(notes: number[]): Resume | null {
  if (!notes.length) return null
  return { moyenne: Math.round((notes.reduce((a, b) => a + b, 0) / notes.length) * 10) / 10, nombre: notes.length }
}

export const noteFr = (n: number) => n.toLocaleString('fr-FR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })

/** Un avis attendu : l'hôte a confirmé la mission, je m'occupe de lui demander son avis */
export interface AvisEnRoute { auteur: string; ville: string; etat: 'prevu' | 'demande'; date: string }

/** Début de réponse proposé au pro, à relire avant de publier (« Un hôte » : auteur sans nom) */
export function brouillonReponse(auteur: string, note: number): string {
  const prenom = auteur === 'Un hôte' ? '' : auteur.split(' ')[0]
  const merci = prenom ? `Merci ${prenom}` : 'Merci'
  if (note >= 4) return `${merci}, ça me fait très plaisir. Au plaisir de travailler à nouveau ensemble.`
  return `${merci} pour ce retour. J'en tiens compte pour les prochaines missions.`
}

/** Texte à coller sur un réseau social : l'avis, son auteur et le lien de la fiche */
export function textePartage(a: { note: number; commentaire: string | null; auteur: string }, url: string): string {
  const debut = a.commentaire ? `« ${a.commentaire.trim()} »\n${a.auteur}, ${a.note} sur 5.` : `${a.auteur} m'a donné ${a.note} sur 5.`
  return `${debut} ${MENTION_AVIS}.\nMa fiche : ${url}#avis`
}

export function titreAvis(moyenne: number): string {
  return moyenne >= 4 ? 'Tes clients te recommandent' : 'Ce que disent tes clients'
}
