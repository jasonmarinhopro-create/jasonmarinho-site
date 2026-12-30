export type ChangelogTag = 'nouveau' | 'amélioration' | 'correction' | 'important'

export interface ChangelogEntry {
  id: string
  date: string // ISO 8601
  tag: ChangelogTag
  title: string
  description: string
}

/** Annonce d'une nouvelle formation (titre « Nouvelle formation : … ») */
export function isFormationAnnouncement(e: ChangelogEntry): boolean {
  return /^Nouvelle formation\b/.test(e.title)
}

/** Compte mis à part : la liste s'arrête à cette date */
export const FIGEES_APRES = '2026-10-15'

/** Nouveautés montrées à un compte. Compte mis à part dans l'admin, page Hôtes
 *  (`profiles.masquer_annonces_formations`, migration 163, sens élargi le
 *  27/12/2026 à la demande de Jason) : plus aucune nouveauté depuis
 *  FIGEES_APRES, ni aucune annonce de formation. */
export function changelogFor(aPart: boolean | null | undefined): ChangelogEntry[] {
  return aPart ? CHANGELOG.filter(e => e.date < FIGEES_APRES && !isFormationAnnouncement(e)) : CHANGELOG
}

// Liste curée des nouveautés qui intéressent vraiment un hôte LCD.
// On garde l'essentiel (nouvelles fonctionnalités utiles, formations, plans,
// outils opérationnels) et on retire les détails techniques / refontes
// internes / micro-ajustements UX qui n'apportent rien au quotidien d'un hôte.
export const CHANGELOG: ChangelogEntry[] = [
  {
    id: 'recu-de-sejour',
    date: '2026-12-30',
    tag: 'nouveau',
    title: 'Un reçu de séjour, prêt à envoyer',
    description: 'Un voyageur te demande un justificatif ? Ouvre sa fiche et touche « Reçu » : tout est rempli depuis la réservation, même sans contrat. En français, en anglais ou en portugais, à son nom ou à celui de son entreprise.',
  },
  {
    id: 'mon-annonce-airbnb',
    date: '2026-12-29',
    tag: 'nouveau',
    title: 'Mon annonce Airbnb : note-la, ou confie-la-moi',
    description: 'Une nouvelle page dans le menu. Tu notes ton annonce gratuitement et tu vois quoi changer en premier. Si tu préfères, je la refais ou je la crée pour toi, et tu suis l\'avancement au même endroit.',
  },
  {
    id: 'sos-hote-v2',
    date: '2026-12-28',
    tag: 'amélioration',
    title: 'SOS Hôte refait : une étape à la fois',
    description: 'Un voyageur bloqué dehors, une panne, du bruit, un faux message : le bouton SOS te dit quoi faire, étape par étape, avec le message déjà rempli. Tu peux aussi vérifier un voyageur sans quitter la fenêtre.',
  },
  // ─── Décembre 2026 ─────────────────────────────────────────────
  {
    id: 'notifications-dec-2026',
    date: '2026-12-28',
    tag: 'amélioration',
    title: 'La cloche te dit quoi faire, et le fait avec toi',
    description: 'Message d\'arrivée, contrat pas signé, caution à libérer : un bouton suffit, et tu as 8 secondes pour annuler un envoi. Sur la page Notifications, tu choisis ce qui sonne sur ton téléphone et ce qui peut partir tout seul.',
  },
  {
    id: 'trouver-voyageurs-dec-2026',
    date: '2026-12-25',
    tag: 'amélioration',
    title: 'Trouver des voyageurs : une petite chose à la fois',
    description: 'Tes nuits libres s\'affichent sur quatre semaines, et ton message s\'écrit tout seul avec les dates, ton logement et ton lien. Tu le copies, tu le publies dans un groupe ou tu l\'envoies à un ancien voyageur venu en direct, puis l\'app te propose la suite.',
  },
  {
    id: 'finances-logements-outils-dec-2026',
    date: '2026-12-25',
    tag: 'amélioration',
    title: 'Mes finances, Mes logements et Outils : plus clairs',
    description: 'Mes finances montre d\'abord ce qu\'il te reste, mois par mois, et ce qu\'il faut garder pour les impôts. Mes logements affiche les 14 prochaines nuits et copie le Wi-Fi ou le code d\'une touche. Outils part de ta question et donne la réponse quand il la connaît.',
  },
  // ─── Octobre 2026 ──────────────────────────────────────────────
  {
    id: 'formation-louer-en-direct-oct-2026',
    date: '2026-10-26',
    tag: 'nouveau',
    title: 'Nouvelle formation : louer en direct sans plateforme, en toute sécurité',
    description: 'Née d\'une suggestion de la communauté : vérifier l\'identité d\'un voyageur sans garder de copie de sa pièce (ce que la CNIL refuse), choisir une assurance qui couvre vraiment la location courte durée, faire un contrat solide, encaisser sans arnaque, taxe de séjour et fiche de police, et quand un juriste est utile. 6 modules, 12 leçons sourcées et un plan en 10 étapes, dans Formations.',
  },
  // ─── Septembre 2026 ────────────────────────────────────────────
  {
    id: 'app-telephone-sep-2026',
    date: '2026-09-30',
    tag: 'nouveau',
    title: 'L\'app sur ton téléphone, avec les notifications',
    description: 'Installe l\'app en quelques secondes (un bouton sur Android, les étapes en images sur iPhone, un QR code depuis l\'ordinateur) : menu de ton compte, « Installer l\'app ». Puis active les notifications pour être prévenu d\'une réservation, d\'un contrat signé ou d\'un paiement.',
  },
  {
    id: 'notifications-sep-2026',
    date: '2026-09-29',
    tag: 'amélioration',
    title: 'Notifications repensées : tout ce qui se passe, au même endroit',
    description: 'Nouvelle réservation Airbnb ou Booking, dates modifiées ou annulation, contrat signé, loyer payé, caution bloquée, check-in rempli, ménage terminé, réponse à ta question : un seul fil, classé par jour, avec un lien direct vers la bonne page.',
  },
  {
    id: 'contrat-complet-sep-2026',
    date: '2026-09-29',
    tag: 'nouveau',
    title: 'Contrat plus complet, et un aperçu avant de l\'envoyer',
    description: 'État descriptif du logement, prix détaillé (ménage, taxe de séjour), arrhes ou acompte, caution, arrivée et pièce d\'identité, clauses particulières. Bouton « Voir mon contrat » dans Contrats & paiements pour voir le contrat de chaque logement tel que ton voyageur le recevra.',
  },
  {
    id: 'fiche-logement-sep-2026',
    date: '2026-09-29',
    tag: 'amélioration',
    title: 'Fiche logement plus visuelle',
    description: 'Réservations Airbnb et Booking visibles sur la fiche, chiffres de l\'année, et tout ce qui manque pour que la fiche soit complète.',
  },
  {
    id: 'finances-logement-sep-2026',
    date: '2026-09-28',
    tag: 'nouveau',
    title: 'Mes finances, logement par logement',
    description: 'Revenus, journal, performances, fiscalité et paiements en ligne pour chaque logement, avec la vue « Tous les logements » quand tu veux le total.',
  },
  {
    id: 'securite-voyageur-sep-2026',
    date: '2026-09-28',
    tag: 'amélioration',
    title: 'Sécurité voyageur plus fiable',
    description: 'Recherche par e-mail, téléphone sous toutes ses formes ou nom complet, et tes voyageurs des 60 prochains jours vérifiés automatiquement.',
  },
  {
    id: 'planning-menage-sep-2026',
    date: '2026-09-27',
    tag: 'nouveau',
    title: 'Planning ménage partagé avec ton équipe',
    description: 'Les ménages se calculent tout seuls depuis Airbnb, Booking et tes réservations directes. Ton équipe reçoit le planning, marque le ménage fait et ajoute des photos.',
  },
  {
    id: 'pricing-annuel-only-jun-2026',
    date: '2026-06-23',
    tag: 'important',
    title: 'Plan Standard désormais en annuel uniquement (19,98 €/an Fondateur)',
    description: 'Simplification : on bascule le plan Standard sur de la facturation annuelle uniquement. Tarif Membre Fondateur 19,98 €/an à vie (au lieu de 1,98 €/mois). Tarif public à 38,98 €/an. Les abonnements mensuels en cours restent actifs et se renouvellent normalement.',
  },
  {
    id: 'annuaires-pros-jun-2026',
    date: '2026-06-22',
    tag: 'nouveau',
    title: 'Annuaires Photographes LCD et Équipes Ménage LCD',
    description: 'Deux nouveaux annuaires lancés sur guidhote.fr : photographes spécialisés LCD et équipes de ménage LCD. Côté hôte, l\'accès est gratuit (consulter + contacter directement, sans commission). Côté pro, mini-site dédié à 39,98 €/an à vie pour les 20 premiers fondateurs de chaque catégorie.',
  },
  // ─── Mai 2026 ──────────────────────────────────────────────────
  {
    id: 'sos-hote-mai-2026',
    date: '2026-05-12',
    tag: 'nouveau',
    title: 'SOS Hôte : le module d\'urgence en 1 clic',
    description: 'Quand ça pète, tu n\'as plus à chercher sur Google. 6 scénarios pas-à-pas (voyageur qui dégrade, refuse de partir, fête, avis injuste, annulation last-minute, litige plateforme) couvrant Airbnb, Booking, Vrbo et la location directe. Templates de messages prêts à copier, recours juridiques détaillés, erreurs à éviter. Accessible depuis l\'icône bouée en haut du dashboard.',
  },
  {
    id: 'photographie-lcd-mai-2026',
    date: '2026-04-30',
    tag: 'nouveau',
    title: 'Nouvelle formation : Faire des photos qui font cliquer',
    description: 'Apprends à transformer ton annonce avec ton seul smartphone : composition, lumière naturelle, mise en scène, retouche Snapseed, ordre des photos. 6 modules, 19 leçons. Une bonne photo de couverture peut multiplier tes réservations par 1,5.',
  },
  {
    id: 'gerer-incidents-mai-2026',
    date: '2026-04-30',
    tag: 'nouveau',
    title: 'Nouvelle formation : Gérer les incidents et litiges en LCD',
    description: 'Anticiper, gérer et facturer chaque incident sans paniquer : caution Stripe, AirCover Airbnb, Booking, état des lieux, médiation. Plaintes voisins, dégâts, voyageurs problématiques, no-show. 6 modules, 22 leçons.',
  },
  {
    id: 'performances-dashboard-mai-2026',
    date: '2026-04-29',
    tag: 'nouveau',
    title: 'Performances : ton tableau de bord de pilotage',
    description: 'Une nouvelle section dans le dashboard pour piloter ton activité : taux d\'occupation par logement, revenus mensuels sur 12 mois, prix moyen par nuit, comparateur de tes logements, sources de réservation, insights automatiques. Tout ce qu\'il te faut pour savoir quand baisser tes prix ou monter en gamme.',
  },
  {
    id: 'fiche-incident-sejour-mai-2026',
    date: '2026-04-28',
    tag: 'nouveau',
    title: 'Fiche incident par séjour',
    description: 'Signale chaque incident lié à un séjour directement depuis la fiche voyageur : linge taché, casse, dégradation, vol, retard de restitution, plainte voisin. Avec photo, montant de caution à appliquer et statut (ouvert / résolu / remboursé). Tes preuves organisées en 1 endroit.',
  },
  {
    id: 'auto-checklist-contrats-mai-2026',
    date: '2026-04-27',
    tag: 'amélioration',
    title: 'Checklist contrat auto-cochée à chaque étape',
    description: 'Ton suivi opérationnel se met à jour tout seul : « Contrat envoyé » coché à la création, « Contrat signé » à la signature, « Solde reçu » et « Caution reçue » cochés automatiquement quand le voyageur paye sur Stripe. Plus besoin de cocher à la main.',
  },
  {
    id: 'ical-sync-logements-mai-2026',
    date: '2026-04-26',
    tag: 'nouveau',
    title: 'Synchronisation iCal multi-plateformes',
    description: 'Ajoute tes liens iCal Airbnb, Booking, Vrbo et autres plateformes directement sur la fiche logement. Les réservations externes apparaissent automatiquement dans ton calendrier intégré. Plus de double-réservation par oubli de bloquer une date.',
  },
  {
    id: 'qr-affiches-mai-2026',
    date: '2026-05-09',
    tag: 'nouveau',
    title: 'QR & Affiches : prêts à imprimer pour ton logement',
    description: 'Génère en 2 minutes les affiches utiles pour ton logement : WiFi (avec QR code de connexion auto), règlement intérieur, consignes check-out, contacts d\'urgence. Personnalisation rapide, format A4 prêt à imprimer ou afficher. Idéal pour réduire les questions voyageurs.',
  },
  {
    id: 'audit-gbp-mai-2026',
    date: '2026-05-06',
    tag: 'nouveau',
    title: 'Audit Google Business Profile gratuit',
    description: 'Évalue en 25 questions la santé de ta fiche Google Business Profile. Score sur 100, points faibles identifiés, plan d\'action priorisé. Une bonne fiche GBP peut t\'amener 10 à 30 réservations directes par an sans commission.',
  },
  {
    id: 'simulateurs-lcd-mai-2026',
    date: '2026-05-06',
    tag: 'nouveau',
    title: 'Simulateurs LCD : rentabilité, fiscalité, point mort',
    description: 'Calculateurs intégrés pour anticiper : LMNP vs LMP selon ton chiffre d\'affaires, simulation micro-BIC vs régime réel, calcul de point mort par logement, marge nette par nuit. Connecté à la dernière fiscalité 2026 (Loi Le Meur, abattements actualisés).',
  },

  // ─── Avril 2026 ─────────────────────────────────
  {
    id: 'formation-booking-com-apr-2026',
    date: '2026-04-25',
    tag: 'nouveau',
    title: 'Nouvelle formation : Maîtriser Booking.com',
    description: 'Formation entièrement dédiée à Booking.com : algorithme 2026, programme Genius, intégration ChatGPT pour tes annonces, et stratégie de prix. 7 modules, 14 leçons complètes.',
  },
  {
    id: 'blog-132-articles-apr-2026',
    date: '2026-04-25',
    tag: 'nouveau',
    title: '70 nouveaux articles sur le blog LCD',
    description: 'Le blog passe à 132+ articles sur la location courte durée. Nouveaux sujets : fiscalité 2026, réglementation (Loi Le Meur), tarification dynamique, automatisation, conciergerie, expérience voyageurs, Airbnb vs Booking, DPE, algorithme Airbnb 2026.',
  },
  {
    id: 'plan-gating-apr-2026',
    date: '2026-04-19',
    tag: 'important',
    title: 'Accès par plan : Découverte, Standard, Driing',
    description: 'La plateforme adapte ce que tu vois selon ton plan. En Découverte : 2 formations au choix, actualités récentes, accès à la communauté et aux gabarits. En Standard : 14+ formations complètes, journal des revenus, contrats illimités + Stripe, codes promo partenaires. Tout est automatique.',
  },
  {
    id: 'abonnement-stripe-apr-2026',
    date: '2026-04-19',
    tag: 'important',
    title: 'Abonnement Standard à 1,98 €/mois (Membre Fondateur)',
    description: 'Souscris au plan Standard directement depuis ton espace : 1,98 €/mois en tarif Membre Fondateur (prix bloqué à vie). Le plan Membre Driing est disponible à 0,98 €/mois pour les clients Driing actifs. Paiement sécurisé via Stripe, résiliation à tout moment.',
  },
  {
    id: 'actualites-lcd-page-apr-2026',
    date: '2026-04-19',
    tag: 'nouveau',
    title: 'Actualités LCD dans le dashboard',
    description: 'Une nouvelle section « Actualités » rassemble les infos importantes du moment : nouvelles obligations, changements fiscaux, évolutions des plateformes. Tout trié et résumé pour toi, avec un lien direct vers la source.',
  },
  {
    id: 'revenus-guide-fiscalite-apr-2026',
    date: '2026-04-19',
    tag: 'nouveau',
    title: 'Guide fiscalité 2026 dans la section Revenus',
    description: 'Un guide clair sur les régimes fiscaux est accessible directement depuis la page Revenus. Seuils 2026 (micro-BIC, régime réel, LMP) expliqués simplement, avec ce que ça change concrètement selon tes revenus. Pas de jargon, juste l\'essentiel.',
  },
  {
    id: 'revenus-journal-paiements-apr-2026',
    date: '2026-04-19',
    tag: 'nouveau',
    title: 'Journal de tous tes paiements',
    description: 'Enregistre manuellement tes paiements reçus (virement, espèces, chèque) en plus des paiements en ligne. Tout s\'affiche dans un seul journal clair avec le logement, le montant et le statut, encaissé ou en attente.',
  },
  {
    id: 'calendrier-checklist-sejour-apr-2026',
    date: '2026-04-19',
    tag: 'nouveau',
    title: 'Check-list par séjour dans le calendrier',
    description: 'Chaque séjour a maintenant sa propre check-list : contrat envoyé, acompte reçu, ménage planifié, check-out. Coche au fur et à mesure et valide toute une étape d\'un seul clic.',
  },
  {
    id: 'calendrier-alertes-intelligentes-apr-2026',
    date: '2026-04-19',
    tag: 'nouveau',
    title: 'Rappels automatiques par séjour',
    description: 'Le calendrier te signale discrètement les oublis : contrat non signé, solde non reçu, instructions pas encore envoyées. Les rappels s\'effacent automatiquement une fois la tâche cochée.',
  },
  {
    id: 'voyageur-signalement-temoignage-apr-2026',
    date: '2026-04-12',
    tag: 'nouveau',
    title: 'Signaler ou témoigner depuis la fiche voyageur',
    description: 'Deux boutons sur chaque fiche voyageur : « Signaler » pour remonter un incident (dégradation, arnaque, fête non autorisée) et « Témoigner » pour laisser un retour positif. Les informations du voyageur sont pré-remplies, et le signalement est connecté à la base Sécurité Voyageur partagée avec la communauté.',
  },
  {
    id: 'guide-lcd-refonte-apr-2026',
    date: '2026-04-09',
    tag: 'amélioration',
    title: 'Guide LCD : 4 profils + loi Le Meur',
    description: '4 profils distincts (Gîtes, Chambres d\'hôtes, Conciergeries, Réservation directe), 12 fiches détaillées avec indicateurs visuels et mise à jour loi Le Meur 2025. Filtre par profil pour n\'afficher que ce qui te concerne.',
  },
  {
    id: 'gabarits-en-timing-apr-2026',
    date: '2026-04-08',
    tag: 'amélioration',
    title: 'Gabarits : version anglaise + filtres par moment',
    description: 'Les gabarits disposent d\'un toggle FR / EN pour accéder à la traduction anglaise. Filtre rapidement par moment : « Avant l\'arrivée », « Pendant le séjour » ou « Après le départ ».',
  },

  // ─── Mars / Février 2026 ────────────────────────────────────────
  {
    id: 'securite-traveler-mar-2026',
    date: '2026-03-20',
    tag: 'nouveau',
    title: 'Vérification voyageurs',
    description: 'La section Sécurité est en ligne. Vérifie l\'identité de tes voyageurs et consulte les signalements de la communauté avant chaque séjour.',
  },
  {
    id: 'gabarits-mar-2026',
    date: '2026-03-15',
    tag: 'nouveau',
    title: 'Bibliothèque de gabarits',
    description: 'Plus de 20 modèles de messages prêts à l\'emploi : check-in, check-out, bienvenue, avis clients. Copie en un clic et personnalise selon ton style.',
  },
  {
    id: 'partenaires-feb-2026',
    date: '2026-02-20',
    tag: 'nouveau',
    title: 'Espace partenaires Driing',
    description: 'Accède aux offres exclusives de mes partenaires sélectionnés pour les hôtes : outils de gestion, services de conciergerie et bien plus.',
  },
  {
    id: 'communaute-feb-2026',
    date: '2026-02-10',
    tag: 'nouveau',
    title: 'Groupes communautaires',
    description: 'Rejoins les groupes Facebook de la communauté Guidhôte directement depuis ton dashboard. Réseau, entraide et partage d\'expériences.',
  },
  {
    id: 'auth-jan-2026',
    date: '2026-01-15',
    tag: 'important',
    title: 'Lancement de la plateforme membre',
    description: 'Bienvenue ! L\'espace membre est officiellement lancé avec l\'authentification sécurisée, le profil personnalisé et l\'accès aux formations.',
  },
]
