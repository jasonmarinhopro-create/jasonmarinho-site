// Prospection de liens vers guidhote.fr (22/12/2026, Jason : « une partie pour
// gagner des backlinks »). Brouillon d'e-mail par type de site, à relire puis
// envoyer par Jason depuis sa boîte : rien ne part tout seul. Règles du plan
// (docs/claude/netlinking.md) : jamais d'achat ni d'échange de liens en masse,
// une proposition utile au lecteur du site visé. Vouvoiement, « je ».

export const CATEGORIES: Record<string, string> = {
  blog_lcd: 'Blog location courte durée',
  media: 'Média',
  conciergerie: 'Conciergerie',
  logiciel: 'Logiciel pour hôtes',
  association: 'Association',
  office_tourisme: 'Office de tourisme',
  formation: 'Formation',
  podcast: 'Podcast',
  annuaire: 'Annuaire',
  autre: 'Autre',
}

export const LIEN_STATUT_LABEL = {
  a_contacter: 'À contacter',
  contacte: 'Contacté',
  a_repondu: 'A répondu',
  lien_obtenu: 'Lien obtenu',
  refuse: 'Refusé',
  ecarte: 'Écarté',
} as const

const SIGNATURE = 'Jason Marinho\nFondateur de Guidhôte, co-fondateur de Driing\nhttps://guidhote.fr'
const PRESENTATION = 'Je suis Jason Marinho, fondateur de Guidhôte (guidhote.fr), un site gratuit qui accompagne les hôtes en location courte durée : guides de 60 villes avec la taxe de séjour officielle, calculateurs, et un annuaire de pros (ménage, photo, dépannage).'

const INTRO: Record<string, { objet: string; demande: string }> = {
  media: { objet: 'Location courte durée : des chiffres et des guides à citer', demande: 'Si un de vos prochains articles parle de location courte durée, mes pages par ville (taxe de séjour, règles locales, chiffres sourcés) peuvent servir de source. Je peux aussi vous proposer un article invité, écrit pour vos lecteurs, sans contrepartie.' },
  blog_lcd: { objet: 'Une source pour votre article, ou un article invité ?', demande: 'Vos lecteurs cherchent souvent la taxe de séjour exacte de leur commune : j\'ai réuni les tarifs officiels ville par ville. Si cela vous est utile, n\'hésitez pas à citer la page. Je peux aussi écrire un article invité pour votre blog.' },
  logiciel: { objet: 'Des ressources gratuites pour vos clients hôtes', demande: 'Vos clients hôtes ont souvent les mêmes questions (taxe de séjour, règles de leur ville, trouver une équipe de ménage). Avez-vous une page ressources, partenaires ou un blog où Guidhôte pourrait leur être utile ? Je peux aussi proposer un article invité.' },
  conciergerie: { objet: 'Une ressource gratuite pour les propriétaires que vous accompagnez', demande: 'Les propriétaires que vous accompagnez peuvent y trouver la taxe de séjour et les règles de leur ville. Si vous avez une page ressources ou un blog, un lien vers le guide de votre ville leur serait utile. Je peux aussi présenter votre conciergerie dans mon guide local.' },
  association: { objet: 'Des guides gratuits pour vos adhérents loueurs', demande: 'Mes guides par ville et la taxe de séjour officielle peuvent aider vos adhérents. Avez-vous une page ressources où les ajouter ? Je reste disponible pour adapter un contenu à vos membres.' },
  office_tourisme: { objet: 'Un guide gratuit pour les loueurs de meublés de votre territoire', demande: 'Votre espace pro accompagne les loueurs de meublés : mon guide de votre ville (taxe de séjour officielle, règles locales, pros du secteur) pourrait compléter vos ressources. Tout est gratuit pour les loueurs.' },
  formation: { objet: 'Des ressources gratuites pour vos élèves', demande: 'Vos élèves trouveront dans mes guides la taxe de séjour et les règles de chaque ville, utiles en pratique. Si vous avez une page ressources, un lien leur serait utile. Je peux aussi intervenir ou écrire un article.' },
  podcast: { objet: 'Un invité pour parler de location courte durée ?', demande: 'Je serais ravi de venir parler des règles par ville, de la taxe de séjour ou de la recherche de pros de confiance. La page de l\'épisode pourrait renvoyer vers les guides gratuits.' },
}

/** L'idée de proposition (angle) est une note pour Jason, affichée à côté : elle n'entre pas dans l'e-mail. */
export function proposerMessageLien(c: { categorie: string }): { objet: string; texte: string } {
  const i = INTRO[c.categorie] ?? INTRO.blog_lcd
  return {
    objet: i.objet,
    texte: `Bonjour,\n\n${PRESENTATION}\n\n${i.demande}\n\nJe reste disponible pour un échange de 15 minutes si c'est plus simple.\n\nBien à vous,\n${SIGNATURE}`,
  }
}
