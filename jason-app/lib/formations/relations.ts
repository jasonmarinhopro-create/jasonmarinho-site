// Phase 4, Mapping formation slug → articles blog liés + formations recommandées
// Permet d'enrichir l'expérience apprenant en croisant avec le contenu blog
// et de proposer une suite logique d'apprentissage.

const BLOG_BASE = 'https://guidhote.fr/blog/'

export interface RelatedArticle {
  label: string
  slug: string
}

export interface RelatedFormation {
  slug: string
  reason?: string // ex : "Suite logique" / "Pour aller plus loin"
}

interface FormationRelations {
  articles: RelatedArticle[]
  recommendedNext: RelatedFormation[]
}

// Map ciblé pour chaque formation active
const RELATIONS: Record<string, FormationRelations> = {
  'google-my-business-lcd': {
    articles: [
      { label: 'Ta fiche Google pour des réservations directes', slug: 'google-my-business-reservations-directes-hotes-lcd' },
      { label: 'Les questions et réponses de ta fiche Google', slug: 'gmb-questions-reponses-hotes-lcd-optimiser' },
      { label: 'Pourquoi se former à la fiche Google', slug: 'formation-google-my-business-lcd-contenu' },
      { label: 'Apparaître sur Google Maps', slug: 'seo-local-hote-lcd-google-maps-visibilite' },
    ],
    recommendedNext: [
      { slug: 'annonce-directe', reason: 'Construis ton canal direct sans commission' },
      { slug: 'reseaux-sociaux-lcd', reason: 'Combine GMB + réseaux pour le local' },
    ],
  },
  'annonce-directe': {
    articles: [
      { label: 'Driing, la réservation directe sans commission', slug: 'driing-plateforme-vacances-sans-commissions' },
      { label: 'Sécuriser le paiement sans Airbnb', slug: 'securiser-paiement-reservation-directe-sans-airbnb' },
      { label: 'Encaisser par carte avec Stripe', slug: 'stripe-paiement-direct-lcd-mise-en-place' },
      { label: 'Une lettre pour faire revenir tes voyageurs', slug: 'email-marketing-newsletter-hote-lcd' },
    ],
    recommendedNext: [
      { slug: 'google-my-business-lcd', reason: 'Le canal n°1 pour la résa directe locale' },
      { slug: 'reseaux-sociaux-lcd', reason: 'Construis une audience qui te suit' },
      { slug: 'annonce-360', reason: 'La suite avancée, une fois ton canal direct lancé' },
      { slug: 'louer-en-direct-securise', reason: 'Contrat, caution, assurance : sécurise chaque réservation directe' },
    ],
  },
  'tarification-dynamique': {
    articles: [
      { label: 'Prix qui changent selon la demande : par où commencer', slug: 'tarification-dynamique-lcd' },
      { label: 'Les saisons et les prix, région par région', slug: 'saisonnalite-tarif-region-france-lcd-2026' },
      { label: 'Entre quel prix minimum et maximum louer ?', slug: 'prix-min-max-airbnb-fourchette-tarifaire' },
      { label: 'Fixer ton prix minimum sans te brader', slug: 'fixer-prix-minimum-airbnb-lcd' },
    ],
    recommendedNext: [
      { slug: 'mettre-le-bon-prix-lcd', reason: 'Méthode complète prix + saisonnalité' },
      { slug: 'lcd-basse-saison', reason: 'Maximise la basse saison' },
    ],
  },
  'mettre-le-bon-prix-lcd': {
    articles: [
      { label: 'Prix qui changent selon la demande : par où commencer', slug: 'tarification-dynamique-lcd' },
      { label: 'Les saisons et les prix, région par région', slug: 'saisonnalite-tarif-region-france-lcd-2026' },
      { label: 'Frais de ménage : combien facturer ?', slug: 'frais-menage-airbnb-combien-facturer-2026' },
      { label: 'Combien de nuits louer pour couvrir tes frais ?', slug: 'point-mort-lcd-calcul-rentabilite-hote' },
    ],
    recommendedNext: [
      { slug: 'tarification-dynamique', reason: 'Automatiser ta tarification' },
      { slug: 'lcd-basse-saison', reason: 'Stratégie revenus basse saison' },
    ],
  },
  'lcd-basse-saison': {
    articles: [
      { label: 'Les séjours longs pour remplir la basse saison', slug: 'sejours-longs-lcd-strategie-revenus-basse-saison' },
      { label: 'Équiper ton logement pour le télétravail', slug: 'workation-lcd-logement-equiper-louer-cher-hors-saison' },
      { label: '7 revenus à ajouter à tes nuitées', slug: 'diversifier-revenus-lcd-au-dela-nuitees' },
    ],
    recommendedNext: [
      { slug: 'tarification-dynamique', reason: 'Adapte ta grille tarifaire' },
      { slug: 'reseaux-sociaux-lcd', reason: 'Trouve des voyageurs hors saison' },
    ],
  },
  'optimiser-annonce-airbnb': {
    articles: [
      { label: 'Ce qui décide de ta place dans les résultats Airbnb', slug: 'algorithme-airbnb-2026-criteres-classement' },
      { label: 'Bien choisir ta photo de couverture Airbnb', slug: 'photo-couverture-airbnb-7-criteres-algo-computer-vision' },
      { label: 'Les 8 éléments qui font une bonne annonce Airbnb', slug: 'optimiser-annonce-airbnb' },
      { label: 'Les 500 premiers caractères de ta description', slug: 'description-airbnb-500-caracteres-convertit-2026' },
      { label: 'Écrire un titre qui donne envie de cliquer', slug: 'titre-annonce-airbnb-optimiser-clics-visibilite' },
    ],
    recommendedNext: [
      { slug: 'maitriser-booking-com-algorithme-genius', reason: 'Diversifie tes plateformes' },
      { slug: 'audit-annonce', reason: 'Vérifie où tu en es avec une vraie grille' },
      { slug: 'annonce-360', reason: 'Le niveau pro, une fois les bases maîtrisées' },
    ],
  },
  'maitriser-booking-com-algorithme-genius': {
    articles: [
      { label: 'Airbnb ou Booking : lequel choisir pour ton logement ?', slug: 'airbnb-vs-booking-com-location-courte-duree' },
      { label: 'ChatGPT dans Booking : ce que ça change pour ton annonce', slug: 'chatgpt-booking-com-impact-hotes-lcd' },
    ],
    recommendedNext: [
      { slug: 'optimiser-annonce-airbnb', reason: 'Optimise aussi ton Airbnb' },
      { slug: 'tarification-dynamique', reason: 'Synchronise tes prix' },
      { slug: 'annonce-360', reason: 'Pilote tous tes canaux comme un système' },
    ],
  },
  'annonce-360': {
    articles: [],
    recommendedNext: [
      { slug: 'optimiser-annonce-airbnb', reason: 'Les bases si ce n\'est pas déjà fait' },
      { slug: 'maitriser-booking-com-algorithme-genius', reason: 'Le détail plateforme par plateforme' },
      { slug: 'audit-annonce', reason: 'Une grille de notation pour suivre tes progrès' },
    ],
  },
  'reseaux-sociaux-lcd': {
    articles: [
      { label: 'Attirer des voyageurs avec Instagram', slug: 'instagram-hotes-lcd-attirer-voyageurs-reservations-directes' },
      { label: '6 idées de vidéos courtes pour ton logement', slug: 'instagram-reels-tiktok-lcd-attirer-voyageurs' },
      { label: 'Tenir un blog pour attirer des voyageurs', slug: 'blog-hote-lcd-strategie-trafic-organique' },
    ],
    recommendedNext: [
      { slug: 'annonce-directe', reason: 'Convertis ton audience en résas directes' },
      { slug: 'google-my-business-lcd', reason: 'Domine la recherche locale' },
    ],
  },
  'gerer-lcd-automatisation': {
    articles: [
      { label: 'Automatiser tes tâches avec Make ou Zapier', slug: 'make-zapier-workflow-airbnb-no-code-debutant' },
      { label: 'Les 5 messages Airbnb à automatiser', slug: 'messages-airbnb-automatiser' },
      { label: 'Des messages prêts à envoyer à tes voyageurs', slug: 'gabarits-messages-lcd-hotes-templates' },
      { label: '6 messages de départ à programmer', slug: 'scripts-check-out-automatique-lcd' },
    ],
    recommendedNext: [
      { slug: 'livret-accueil-digital', reason: 'Livret d\'accueil digital pour scaler' },
      { slug: 'creer-conciergerie-lcd', reason: 'Si tu vises la conciergerie' },
    ],
  },
  'livret-accueil-digital': {
    articles: [
      { label: 'Créer ton livret d\'accueil digital', slug: 'livret-accueil-digital-creer-location-courte-duree' },
      { label: 'Les affichettes qui évitent les questions', slug: 'signaletique-interieure-lcd-reduit-questions' },
      { label: '12 idées de cadeaux de bienvenue', slug: 'welcome-bag-lcd-12-idees-marquantes-budget' },
    ],
    recommendedNext: [
      { slug: 'gerer-lcd-automatisation', reason: 'Automatise les messages voyageurs' },
      { slug: 'ecrire-avis-repondre-voyageurs', reason: 'Maximise tes avis 5★' },
    ],
  },
  'securiser-reservations-eviter-mauvais-voyageurs': {
    articles: [
      { label: 'Vérifier un voyageur avant d\'accepter', slug: 'verification-voyageurs-avant-accepter-reservation-lcd' },
      { label: 'Se faire rembourser un dégât par le voyageur', slug: 'refacturer-degat-voyageur-airbnb-procedure' },
      { label: 'Le règlement intérieur qui fait baisser le bruit', slug: 'bruit-reglement-interieur-lcd-efficace' },
    ],
    recommendedNext: [
      { slug: 'fiscalite-reglementation-lcd-france-2026', reason: 'Connais tes obligations légales' },
      { slug: 'louer-en-direct-securise', reason: 'Tout le cadre pour louer sans plateforme' },
    ],
  },
  'decorer-amenager-logement-lcd': {
    articles: [
      { label: 'Avant et après : 5 transformations à 200 €', slug: 'photos-avant-apres-home-staging-lcd' },
      { label: 'L\'inventaire en photos qui te protège des litiges', slug: 'inventaire-logement-airbnb-modele-photos' },
      { label: 'Travaux et aides pour améliorer ton DPE', slug: 'travaux-energetiques-lcd-aides-maprimerenov-2026' },
    ],
    recommendedNext: [
      { slug: 'optimiser-annonce-airbnb', reason: 'Mets en avant tes nouveaux atouts' },
    ],
  },
  'fiscalite-reglementation-lcd-france-2026': {
    articles: [
      { label: 'Les règles de la location courte durée en 2026', slug: 'reglementation-lcd-france-2026' },
      { label: 'Déclarer tes revenus Airbnb quand on débute', slug: 'guide-fiscal-debutant-hote-airbnb-2026' },
      { label: 'L\'abattement micro-BIC en 2026', slug: 'micro-bic-abattement-2026-airbnb' },
      { label: 'Le numéro d\'enregistrement : les démarches', slug: 'numero-enregistrement-lcd-20-mai-2026-demarches' },
    ],
    recommendedNext: [
      { slug: 'declarer-lmnp-seul-decla-fr', reason: 'Tu es au régime réel ? La méthode pour déclarer seul' },
      { slug: 'fiscalite-statut-conciergerie-tourisme', reason: 'Si tu vises la conciergerie' },
    ],
  },
  'louer-en-direct-securise': {
    articles: [
      { label: 'Sécuriser le paiement sans Airbnb', slug: 'securiser-paiement-reservation-directe-sans-airbnb' },
      { label: 'Vérifier un voyageur avant d\'accepter', slug: 'verification-voyageurs-avant-accepter-reservation-lcd' },
      { label: 'Driing, la réservation directe sans commission', slug: 'driing-plateforme-vacances-sans-commissions' },
      { label: 'Le numéro d\'enregistrement : les démarches', slug: 'numero-enregistrement-lcd-20-mai-2026-demarches' },
    ],
    recommendedNext: [
      { slug: 'annonce-directe', reason: 'Trouver plus de voyageurs en direct' },
      { slug: 'gerer-incidents-litiges-lcd', reason: 'État des lieux, preuves et litiges en détail' },
    ],
  },
  'declarer-lmnp-seul-decla-fr': {
    articles: [
      { label: 'Micro-BIC ou régime réel : comment choisir', slug: 'regime-reel-vs-micro-bic-decision-2026' },
      { label: 'Loueur non professionnel ou professionnel : ce qui change en 2026', slug: 'lmnp-vs-lmp-changement-2026-impact' },
      { label: 'Déclarer tes revenus Airbnb quand on débute', slug: 'guide-fiscal-debutant-hote-airbnb-2026' },
      { label: 'Déclarer ta location meublée seul avec Décla.fr', slug: 'declarer-lmnp-sans-expert-comptable-decla-fr' },
    ],
    recommendedNext: [
      { slug: 'fiscalite-reglementation-lcd-france-2026', reason: 'Le cadre légal complet, loi Le Meur incluse' },
    ],
  },
  'fiscalite-statut-conciergerie-tourisme': {
    articles: [
      { label: 'Créer sa conciergerie : les étapes essentielles', slug: 'creer-conciergerie-airbnb-2025' },
      { label: 'Les tarifs des conciergeries en 2026', slug: 'tarif-conciergerie-lcd-grille-marche-2026' },
      { label: 'Le contrat de mandat : les 8 clauses à prévoir', slug: 'contrat-mandat-conciergerie-lcd-modele-clauses' },
    ],
    recommendedNext: [
      { slug: 'creer-conciergerie-lcd', reason: 'Méthode complète création' },
    ],
  },
  'creer-conciergerie-lcd': {
    articles: [
      { label: 'Créer sa conciergerie : les étapes essentielles', slug: 'creer-conciergerie-airbnb-2025' },
      { label: 'Décrocher ton premier mandat de conciergerie', slug: 'prospection-conciergerie-trouver-premier-mandat' },
      { label: 'Passer de 5 à 30 mandats en conciergerie', slug: 'scaler-conciergerie-5-30-mandats-process' },
      { label: 'Recruter et garder une bonne équipe de ménage', slug: 'equipe-menage-conciergerie-recruter-fideliser' },
    ],
    recommendedNext: [
      { slug: 'fiscalite-statut-conciergerie-tourisme', reason: 'Loi Hoguet, statuts, TVA' },
      { slug: 'gerer-lcd-automatisation', reason: 'Automatise dès le départ' },
      { slug: 'audit-annonce', reason: 'Un outil concret pour ta prospection' },
    ],
  },
  'audit-annonce': {
    articles: [],
    recommendedNext: [
      { slug: 'optimiser-annonce-airbnb', reason: 'Corrige ce que l\'audit révèle sur Airbnb' },
      { slug: 'annonce-360', reason: 'La stratégie multicanal, une fois les bases auditées' },
      { slug: 'creer-conciergerie-lcd', reason: 'Fais de l\'audit un outil de prospection' },
    ],
  },
  'ecrire-avis-repondre-voyageurs': {
    articles: [
      { label: 'Obtenir plus d\'avis 5 étoiles sans insister', slug: 'obtenir-avis-5-etoiles-airbnb' },
      { label: 'Répondre à un mauvais avis sans perdre ta place', slug: 'gerer-mauvais-avis-airbnb-reponse-hote' },
      { label: 'Se relever après un mauvais avis, en 5 étapes', slug: 'recuperer-mauvais-avis-airbnb-methode-5-etapes' },
    ],
    recommendedNext: [
      { slug: 'optimiser-annonce-airbnb', reason: 'Avis = facteur de classement n°1' },
    ],
  },
}

export function getFormationRelations(slug: string): FormationRelations {
  return RELATIONS[slug] ?? { articles: [], recommendedNext: [] }
}

export function getBlogUrl(slug: string): string {
  return `${BLOG_BASE}${slug}`
}
