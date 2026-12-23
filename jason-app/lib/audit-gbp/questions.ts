// Catalogue des questions pour l'audit Google Business Profile (GBP)
// spécifique à la location courte durée.
// Ne pas modifier les `id` après mise en production : ils sont stockés en BDD.
//
// Retirées le 23/12/2026 (docs/claude/formations.md) : le thème « Q&A »
// (messagerie supprimée par Google en juillet 2024, questions-réponses fin 2025)
// et le nom des fichiers photo (aucune source Google). Leurs réponses restent en
// base dans les anciens audits : le calcul ignore tout identifiant inconnu.

export type PillarId = 'identite' | 'photos' | 'avis' | 'posts' | 'attributs'

export interface Pillar {
  id: PillarId
  label: string
  description: string
  weight: number   // Poids dans le score global
  icon: string     // Nom de l'icône Phosphor (ex: 'IdentificationCard')
  color: string    // Couleur d'accent
}

export const PILLARS: Pillar[] = [
  { id: 'identite',  label: 'Identité',   description: 'Nom, catégorie, adresse, description', weight: 1.2, icon: 'IdentificationCard', color: '#3f8f6b' },
  { id: 'photos',    label: 'Photos',     description: 'Quantité, qualité, fraîcheur',          weight: 1.5, icon: 'Camera',             color: '#c98a1b' },
  { id: 'avis',      label: 'Avis',       description: 'Volume, note, taux de réponse',         weight: 1.5, icon: 'Star',               color: '#FFD56B' },
  { id: 'posts',     label: 'Posts',      description: 'Fréquence et qualité des publications', weight: 1.0, icon: 'Megaphone',          color: '#34d399' },
  { id: 'attributs', label: 'Attributs',  description: 'Services, équipements, horaires',       weight: 0.8, icon: 'Sparkle',            color: '#f472b6' },
]

export type AnswerValue = string | number | boolean

interface ChoiceOption { value: string; label: string; score: number }

export interface Question {
  id: string
  pillar: PillarId
  label: string
  help?: string
  type: 'choice' | 'boolean' | 'number_bucket'
  weight: number  // Poids relatif au sein du pilier (1-5)
  options?: ChoiceOption[]
  buckets?: { min: number; max: number; score: number; label: string }[]
  maxScore: number  // Score maximum pour cette question
  actionIfMissing: string  // Conseil affiché si réponse non optimale
}

export const QUESTIONS: Question[] = [
  // ─── PILIER 1 : IDENTITÉ ───
  {
    id: 'category_main',
    pillar: 'identite',
    label: 'Quelle est ta catégorie principale sur Google Business Profile ?',
    help: 'Tu la vois sous ton nom, sur ta fiche. Prends celle qui décrit exactement ton activité. Rappel : Google réserve les fiches aux activités qui accueillent leurs clients (gîte, chambres d\'hôtes, conciergerie), pas aux appartements loués sans accueil.',
    type: 'choice',
    weight: 5,
    maxScore: 5,
    options: [
      { value: 'location_vacances',    label: 'Location de vacances (apparts, maisons louées par nuit)', score: 5 },
      { value: 'gite',                 label: 'Gîte (maison entière à la campagne / rural)',             score: 5 },
      { value: 'chambres_hotes',       label: 'Chambres d\'hôtes (B&B, accueil avec petit-déjeuner)',    score: 5 },
      { value: 'conciergerie',         label: 'Conciergerie ou agence de location de vacances',           score: 5 },
      { value: 'maison_vacances',      label: 'Maison de vacances',                                       score: 5 },
      { value: 'appartement_vacances', label: 'Appartement de vacances',                                  score: 5 },
      { value: 'logement_vacances',    label: 'Logement de vacances',                                     score: 5 },
      { value: 'maison_campagne',      label: 'Maison de campagne',                                       score: 4 },
      { value: 'appart_hotel',         label: 'Appart-hôtel',                                             score: 3 },
      { value: 'hotel',                label: 'Hôtel',                                                    score: 2 },
      { value: 'autre',                label: 'Autre / je ne sais pas',                                   score: 0 },
    ],
    actionIfMissing: 'Choisis la catégorie qui colle exactement à ton activité : "Gîte" pour une maison rurale entière, "Chambres d\'hôtes" pour du B&B, "Agence de location de vacances" pour une conciergerie. C\'est ce critère qui détermine sur quelles recherches tu apparais.',
  },
  {
    id: 'category_secondary_count',
    pillar: 'identite',
    label: 'Combien de catégories secondaires as-tu ajoutées ?',
    help: 'Les catégories secondaires permettent à Google d\'afficher ta fiche sur plus de types de recherches. Ex : un gîte peut aussi cocher "Maison de vacances" et "Logement de vacances".',
    type: 'number_bucket',
    weight: 3,
    maxScore: 3,
    buckets: [
      { min: 0, max: 0, score: 0, label: 'Aucune' },
      { min: 1, max: 1, score: 1, label: '1' },
      { min: 2, max: 3, score: 3, label: '2 ou 3' },
      { min: 4, max: 99, score: 3, label: '4 ou plus' },
    ],
    actionIfMissing: 'Ajoute 2 à 3 catégories secondaires pertinentes parmi : Logement de vacances, Maison de vacances, Appartement de vacances, Gîte, Maison de campagne. Google conseille d\'en mettre le moins possible : garde celles qui décrivent vraiment ton activité.',
  },
  {
    id: 'description_filled',
    pillar: 'identite',
    label: 'Ta description fait-elle au moins 500 caractères et inclut-elle 3 mots-clés (ville, type de bien, équipements) ?',
    help: 'La description fait 750 caractères au plus. Écris-la pour le voyageur : ce que tu proposes, où, et pour qui.',
    type: 'boolean',
    weight: 4,
    maxScore: 4,
    actionIfMissing: 'Rédige une description de 500-750 caractères avec ville, type de bien, équipements clés (piscine, jardin, vue mer, etc.), capacité d\'accueil et public cible (familles, couples, télétravailleurs).',
  },
  {
    id: 'address_complete',
    pillar: 'identite',
    label: 'Ton adresse postale est-elle renseignée et vérifiée ?',
    help: 'Vérifiée = Google a confirmé ta fiche, le plus souvent avec une vidéo. C\'est lui qui choisit la méthode.',
    type: 'boolean',
    weight: 5,
    maxScore: 5,
    actionIfMissing: 'Vérifie ton adresse via la méthode proposée par Google (souvent une vidéo). Sans vérification, ta fiche reste invisible sur Google Maps.',
  },
  {
    id: 'phone_website',
    pillar: 'identite',
    label: 'As-tu renseigné un numéro de téléphone ET un site web (ou page de réservation directe) ?',
    help: 'Le site web peut être ton propre site, ta page Driing, ou même ta page Facebook. L\'important est d\'avoir un lien cliquable depuis la fiche.',
    type: 'boolean',
    weight: 3,
    maxScore: 3,
    actionIfMissing: 'Ajoute un téléphone et un lien web. Si tu n\'as pas de site, mets ta page Driing (je suis co-fondateur) ou ta page Facebook : le voyageur a besoin d\'un point de contact pour passer à l\'action.',
  },

  // ─── PILIER 2 : PHOTOS ───
  {
    id: 'photos_count',
    pillar: 'photos',
    label: 'Combien de photos as-tu publiées au total sur ta fiche ?',
    type: 'number_bucket',
    weight: 5,
    maxScore: 5,
    buckets: [
      { min: 0,  max: 9,   score: 0, label: 'Moins de 10' },
      { min: 10, max: 19,  score: 2, label: '10 à 19' },
      { min: 20, max: 39,  score: 4, label: '20 à 39' },
      { min: 40, max: 999, score: 5, label: '40 ou plus' },
    ],
    actionIfMissing: 'Vise 40+ photos : 1 par pièce, plusieurs angles du salon, vue extérieure, environnement (plage, commerces, sites touristiques à 5 min).',
  },
  {
    id: 'cover_photo',
    pillar: 'photos',
    label: 'As-tu défini une photo de couverture grand-angle qui montre l\'ambiance du logement ?',
    type: 'boolean',
    weight: 3,
    maxScore: 3,
    actionIfMissing: 'Choisis une photo de couverture lumineuse, prise au grand-angle (idéalement le salon ou la vue extérieure). C\'est la première chose que le voyageur voit.',
  },
  {
    id: 'logo_present',
    pillar: 'photos',
    label: 'As-tu ajouté un logo carré (ou photo de profil reconnaissable) ?',
    type: 'boolean',
    weight: 2,
    maxScore: 2,
    actionIfMissing: 'Ajoute un logo carré (250 × 250 pixels au moins), soit ton logo si tu en as un, soit une photo représentative cohérente avec ton branding.',
  },
  {
    id: 'photos_freshness',
    pillar: 'photos',
    label: 'Quand as-tu publié ta dernière photo ?',
    help: 'Si tu utilises Google Maps, va sur ta fiche → onglet Photos → tri par "Plus récentes".',
    type: 'choice',
    weight: 4,
    maxScore: 4,
    options: [
      { value: 'less_30',  label: 'Il y a moins de 30 jours',         score: 4 },
      { value: '30_90',    label: 'Il y a 30 à 90 jours',             score: 2 },
      { value: 'over_90',  label: 'Il y a plus de 3 mois',            score: 1 },
      { value: 'never',    label: 'Jamais ou je ne sais pas',         score: 0 },
    ],
    actionIfMissing: 'Ajoute une nouvelle photo par mois : le voyageur voit ton lieu tel qu\'il est aujourd\'hui. Profite des saisons pour varier (jardin l\'été, feu de cheminée l\'hiver).',
  },

  // ─── PILIER 3 : AVIS ───
  {
    id: 'reviews_count',
    pillar: 'avis',
    label: 'Combien d\'avis as-tu sur ta fiche Google ?',
    type: 'number_bucket',
    weight: 5,
    maxScore: 5,
    buckets: [
      { min: 0,   max: 4,    score: 0, label: '0 à 4' },
      { min: 5,   max: 9,    score: 2, label: '5 à 9' },
      { min: 10,  max: 24,   score: 4, label: '10 à 24' },
      { min: 25,  max: 9999, score: 5, label: '25 ou plus' },
    ],
    actionIfMissing: 'Vise au minimum 10 avis pour passer le seuil "fiche crédible". Envoie ton lien d\'avis aux voyageurs qui ont réservé en direct, après leur départ. Pas à ceux d\'Airbnb : la plateforme l\'interdit pour ses séjours.',
  },
  {
    id: 'reviews_average',
    pillar: 'avis',
    label: 'Quelle est ta note moyenne ?',
    type: 'choice',
    weight: 4,
    maxScore: 4,
    options: [
      { value: 'over_47',  label: '4,7 ou plus',         score: 4 },
      { value: '45_47',    label: 'Entre 4,5 et 4,7',    score: 3 },
      { value: '40_45',    label: 'Entre 4,0 et 4,5',    score: 2 },
      { value: 'under_40', label: 'Moins de 4,0',        score: 0 },
    ],
    actionIfMissing: 'Vise une note > 4,7. Concentre-toi sur les fondamentaux (propreté, communication, équipements promis) et signale à Google les avis qui ne respectent pas ses règles.',
  },
  {
    id: 'reviews_response_rate',
    pillar: 'avis',
    label: 'Réponds-tu aux avis (positifs ET négatifs) ?',
    type: 'choice',
    weight: 5,
    maxScore: 5,
    options: [
      { value: 'all',     label: 'Oui, à 100% des avis',          score: 5 },
      { value: 'most',    label: 'Aux principaux uniquement',     score: 3 },
      { value: 'negative',label: 'Seulement aux avis négatifs',   score: 2 },
      { value: 'none',    label: 'Non, je ne réponds pas',        score: 0 },
    ],
    actionIfMissing: 'Réponds à tous les avis, comme Google le conseille. Deux phrases suffisent, avec un détail du séjour plutôt qu\'un copier-coller.',
  },
  {
    id: 'reviews_recency',
    pillar: 'avis',
    label: 'Combien d\'avis as-tu reçus dans les 90 derniers jours ?',
    type: 'number_bucket',
    weight: 3,
    maxScore: 3,
    buckets: [
      { min: 0, max: 0, score: 0, label: 'Aucun' },
      { min: 1, max: 2, score: 1, label: '1 ou 2' },
      { min: 3, max: 5, score: 2, label: '3 à 5' },
      { min: 6, max: 99,score: 3, label: '6 ou plus' },
    ],
    actionIfMissing: 'Demande un avis Google après chaque séjour réservé en direct, avec ton lien. Jamais pour un séjour Airbnb : ses règles interdisent de demander un avis sur un autre site.',
  },

  // ─── PILIER 4 : POSTS ───
  {
    id: 'posts_frequency',
    pillar: 'posts',
    label: 'À quelle fréquence publies-tu des posts Google (mises à jour, événements, offres) ?',
    type: 'choice',
    weight: 4,
    maxScore: 4,
    options: [
      { value: 'weekly',   label: 'Au moins 1 fois par semaine',  score: 4 },
      { value: 'monthly',  label: 'Au moins 1 fois par mois',     score: 3 },
      { value: 'occasion', label: 'Occasionnellement',            score: 1 },
      { value: 'never',    label: 'Jamais',                       score: 0 },
    ],
    actionIfMissing: 'Publie une fois par semaine si tu peux, une ou deux fois par mois sinon. Quelques idées : disponibilités du mois, événement local, nouveau équipement, recette de saison, conseil voyageur.',
  },
  {
    id: 'posts_with_cta',
    pillar: 'posts',
    label: 'Tes posts contiennent-ils un appel à l\'action (bouton "Réserver", "En savoir plus") ?',
    type: 'boolean',
    weight: 3,
    maxScore: 3,
    actionIfMissing: 'Ajoute un bouton à chaque post : "Réserver" ou "En savoir plus", vers ta page Driing (je suis co-fondateur) ou ton site.',
  },
  {
    id: 'posts_recent',
    pillar: 'posts',
    label: 'Ton dernier post date-t-il de moins de 30 jours ?',
    type: 'boolean',
    weight: 3,
    maxScore: 3,
    actionIfMissing: 'Une nouveauté reste visible 6 mois, puis Google l\'archive. Mets-toi un rappel une fois par mois pour que ta fiche reste vivante.',
  },

  // ─── PILIER 5 : ATTRIBUTS ───
  {
    id: 'attributes_filled',
    pillar: 'attributs',
    label: 'As-tu coché tous les attributs pertinents (Wi-Fi, parking, animaux, climatisation, accessibilité) ?',
    help: 'Sur ta fiche : Modifier le profil > Plus > Attributs. Pour les chambres d\'hôtes/gîtes : pense aux attributs spécifiques (petit-déjeuner inclus, table d\'hôtes, espaces communs).',
    type: 'choice',
    weight: 4,
    maxScore: 4,
    options: [
      { value: 'all',     label: 'Tous (15+)',         score: 4 },
      { value: 'most',    label: 'La plupart (8-14)',  score: 3 },
      { value: 'few',     label: 'Quelques-uns (1-7)', score: 1 },
      { value: 'none',    label: 'Aucun',              score: 0 },
    ],
    actionIfMissing: 'Coche tous les attributs qui sont vrais chez toi : ils répondent aux questions des voyageurs avant même qu\'ils t\'écrivent.',
  },
  {
    id: 'services_listed',
    pillar: 'attributs',
    label: 'As-tu listé tes services (ménage inclus, linge fourni, check-in autonome, accueil personnalisé) ?',
    help: 'Sur ta fiche : Modifier le profil > Services. Tu peux créer des services personnalisés si les options par défaut ne correspondent pas à ton activité.',
    type: 'boolean',
    weight: 3,
    maxScore: 3,
    actionIfMissing: 'Ajoute la section "Services" : ménage, linge, check-in autonome, accueil. Cela rassure le voyageur et te démarque des autres locations.',
  },
  {
    id: 'opening_hours',
    pillar: 'attributs',
    label: 'Tes horaires d\'ouverture sont-ils définis (idéalement 24/7 pour une LCD) ?',
    type: 'boolean',
    weight: 2,
    maxScore: 2,
    actionIfMissing: 'Définis tes horaires en 24/7 (le logement est disponible en continu) sauf si tu fais de la conciergerie avec accueil physique limité.',
  },
  {
    id: 'languages',
    pillar: 'attributs',
    label: 'As-tu indiqué les langues parlées (français + anglais minimum) ?',
    type: 'boolean',
    weight: 2,
    maxScore: 2,
    actionIfMissing: 'Indique au moins français + anglais dans ta description. Cela rassure les voyageurs étrangers.',
  },
  {
    id: 'booking_link',
    pillar: 'attributs',
    label: 'As-tu ajouté un lien de réservation directe (driing.co, ton site, autre) ?',
    type: 'boolean',
    weight: 4,
    maxScore: 4,
    actionIfMissing: 'Ajoute un lien de réservation directe sur ta fiche : c\'est ce qui transforme une visite Google Maps en réservation sans commission.',
  },
]

// ─── HELPERS DE SCORING ───

// Renvoie la valeur "optimale" (qui donne le score max) pour une question donnée.
// Utilisé pour le mode rapide : pré-cocher les meilleures réponses puis l'user vérifie.
export function getOptimalAnswer(question: Question): AnswerValue | null {
  if (question.type === 'boolean') return true
  if (question.type === 'choice' && question.options) {
    const best = question.options.find(o => o.score === question.maxScore)
    return best ? best.value : null
  }
  if (question.type === 'number_bucket' && question.buckets) {
    const best = question.buckets.find(b => b.score === question.maxScore)
    return best ? best.min : null
  }
  return null
}

export function getQuestionScore(question: Question, value: AnswerValue): number {
  if (question.type === 'boolean') {
    return value === true ? question.maxScore : 0
  }
  if (question.type === 'choice' && question.options) {
    const opt = question.options.find(o => o.value === value)
    return opt ? opt.score : 0
  }
  if (question.type === 'number_bucket' && question.buckets) {
    const num = typeof value === 'number' ? value : parseInt(String(value), 10) || 0
    const bucket = question.buckets.find(b => num >= b.min && num <= b.max)
    return bucket ? bucket.score : 0
  }
  return 0
}

export function isQuestionWeak(question: Question, value: AnswerValue): boolean {
  // Considérée "faible" si score < 60% du max
  const score = getQuestionScore(question, value)
  return score < question.maxScore * 0.6
}

export function computePillarScore(pillarId: PillarId, answers: Record<string, AnswerValue>): { score: number; max: number; pct: number } {
  const pillarQuestions = QUESTIONS.filter(q => q.pillar === pillarId)
  let total = 0
  let max = 0
  for (const q of pillarQuestions) {
    const value = answers[q.id]
    if (value === undefined) continue
    total += getQuestionScore(q, value) * q.weight
    max += q.maxScore * q.weight
  }
  return {
    score: total,
    max,
    pct: max > 0 ? Math.round((total / max) * 100) : 0,
  }
}

export function computeGlobalScore(answers: Record<string, AnswerValue>): { score: number; pillars: Record<PillarId, { pct: number; score: number; max: number }> } {
  const pillars = {} as Record<PillarId, { pct: number; score: number; max: number }>
  let weightedSum = 0
  let weightTotal = 0
  for (const p of PILLARS) {
    const r = computePillarScore(p.id, answers)
    pillars[p.id] = r
    weightedSum += r.pct * p.weight
    weightTotal += p.weight
  }
  return {
    score: weightTotal > 0 ? Math.round(weightedSum / weightTotal) : 0,
    pillars,
  }
}

export function getTopActions(answers: Record<string, AnswerValue>, limit = 5): Array<{ question: Question; impact: number; pillar: Pillar }> {
  const items: Array<{ question: Question; impact: number; pillar: Pillar }> = []
  for (const q of QUESTIONS) {
    const value = answers[q.id]
    if (value === undefined) continue
    const score = getQuestionScore(q, value)
    if (score >= q.maxScore) continue  // déjà au max
    const gap = q.maxScore - score
    const pillar = PILLARS.find(p => p.id === q.pillar)!
    const impact = gap * q.weight * pillar.weight
    items.push({ question: q, impact, pillar })
  }
  items.sort((a, b) => b.impact - a.impact)
  return items.slice(0, limit)
}
