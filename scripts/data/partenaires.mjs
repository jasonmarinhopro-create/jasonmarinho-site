// Données de la marketplace /partenaires (offres + outils référencés),
// rendues en HTML statique par scripts/build-partenaires.mjs.
//
// Pour ajouter un partenaire : une entrée dans OUTILS avec `offre` (texte
// court en gras) et `badge` ('affilie' | 'parrainage' | 'membre' | 'fondateur'),
// puis `node scripts/build-partenaires.mjs`. Tout lien rémunéré porte
// `sponsored: true` (rel="sponsored noopener" + suivi des clics via nav.js).
// Pas de tiret cadratin dans les textes.

export const CATEGORIES = [
  { id: 'gestion', label: 'Gestion & channel manager', icon: 'squares-four' },
  { id: 'messagerie', label: 'Messagerie & automatisation', icon: 'chats-circle' },
  { id: 'direct', label: 'Réservation directe', icon: 'globe' },
  { id: 'banque', label: 'Banque & paiement', icon: 'credit-card' },
  { id: 'prix', label: 'Tarification dynamique', icon: 'chart-line-up' },
  { id: 'acces', label: 'Accès & sécurité', icon: 'lock-key' },
  { id: 'compta', label: 'Comptabilité & fiscalité', icon: 'calculator' },
  { id: 'juridique', label: 'Création & juridique', icon: 'scales' },
  { id: 'menage', label: 'Ménage & opérations', icon: 'sparkle' },
  { id: 'photo', label: 'Photo & visite virtuelle', icon: 'camera' },
  { id: 'marche', label: 'Étude de marché', icon: 'chart-bar' },
  { id: 'marketing', label: 'Marketing & email', icon: 'megaphone' },
  { id: 'experiences', label: 'Activités & cadeaux', icon: 'gift' },
  { id: 'voyageurs', label: 'Services aux voyageurs', icon: 'sim-card' },
]

// Rangée d'icônes du haut : toutes les catégories depuis le 17/11/2026 (Jason :
// « AirDNA n'a aucune catégorie » : Étude de marché, Tarification, Ménage et
// Photo n'avaient pas d'icône, seulement une ligne dans la barre latérale)
export const RACCOURCIS = ['gestion', 'messagerie', 'direct', 'banque', 'prix', 'acces', 'compta', 'juridique', 'menage', 'photo', 'marche', 'marketing', 'experiences', 'voyageurs']

// Mots que les hôtes tapent dans la recherche, par catégorie (17/11/2026,
// « un facilitateur pour aider les gens » à trouver le bon outil)
export const MOTS = {
  gestion: ['channel manager', 'calendrier', 'synchronisation', 'pms', 'logiciel de gestion', 'airbnb et booking', 'double réservation'],
  messagerie: ['message automatique', 'messages voyageurs', 'réponse automatique', 'automatisation', 'livret', 'check-in'],
  direct: ['site de réservation', 'réservation directe', 'site internet', 'sans commission', 'moteur de réservation'],
  banque: ['compte pro', 'compte bancaire', 'paiement', 'carte bancaire', 'encaisser', 'caution'],
  prix: ['prix dynamique', 'tarif', 'yield', 'revenue management', 'augmenter mes prix', 'tarification'],
  acces: ['serrure', 'serrure connectée', 'boîte à clés', 'arrivée autonome', 'clés', 'caméra', 'sécurité', 'digicode'],
  compta: ['comptable', 'expert-comptable', 'lmnp', 'impôts', 'déclaration', 'facture', 'facturation', 'fiscalité', 'micro-bic', 'réel'],
  juridique: ['créer une société', 'sasu', 'micro-entreprise', 'statuts', 'conciergerie', 'domiciliation', 'juridique', 'kbis'],
  menage: ['ménage', 'planning ménage', 'femme de ménage', 'turnover', 'checklist'],
  photo: ['photo', 'photos', 'visite virtuelle', 'plan', '3d'],
  marche: ['étude de marché', 'rentabilité', 'taux d’occupation', 'investir', 'données', 'concurrence', 'estimation'],
  marketing: ['newsletter', 'emailing', 'e-mail', 'fidéliser', 'crm', 'clients'],
  experiences: ['activités', 'cadeau', 'bon cadeau', 'sorties', 'expériences'],
  voyageurs: ['esim', 'carte sim', 'internet', 'roaming', 'itinérance', 'voyageurs étrangers', 'téléphone', 'data'],
}

const LODGIFY_DEMO = 'https://app.lodgify.com/signup/book-demo/fr/?afmc=uhv'
const HOSPITABLE = 'https://hospitable.com/partners/refer?utm_source=affiliates&utm_medium=blog&utm_campaign=BASWTYN7'
// Shine (Affilae, 10/10/2026) : compte pro (ae=2249 ; Shine Facture ae=2226 sur /partenaires/shine),
// remplacent l'ancien lien de parrainage limité à 2 par an
const SHINE = 'https://www.shine.fr/?utm_source=affiliation&utm_medium=affilae&utm_campaign=jason-marinho&ae=2249'
// AirDNA (affilié, 10/10/2026) : lien d'invitation fourni par AirDNA
// Qonto (affilié via Affilae, profil validé le 12/10/2026, numéro d'affilié 3386)
export const QONTO = 'https://lb.affilae.com/r/?p=5ce4f2a2b6302009e29d84f3&af=3386&lp=https%3A%2F%2Fqonto.com%2Ffr%3Futm_medium%3Daffilaefr%26utm_source%3Daffiliate%26utm_campaign%3Djason-marinho'
const AIRDNA = 'https://eur-invite.airdna.co/Jason-Marinho'
// Indy (partenariat validé le 30/09/2026) : lien « spécial immobilier » fourni par Indy
const INDY = 'https://urlr.me/FEqNfy'
// Keobiz (Affilae, numéro d'affilié 936, 27/10/2026)
const KEOBIZ = 'https://www.keobiz.fr/programme-affiliation-keobiz-2/?utm_campaign=affilie936&utm_medium=lp&utm_source=affilie&ae=936'
// JD2M / Jedeclaremonmeuble.com (Affilae, numéro d'affilié 244, 17/10/2026)
const JD2M = 'https://www.jedeclaremonmeuble.com/offres-comptabilite-lmnp/?utm_source=affilae&utm_campaign=partenariat&utm_content=244&ae=244'
// LegalPlace (partenariat Affilae du 30/09/2026, numéro d'affilié 1773) : les
// paramètres du lien traqué généré par Jason, ajoutés à chaque page du kit
export const LEGALPLACE_AE = 'utm_source=affilae&utm_medium=partner&utm_campaign=Jason%20Marinho&ae=1773'
// Legalstart (Affilae, numéro d'affilié 933, 16/11/2026)
const LEGALSTART_CREATION = 'https://www.legalstart.fr/creation-entreprise/?ae=933'
// Les Tricolores Premium (Affilae, numéro d'affilié 420, 13/12/2026) : 55 € par client
// converti, suivi 30 jours. Domiciliation en ligne (création et transfert de siège en option).
const TRICOLORES = 'https://www.lestricolores.fr/?ae=420'
const LEGALPLACE_SOCIETE = `https://creation.legalplace.fr/creation-entreprise-2?${LEGALPLACE_AE}`
// Tiime (partenariat Affilae accepté le 01/10/2026, numéro d'affilié 1127)
// Brevo (partenariat PartnerStack du 06/10/2026) : lien « plateforme » fourni par Brevo
// Sport Découverte (Affilae, numéro d'affilié 410, 01/11/2026) : 8 % des
// réservations, premier clic, plus de 30 jours. Aucun avantage pour l'hôte.
// Orange Travel (Affilae, programme 638f1671f395b825518bc665, 17/11/2026)
const ORANGE_TRAVEL = 'https://lb.affilae.com/r/?p=638f1671f395b825518bc665&af=659&lp=https%3A%2F%2Ftravel.orange.com%2F%3Futm_source%3Daffiliation%26utm_medium%3Daffilae%26utm_campaign%3Djason-marinho'
const SPORT_DECOUVERTE = 'https://sport-decouverte.com/?utm_source=affilae&utm_medium=affiliate&utm_campaign=Jason%20Marinho&ae=410'
const BREVO = 'https://get.brevo.com/3mftm80uaemx-m7y3c'
const TIIME = 'https://lb.affilae.com/r/?p=651c0d1e40e2d575f87b3b27&af=1127&lp=https%3A%2F%2Fwww.tiime.fr%2Ffacturation-electronique-2026%3Futm_source%3Dother%26utm_medium%3Daffiliation%26utm_campaign%3DJason%2520Marinho%26ae%3D1127%26program_id%3D651c0d1e40e2d575f87b3b27%26program_name%3DTiime'

// PayFit, SamBoat, Bankin' (Affilae, profils validés le 06/12/2026)
const PAYFIT = 'https://lb.affilae.com/r/?p=6328744364f6832673b8624c&af=541&lp=https%3A%2F%2Fpayfit.com%2F%3Futm_medium%3Daffiliate%26utm_campaign%3DFR_Affiliate%26utm_source%3DJason%2520Marinho'
const SAMBOAT = 'https://lb.affilae.com/r/?p=5e622799cc1b3e6f1b4d066b&af=2301&lp=https%3A%2F%2Fwww.samboat.fr%2F%3Futm_source%3Daffilae%26utm_medium%3Daffiliate%26utm_domain%3Dfr%26utm_campaign%3DJason%2520Marinho'
const BANKIN = 'https://lb.affilae.com/r/?p=67dbe370a4020252a7a43dc0&af=270&lp=https%3A%2F%2Fbankin.onelink.me%2F2951637130%3Fpid%3Daffilae2_int%26af_siteid%3D%257BaffiliateId%257D%26c%3DAffilae%26af_click_lookback%3D30d%26clickid%3D%257BClickID%257D%26af_cost_currency%3DEUR%26af_currency%3DEUR%26af_c_id%3D67dbe370a4020252a7a43dc0'

export const OUTILS = [
  // ── Offres (toujours en tête) ──
  {
    nom: 'Driing', mono: 'D', couleur: '#004C3F', cats: ['direct', 'messagerie'],
    badge: 'fondateur', offre: '0 % de commission',
    desc: "Réservation directe, livret d'accueil digital et annuaire de conciergeries. Co-fondée par Jason, non rémunéré.",
    liens: [{ label: 'Découvrir Driing', href: 'https://driing.co', externe: true }],
  },
  {
    nom: 'Lodgify', mono: 'L', couleur: '#2E5BFF', cats: ['gestion', 'direct'],
    // Code JASON15 (01/10/2026) : -15 % sur Professional et Ultimate, annuel ou
    // 2 ans, jusqu'au 1er octobre 2027 (conditions sur /code-promo-lodgify)
    badge: 'affilie', offre: '-15 % avec JASON15',
    desc: 'Ton propre site de réservation directe, relié à Airbnb, Booking.com et Vrbo, sans coder.',
    liens: [
      { label: 'Démo gratuite', href: LODGIFY_DEMO, sponsored: true },
      { label: "Voir l'offre", href: '/partenaires/lodgify' },
    ],
  },
  {
    nom: 'Hospitable', mono: 'H', couleur: '#E0245E', cats: ['messagerie', 'gestion'],
    badge: 'affilie', offre: '-25 % pendant 3 mois',
    desc: 'Messages automatiques et IA, codes de serrure et ménage gérés à chaque réservation. 14 jours d’essai gratuit.',
    liens: [
      { label: 'Essai gratuit', href: HOSPITABLE, sponsored: true },
      { label: 'Mon avis', href: '/hospitable-avis' },
    ],
  },
  {
    nom: 'Shine', mono: 'S', couleur: '#1F2937', cats: ['banque', 'compta'],
    badge: 'affilie', offre: 'Compte pro dès 0 €',
    desc: 'Néobanque pro et Shine Facture (devis et factures gratuits) pour séparer et facturer ton activité.',
    liens: [
      { label: 'Ouvrir un compte', href: SHINE, sponsored: true },
      { label: "Voir l'offre", href: '/partenaires/shine' },
    ],
  },
  {
    nom: 'Qonto', mono: 'Q', couleur: '#111827', cats: ['banque', 'compta'],
    badge: 'affilie', offre: 'Compte pro + facturation',
    desc: 'Compte pro très répandu chez les indépendants et les sociétés, facturation et lien avec le comptable.',
    liens: [
      { label: 'Ouvrir un compte', href: QONTO, sponsored: true },
      { label: "Voir l'offre", href: '/partenaires/qonto' },
    ],
  },
  {
    nom: 'AirDNA', mono: 'A', couleur: '#E11D48', cats: ['marche'],
    badge: 'affilie', offre: 'Données gratuites',
    desc: 'Occupation, prix moyen et revenus de ta ville avant d’acheter ou de fixer tes prix.',
    liens: [
      { label: 'Essayer AirDNA', href: AIRDNA, sponsored: true },
      { label: "Voir l'offre", href: '/partenaires/airdna' },
    ],
  },
  {
    nom: 'Indy', mono: 'I', couleur: '#10B981', cats: ['compta'],
    badge: 'affilie', offre: '1er mois offert',
    desc: 'Compta LMNP, liasse fiscale 2031 et facture électronique (plateforme agréée) pour ta location meublée.',
    liens: [
      { label: 'Essayer Indy', href: INDY, sponsored: true },
      { label: "Voir l'offre", href: '/partenaires/indy' },
    ],
  },
  {
    nom: 'JD2M', mono: 'J', couleur: '#1F4E8C', cats: ['compta'],
    badge: 'affilie', offre: 'Compta LMNP accompagnée',
    desc: 'Liasse LMNP au réel avec des spécialistes, ou entièrement faite par un expert-comptable.',
    liens: [
      { label: 'Voir les offres', href: JD2M, sponsored: true },
      { label: "Voir l'offre", href: '/partenaires/jd2m' },
    ],
  },
  {
    nom: 'Keobiz', mono: 'K', couleur: '#0B3B5C', cats: ['compta'],
    badge: 'affilie', offre: '1 mois offert',
    desc: 'Expert-comptable sur devis : LMNP au réel, conciergerie, société ou SCI. 1 mois offert avec ce lien.',
    liens: [
      { label: 'Demander un devis', href: KEOBIZ, sponsored: true },
      { label: "Voir l'offre", href: '/partenaires/keobiz' },
    ],
  },
  {
    nom: 'LegalPlace', mono: 'L', couleur: '#1D3557', cats: ['juridique'],
    badge: 'affilie', offre: 'Réduction avec JASON15',
    desc: 'Création de SCI, SASU ou micro-entreprise, modification de statuts et domiciliation, en ligne.',
    liens: [
      { label: 'Créer ma société', href: LEGALPLACE_SOCIETE, sponsored: true },
      { label: "Voir l'offre", href: '/partenaires/legalplace' },
    ],
  },
  {
    nom: 'Legalstart', mono: 'L', couleur: '#0F5C4A', cats: ['juridique'],
    badge: 'affilie', offre: 'Expert au téléphone',
    desc: 'Création de société ou de micro-entreprise en ligne, dossier vérifié par des juristes, domiciliation.',
    liens: [
      { label: 'Créer ma société', href: LEGALSTART_CREATION, sponsored: true },
      { label: "Voir l'offre", href: '/partenaires/legalstart' },
    ],
  },
  {
    nom: 'Les Tricolores', mono: 'T', couleur: '#1D3A8A', cats: ['juridique'],
    // Code GUIDHOTE11 (23/12/2026) : -11 %, en plus des 10 % de l'annuel (/code-promo-les-tricolores)
    badge: 'affilie', offre: '-11 % avec GUIDHOTE11',
    desc: 'Domiciliation à Paris dès 14,90 € HT par mois, tarif fixe à vie, courrier scanné. Ton adresse personnelle reste privée.',
    liens: [
      { label: 'Voir les formules', href: TRICOLORES, sponsored: true },
      { label: "Voir l'offre", href: '/partenaires/les-tricolores' },
    ],
  },
  {
    nom: 'Tiime', mono: 'T', couleur: '#0EA5E9', cats: ['compta'],
    badge: 'affilie', offre: 'Facturation gratuite',
    desc: 'Devis, factures illimitées et facture électronique (plateforme agréée) gratuits. Compte pro en option.',
    liens: [
      { label: 'Essayer Tiime', href: TIIME, sponsored: true },
      { label: 'Comparatif', href: '/comparatif-indy-tiime-henrri' },
    ],
  },
  {
    nom: 'Brevo', mono: 'B', couleur: '#0B996E', cats: ['marketing'],
    // Partenariat PartnerStack du 06/10/2026 (lien « plateforme »)
    badge: 'affilie', offre: '300 e-mails/jour gratuits',
    desc: 'Newsletter à tes voyageurs directs et CRM gratuit. Solution française, données en Europe.',
    liens: [
      { label: 'Créer un compte', href: BREVO, sponsored: true },
      { label: "Voir l'offre", href: '/partenaires/brevo' },
    ],
  },
  {
    nom: 'Orange Travel', mono: 'O', couleur: '#C2410C', cats: ['voyageurs'],
    badge: 'affilie', offre: 'eSIM de voyage',
    desc: 'Internet dès l’arrivée, à conseiller aux voyageurs venus de loin dans ton livret ou ton message.',
    liens: [
      { label: 'Voir les forfaits', href: ORANGE_TRAVEL, sponsored: true },
      { label: "Voir l'offre", href: '/partenaires/orange-travel' },
    ],
  },
  {
    nom: 'Sport Découverte', mono: 'S', couleur: '#E85D04', cats: ['experiences'],
    badge: 'affilie', offre: 'Activités et bons cadeaux',
    desc: "Activités de loisirs en France et en Belgique, à conseiller à tes voyageurs ou à offrir à ton équipe.",
    liens: [
      { label: 'Voir les activités', href: SPORT_DECOUVERTE, sponsored: true },
      { label: 'Mon avis', href: '/partenaires/sport-decouverte' },
    ],
  },
  {
    nom: 'SamBoat', mono: 'S', couleur: '#0B7285', cats: ['experiences'],
    badge: 'affilie', offre: 'Sorties en bateau',
    desc: "Location de bateaux avec ou sans skipper, une sortie à conseiller à tes voyageurs près de la mer ou d'un lac.",
    liens: [
      { label: 'Voir les bateaux', href: SAMBOAT, sponsored: true },
      { label: 'Mon avis', href: '/partenaires/samboat' },
    ],
  },
  {
    nom: 'PayFit', mono: 'P', couleur: '#0F6FDE', cats: ['compta', 'menage'],
    badge: 'affilie', offre: 'Paie de ton équipe',
    desc: 'Logiciel de paie et RH pour les conciergeries et sociétés qui ont des salariés : fiches de paie, DSN, congés.',
    liens: [
      { label: 'Découvrir', href: PAYFIT, sponsored: true },
      { label: 'Mon avis', href: '/partenaires/payfit' },
    ],
    // payfit.com renvoie vers /fr/ en effaçant le suivi (vérifié le 25/12/2026) :
    // l'app arrive droit sur /fr/. À reprendre sur le site avec l'accord de Jason.
    liensApp: [
      { label: 'Découvrir', href: PAYFIT.replace('payfit.com%2F%3F', 'payfit.com%2Ffr%2F%3F'), sponsored: true },
      { label: 'Mon avis', href: '/partenaires/payfit' },
    ],
  },
  {
    nom: "Bankin'", mono: 'B', couleur: '#2F6F4E', cats: ['banque'],
    badge: 'affilie', offre: 'Budget gratuit',
    desc: "Appli de budget : tous tes comptes réunis et tes dépenses classées pour suivre l'argent de ta location.",
    liens: [
      { label: 'Découvrir', href: BANKIN, sponsored: true },
      { label: 'Mon avis', href: '/partenaires/bankin' },
    ],
  },
  {
    nom: 'Krossbooking', mono: 'K', couleur: '#0E7490', cats: ['gestion'],
    badge: 'membre', offre: 'Tarif négocié membres',
    desc: 'Channel manager italien avec PMS et moteur de réservation. Réduction réservée aux membres.',
    liens: [{ label: 'Devenir membre', href: 'https://app.guidhote.fr/auth/register' }],
    // Dans le dashboard, l'hôte est déjà membre : lien vers le site à la place.
    liensApp: [{ label: 'Site officiel', href: 'https://www.krossbooking.com/', externe: true }],
  },

  // ── Outils référencés (aucune rémunération) ──
  { nom: 'Smoobu', mono: 'S', couleur: '#0F766E', cats: ['gestion', 'direct'], desc: 'Channel manager simple et rapide à prendre en main, interface en français, site de réservation inclus.', liens: [{ label: 'Voir le comparatif', href: '/comparatif-lodgify-smoobu' }] },
  { nom: 'Superhote', mono: 'S', couleur: '#7C3AED', cats: ['gestion', 'messagerie'], desc: 'Logiciel français de gestion et de messages automatiques, avec un support en français.', liens: [{ label: 'Voir le comparatif', href: '/comparatif-superhote-welkeys' }] },
  { nom: 'Beds24', mono: 'B', couleur: '#334155', cats: ['gestion'], desc: 'Channel manager très complet et paramétrable, pour les profils à l’aise avec la technique.', liens: [{ label: 'Site officiel', href: 'https://beds24.com', externe: true }] },
  { nom: 'Hostfully', mono: 'H', couleur: '#EA580C', cats: ['gestion', 'messagerie'], desc: 'PMS pour conciergeries multi-biens, avec livret d’accueil digital.', liens: [{ label: 'Voir le comparatif', href: '/comparatif-hostfully-guesty' }] },
  { nom: 'Guesty', mono: 'G', couleur: '#1D4ED8', cats: ['gestion'], desc: 'PMS pensé pour les grandes conciergeries qui gèrent des dizaines de logements.', liens: [{ label: 'Voir le comparatif', href: '/comparatif-hostfully-guesty' }] },
  { nom: 'Stripe', mono: 'S', couleur: '#635BFF', cats: ['banque', 'direct'], desc: 'Paiement en ligne par carte sur ton site de réservation directe.', liens: [{ label: 'Site officiel', href: 'https://stripe.com/fr', externe: true }] },
  { nom: 'PriceLabs', mono: 'P', couleur: '#2563EB', cats: ['prix'], desc: 'Tarification dynamique très paramétrable, basée sur la demande du marché local.', liens: [{ label: 'Voir le comparatif', href: '/comparatif-pricelabs-beyond-wheelhouse' }] },
  { nom: 'Beyond', mono: 'B', couleur: '#0891B2', cats: ['prix'], desc: 'Tarification dynamique automatisée, pensée pour être simple à laisser tourner.', liens: [{ label: 'Voir le comparatif', href: '/comparatif-pricelabs-beyond-wheelhouse' }] },
  { nom: 'Wheelhouse', mono: 'W', couleur: '#4F46E5', cats: ['prix'], desc: 'Tarification dynamique avec des recommandations détaillées et transparentes.', liens: [{ label: 'Voir le comparatif', href: '/comparatif-pricelabs-beyond-wheelhouse' }] },
  { nom: 'Igloohome', mono: 'I', couleur: '#0F172A', cats: ['acces'], desc: 'Serrures et boîtes à clés à codes temporaires, qui fonctionnent sans wifi.', liens: [{ label: 'Voir le comparatif', href: '/comparatif-igloohome-ttlock' }] },
  { nom: 'TTLock', mono: 'T', couleur: '#16A34A', cats: ['acces'], desc: 'Écosystème de serrures à code et Bluetooth, souvent à petit prix.', liens: [{ label: 'Voir le comparatif', href: '/comparatif-igloohome-ttlock' }] },
  { nom: 'Nuki', mono: 'N', couleur: '#F59E0B', cats: ['acces'], desc: 'Serrure connectée qui se monte sur la serrure existante, côté intérieur.', liens: [{ label: 'Site officiel', href: 'https://nuki.io/fr', externe: true }] },
  { nom: 'Ring', mono: 'R', couleur: '#0284C7', cats: ['acces'], desc: 'Sonnettes vidéo et caméras extérieures, historique vidéo sur abonnement.', liens: [{ label: 'Voir le comparatif', href: '/comparatif-ring-eufy-reolink' }] },
  { nom: 'Eufy', mono: 'E', couleur: '#0369A1', cats: ['acces'], desc: 'Caméras et sonnettes avec stockage local, sans abonnement obligatoire.', liens: [{ label: 'Voir le comparatif', href: '/comparatif-ring-eufy-reolink' }] },
  { nom: 'Reolink', mono: 'R', couleur: '#1E40AF', cats: ['acces'], desc: 'Caméras de surveillance wifi ou filaires, avec stockage local.', liens: [{ label: 'Voir le comparatif', href: '/comparatif-ring-eufy-reolink' }] },
  { nom: 'Henrri', mono: 'H', couleur: '#DB2777', cats: ['compta'], desc: 'Logiciel de facturation en ligne gratuit.', liens: [{ label: 'Voir le comparatif', href: '/comparatif-indy-tiime-henrri' }] },
  { nom: 'Jedeclaremonmeuble', mono: 'J', couleur: '#B45309', cats: ['compta'], desc: 'Comptabilité et déclaration LMNP en ligne, avec accompagnement.', liens: [{ label: 'Site officiel', href: 'https://www.jedeclaremonmeuble.com', externe: true }] },
  { nom: 'Turno', mono: 'T', couleur: '#059669', cats: ['menage'], desc: 'Planification automatique des ménages et place de marché de prestataires.', liens: [{ label: 'Voir le comparatif', href: '/comparatif-turnoverbnb-properly' }] },
  { nom: 'Properly', mono: 'P', couleur: '#7C2D12', cats: ['menage'], desc: 'Checklists de ménage et contrôle qualité en photos.', liens: [{ label: 'Voir le comparatif', href: '/comparatif-turnoverbnb-properly' }] },
  { nom: 'Matterport', mono: 'M', couleur: '#111827', cats: ['photo'], desc: 'Visite virtuelle 3D du logement, intégrable à ton annonce ou ton site.', liens: [{ label: 'Voir le comparatif', href: '/comparatif-matterport-cubicasa' }] },
  { nom: 'CubiCasa', mono: 'C', couleur: '#0D9488', cats: ['photo'], desc: 'Plan du logement généré en le scannant avec un smartphone.', liens: [{ label: 'Voir le comparatif', href: '/comparatif-matterport-cubicasa' }] },
  { nom: 'Mashvisor', mono: 'M', couleur: '#6D28D9', cats: ['marche'], desc: 'Analyse de rentabilité immobilière, surtout sur le marché américain.', liens: [{ label: 'Voir le comparatif', href: '/comparatif-airdna-mashvisor' }] },
  { nom: 'Mailchimp', mono: 'M', couleur: '#CA8A04', cats: ['marketing'], desc: 'Emailing et automatisations, très répandu.', liens: [{ label: 'Site officiel', href: 'https://mailchimp.com/fr/', externe: true }] },
]
