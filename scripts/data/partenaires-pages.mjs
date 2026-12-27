// Pages dédiées aux partenaires (façon « shine.fr/partenaire/<nom> »), rendues
// par scripts/build-pages-partenaires.mjs dans partenaires/<slug>/index.html.
//
// Règle (décision du 30/09/2026) : une page seulement pour un partenariat réel
// avec un avantage ou un accompagnement pour l'hôte (Indy, LegalPlace, et
// Lodgify depuis son code JASON15 du 01/10/2026, demande de Jason). Pas de page
// pour un outil simplement référencé, ni pour Hospitable (sa page « avis » joue
// déjà ce rôle). Brevo (PartnerStack, 06/10/2026) : page voulue par Jason,
// avantage = l'offre gratuite. AirDNA (affilié, 10/10/2026, 15 % récurrent, pas
// de code promo : avantage = données gratuites pour démarrer) et Shine (Affilae,
// 10/10/2026 : compte pro + Shine Facture, qui remplace l'ancien lien de
// parrainage limité à 2 par an) : pages demandées par Jason.
//
// Faits repris des articles partenaires (sources citées dans chaque page).
// Prix : relevés de septembre 2026, à revérifier avant toute mise à jour.
// Pas de tiret cadratin dans les textes. Tout lien rémunéré : sponsored: true.

// ── Indy (affilié, numéro 1994, lien « spécial immobilier » urlr.me) ──
const INDY = 'https://urlr.me/FEqNfy'
const INDY_AE = 'utm_source=1994&utm_medium=affiliate&utm_campaign=affilae&promocode=PREMIERMOIS&ae=1994'
const INDY_FE = `https://www.indy.fr/facturation-electronique/?${INDY_AE}&utm_content=facturation`
const INDY_CREATION = `https://www.indy.fr/creation-lmnp/?${INDY_AE}&utm_content=creation-lmnp`

// ── LegalPlace (affilié via Affilae, numéro 1773) ──
const LP = 'utm_source=affilae&utm_medium=partner&utm_campaign=Jason%20Marinho&ae=1773'
const LP_SOCIETE = `https://creation.legalplace.fr/creation-entreprise-2?${LP}`
const LP_MICRO = `https://www.legalplace.fr/contrats/creation-micro-entreprise/?${LP}`
const LP_DOMICILIATION = `https://landing.legalplace.fr/domiciliation?${LP}`

// ── Lodgify (affilié, code JASON15 négocié le 01/10/2026) ──
const LODGIFY_TRIAL = 'https://app.lodgify.com/signup/fr/?afmc=ui1'
const LODGIFY_DEMO = 'https://app.lodgify.com/signup/book-demo/fr/?afmc=uhv'
const LODGIFY_ONBOARDING = 'https://www.lodgify.com/fr/onboarding-gratuit/?afmc=uid'

// ── Brevo (affilié PartnerStack, 06/10/2026) : 3 liens fournis par Brevo ──
// Qonto (Affilae, affilié 3386, 12/10/2026)
const QONTO = 'https://lb.affilae.com/r/?p=5ce4f2a2b6302009e29d84f3&af=3386&lp=https%3A%2F%2Fqonto.com%2Ffr%3Futm_medium%3Daffilaefr%26utm_source%3Daffiliate%26utm_campaign%3Djason-marinho'
const BREVO_EMAIL = 'https://get.brevo.com/ui6inugm9ub6'
const BREVO_PLATFORM = 'https://get.brevo.com/3mftm80uaemx-m7y3c'
const BREVO_CRM = 'https://get.brevo.com/z0u697ij3brq-5bwioc'

// ── AirDNA (affilié, 10/10/2026) : lien d'invitation fourni par AirDNA ──
const AIRDNA = 'https://eur-invite.airdna.co/Jason-Marinho'

// ── Shine (Affilae, 10/10/2026) : compte pro (2249) et Shine Facture (2226) ──
const SHINE_PRO = 'https://www.shine.fr/?utm_source=affiliation&utm_medium=affilae&utm_campaign=jason-marinho&ae=2249'
// Lien de l'offre Black Friday Shine (Affilae > Profil > Élément pub > Élément
// créatif) : à coller ici et dans nav.js (lienPromo). Vide = lien habituel.
// Après le 30/11 le lien habituel revient seul (Shine l'exige).
const SHINE_BF = 'https://www.shine.fr/tarifs-black-week/?cycle=mensuel&utm_source=affiliation&utm_medium=affilae&utm_campaign=jason-marinho&ae=2249'
const SHINE_FACTURE = 'https://www.shine.fr/lp/outil-facturation-gratuit/?utm_source=affilae&utm_medium=affiliation&utm_campaign=jason-marinho&utm_content=2226&ae=2226'

// ── JD2M (Affilae, numéro d'affilié 244, 17/10/2026) ──
const JD2M = 'https://www.jedeclaremonmeuble.com/offres-comptabilite-lmnp/?utm_source=affilae&utm_campaign=partenariat&utm_content=244&ae=244'

// ── Keobiz (Affilae, numéro d'affilié 936, 27/10/2026) ──
// Commission : 110 € par lead transformé (lettre de mission signée et payée),
// dernier clic, 30 jours. Aucun prix ni chiffre de taille affiché : les
// sources relevées le 27/10/2026 se contredisent (packs « dès 49 € HT/mois
// + 10 € par bien » ou 89 / 109 € HT/mois ; 17 000 ou 18 000 clients).
const KEOBIZ = 'https://www.keobiz.fr/programme-affiliation-keobiz-2/?utm_campaign=affilie936&utm_medium=lp&utm_source=affilie&ae=936'

// ── Sport Découverte (Affilae, numéro d'affilié 410, 01/11/2026) ──
// 8 % des réservations, premier clic, plus de 30 jours. Aucun avantage pour
// l'hôte (Jason le sait) : page voulue par Jason pour présenter le site.
// sport-decouverte.com n'est pas lisible depuis l'environnement de Claude :
// faits d'après les extraits de recherche (CGV, page coffret, avis), aucun
// chiffre de taille ni de note repris (site et Trustpilot se contredisent).
// ── Les Tricolores Premium (Affilae, numéro d'affilié 420, 13/12/2026) ──
// 55 € par client converti, suivi 30 jours. Pas de code promo. lestricolores.fr
// n'est pas lisible depuis l'environnement de Claude : faits d'après le titre et
// les extraits du site officiel (dès 14,90 € HT/mois, scan quotidien dans les
// formules Scan et Premium, sans frais de dossier) recoupés par Legalstart et
// LegalPlace. Nombre d'adresses et prix de la création de société : sources
// contradictoires, non affichés. Page voulue par Jason (référencement).
const TRICOLORES = 'https://www.lestricolores.fr/?ae=420'
const SPORT_DECOUVERTE = 'https://sport-decouverte.com/?utm_source=affilae&utm_medium=affiliate&utm_campaign=Jason%20Marinho&ae=410'

// ── Legalstart (Affilae, numéro d'affilié 933, 16/11/2026) ──
// EPC 8,01 €, conversion 12 %, premier clic, validation 100 % (présentation
// Affilae). Aucun prix de formule affiché : les sources relevées le 16/11/2026
// se contredisent (Standard à 59, 99 ou 169 € HT selon la page et la date).
// Chiffres de taille (850 000 entrepreneurs depuis 2014, 1 sur 10) : ceux de
// Legalstart, toujours présentés comme tels. legalstart.fr n'est pas lisible
// depuis l'environnement de Claude.
const LEGALSTART = 'https://www.legalstart.fr/?ae=933'
const LEGALSTART_CREATION = 'https://www.legalstart.fr/creation-entreprise/?ae=933'

// ── Orange Travel (Affilae, programme 638f1671f395b825518bc665, affilié 659, 17/11/2026) ──
// eSIM et cartes SIM de voyage. EPC 0,01 €, conversion 1,2 %, attribution
// partagée, tracking 30 jours et plus (présentation Affilae). Aucun prix
// affiché : sources contradictoires le 17/11/2026 (Europe 20 Go à 29,99 $
// ou 30 Go entre 34,79 et 49,90 $ selon la page et la date) ; travel.orange.com
// n'est pas lisible depuis l'environnement de Claude.
const ORANGE_TRAVEL = 'https://lb.affilae.com/r/?p=638f1671f395b825518bc665&af=659&lp=https%3A%2F%2Ftravel.orange.com%2F%3Futm_source%3Daffiliation%26utm_medium%3Daffilae%26utm_campaign%3Djason-marinho'

// PayFit, SamBoat, Bankin' (Affilae, profils validés le 06/12/2026)
const PAYFIT = 'https://lb.affilae.com/r/?p=6328744364f6832673b8624c&af=541&lp=https%3A%2F%2Fpayfit.com%2Ffr%2F%3Futm_medium%3Daffiliate%26utm_campaign%3DFR_Affiliate%26utm_source%3DJason%2520Marinho'
const SAMBOAT = 'https://lb.affilae.com/r/?p=5e622799cc1b3e6f1b4d066b&af=2301&lp=https%3A%2F%2Fwww.samboat.fr%2F%3Futm_source%3Daffilae%26utm_medium%3Daffiliate%26utm_domain%3Dfr%26utm_campaign%3DJason%2520Marinho'
const BANKIN = 'https://lb.affilae.com/r/?p=67dbe370a4020252a7a43dc0&af=270&lp=https%3A%2F%2Fbankin.onelink.me%2F2951637130%3Fpid%3Daffilae2_int%26af_siteid%3D%257BaffiliateId%257D%26c%3DAffilae%26af_click_lookback%3D30d%26clickid%3D%257BClickID%257D%26af_cost_currency%3DEUR%26af_currency%3DEUR%26af_c_id%3D67dbe370a4020252a7a43dc0'

export const PAGES = [
  {
    slug: 'lodgify',
    // Mise en page v2 (14/11/2026) : coupon, cartes, Black Friday
    v2: true,
    nom: 'Lodgify',
    mono: 'L',
    couleur: '#2E5BFF',
    title: 'Lodgify : -15 % avec le code JASON15',
    description: "Lodgify avec Jason Marinho : ton site de réservation directe relié à Airbnb, Booking et Vrbo, 15 % de réduction avec JASON15 jusqu'au 1er octobre 2027.",
    eyebrow: 'Partenaire · Site de réservation directe',
    h1: 'Lodgify : ton site de réservation directe, <em>15 % moins cher</em>',
    lead: "Lodgify te donne ton propre site de réservation, relié à Airbnb, Booking.com et Vrbo, sans rien coder. C'est l'outil que je conseille aux hôtes qui veulent moins dépendre des plateformes, et Lodgify a créé pour toi le code JASON15.",
    offre: {
      titre: '-15 % avec JASON15',
      sous: 'sur Professional et Ultimate, en paiement annuel ou tous les 2 ans',
      code: 'JASON15',
      pct: '-15 %',
      pctSous: 'sur ton abonnement',
      codeTexte: '-15 % sur Professional et Ultimate en paiement annuel ou tous les 2 ans, jusqu\'au 1er octobre 2027. <a href="/code-promo-lodgify">Conditions du code</a> · <a href="/lodgify-avis">Mon avis sur Lodgify</a>',
      points: [
        'Code valable jusqu\'au 1er octobre 2027',
        'Essai gratuit de 7 jours pour tester avant de payer',
        'Démo gratuite avec un conseiller qui applique le code',
      ],
      cta: { label: 'Essai gratuit 7 jours', href: LODGIFY_TRIAL },
      cta2: { label: 'Réserver une démo gratuite', href: LODGIFY_DEMO },
      note: 'Passe par un bouton de cette page avant de saisir le code : c\'est ce qui montre à Lodgify que tu viens d\'ici. Lien affilié : Lodgify me verse une commission si tu t\'abonnes, sans aucun surcoût pour toi. <a href="/code-promo-lodgify" style="color:inherit;text-decoration:underline">Conditions du code</a>.',
    },
    faits: [
      { icon: 'globe', k: 'Le cœur du produit', v: 'Ton site, sans coder' },
      { icon: 'plugs-connected', k: 'Channel manager', v: 'Airbnb, Booking, Vrbo, Expedia' },
      { icon: 'calendar-check', k: 'Pour tester', v: 'Essai 7 jours et démo gratuite' },
      { icon: 'tag', k: 'Code promo', v: '-15 % avec JASON15', vBf: '-65 % avec JASON65', href: '/code-promo-lodgify' },
    ],
    // Black Friday Lodgify (e-mail de Lodgify du 30/10/2026), affiché entre ces deux dates
    // Jason (24/11/2026) : le code Black Friday passe devant JASON15 pendant l'offre,
    // JASON15 revient seul le 13/12 (titre, accroche, coupon, carte, encadré du bas).
    bf: {
      du: '2026-11-12T00:00:00+01:00', au: '2026-12-13T00:00:00+01:00',
      code: 'JASON65', pct: '-65 %', pctSous: 'Black Friday',
      points: ['Offre valable jusqu\'au 12 décembre inclus, puis JASON15 reprend'],
      tag: 'Black Friday · jusqu\'au 12 décembre',
      sous: 'Sur Professional et Ultimate, en paiement annuel ou tous les 2 ans, pour les nouveaux clients. Ajoute le code au paiement.',
      h1: 'Lodgify : ton site de réservation directe, <em>-65 % pour le Black Friday</em>',
      lead: "Lodgify te donne ton propre site de réservation, relié à Airbnb, Booking.com et Vrbo, sans rien coder. Jusqu'au 12 décembre, le code Black Friday JASON65 remplace mon code habituel JASON15 : c'est le moment de te lancer.",
      texte: '-65 % sur Professional et Ultimate en paiement annuel ou tous les 2 ans, pour les nouveaux clients, jusqu\'au 12 décembre inclus. Ensuite, le code JASON15 reprend. <a href="/code-promo-lodgify">Conditions</a> · <a href="/lodgify-avis">Mon avis sur Lodgify</a>',
    },
    pourquoi: {
      titre: 'Pourquoi je recommande <em>Lodgify</em>',
      items: [
        { icon: 'globe', t: 'Ton site, sans coder', d: 'Un modèle, tes photos, tes tarifs : tu obtiens un site à ton nom avec moteur de réservation et paiement en ligne. C\'est ce que Lodgify fait mieux que la plupart des outils à ce prix.' },
        { icon: 'arrows-left-right', t: 'Un vrai channel manager', d: 'Connexion par API à Airbnb, Booking.com, Vrbo et Expedia : une réservation sur un canal bloque les dates partout.' },
        { icon: 'hand-heart', t: 'Un démarrage accompagné', d: 'L\'accompagnement à la mise en place est le point le mieux noté par les utilisateurs, et Lodgify propose un onboarding gratuit.' },
      ],
    },
    fonctions: {
      titre: 'Ce que Lodgify fait pour <em>ta location</em>',
      items: [
        { icon: 'browser', t: 'Site de réservation directe', d: 'Pages logement, à propos, contact, en plusieurs langues.' },
        { icon: 'credit-card', t: 'Paiement en ligne', d: 'Stripe, PayPal ou le module de paiement Lodgify.' },
        { icon: 'calendar-check', t: 'Calendrier synchronisé', d: 'Airbnb, Booking.com, Vrbo et Expedia, sans double réservation.' },
        { icon: 'google-logo', t: 'Google Vacation Rentals', d: 'Tes logements envoyés à Google. Le bloc n\'est plus affiché dans la recherche en Europe depuis septembre 2026.' },
        { icon: 'chats', t: 'Messagerie et automatisations', d: 'Messages des plateformes regroupés, envois automatiques.' },
        { icon: 'rocket', t: 'Onboarding gratuit', d: 'Lodgify t\'accompagne pour la mise en place.', href: LODGIFY_ONBOARDING, lien: 'Demander l\'onboarding' },
      ],
    },
    etapes: [
      { t: 'Teste Lodgify', d: 'avec l\'essai gratuit de 7 jours, ou la démo gratuite si tu veux qu\'un conseiller te montre l\'outil sur ton logement.' },
      { t: 'Construis ton site et connecte tes plateformes', d: 'puis vérifie calendrier, tarifs et frais de ménage sur chaque plateforme juste après la connexion.' },
      { t: 'Souscris en annuel ou pour 2 ans avec JASON15', d: 'sur Professional ou Ultimate : 15 % de moins sur tout ton abonnement.' },
    ],
    tableau: {
      titre: 'Lodgify est-il fait <em>pour toi</em> ?',
      entete: ['Ta situation', 'Mon conseil'],
      lignes: [
        ['1 à 5 logements, tu veux ton propre site et moins dépendre d\'Airbnb et Booking', '<span class="yes">Oui, c\'est le cœur de cible</span> : Professional avec JASON15'],
        ['Gîte, chambre d\'hôtes, petite conciergerie qui veut une vraie présence web', '<span class="yes">Oui</span>'],
        ['Tu veux seulement synchroniser Airbnb et Booking, sans site', '<span class="partial">Possible</span>, mais Smoobu est plus simple (<a href="/comparatif-lodgify-smoobu">comparatif</a>)'],
        ['Tu veux surtout automatiser messages et avis', 'Hospitable va plus loin sur ce point (<a href="/hospitable-avis">mon avis</a>)'],
        ['Petit budget, tu démarres', 'Starter coûte moins cher, mais le code ne s\'y applique pas'],
      ],
      note: 'Pour décider entre les formules, voir <a href="/lodgify-prix">le détail des prix Lodgify</a> et son calculateur de rentabilité.',
    },
    cout: {
      titre: 'Ce que ça coûte <em>avec le code</em>',
      chiffres: [
        { k: 'Starter', s: 'Code non valable sur cette formule', v: '~13 €', vs: 'par logement et par mois' },
        { k: 'Professional', s: '~33 € sans le code', v: '~28 €', vs: 'avec JASON15', hot: true },
        { k: 'Ultimate', s: '~49 € sans le code', v: '~42 €', vs: 'avec JASON15' },
      ],
      paras: [
        'Lodgify facture par logement. D\'après les prix relevés en août 2026 en facturation annuelle : environ 13 € par logement et par mois pour Starter, 33 € pour Professional et 49 € pour Ultimate. Avec JASON15, Professional revient à environ 28 € et Ultimate à environ 42 € par logement et par mois.',
        'Exemple : 2 logements en Professional, payés à l\'année, coûtent environ 792 € par an. Avec le code, tu économises environ 119 € et paies environ 673 €. Le calcul pour ton cas est sur <a href="/code-promo-lodgify">la page du code promo</a>.',
        'Le paiement mensuel coûte environ 15 à 30 % de plus que l\'annuel et n\'ouvre pas droit au code. La grille Lodgify change souvent : le prix exact est celui affiché au moment de souscrire.',
      ],
    },
    limites: [
      'Le prix est par logement : raisonnable pour 1 à 3 logements, beaucoup plus lourd au-delà de 10.',
      'Le support après le démarrage est le reproche qui revient le plus dans les avis : très bien noté pendant l\'onboarding, plus inégal ensuite.',
      'Des erreurs de correspondance sont signalées après la connexion d\'une nouvelle plateforme : vérifie calendriers et tarifs juste après chaque connexion.',
      'Un site ne fait pas venir de voyageurs tout seul : sans action de ta part (anciens voyageurs, Google, réseaux sociaux), il restera vide.',
    ],
    liens: [
      { href: '/code-promo-lodgify', t: 'Le code JASON15 en détail', d: 'Conditions, mode d\'emploi et calcul de ton économie.' },
      { href: '/lodgify-avis', t: 'Mon avis complet sur Lodgify', d: 'Points forts, limites et avis d\'utilisateurs.' },
      { href: '/lodgify-prix', t: 'Les prix Lodgify', d: 'Formules, frais et calculateur de rentabilité.' },
      { href: '/tutoriel-lodgify-site-reservation-directe', t: 'Créer ton site avec Lodgify', d: 'Le tutoriel en 9 étapes.' },
    ],
    faq: [
      { q: 'Existe-t-il un code promo Lodgify ?', a: 'Oui : le code JASON15 donne 15 % de réduction sur les formules Professional et Ultimate, en paiement annuel ou tous les 2 ans, jusqu\'au 1er octobre 2027. Il ne s\'applique ni au paiement mensuel ni à la formule Starter.' },
      { q: 'Où saisir le code JASON15 ?', a: 'Au moment de souscrire ton abonnement annuel ou de 2 ans. Si tu ne trouves pas où le saisir, donne-le au conseiller pendant la démo gratuite : il peut l\'appliquer à ta souscription.' },
      { q: 'Lodgify est-il gratuit à l\'essai ?', a: 'Oui, Lodgify propose un essai gratuit de 7 jours et une démo gratuite avec un conseiller. Prépare tes photos, descriptions et tarifs avant de lancer l\'essai pour en profiter vraiment.' },
      { q: 'Lodgify ou Smoobu ?', a: 'Lodgify si tu veux ton propre site de réservation directe et construire ta marque. Smoobu si tu veux surtout synchroniser plusieurs plateformes simplement, pour moins cher.' },
      { q: 'Lodgify fait-il venir des voyageurs sur mon site ?', a: 'Non, le site ne se remplit pas tout seul : il faut y amener tes anciens voyageurs, du trafic Google et tes réseaux sociaux. C\'est l\'objet de la formation Réservation directe.' },
    ],
    cta: {
      titre: 'Ton site direct, <em>tes contrats signés</em>',
      texte: 'Lodgify t\'apporte le site. L\'app Jason Marinho ajoute le contrat signé en ligne, la caution par empreinte de carte, le planning ménage et les déclarations voyageurs.',
      btn: { label: 'Créer mon compte gratuit', href: 'https://app.guidhote.fr/auth/register' },
    },
    sources: [
      ['Grille tarifaire Lodgify', 'https://www.lodgify.com/fr/tarifs/'],
      ['Avis Lodgify sur Capterra', 'https://www.capterra.com/p/131924/Lodgify/reviews/'],
      ['Avis Lodgify sur Trustpilot', 'https://fr.trustpilot.com/review/lodgify.com'],
    ],
  },

  {
    slug: 'indy',
    nom: 'Indy',
    mono: 'I',
    couleur: '#10B981',
    title: 'Offre Indy : 1er mois offert pour ta compta LMNP',
    description: "Indy avec Jason Marinho : compta LMNP, liasse 2031 et facture électronique pour ta LCD. Inscription gratuite, 1er mois offert sur les offres payantes.",
    eyebrow: 'Partenaire · Comptabilité LMNP',
    h1: 'Indy : ta compta LMNP et ta facture électronique, <em>premier mois offert</em>',
    lead: "Indy tient la comptabilité de ta location meublée, prépare ta déclaration et te met en règle avec la facture électronique. C'est l'outil que je conseille le plus souvent aux hôtes qui veulent gérer leur LMNP eux-mêmes, alors j'ai négocié ton premier mois.",
    offre: {
      titre: '1er mois offert',
      sous: 'sur les offres payantes, sans engagement',
      code: 'PREMIERMOIS',
      pct: '1 mois',
      pctSous: 'offert',
      codeTexte: 'Appliqué automatiquement par le lien : 1er mois offert sur les offres payantes, sans engagement.',
      points: [
        'Inscription gratuite, sans carte bancaire',
        'Facture électronique incluse dans l\'offre gratuite',
        'Code PREMIERMOIS appliqué automatiquement par le lien',
      ],
      cta: { label: 'Profiter de l\'offre', href: INDY },
      cta2: { label: 'Recevoir mes factures électroniques', href: INDY_FE },
      note: 'Lien affilié : Indy me verse une commission si tu t\'inscris, sans aucun surcoût pour toi.',
    },
    pourquoi: {
      titre: 'Pourquoi je recommande <em>Indy</em>',
      items: [
        { icon: 'calculator', t: 'Le réel sans y passer tes soirées', d: 'Amortissements par composants, comptabilité et liasse fiscale 2031 générés à partir de ta banque, puis télétransmis aux impôts depuis l\'outil.' },
        { icon: 'receipt', t: 'La facture électronique réglée', d: 'Indy est plateforme agréée depuis le 9 janvier 2026. Recevoir tes factures fournisseurs, obligatoire depuis le 1er septembre 2026, est compris dans l\'offre gratuite.' },
        { icon: 'hand-heart', t: 'Tu gardes le choix', d: 'Tu fais toi-même, guidé pas à pas, ou tu confies ton dossier à un cabinet d\'expertise comptable partenaire, sans changer d\'outil.' },
      ],
    },
    fonctions: {
      titre: 'Ce qu\'Indy fait pour <em>ta location</em>',
      items: [
        { icon: 'bank', t: 'Banque synchronisée', d: 'Recettes et dépenses classées automatiquement, au même endroit.' },
        { icon: 'chart-line-up', t: 'Amortissements', d: 'Bien et mobilier amortis par composants, sur les bonnes durées.' },
        { icon: 'file-text', t: 'Liasse 2031 et annexes', d: 'Générées puis envoyées aux impôts, au régime réel.' },
        { icon: 'receipt', t: 'Facture électronique', d: 'Réception et émission via une plateforme agréée.' },
        { icon: 'identification-card', t: 'Création de ton LMNP', d: 'Début d\'activité et numéro SIRET, sans frais.', href: INDY_CREATION, lien: 'Créer mon LMNP' },
        { icon: 'credit-card', t: 'Compte pro', d: 'Gratuit, pour séparer tes revenus LCD de tes dépenses perso.' },
      ],
    },
    etapes: [
      { t: 'Crée ton compte Indy', d: 'par le lien de cette page : inscription gratuite, le premier mois offert est appliqué tout seul.' },
      { t: 'Relie ton compte bancaire', d: 'et choisis Indy comme plateforme de réception de tes factures électroniques.' },
      { t: 'Passe à l\'offre LMNP quand tu en as besoin', d: 'au moment de ta déclaration au réel, sans engagement.' },
    ],
    tableau: {
      titre: 'Gratuit ou payant : <em>selon ta situation</em>',
      entete: ['Ta situation', 'Ce qu\'il te faut chez Indy'],
      lignes: [
        ['Micro-BIC, tu veux suivre tes chiffres et recevoir tes factures électroniques', '<span class="yes">L\'offre gratuite suffit</span>'],
        ['Régime réel, un ou deux logements en nom propre', 'L\'offre LMNP : 24 € HT par mois en annuel (288 € HT, soit 345,60 € TTC par an), environ 32 € HT au mois'],
        ['Dossier complexe (indivision, LMP, SCI à l\'IS, cession) ou tu préfères déléguer', 'L\'option expert-comptable avec un cabinet partenaire'],
      ],
      note: 'Prix relevés en septembre 2026 : vérifie la grille officielle d\'Indy avant de t\'abonner. Pour repère, un cabinet spécialisé LMNP facture en général 400 à 900 € par an.',
    },
    limites: [
      'Ce n\'est pas un logiciel de gestion locative : pas de calendrier, pas de messages voyageurs, pas de lien avec Airbnb ou Booking.',
      'Airbnb et Booking te versent un montant net de commission : tes recettes à déclarer sont les montants bruts. Indy lit ta banque, pas ton compte Airbnb, donc saisis le brut et la commission à partir des relevés des plateformes.',
      'Au-delà de 23 000 € de recettes en courte durée, des cotisations sociales sont dues même en LMNP : le choix du statut mérite un vrai conseil.',
    ],
    liens: [
      { href: '/blog/indy-lmnp-location-courte-duree-avis-2026', t: 'Mon avis complet sur Indy', d: 'Ce qui est gratuit, le réel, la facture électronique et les limites.' },
      { href: '/blog/regime-reel-vs-micro-bic-decision-2026', t: 'Micro-BIC ou réel ?', d: 'Comment décider en 2026, chiffres à l\'appui.' },
      { href: '/services/simulateurs/fiscalite-micro-bic', t: 'Simulateur micro-BIC', d: 'Ton impôt estimé selon ton type de meublé.' },
      { href: '/comparatif-indy-tiime-henrri', t: 'Indy, Tiime ou Henrri', d: 'Le comparatif des outils de compta.' },
    ],
    faq: [
      { q: 'Comment avoir le premier mois offert chez Indy ?', a: 'Inscris-toi par le lien de cette page : le code PREMIERMOIS est appliqué automatiquement. L\'offre gratuite reste gratuite, et le premier mois est offert sur les offres payantes, sans engagement.' },
      { q: 'Indy est-il gratuit pour un loueur en meublé ?', a: 'Oui pour l\'essentiel : l\'offre gratuite couvre le suivi des recettes et des dépenses, la synchronisation bancaire et la facture électronique. L\'offre LMNP payante sert au régime réel (amortissements, liasse 2031). D\'après les relevés de septembre 2026, elle coûte 24 € HT par mois en paiement annuel.' },
      { q: 'Dois-je recevoir mes factures en format électronique en tant que LMNP ?', a: 'Oui. Depuis le 1er septembre 2026, toutes les entreprises assujetties à la TVA doivent pouvoir recevoir leurs factures électroniques via une plateforme agréée, y compris un loueur en meublé exonéré. Indy est plateforme agréée depuis le 9 janvier 2026 et la réception est comprise dans l\'offre gratuite.' },
      { q: 'Indy remplace-t-il un expert-comptable ?', a: 'Indy n\'est pas un cabinet comptable : c\'est un outil qui te guide pour tenir ta comptabilité et faire ta déclaration toi-même. Si tu préfères déléguer, Indy propose une option avec un cabinet d\'expertise comptable partenaire.' },
      { q: 'Indy gère-t-il mes réservations Airbnb ?', a: 'Non, Indy ne se connecte pas à Airbnb ou Booking. Pour suivre tes séjours, le montant brut et la commission de chaque réservation, logement par logement, utilise Mes finances dans l\'app Jason Marinho.' },
    ],
    cta: {
      titre: 'Ta compta réglée, <em>tes séjours suivis</em>',
      texte: 'Indy s\'occupe de la compta. L\'app Jason Marinho suit tes séjours, tes contrats et tes revenus bruts par logement, pour une déclaration juste.',
      btn: { label: 'Créer mon compte gratuit', href: 'https://app.guidhote.fr/auth/register' },
    },
    sources: [
      ['Indy, offre LMNP', 'https://www.indy.fr/lmnp/'],
      ['Indy, plateforme agréée', 'https://www.indy.fr/blog/indy-pdp/'],
      ['Facturation électronique des LMNP', 'https://www.jedeclaremonmeuble.com/facturation-electronique-lmnp-obligations/'],
      ['Régimes d\'imposition', 'https://www.impots.gouv.fr/particulier/les-regimes-dimposition'],
    ],
  },

  {
    slug: 'legalplace',
    nom: 'LegalPlace',
    mono: 'L',
    couleur: '#1D3557',
    title: 'LegalPlace : créer ta conciergerie ou ta micro-entreprise',
    description: "LegalPlace avec Jason Marinho : créer ta micro-entreprise, SASU ou EURL de conciergerie en ligne et te domicilier. Le vrai coût en 2026, les pièges.",
    eyebrow: 'Partenaire · Création & juridique',
    h1: 'LegalPlace : crée ta conciergerie ou ton activité <em>en ligne</em>',
    lead: "Conciergerie, équipe de ménage, photographe ou hôte qui se structure : LegalPlace crée ta micro-entreprise ou ta société en ligne et peut domicilier ton entreprise. Je te dis quel statut choisir, ce que ça coûte vraiment, et quand faire toi-même.",
    offre: {
      titre: 'Réduction avec JASON15',
      sous: 'sur ta création en ligne : micro-entreprise, SASU, EURL, SAS ou SARL',
      code: 'JASON15',
      pctSous: 'montant affiché au paiement',
      codeTexte: 'À saisir au moment du paiement, sur ta création en ligne (micro-entreprise, SASU, EURL, SAS ou SARL). Le montant de la réduction s\'affiche au paiement.',
      points: [
        'Code JASON15 à saisir au moment du paiement',
        'Statuts générés à partir d\'un questionnaire',
        'Dossier déposé sur le guichet unique jusqu\'au Kbis',
        'Domiciliation possible pour protéger ton adresse',
      ],
      cta: { label: 'Créer ma société', href: LP_SOCIETE },
      cta2: { label: 'Créer ma micro-entreprise', href: LP_MICRO },
      note: 'Lien affilié : LegalPlace me verse une commission si tu passes par ce lien, sans aucun surcoût pour toi. Le montant de la réduction s\'affiche au paiement.',
    },
    pourquoi: {
      titre: 'Pourquoi je recommande <em>LegalPlace</em>',
      items: [
        { icon: 'clock', t: 'Du temps gagné', d: 'Un questionnaire au lieu de rédiger tes statuts et de remplir le guichet unique seul. Utile quand tu as déjà tes premiers propriétaires qui attendent.' },
        { icon: 'shield-check', t: 'Moins d\'erreurs coûteuses', d: 'L\'objet social et la répartition du capital sont les deux points qu\'on regrette le plus souvent. Selon la formule, tes statuts sont relus avant signature.' },
        { icon: 'map-pin', t: 'Ton adresse perso protégée', d: 'La domiciliation évite d\'afficher ton domicile sur tes factures, sur le Kbis et dans les annuaires d\'entreprises.' },
      ],
    },
    fonctions: {
      titre: 'Ce que LegalPlace fait <em>pour toi</em>',
      items: [
        { icon: 'user', t: 'Micro-entreprise', d: 'Pour tester une conciergerie, le ménage ou la photo sans risque.' },
        { icon: 'buildings', t: 'SASU ou EURL', d: 'Quand l\'activité se confirme et que tu veux séparer ton patrimoine.' },
        { icon: 'users-three', t: 'SAS ou SARL', d: 'Pour t\'associer, dès le départ ou plus tard.' },
        { icon: 'map-pin', t: 'Domiciliation', d: 'Une adresse pour ton siège, hors de chez toi.', href: LP_DOMICILIATION, lien: 'Domicilier mon entreprise' },
        { icon: 'pencil-simple', t: 'Modifications', d: 'Changement d\'adresse, d\'activité ou de dirigeant.' },
        { icon: 'calculator', t: 'Comptabilité', d: 'Un accompagnement comptable proposé en option.' },
      ],
    },
    etapes: [
      { t: 'Choisis ta forme', d: 'micro-entreprise pour démarrer, SASU ou EURL pour grandir (le tableau ci-dessous t\'aide).' },
      { t: 'Remplis le questionnaire', d: 'nom, activité, capital, siège : LegalPlace génère tes statuts et prépare le dossier. Saisis le code JASON15 au paiement.' },
      { t: 'Dépose ton capital et reçois ton Kbis', d: 'l\'annonce légale et l\'immatriculation sont faites, ta conciergerie peut facturer.' },
    ],
    tableau: {
      titre: 'Quelle structure <em>pour ton activité</em> ?',
      entete: ['Ton activité', 'Ce que je te conseille'],
      lignes: [
        ['Tu démarres une conciergerie, une équipe de ménage ou la photo LCD', '<span class="yes">Micro-entreprise</span> : 21,2 % de cotisations sur ton chiffre d\'affaires en 2026, jusqu\'à 83 600 € par an, sans TVA sous 37 500 €'],
        ['Plus de 8 à 10 mandats, des salariés ou des sous-traitants', '<span class="yes">SASU ou EURL</span> : charges déductibles et responsabilité limitée à tes apports'],
        ['Tu veux t\'associer', 'SAS ou SARL, avec un pacte entre associés'],
        ['Tu veux mettre un logement meublé en société', '<span class="partial">À valider avec un comptable avant tout</span> : une SCI à l\'IR qui loue en meublé de façon habituelle risque de passer à l\'impôt sur les sociétés'],
      ],
      note: 'Pour chiffrer micro-entreprise, EI ou SASU selon ce que tu veux te verser, utilise mon simulateur EI ou SASU.',
    },
    cout: {
      titre: 'Ce que ça coûte <em>vraiment</em> en 2026',
      paras: [
        'Quelle que soit la façon dont tu crées ta SASU, environ 195 € de frais sont obligatoires en 2026 d\'après LegalPlace : l\'annonce légale (142 € HT en métropole), l\'immatriculation (33,83 €) et la déclaration des bénéficiaires effectifs (19,33 €). Le dépôt du capital reste à toi.',
        'Côté accompagnement, d\'après les relevés de septembre 2026, la rédaction des statuts d\'une SASU commence autour de 99 € HT hors frais obligatoires, et une création complète revient en général entre 350 et 400 € tout compris. Les formules évoluent souvent : vérifie la grille officielle avant de choisir.',
        'La création d\'une micro-entreprise est gratuite sur le guichet unique de l\'INPI : l\'accompagnement payant se justifie seulement si tu veux être guidé ou domicilié.',
      ],
    },
    limites: [
      'Le statut ne dit pas tout : si ta conciergerie encaisse les loyers pour le compte des propriétaires, il te faut une carte G (loi Hoguet), avec une garantie financière. Si tu publies les annonces à ton nom pour louer les logements, la carte T peut être exigée. Fais valider ton modèle par un juriste.',
      'Faire toi-même reste possible et moins cher : les statuts types et le guichet unique suffisent pour une SASU simple.',
      'LegalPlace crée ta structure, il ne remplace ni un expert-comptable pour la suite, ni un conseil sur ta rémunération.',
    ],
    liens: [
      { href: '/blog/creer-societe-conciergerie-en-ligne-legalplace-2026', t: 'Créer la structure de ta conciergerie', d: 'Micro, SASU ou EURL, carte G, coûts : le guide complet.' },
      { href: '/services/simulateurs/choisir-statut-ei-sasu', t: 'Simulateur EI ou SASU', d: 'Ce qui te reste selon le statut et ta rémunération.' },
      { href: '/blog/contrat-mandat-conciergerie-lcd-modele-clauses', t: 'Le contrat de mandat', d: 'Les clauses indispensables avec chaque propriétaire.' },
      { href: '/blog/devenir-prestataire-menage-airbnb-se-lancer', t: 'Devenir prestataire ménage', d: 'Statut, tarifs et premiers clients.' },
    ],
    faq: [
      { q: 'Existe-t-il un code promo LegalPlace ?', a: 'Oui : le code JASON15, créé par LegalPlace pour les lecteurs du site, donne une réduction sur ta création en ligne. Saisis-le au moment du paiement : le montant de la réduction s\'affiche avant que tu valides.' },
      { q: 'Quel statut choisir pour une conciergerie Airbnb ?', a: 'Pour tester, la micro-entreprise : 21,2 % de cotisations sur ton chiffre d\'affaires en 2026, jusqu\'à 83 600 € par an, sans TVA tant que tu restes sous 37 500 € (seuil majoré de 41 250 €). Quand l\'activité se confirme (plus de 8 à 10 mandats, des salariés), une SASU ou une EURL permet de déduire tes charges réelles et de limiter ta responsabilité.' },
      { q: 'Combien coûte la création d\'une SASU en 2026 ?', a: 'Environ 195 € de frais obligatoires d\'après LegalPlace (annonce légale, immatriculation, déclaration des bénéficiaires effectifs), plus l\'accompagnement si tu en prends un : à partir d\'environ 99 € HT pour les statuts, souvent 350 à 400 € tout compris pour une création complète (relevés de septembre 2026).' },
      { q: 'Une conciergerie a-t-elle besoin d\'une carte professionnelle ?', a: 'Ça dépend de ton organisation, pas du statut. Si tu encaisses les loyers pour les propriétaires, il te faut une carte G (gestion immobilière). Si les voyageurs paient directement le propriétaire et que tu factures tes prestations (ménage, accueil, calendrier), tu fais de la prestation de services, sans carte.' },
      { q: 'Peut-on créer sa micro-entreprise gratuitement ?', a: 'Oui, la déclaration est gratuite sur le guichet unique de l\'INPI. LegalPlace est utile si tu veux être guidé, ou domicilier ton entreprise pour ne pas afficher ton adresse personnelle.' },
      { q: 'Faut-il une plateforme de facture électronique après la création ?', a: 'Oui, recevoir ses factures fournisseurs au format électronique via une plateforme agréée est obligatoire depuis le 1er septembre 2026. Indy le fait gratuitement.' },
    ],
    cta: {
      titre: 'Ta structure créée, <em>tes premiers mandats</em> ensuite',
      texte: 'Contrats signés en ligne, planning ménage partagé avec ton équipe, déclarations voyageurs : l\'app Jason Marinho gère le quotidien de tes logements.',
      btn: { label: 'Créer mon compte gratuit', href: 'https://app.guidhote.fr/auth/register' },
    },
    sources: [
      ['Cotisations et seuils de la micro-entreprise', 'https://www.economie.gouv.fr/entreprises/gerer-sa-micro-entreprise/micro-entreprises-quel-est-le-montant-de-vos-cotisations-sociales'],
      ['Coût de création d\'une SASU en 2026 (LegalPlace)', 'https://www.legalplace.fr/guides/cout-creation-sasu/'],
      ['Conciergerie et carte professionnelle', 'https://efisio.fr/conciergerie-airbnb-sans-carte-professionnelle-t-g-etes-vous-dans-lillegalite/'],
    ],
  },
  {
    // Legalstart (Affilae, numéro d'affilié 933, 16/11/2026). Place : la même
    // famille que LegalPlace (création et formalités en ligne). Ce qui le
    // distingue d'après Legalstart : un questionnaire, un expert joignable par
    // téléphone et des juristes qui vérifient le dossier. Pas de code promo.
    slug: 'legalstart',
    releve: 'novembre 2026',
    nom: 'Legalstart',
    mono: 'L',
    couleur: '#0F5C4A',
    title: 'Legalstart : créer ta société ou ta conciergerie en ligne',
    description: "Legalstart : créer ta micro-entreprise, ta SASU ou ta conciergerie en ligne, avec un expert au téléphone si besoin. Pour qui, coûts et limites.",
    eyebrow: 'Partenaire · Création & juridique',
    h1: 'Legalstart : crée ton entreprise <em>en ligne, accompagné</em>',
    lead: "Legalstart s'occupe des documents juridiques et des formalités des entrepreneurs : création de société ou de micro-entreprise, modifications, domiciliation. Je le conseille aux hôtes, conciergeries et prestataires qui veulent un questionnaire simple et pouvoir parler à quelqu'un au téléphone.",
    offre: {
      titre: 'Création en ligne accompagnée',
      sous: 'Micro-entreprise, SASU, EURL, SAS, SARL ou SCI, avec un expert au téléphone si besoin',
      points: [
        'Un questionnaire en ligne pour préparer tes statuts',
        'Un expert joignable par téléphone, en option',
        'Ton dossier vérifié par des juristes avant le dépôt',
        'Domiciliation et modifications au même endroit',
      ],
      cta: { label: 'Créer mon entreprise', href: LEGALSTART_CREATION },
      cta2: { label: 'Voir Legalstart', href: LEGALSTART, icon: 'globe' },
      note: "Lien affilié : Legalstart me verse une commission si tu passes par ce lien, sans aucun surcoût pour toi.",
    },
    pourquoi: {
      titre: 'Pourquoi je recommande <em>Legalstart</em>',
      items: [
        { icon: 'list-checks', t: 'Un questionnaire simple', d: "Tu réponds à des questions sur ton activité : Legalstart prépare les statuts et le dossier, tu n'as pas à remplir le guichet unique seul." },
        { icon: 'phone', t: "Quelqu'un à qui parler", d: "Si tu hésites sur le statut, le capital ou l'objet social, un expert peut t'accompagner par téléphone." },
        { icon: 'shield-check', t: 'Un dossier relu', d: "D'après Legalstart, des juristes vérifient le dossier avant le dépôt : moins de risque de rejet et d'aller-retour avec le greffe." },
      ],
    },
    fonctions: {
      titre: 'Ce que Legalstart fait <em>pour toi</em>',
      items: [
        { icon: 'user', t: 'Micro-entreprise', d: 'Pour tester une conciergerie, le ménage ou la photo LCD.' },
        { icon: 'buildings', t: 'SASU ou EURL', d: "Quand l'activité se confirme et que tu veux séparer ton patrimoine." },
        { icon: 'users-three', t: 'SAS, SARL ou SCI', d: "Pour t'associer ou détenir un bien à plusieurs." },
        { icon: 'map-pin', t: 'Domiciliation', d: "Une adresse pour ton siège, pour ne pas afficher ton domicile." },
        { icon: 'pencil-simple', t: 'Modifications', d: "Transfert de siège, changement d'activité ou de dirigeant." },
        { icon: 'scales', t: 'Documents juridiques', d: 'Les formalités et documents de la vie de ton entreprise.' },
      ],
    },
    etapes: [
      { t: 'Choisis ta forme', d: "micro-entreprise pour démarrer, SASU ou EURL pour grandir (le tableau ci-dessous t'aide)." },
      { t: 'Réponds au questionnaire', d: "activité, capital, siège, dirigeant : Legalstart prépare tes statuts. Appelle un expert si tu bloques." },
      { t: 'Signe, dépose ton capital, reçois ton Kbis', d: "le dossier est vérifié puis déposé sur le guichet unique, ta structure peut facturer." },
    ],
    tableau: {
      titre: 'Quelle structure <em>pour ton activité</em> ?',
      entete: ['Ton activité', 'Ce que je te conseille'],
      lignes: [
        ['Tu démarres une conciergerie, une équipe de ménage ou la photo LCD', '<span class="yes">Micro-entreprise</span> : 21,2 % de cotisations sur ton chiffre d\'affaires en 2026, jusqu\'à 83 600 € par an, sans TVA sous 37 500 €'],
        ['Plus de 8 à 10 mandats, des salariés ou des sous-traitants', '<span class="yes">SASU ou EURL</span> : charges déductibles et responsabilité limitée à tes apports'],
        ['Tu veux t\'associer', 'SAS ou SARL, avec un pacte entre associés'],
        ['Tu veux mettre un logement meublé en société', '<span class="partial">À valider avec un comptable avant tout</span> : une SCI à l\'IR qui loue en meublé de façon habituelle risque de passer à l\'impôt sur les sociétés'],
      ],
      note: 'Pour chiffrer micro-entreprise, EI ou SASU selon ce que tu veux te verser, utilise mon simulateur EI ou SASU.',
    },
    cout: {
      titre: 'Ce que ça coûte <em>vraiment</em>',
      paras: [
        "Legalstart propose plusieurs formules, de la plus simple à la plus accompagnée. Les prix trouvés en ligne en novembre 2026 se contredisent selon la page et la date : je n'en affiche aucun, regarde la grille au moment de commander.",
        "Quelle que soit la formule, des frais obligatoires s'ajoutent pour une SASU : l'annonce légale, l'immatriculation et la déclaration des bénéficiaires effectifs, environ 195 € en 2026 d'après les tarifs réglementés. Le dépôt du capital reste à toi.",
        "La création d'une micro-entreprise est gratuite sur le guichet unique de l'INPI : un accompagnement payant se justifie seulement si tu veux être guidé ou domicilié.",
      ],
    },
    limites: [
      "Le statut ne dit pas tout : si ta conciergerie encaisse les loyers pour le compte des propriétaires, il te faut une carte G (loi Hoguet), avec une garantie financière. Fais valider ton modèle par un juriste.",
      "Faire toi-même reste possible et moins cher : les statuts types et le guichet unique suffisent pour une SASU simple.",
      "Pas de code promo pour l'instant. LegalPlace, l'autre partenaire de création, a une réduction avec le code JASON15 : compare les deux avant de choisir.",
      "Legalstart crée ta structure, il ne remplace pas un expert-comptable pour la suite.",
    ],
    liens: [
      { href: '/partenaires/legalplace', t: 'LegalPlace', d: 'Création en ligne aussi, avec une réduction JASON15.' },
      { href: '/blog/creer-societe-conciergerie-en-ligne-legalplace-2026', t: 'Créer la structure de ta conciergerie', d: 'Micro, SASU ou EURL, carte G, coûts : le guide complet.' },
      { href: '/services/simulateurs/choisir-statut-ei-sasu', t: 'Simulateur EI ou SASU', d: 'Ce qui te reste selon le statut et ta rémunération.' },
      { href: '/partenaires/keobiz', t: 'Keobiz', d: "L'expert-comptable une fois ta société créée." },
    ],
    faq: [
      { q: 'Legalstart, c\'est quoi ?', a: "Un service en ligne de documents juridiques et de formalités pour les entrepreneurs : création de société ou de micro-entreprise, modifications, domiciliation. D'après Legalstart, plus de 850 000 entrepreneurs l'ont utilisé depuis 2014." },
      { q: 'Legalstart ou LegalPlace ?', a: "Les deux créent ta société ou ta micro-entreprise en ligne à partir d'un questionnaire. Legalstart met en avant l'accompagnement par téléphone et la vérification du dossier par des juristes. LegalPlace a une réduction avec le code JASON15. Compare les deux grilles le jour où tu commandes : les formules changent souvent." },
      { q: 'Existe-t-il un code promo Legalstart ?', a: "Pas pour l'instant. Si j'en obtiens un pour les lecteurs du site, il sera affiché sur cette page." },
      { q: 'Quel statut choisir pour une conciergerie Airbnb ?', a: "Pour tester, la micro-entreprise : 21,2 % de cotisations sur ton chiffre d'affaires en 2026, jusqu'à 83 600 € par an, sans TVA tant que tu restes sous 37 500 €. Quand l'activité se confirme (plus de 8 à 10 mandats, des salariés), une SASU ou une EURL permet de déduire tes charges réelles et de limiter ta responsabilité." },
      { q: 'Peut-on créer sa micro-entreprise gratuitement ?', a: "Oui, la déclaration est gratuite sur le guichet unique de l'INPI. Legalstart est utile si tu veux être guidé, ou domicilier ton entreprise pour ne pas afficher ton adresse personnelle." },
      { q: 'Une conciergerie a-t-elle besoin d\'une carte professionnelle ?', a: "Ça dépend de ton organisation, pas du statut. Si tu encaisses les loyers pour les propriétaires, il te faut une carte G. Si les voyageurs paient directement le propriétaire et que tu factures tes prestations (ménage, accueil, calendrier), tu fais de la prestation de services, sans carte." },
    ],
    cta: {
      titre: 'Ta structure créée, <em>tes premiers mandats</em> ensuite',
      texte: "Contrats signés en ligne, planning ménage partagé avec ton équipe, déclarations voyageurs : l'app Guidhôte gère le quotidien de tes logements.",
      btn: { label: 'Créer mon compte gratuit', href: 'https://app.guidhote.fr/auth/register' },
    },
    sources: [
      ['Legalstart', 'https://www.legalstart.fr/'],
      ['Cotisations et seuils de la micro-entreprise', 'https://www.economie.gouv.fr/entreprises/gerer-sa-micro-entreprise/micro-entreprises-quel-est-le-montant-de-vos-cotisations-sociales'],
      ['Frais obligatoires d\'une SASU en 2026', 'https://www.legalplace.fr/guides/cout-creation-sasu/'],
      ['Guichet unique des formalités (INPI)', 'https://formalites.entreprises.gouv.fr/'],
    ],
  },
  {
    // Les Tricolores (Affilae, 420, 13/12/2026) : domiciliation en ligne.
    slug: 'les-tricolores',
    releve: 'décembre 2026',
    nom: 'Les Tricolores',
    mono: 'T',
    couleur: '#0F5C4A',
    title: 'Les Tricolores : -11 % avec le code GUIDHOTE11',
    description: "Les Tricolores : domiciliation à Paris dès 14,90 € HT par mois, tarif fixe à vie, -11 % avec GUIDHOTE11. Pour qui, formules, CFE, limites.",
    eyebrow: 'Partenaire · Création & juridique',
    h1: 'Les Tricolores : une adresse à Paris <em>sans donner la tienne</em>',
    lead: "Les Tricolores domicilie les entreprises en ligne : une adresse officielle pour le siège de ta société, et ton courrier reçu, classé et scanné pour toi. Les Tricolores a créé pour toi le code GUIDHOTE11 (-11 %). Je le conseille aux conciergeries, aux équipes de ménage et aux prestataires qui créent leur structure depuis chez eux et ne veulent pas afficher leur adresse personnelle.",
    offre: {
      titre: '-11 % avec GUIDHOTE11',
      sous: 'sur ta domiciliation en mensuel. En annuel : -10 %, puis -11 %',
      code: 'GUIDHOTE11',
      pct: '-11 %',
      pctSous: 'sur ta domiciliation',
      codeTexte: '-11 % en mensuel. En annuel, 10 % de remise puis 11 % avec le code sur le prix déjà réduit. <a href="/code-promo-les-tricolores">Calcul du code</a> · <a href="/les-tricolores-avis">Mon avis sur Les Tricolores</a>',
      points: [
        'Dès 14,90 € HT par mois, 13,26 € HT avec le code',
        'Tarif fixe à vie : le prix de ton contrat ne bouge pas',
        'Sans frais de dossier, sans caution',
        'Attestation de domiciliation en quelques minutes après paiement',
      ],
      cta: { label: 'Voir les formules', href: TRICOLORES },
      note: 'Lien affilié : Les Tricolores me verse une commission si tu passes par ce lien, sans aucun surcoût pour toi. <a href="/code-promo-les-tricolores" style="color:inherit;text-decoration:underline">Conditions du code</a>.',
    },
    faits: [
      { icon: 'map-pin', k: 'Adresses', v: '11, dont 4 dans Paris', href: '/les-tricolores-prix' },
      { icon: 'lock', k: 'Prix', v: 'Tarif fixe à vie' },
      { icon: 'bank', k: 'CFE à Paris', v: 'Base minimum de 399 €', href: '/blog/domiciliation-entreprise-paris-cfe' },
      { icon: 'tag', k: 'Code promo', v: '-11 % avec GUIDHOTE11', href: '/code-promo-les-tricolores' },
    ],
    pourquoi: {
      titre: 'Pourquoi je recommande <em>Les Tricolores</em>',
      items: [
        { icon: 'house-line', t: 'Ton adresse reste privée', d: "Le siège d'une société figure sur le Kbis, les factures et les annuaires d'entreprises. Avec une domiciliation, c'est l'adresse des Tricolores qui apparaît, pas celle de ton domicile." },
        { icon: 'envelope-open', t: 'Ton courrier, où que tu sois', d: "Le courrier est reçu, classé et scanné : tu le lis en ligne, même pendant une saison chargée où tu passes tes journées dans les logements." },
        { icon: 'lock', t: 'Un prix qui ne bouge pas', d: "Les Tricolores annonce un tarif fixe à vie : le prix de ton contrat n'augmente pas d'une année sur l'autre. Avec GUIDHOTE11, tu le bloques 11 % plus bas." },
      ],
    },
    fonctions: {
      titre: 'Ce que Les Tricolores fait <em>pour toi</em>',
      items: [
        { icon: 'map-pin', t: 'Adresse à Paris', d: 'Victor Hugo, Parc Monceau, Arc de Triomphe, Bastille, et d\'autres villes. <a href="/les-tricolores-prix">Toutes les adresses et leurs prix</a>' },
        { icon: 'scan', t: 'Courrier scanné', d: 'Chaque jour avec les formules Scan et Premium.' },
        { icon: 'paper-plane-tilt', t: 'Réexpédition', d: 'Pour recevoir les originaux chez toi.' },
        { icon: 'file-text', t: 'Attestation', d: 'Le justificatif de siège demandé pour immatriculer ta société.' },
        { icon: 'buildings', t: 'Création de société', d: "300 € HT la création, 435 € HT le transfert de siège, toutes formalités comprises (greffe, annonce légale)." },
        { icon: 'arrows-left-right', t: 'Transfert de siège', d: 'Si ta société existe déjà à une autre adresse.' },
      ],
    },
    etapes: [
      { t: "Choisis ton adresse et ta formule", d: "l'adresse, puis Trico Essentiel, Scan ou Premium, en mensuel ou en annuel (10 % de remise)." },
      { t: "Saisis le code GUIDHOTE11", d: "au paiement : 11 % de moins, en plus des 10 % de l'annuel." },
      { t: "Reçois ton attestation de domiciliation", d: "c'est le justificatif de siège à joindre au dossier de création, ou au transfert si ta société existe déjà." },
      { t: "Crée ou transfère ta société", d: "avec Les Tricolores en option, ou avec le service de création de ton choix. Ton courrier arrive ensuite à ta nouvelle adresse." },
    ],
    tableau: {
      titre: 'As-tu besoin <em>d\'une domiciliation</em> ?',
      entete: ['Ta situation', 'Ce que je te conseille'],
      lignes: [
        ['Tu loues ton logement en meublé (LMNP), en ton nom', '<span class="partial">Pas besoin</span> : tu déclares ton activité en ton nom, sans société ni siège à domicilier'],
        ['Tu crées ta conciergerie ou ta société de ménage depuis chez toi', '<span class="yes">Utile</span> : ton adresse personnelle n\'apparaît ni sur le Kbis, ni sur tes factures'],
        ['Ton bail ou ta copropriété interdit d\'y installer une entreprise', '<span class="yes">Utile</span> : le siège chez toi n\'est alors possible que pour une durée limitée'],
        ['Tu as déjà un local ou un bureau', '<span class="partial">Pas besoin</span> : ton siège peut y être installé'],
      ],
      note: "Les règles de domiciliation chez soi dépendent de ton bail et de ta copropriété : vérifie-les sur le site du service public (lien en bas de page).",
    },
    cout: {
      titre: 'Ce que ça coûte <em>avec GUIDHOTE11</em>',
      paras: [
        "Prix « dès », pour l'adresse la moins chère, relevés sur le site des Tricolores en décembre 2026. En mensuel, le code retire 11 %. En annuel, Les Tricolores retire 10 %, puis le code 11 % sur ce prix déjà réduit : 19,9 % de moins au total.",
        'Le prix dépend de l\'adresse : de 14,90 € HT (Victor Hugo, Bastille) à 19,90 € HT (Lyon) par mois en formule Essentiel. <a href="/les-tricolores-prix">Grille complète, adresses et options</a> · <a href="/code-promo-les-tricolores">Calcul du code</a>',
        "Avant de signer, lis le préavis de résiliation dans les conditions générales : le Code de commerce impose un contrat de domiciliation d'au moins 3 mois.",
      ],
      chiffres: [
        { k: 'Trico Essentiel', s: 'Adresse et réexpédition mensuelle', v: '11,94 €', vs: 'HT/mois en annuel avec le code (14,90 €)' },
        { k: 'Trico Scan', s: 'Plus le scan quotidien du courrier', v: '15,86 €', vs: 'HT/mois en annuel avec le code (19,80 €)', hot: true },
        { k: 'Trico Premium', s: 'Réexpédition quotidienne et scan', v: '23,79 €', vs: 'HT/mois en annuel avec le code (29,70 €)' },
      ],
    },
    limites: [
      "Une adresse de domiciliation n'est pas un bureau : tu ne peux pas y recevoir de clients au quotidien.",
      "Si ton bail et ta copropriété le permettent, installer le siège chez toi reste gratuit. La domiciliation sert surtout à protéger ton adresse personnelle.",
      "« Sans engagement » ne veut pas dire sans durée : le contrat de domiciliation dure au moins 3 mois selon le Code de commerce. Vérifie le préavis avant de signer.",
      "Les Tricolores domicilie ta société, il ne remplace pas un expert-comptable pour la suite.",
    ],
    liens: [
      { href: '/code-promo-les-tricolores', t: 'Code promo Les Tricolores', d: 'GUIDHOTE11 : le calcul exact en mensuel et en annuel.' },
      { href: '/les-tricolores-prix', t: 'Les Tricolores : prix 2027', d: 'Les 3 formules, les 11 adresses et les options.' },
      { href: '/les-tricolores-avis', t: 'Mon avis sur Les Tricolores', d: 'Points forts, limites et pour qui.' },
      { href: '/blog/domiciliation-entreprise-paris-cfe', t: 'Domiciliation à Paris et CFE', d: 'Pourquoi une adresse à Paris coûte moins cher en CFE.' },
      { href: '/les-tricolores-vs-sedomicilier', t: 'Les Tricolores ou SeDomicilier ?', d: 'Le comparatif chiffré, scénario par scénario.' },
      { href: '/comparatif-domiciliation-domicile-bureau', t: 'Domicile, bureau ou domiciliation ?', d: 'Le comparatif pour choisir l\'adresse de ta société.' },
      { href: '/partenaires/legalstart', t: 'Legalstart', d: 'Créer ta société en ligne, avec un expert au téléphone.' },
      { href: '/blog/creer-societe-conciergerie-en-ligne-legalplace-2026', t: 'Créer la structure de ta conciergerie', d: 'Micro, SASU ou EURL, carte G, coûts : le guide complet.' },
      { href: '/partenaires/keobiz', t: 'Keobiz', d: "L'expert-comptable une fois ta société créée." },
    ],
    faq: [
      { q: 'Les Tricolores, c\'est quoi ?', a: "Une société de domiciliation d'entreprise en ligne : elle fournit une adresse de siège à ta société et reçoit ton courrier, qu'elle scanne et te réexpédie selon ta formule. Elle propose aussi la création de société et le transfert de siège en option." },
      { q: 'Combien coûte Les Tricolores ?', a: "D'après Les Tricolores, à partir de 14,90 € HT par mois, sans frais de dossier. Le prix dépend de l'adresse choisie et de la formule : le scan quotidien du courrier est inclus à partir de la formule Scan." },
      { q: 'Une conciergerie Airbnb a-t-elle besoin d\'une domiciliation ?', a: "Ce n'est pas obligatoire. Tu peux souvent installer le siège chez toi, si ton bail et ta copropriété le permettent. La domiciliation sert à ne pas afficher ton adresse personnelle sur le Kbis et les factures, ou à contourner une interdiction du bail." },
      { q: 'Faut-il une domiciliation pour louer en LMNP ?', a: "En général non. Si tu loues un meublé en ton nom propre, tu n'as pas de société ni de siège à domicilier. La domiciliation concerne surtout les sociétés : conciergerie, société de ménage, SCI." },
      { q: 'Existe-t-il un code promo Les Tricolores ?', a: "Oui : GUIDHOTE11, créé par Les Tricolores pour les lecteurs du site. Il retire 11 % sur ta domiciliation. En paiement annuel, il s'applique après la remise de 10 % : 19,9 % de moins au total." },
      { q: 'Le prix de Les Tricolores augmente-t-il chaque année ?', a: "Non, d'après Les Tricolores : le tarif est fixe à vie pour les clients sous contrat. Le prix payé à la signature, code compris, reste le même." },
      { q: 'Les Tricolores ou LegalPlace pour la domiciliation ?', a: "Les deux proposent une adresse de siège et la gestion du courrier. Les Tricolores est spécialisé dans la domiciliation ; LegalPlace la propose à côté de la création de société, avec une réduction JASON15. Compare les adresses disponibles et les prix le jour où tu choisis." },
    ],
    cta: {
      titre: 'Ta société domiciliée, <em>tes logements organisés</em>',
      texte: "Contrats signés en ligne, planning ménage partagé avec ton équipe, déclarations voyageurs : l'app Guidhôte gère le quotidien de tes logements.",
      btn: { label: 'Créer mon compte gratuit', href: 'https://app.guidhote.fr/auth/register' },
    },
    sources: [
      ['Les Tricolores', 'https://www.lestricolores.fr/'],
      ['CFE à Paris : bases minimum et taux (Ville de Paris)', 'https://www.paris.fr/pages/taxes-et-impots-2318'],
      ['Domicilier son entreprise (service public)', 'https://entreprendre.service-public.gouv.fr/vosdroits/F2160'],
      ['Avis Les Tricolores (Legalstart)', 'https://www.legalstart.fr/fiches-pratiques/avis-lestricolores/'],
      ['Avis Les Tricolores (LegalPlace)', 'https://www.legalplace.fr/guides/avis-les-tricolores/'],
      ['Domicilier une société (service public)', 'https://entreprendre.service-public.gouv.fr/vosdroits/F37412?profil=societe'],
    ],
  },
  {
    slug: 'brevo',
    releve: 'octobre 2026',
    nom: 'Brevo',
    mono: 'B',
    couleur: '#0B996E',
    title: 'Brevo : newsletter et CRM gratuits pour ta LCD',
    description: "Brevo avec Jason Marinho : la newsletter à tes voyageurs et le CRM de ta conciergerie, gratuits pour démarrer. Ce qui est permis, prix et limites.",
    eyebrow: 'Partenaire · E-mailing & CRM',
    h1: 'Brevo : écris à tes voyageurs en direct, <em>gratuitement</em>',
    lead: "Brevo (ex-Sendinblue) est la plateforme française d'e-mailing et de CRM. J'y envoie ma propre newsletter, et c'est l'outil que je conseille pour garder le lien avec tes voyageurs venus en direct ou suivre les propriétaires de ta conciergerie : l'offre gratuite suffit pour démarrer.",
    offre: {
      titre: 'Gratuit pour démarrer',
      sous: '300 e-mails par jour, contacts illimités, sans carte bancaire',
      points: [
        'Newsletter, formulaire d\'inscription et statistiques inclus',
        'CRM gratuit pour suivre tes prospects et tes clients',
        'Entreprise française, données hébergées en Europe',
      ],
      cta: { label: 'Créer mon compte gratuit', href: BREVO_PLATFORM },
      cta2: { label: 'Essayer le CRM gratuit', href: BREVO_CRM },
      note: 'Lien affilié : Brevo me verse une commission si tu t\'inscris via ces liens, sans aucun surcoût pour toi.',
    },
    pourquoi: {
      titre: 'Pourquoi je recommande <em>Brevo</em>',
      items: [
        { icon: 'envelope-simple', t: 'Je l\'utilise moi-même', d: 'La newsletter de guidhote.fr passe par Brevo : inscriptions, envois, désinscriptions gérées toutes seules.' },
        { icon: 'shield-check', t: 'Français et hébergé en Europe', d: 'Tes listes de voyageurs restent dans l\'Union européenne, avec un contrat de traitement des données conforme au RGPD.' },
        { icon: 'piggy-bank', t: 'Une vraie offre gratuite', d: '300 e-mails par jour et des contacts illimités : de quoi envoyer une lettre par saison à des centaines de voyageurs sans payer.' },
      ],
    },
    fonctions: {
      titre: 'Ce que Brevo fait pour <em>ton activité</em>',
      items: [
        { icon: 'newspaper', t: 'Newsletter', d: 'Éditeur glisser-déposer, modèles, envoi programmé.', href: BREVO_EMAIL, lien: 'Commencer ma newsletter' },
        { icon: 'clipboard-text', t: 'Formulaire d\'inscription', d: 'À mettre sur ton site direct ou ton livret d\'accueil, avec double confirmation.' },
        { icon: 'chart-bar', t: 'Statistiques', d: 'Ouvertures, clics, désinscriptions de chaque envoi.' },
        { icon: 'kanban', t: 'CRM gratuit', d: 'Pipeline de prospects, tâches et rappels, jusqu\'à 50 opportunités ouvertes.', href: BREVO_CRM, lien: 'Essayer le CRM' },
        { icon: 'lightning', t: 'Automatisations', d: 'Un e-mail de bienvenue dès qu\'un voyageur s\'inscrit, selon la formule.' },
        { icon: 'device-mobile', t: 'SMS et WhatsApp', d: 'En option, payés à l\'envoi, pour une offre de dernière minute.' },
      ],
    },
    etapes: [
      { t: 'Crée ton compte gratuit', d: 'et envoie depuis une adresse à ton nom (idéalement ton propre domaine, que Brevo t\'aide à authentifier pour arriver en boîte de réception).' },
      { t: 'Construis ta liste avec tes voyageurs directs', d: 'ceux qui ont réservé chez toi (site, Driing, contrat signé en ligne) et ont pu refuser, plus un formulaire d\'inscription sur ton site et dans ton livret.' },
      { t: 'Envoie une lettre par saison', d: 'dates encore libres, nouveautés du logement, tarif fidélité en direct : simple et régulier, puis regarde ce qui fait cliquer.' },
    ],
    tableau: {
      titre: 'Brevo est-il fait <em>pour toi</em> ?',
      entete: ['Ta situation', 'Mon conseil'],
      lignes: [
        ['Tu as des voyageurs en direct (site, Driing, contrats) et tu veux qu\'ils reviennent', '<span class="yes">Oui</span> : l\'offre gratuite suffit largement'],
        ['Conciergerie qui prospecte et suit des propriétaires', '<span class="yes">Oui</span> : CRM gratuit et lettre aux propriétaires dans le même outil'],
        ['Photographe ou équipe de ménage qui veut écrire à ses hôtes clients', '<span class="yes">Oui</span>, avec un lien de désinscription dans chaque e-mail (fait par Brevo)'],
        ['Tes voyageurs viennent tous d\'Airbnb ou de Booking.com', '<span class="partial">Pas encore</span> : les plateformes interdisent de leur écrire hors messagerie. Commence par la <a href="/blog/location-directe-pourquoi-saffranchir-plateformes">réservation directe</a>'],
        ['Gros volume, automatisations poussées, plusieurs utilisateurs', 'Formule payante : compare avec la grille officielle'],
      ],
      note: 'Rappel : une adresse collectée sur Airbnb ou Booking.com ne doit jamais entrer dans ta liste, même si le voyageur était ravi.',
    },
    cout: {
      titre: 'Ce que ça <em>coûte</em>',
      paras: [
        'L\'offre gratuite permet 300 e-mails par jour, avec des contacts illimités et sans carte bancaire. Pour une newsletter mensuelle à quelques centaines de voyageurs, tu n\'as pas besoin de plus : il suffit d\'étaler l\'envoi sur deux jours si ta liste dépasse 300 adresses.',
        'Les offres payantes se paient selon le nombre d\'e-mails envoyés par mois, pas selon le nombre de contacts. Elles démarrent à moins de 10 € par mois d\'après les relevés d\'octobre 2026 et retirent notamment le logo Brevo des e-mails. Le CRM a son offre gratuite (un utilisateur, un pipeline) et des offres payantes à part.',
        'La grille change régulièrement : le prix exact est celui affiché par Brevo au moment de souscrire.',
      ],
    },
    limites: [
      'En gratuit, le logo Brevo apparaît en bas de tes e-mails et l\'envoi est plafonné à 300 par jour.',
      'Sans domaine authentifié (SPF, DKIM), une partie des e-mails peut finir en indésirables : prends 15 minutes pour le configurer.',
      'Brevo ne crée pas ta liste : sans réservations directes, tu n\'auras personne à qui écrire légalement.',
      'L\'outil fait beaucoup de choses (marketing, CRM, conversations, SMS) : l\'interface peut dérouter au début, commence par la newsletter seule.',
    ],
    liens: [
      { href: '/blog/email-marketing-newsletter-hote-lcd', t: 'Ta newsletter en 1 heure', d: 'Ce qui est permis, la structure qui marche, les chiffres à suivre.' },
      { href: '/blog/base-voyageurs-fideles-location-directe-durable', t: 'Une base de voyageurs fidèles', d: 'Collecter les contacts légalement et faire revenir tes voyageurs.' },
      { href: '/blog/prospection-conciergerie-trouver-premier-mandat', t: 'Trouver tes premiers mandats', d: 'Les canaux de prospection d\'une conciergerie.' },
      { href: '/services/contrats', t: 'Tes réservations directes signées', d: 'Contrat en ligne, paiement et caution dans l\'app.' },
    ],
    faq: [
      { q: 'Brevo est-il vraiment gratuit ?', a: 'Oui : l\'offre gratuite permet d\'envoyer 300 e-mails par jour à un nombre illimité de contacts, sans carte bancaire et sans limite de durée. Le logo Brevo apparaît en bas des e-mails. Les offres payantes ajoutent du volume et retirent ce logo.' },
      { q: 'Puis-je envoyer ma newsletter aux voyageurs Airbnb ou Booking ?', a: 'Non. Airbnb et Booking.com interdisent d\'utiliser les coordonnées de leurs voyageurs pour du marketing (l\'adresse est d\'ailleurs masquée), sous peine de suspension du compte. Ta liste se construit avec tes voyageurs en direct et un formulaire d\'inscription sur ton site ou dans ton livret d\'accueil.' },
      { q: 'Ai-je besoin du consentement de mes voyageurs directs ?', a: 'Pour un voyageur qui a déjà réservé chez toi en direct, tu peux lui proposer un nouveau séjour si tu lui as donné la possibilité de refuser au moment de la réservation, puis dans chaque e-mail (article L34-5 du Code des postes et des communications électroniques). Pour tous les autres, il faut une inscription volontaire. Ne partage jamais ta liste avec un partenaire.' },
      { q: 'Brevo, c\'est Sendinblue ?', a: 'Oui, Sendinblue est devenu Brevo en 2023. C\'est une entreprise française, basée à Paris, qui héberge les données de ses clients dans l\'Union européenne.' },
      { q: 'Brevo ou Mailchimp ?', a: 'Pour un hôte en France, Brevo : interface en français, données en Europe et offre gratuite calculée sur les envois plutôt que sur le nombre de contacts. Mailchimp reste très complet mais son offre gratuite est plafonnée en contacts.' },
    ],
    cta: {
      titre: 'Des voyageurs en direct, <em>une liste qui grandit</em>',
      texte: 'L\'app Jason Marinho gère tes réservations directes : contrat signé en ligne, paiement, caution par empreinte, carnet de voyageurs. Brevo s\'occupe de les faire revenir.',
      btn: { label: 'Créer mon compte gratuit', href: 'https://app.guidhote.fr/auth/register' },
    },
    sources: [
      ['Grille tarifaire Brevo', 'https://www.brevo.com/fr/pricing/'],
      ['Le CRM de Brevo', 'https://www.brevo.com/fr/crm-en-ligne/'],
      ['CNIL : la prospection commerciale par courrier électronique', 'https://www.cnil.fr/fr/la-prospection-commerciale-par-courrier-electronique'],
      ['Booking.com : adresses e-mail des voyageurs masquées', 'https://partner.booking.com/en-us/help/reservations/communicate-guests/why-does-guests-email-address-end-guestbookingcom'],
    ],
  },
  {
    slug: 'airdna',
    releve: 'octobre 2026',
    nom: 'AirDNA',
    mono: 'A',
    couleur: '#E11D48',
    title: 'AirDNA : les vrais chiffres de ton marché LCD',
    description: "AirDNA avec Jason Marinho : occupation, prix moyen et revenus des locations courte durée de ta ville avant d'acheter ou de fixer tes prix. Prix, limites.",
    eyebrow: 'Partenaire · Étude de marché',
    h1: 'AirDNA : regarde <em>les vrais chiffres</em> avant de te lancer',
    lead: "AirDNA suit les annonces Airbnb et Vrbo dans le monde entier et en tire l'occupation, le prix moyen par nuit et les revenus de chaque marché. C'est l'outil que je conseille avant d'acheter un bien, de signer un mandat de conciergerie ou de fixer tes prix : tu peux commencer gratuitement.",
    offre: {
      titre: 'Gratuit pour démarrer',
      sous: 'Explore les chiffres de ta ville sans carte bancaire',
      points: [
        'Occupation, prix moyen et revenus par ville et par quartier',
        'Estimation des revenus d\'une adresse précise (Rentalizer)',
        'Formules payantes seulement si tu veux aller plus loin',
      ],
      cta: { label: 'Créer mon compte AirDNA', href: AIRDNA },
      note: 'Lien affilié : AirDNA me verse une commission si tu prends une formule payante via ce lien, sans aucun surcoût pour toi.',
    },
    pourquoi: {
      titre: 'Pourquoi je recommande <em>AirDNA</em>',
      items: [
        { icon: 'globe-hemisphere-west', t: 'La référence du marché', d: 'AirDNA annonce suivre plus de 10 millions d\'annonces dans 120 000 marchés : la France y est bien couverte, petites villes comprises.' },
        { icon: 'magnifying-glass', t: 'Des chiffres avant la décision', d: 'Acheter un bien, reprendre une location ou signer un mandat : tu vérifies le potentiel réel du quartier au lieu de croire une annonce d\'agence.' },
        { icon: 'piggy-bank', t: 'Une offre gratuite utile', d: 'Pour un premier logement, l\'offre gratuite suffit souvent à situer ton prix et ta saison haute.' },
      ],
    },
    fonctions: {
      titre: 'Ce qu\'AirDNA fait pour <em>ton activité</em>',
      items: [
        { icon: 'chart-line-up', t: 'Données de marché', d: 'Occupation, prix moyen par nuit (ADR), revenu par logement (RevPAR), mois par mois.', href: AIRDNA, lien: 'Voir ma ville' },
        { icon: 'calculator', t: 'Rentalizer', d: 'Tape une adresse et un type de logement : revenu annuel, occupation et prix estimés, avec les annonces comparables autour.' },
        { icon: 'calendar-dots', t: 'Saisonnalité', d: 'Les mois forts et les creux de ton marché pour placer tes prix et tes séjours minimum.' },
        { icon: 'users-three', t: 'Concurrence', d: 'Les annonces comparables à la tienne : prix, occupation, équipements, notes.' },
        { icon: 'buildings', t: 'Comparer des villes', d: 'Pour un investisseur qui hésite entre plusieurs villes ou quartiers.' },
        { icon: 'file-text', t: 'Rapports à partager', d: 'Un rapport chiffré à montrer à ta banque ou à un propriétaire que tu veux convaincre.' },
      ],
    },
    etapes: [
      { t: 'Crée ton compte gratuit', d: 'puis cherche ta ville ou ton quartier : tu vois tout de suite l\'occupation et le prix moyen du marché.' },
      { t: 'Teste ton adresse dans le Rentalizer', d: 'avec le bon nombre de chambres et de voyageurs. Compare l\'estimation à tes propres chiffres ou au loyer d\'une location classique.' },
      { t: 'Recoupe avec mes outils gratuits', d: 'le <a href="/services/simulateurs/revenus-lcd">simulateur de revenus</a> et la <a href="/services/actualites">réglementation de ta ville</a> (90 jours, changement d\'usage) avant toute décision.' },
    ],
    tableau: {
      titre: 'AirDNA est-il fait <em>pour toi</em> ?',
      entete: ['Ta situation', 'Mon conseil'],
      lignes: [
        ['Tu veux acheter un bien pour le louer en courte durée', '<span class="yes">Oui</span> : c\'est là qu\'AirDNA rapporte le plus, une erreur d\'achat coûte des années'],
        ['Conciergerie qui démarche des propriétaires', '<span class="yes">Oui</span> : un rapport chiffré crédibilise ton estimation de revenus'],
        ['Hôte avec un logement qui veut situer son prix', '<span class="partial">L\'offre gratuite suffit</span> : regarde le prix moyen et la saisonnalité de ton quartier'],
        ['Tu loues surtout sur Booking.com', '<span class="partial">À nuancer</span> : AirDNA s\'appuie sur Airbnb et Vrbo, ton marché réel peut différer'],
        ['Tu veux une tarification automatique au quotidien', 'Un outil de prix dynamique (PriceLabs, Beyond) est plus adapté'],
      ],
      note: 'Les chiffres d\'AirDNA sont des estimations : ils donnent un ordre de grandeur fiable, pas une promesse de revenus.',
    },
    cout: {
      titre: 'Ce que ça <em>coûte</em>',
      paras: [
        'L\'offre gratuite permet d\'explorer les chiffres des marchés et de tester des adresses, avec des limites (historique et nombre d\'estimations). Pour un premier logement ou une vérification ponctuelle, c\'est souvent assez.',
        'Les formules payantes sont facturées en dollars, beaucoup moins chères à l\'année qu\'au mois : d\'après les relevés d\'octobre 2026, environ 34 $ par mois à l\'année (400 $) ou 125 $ au mois pour l\'étude de marché, environ 50 $ par mois à l\'année (600 $) ou 150 $ au mois pour la formule hôte. Les sources divergent : le prix exact est celui affiché par AirDNA au moment de souscrire.',
        'Mon conseil : pour un achat, un mois payant au bon moment suffit souvent. Pense à résilier ensuite si tu n\'en as plus besoin.',
      ],
    },
    limites: [
      'Les chiffres sont estimés à partir des annonces publiques : comptez une marge d\'erreur, surtout dans les petits marchés avec peu d\'annonces.',
      'Booking.com n\'est pas dans les données : un marché très Booking peut être mal représenté.',
      'AirDNA ne connaît pas la réglementation de ta ville : un bon chiffre ne vaut rien si la location y est plafonnée ou soumise à compensation.',
      'Interface et prix en anglais et en dollars pour une bonne partie du site.',
    ],
    liens: [
      { href: '/blog/airdna-mode-emploi-hote-lcd-debutant', t: 'AirDNA, mode d\'emploi', d: 'Fixer ton prix de départ avec les données du marché.' },
      { href: '/comparatif-airdna-mashvisor', t: 'AirDNA ou Mashvisor ?', d: 'Le comparatif complet des deux outils d\'étude de marché.' },
      { href: '/blog/acheter-appartement-lcd-7-criteres-rentabilite-avant-signer', t: 'Acheter pour la courte durée', d: 'Les 7 critères à vérifier avant de signer.' },
      { href: '/services/simulateurs/revenus-lcd', t: 'Simulateur de revenus', d: 'Une première estimation gratuite, ville par ville.' },
    ],
    faq: [
      { q: 'AirDNA est-il gratuit ?', a: 'Oui pour démarrer : l\'offre gratuite permet d\'explorer les chiffres des marchés et de tester des adresses, avec des limites. Les formules payantes ajoutent l\'historique complet, plus d\'estimations et les analyses détaillées.' },
      { q: 'Les chiffres d\'AirDNA sont-ils fiables ?', a: 'Ce sont des estimations calculées à partir des annonces publiques Airbnb et Vrbo. Elles donnent un bon ordre de grandeur, surtout dans les marchés où il y a beaucoup d\'annonces, mais pas un chiffre garanti. Recoupe toujours avec les annonces voisines et ta propre expérience.' },
      { q: 'AirDNA marche-t-il en France ?', a: 'Oui. La France est bien couverte, des grandes villes aux zones touristiques. Certaines fonctions (biens à vendre, par exemple) ne concernent que les États-Unis.' },
      { q: 'Y a-t-il un code promo AirDNA ?', a: 'Non, je n\'ai pas de code promo. Mon lien ne te coûte rien de plus et me permet d\'être rémunéré si tu prends une formule payante.' },
      { q: 'AirDNA ou PriceLabs ?', a: 'Ils ne font pas la même chose. AirDNA sert à étudier un marché (avant d\'acheter, de signer un mandat ou de fixer un prix de départ). PriceLabs ajuste tes prix tous les jours, logement par logement. Beaucoup d\'hôtes utilisent les deux.' },
    ],
    cta: {
      titre: 'Des chiffres du marché <em>à ta gestion au quotidien</em>',
      texte: 'Une fois ton logement lancé, l\'app Jason Marinho suit tes revenus réels, ton occupation et ta fiscalité, logement par logement, et l\'espace investisseur compare tes projets.',
      btn: { label: 'Créer mon compte gratuit', href: 'https://app.guidhote.fr/auth/register' },
    },
    sources: [
      ['Grille tarifaire AirDNA', 'https://www.airdna.co/pricing'],
      ['AirDNA Rentalizer', 'https://www.airdna.co/vacation-rental-income-estimator'],
      ['Méthodologie des données AirDNA', 'https://www.airdna.co/airdna-data-methodology'],
    ],
  },
  {
    slug: 'shine',
    releve: 'octobre 2026',
    nom: 'Shine',
    mono: 'S',
    couleur: '#1F2937',
    title: 'Shine : compte pro et factures gratuites pour ta LCD',
    description: "Shine : un compte pro pour séparer tes revenus de location, et Shine Facture, l'outil gratuit de devis et factures. Offres, prix et limites.",
    eyebrow: 'Partenaire · Banque & facturation',
    h1: 'Shine : un compte pro et <em>des factures gratuites</em>',
    lead: "Shine est une néobanque pro française, filiale de la Société Générale, utilisée par plus de 120 000 entreprises. Je la conseille pour séparer tes revenus de location de ton compte perso, et Shine Facture pour les conciergeries, équipes de ménage et photographes qui font des devis et des factures.",
    offre: {
      titre: 'Compte pro dès 0 €',
      sous: 'Ouverture en ligne en quelques minutes, sans engagement',
      points: [
        'Carte Mastercard Business et IBAN français',
        'Shine Facture : devis et factures gratuits',
        'Service client 7 jours sur 7',
      ],
      cta: { label: 'Ouvrir mon compte Shine', href: SHINE_PRO },
      cta2: { label: 'Essayer Shine Facture', href: SHINE_FACTURE },
      note: 'Lien affilié : Shine me verse une commission si tu ouvres un compte ou utilises Shine Facture via ces liens, sans aucun surcoût pour toi.',
    },
    // Black Friday Shine (e-mail de Thibaut, Affilae, 25/11/2026) : nouveaux
    // comptes, jusqu'au lundi 30/11 23:59:59, puis la page revient seule.
    bf: {
      du: '2026-11-25T00:00:00+01:00', au: '2026-12-01T00:00:00+01:00',
      tag: 'Black Friday · jusqu’au 30 novembre',
      titre: 'Jusqu’à 6 mois offerts',
      sous: 'Sur ton compte pro Shine, pour les nouveaux comptes : 3 mois offerts sur Start, 4 mois sur Plus, 6 mois sur Business.',
      h1: 'Shine : ton compte pro, <em>jusqu’à 6 mois offerts</em>',
      lead: "Shine est une néobanque pro française, filiale de la Société Générale, utilisée par plus de 120 000 entreprises. Jusqu'au 30 novembre, Shine offre jusqu'à 6 mois d'abonnement aux nouveaux comptes : le bon moment pour séparer tes revenus de location de ton compte perso.",
      points: [
        'Start : 3 mois offerts',
        'Plus : 4 mois offerts · Business : 6 mois offerts',
        "Nouveaux comptes, jusqu'au 30 novembre inclus",
      ],
      cta: { label: 'Profiter de l’offre', href: SHINE_BF || SHINE_PRO },
      texte: "<strong>Black Friday Shine :</strong> offre réservée aux nouveaux comptes ouverts jusqu'au lundi 30 novembre 2026 à minuit. Déjà client ? Passer à une offre supérieure te donne -30 % pendant 3 mois sur Start, -40 % sur Plus et -50 % sur Business.",
    },
    pourquoi: {
      titre: 'Pourquoi je recommande <em>Shine</em>',
      items: [
        { icon: 'split-horizontal', t: 'Tes revenus enfin séparés', d: 'Virements Airbnb, Booking.com et paiements directs arrivent sur un seul compte : ta déclaration et ton suivi par logement deviennent simples.' },
        { icon: 'bank', t: 'Une banque solide', d: 'Filiale de la Société Générale, IBAN français, fonds protégés selon les règles des établissements de paiement.' },
        { icon: 'receipt', t: 'La facturation incluse', d: 'Devis, factures et relances depuis Shine Facture, gratuitement : utile dès que tu factures des clients (conciergerie, ménage, photo).' },
      ],
    },
    fonctions: {
      titre: 'Ce que Shine fait pour <em>ton activité</em>',
      items: [
        { icon: 'credit-card', t: 'Compte et carte pro', d: 'IBAN français, carte Mastercard Business, paiements et retraits.', href: SHINE_PRO, lien: 'Voir les offres' },
        { icon: 'file-text', t: 'Shine Facture', d: 'Devis et factures, envoi par e-mail, relances automatiques, suivi des paiements.', href: SHINE_FACTURE, lien: 'Essayer gratuitement' },
        { icon: 'arrows-left-right', t: 'Virements', d: 'Virements SEPA, groupés selon l\'offre, pour payer ton équipe de ménage ou tes prestataires.' },
        { icon: 'money', t: 'Chèques et espèces', d: 'Encaissement de chèques et dépôt d\'espèces, utiles pour une caution ou une taxe de séjour réglée sur place.' },
        { icon: 'calculator', t: 'Compta simplifiée', d: 'Justificatifs photographiés, catégories, accès pour ton comptable.' },
        { icon: 'storefront', t: 'Création d\'entreprise', d: 'Accompagnement à la création (micro, SASU, SARL) et dépôt du capital en ligne.' },
      ],
    },
    etapes: [
      { t: 'Ouvre ton compte en ligne', d: 'avec ta pièce d\'identité et ton numéro SIREN (micro-entreprise, LMNP immatriculé ou société).' },
      { t: 'Change ton IBAN sur tes plateformes', d: 'Airbnb, Booking.com, Stripe pour tes contrats directs : tous tes encaissements arrivent au même endroit.' },
      { t: 'Facture depuis Shine Facture si tu as des clients', d: 'propriétaires de ta conciergerie, hôtes de ton équipe de ménage ou de photo : devis, facture, relance.' },
    ],
    tableau: {
      titre: 'Shine est-il fait <em>pour toi</em> ?',
      entete: ['Ta situation', 'Mon conseil'],
      lignes: [
        ['Hôte en LMNP qui mélange revenus de location et dépenses perso', '<span class="yes">Oui</span> : un compte dédié simplifie ta déclaration, même s\'il n\'est pas obligatoire en nom propre'],
        ['Micro-entrepreneur (conciergerie, ménage, photo)', '<span class="yes">Oui</span> : un compte dédié à ton activité devient obligatoire au-delà de 10 000 € de chiffre d\'affaires deux années civiles de suite'],
        ['Tu crées une société (SASU, SARL, SCI)', '<span class="yes">Oui</span> : dépôt du capital et compte de la société au même endroit'],
        ['Tu as besoin d\'un crédit immobilier ou d\'un découvert', '<span class="partial">Pas ici</span> : une néobanque ne fait pas de prêt, garde ta banque pour ton financement'],
        ['Tu factures avec TVA ou tu dois émettre des factures électroniques en 2027', 'Vérifie que l\'outil choisi est plateforme agréée, ou compare avec <a href="/partenaires/indy">Indy</a>'],
      ],
      note: 'Les règles du compte dédié pour les micro-entrepreneurs : article L613-10 du Code de la sécurité sociale.',
    },
    cout: {
      titre: 'Ce que ça <em>coûte</em>',
      paras: [
        'Shine propose une offre Free à 0 €, puis des offres payantes (Start, Plus, Business) facturées au mois ou à l\'année, avec plus de virements, de cartes et de services. D\'après les relevés d\'octobre 2026, elles vont d\'environ 9 € à 80 € HT par mois selon l\'offre et la durée d\'engagement, et un essai gratuit est proposé.',
        'Shine Facture est gratuit pour les devis et les factures ; des formules payantes ajoutent des options à partir d\'environ 9 € par mois.',
        'Les grilles ont changé plusieurs fois en 2026 : le prix exact est celui affiché par Shine au moment de souscrire.',
      ],
    },
    limites: [
      'Pas de prêt immobilier ni de découvert : garde une banque traditionnelle si tu finances un achat.',
      'Les offres d\'entrée limitent le nombre de virements et de dépôts gratuits : regarde ton volume réel avant de choisir.',
      'Néobanque = pas d\'agence : tout se fait dans l\'application (le service client répond 7 jours sur 7).',
      'Shine n\'est pas la seule option : Qonto, Blank ou Indy (compte pro) répondent au même besoin, compare selon tes usages.',
    ],
    liens: [
      { href: '/blog/compte-bancaire-pro-hote-lcd-6-raisons-choisir-2026', t: 'Pourquoi un compte pro ?', d: 'Les 6 raisons de séparer tes revenus de location.' },
      { href: '/partenaires/qonto', t: 'Qonto, l\'autre compte pro', d: 'Pour une société ou plusieurs utilisateurs.' },
      { href: '/blog/creer-societe-conciergerie-en-ligne-legalplace-2026', t: 'Créer ta conciergerie', d: 'Micro-entreprise ou société : le bon statut.' },
      { href: '/services/contrats', t: 'Tes réservations directes payées', d: 'Contrat en ligne, loyer et caution versés sur ton compte.' },
    ],
    faq: [
      { q: 'Un compte pro est-il obligatoire pour louer en LMNP ?', a: 'Non, pas en nom propre : la loi n\'oblige pas un loueur en meublé non professionnel à ouvrir un compte pro. C\'est fortement conseillé pour séparer tes revenus et tes dépenses de location. En revanche, un micro-entrepreneur doit avoir un compte dédié à son activité au-delà de 10 000 € de chiffre d\'affaires deux années de suite.' },
      { q: 'Shine est-elle une vraie banque ?', a: 'Shine est un établissement de paiement, filiale de la Société Générale. Ton compte a un IBAN français et ton argent est cantonné, c\'est-à-dire tenu à part des fonds propres de Shine, comme l\'exige la règle des établissements de paiement. Shine ne fait pas de crédit.' },
      { q: 'Shine Facture est-il vraiment gratuit ?', a: 'Oui pour l\'essentiel : devis et factures, envoi par e-mail, relances et suivi des paiements. Des formules payantes ajoutent des options. Vérifie les limites de l\'offre gratuite au moment de t\'inscrire.' },
      { q: 'Puis-je recevoir mes virements Airbnb et Booking sur Shine ?', a: 'Oui : il suffit de renseigner l\'IBAN Shine comme moyen de versement dans Airbnb, Booking.com et Stripe. Les virements arrivent comme sur n\'importe quel compte.' },
      { q: 'Shine ou Qonto ?', a: 'Les deux répondent au même besoin. Shine a une offre gratuite et un outil de facturation gratuit, Qonto vise davantage les sociétés avec plusieurs utilisateurs. Compare selon ton volume de virements et tes besoins de cartes.' },
    ],
    cta: {
      titre: 'Un compte pro, <em>des chiffres clairs</em>',
      texte: 'L\'app Jason Marinho suit tes revenus logement par logement, prépare tes contrats directs avec paiement en ligne et t\'aide à déclarer tes revenus.',
      btn: { label: 'Créer mon compte gratuit', href: 'https://app.guidhote.fr/auth/register' },
    },
    sources: [
      ['Tarifs Shine', 'https://www.shine.fr/tarifs/'],
      ['Shine Facture', 'https://www.shine.fr/lp/outil-facturation-gratuit/'],
      ['Service-Public.fr : compte bancaire du micro-entrepreneur (article L613-10 du Code de la sécurité sociale)', 'https://entreprendre.service-public.gouv.fr/vosdroits/F35991'],
    ],
  },
  {
    slug: 'qonto',
    releve: 'octobre 2026',
    nom: 'Qonto',
    mono: 'Q',
    couleur: '#111827',
    title: 'Qonto : compte pro et facturation pour ta LCD',
    description: "Qonto avec Jason Marinho : compte pro en ligne, cartes, facture électronique et lien avec ton comptable pour ta location courte durée. Prix, limites.",
    eyebrow: 'Partenaire · Banque & facturation',
    h1: 'Qonto : ton compte pro <em>et ta gestion financière</em> au même endroit',
    lead: "Qonto est un compte pro en ligne lancé en France en 2017 et utilisé, d'après les relevés de 2026, par environ 600 000 entreprises en Europe. Je le conseille aux conciergeries, aux hôtes en société et à ceux qui veulent tout réunir dans une seule application : compte, cartes, factures, justificatifs et accès pour le comptable.",
    offre: {
      titre: 'Compte pro dès 9 € HT/mois',
      sous: "Formule Basic à l'année, ouverture en ligne (relevé d'octobre 2026)",
      points: [
        'IBAN français et carte Mastercard physique et virtuelle',
        'Facturation intégrée, plateforme agréée pour la facture électronique',
        'Service client 7 jours sur 7, selon Qonto',
      ],
      cta: { label: 'Ouvrir mon compte Qonto', href: QONTO },
      note: "Lien affilié : Qonto me verse une commission si tu ouvres un compte via ce lien, sans aucun surcoût pour toi.",
    },
    pourquoi: {
      titre: 'Pourquoi je recommande <em>Qonto</em>',
      items: [
        { icon: 'split-horizontal', t: 'Tes revenus enfin séparés', d: 'Virements Airbnb, Booking.com, Stripe et paiements directs arrivent sur un compte dédié : ton suivi par logement et ta déclaration deviennent simples.' },
        { icon: 'receipt', t: 'Prêt pour la facture électronique', d: "Qonto figure parmi les plateformes agréées par l'administration : utile si tu factures (conciergerie, ménage, photo) ou si tu dois recevoir des factures électroniques." },
        { icon: 'users-three', t: 'Pensé pour les équipes', d: "Cartes par personne, plafonds, notes de frais et accès pour ton comptable : pratique dès que tu gères plusieurs logements ou une équipe." },
      ],
    },
    fonctions: {
      titre: 'Ce que Qonto fait pour <em>ton activité</em>',
      items: [
        { icon: 'credit-card', t: 'Compte et cartes pro', d: 'IBAN français, carte Mastercard physique, cartes virtuelles pour tes abonnements en ligne.', href: QONTO, lien: 'Voir les offres' },
        { icon: 'file-text', t: 'Facturation', d: 'Devis et factures depuis le compte, suivi des paiements, factures électroniques reçues et émises.' },
        { icon: 'arrows-left-right', t: 'Virements', d: 'Virements SEPA, dont instantanés, pour payer ton équipe de ménage ou tes prestataires.' },
        { icon: 'calculator', t: 'Compta simplifiée', d: 'Justificatifs photographiés et rattachés à chaque dépense, catégories, accès pour ton comptable.' },
        { icon: 'users', t: 'Dépenses d\'équipe', d: 'Cartes par personne avec plafonds, selon la formule : utile pour une conciergerie ou une équipe de ménage.' },
        { icon: 'storefront', t: 'Création d\'entreprise', d: 'Dépôt du capital en ligne pour créer ta société (SASU, SARL, SCI).' },
      ],
    },
    etapes: [
      { t: 'Ouvre ton compte en ligne', d: "avec ta pièce d'identité et les documents de ton entreprise (micro-entreprise, LMNP immatriculé ou société) ; Qonto annonce une ouverture en une dizaine de minutes." },
      { t: 'Change ton IBAN sur tes plateformes', d: 'Airbnb, Booking.com, Stripe pour tes contrats directs : tous tes encaissements arrivent au même endroit.' },
      { t: 'Invite ton comptable et ton équipe', d: 'accès comptable, cartes pour ton équipe de ménage, justificatifs au fil de l\'eau : ta clôture de fin d\'année devient plus rapide.' },
    ],
    tableau: {
      titre: 'Qonto est-il fait <em>pour toi</em> ?',
      entete: ['Ta situation', 'Mon conseil'],
      lignes: [
        ['Conciergerie ou hôte en société (SASU, SARL, SCI)', '<span class="yes">Oui</span> : compte, cartes d\'équipe, factures et accès comptable au même endroit'],
        ['Micro-entrepreneur (conciergerie, ménage, photo)', '<span class="yes">Oui</span> : un compte dédié devient obligatoire au-delà de 10 000 € de chiffre d\'affaires deux années civiles de suite'],
        ['Hôte en LMNP avec un ou deux logements', '<span class="partial">Possible</span> : un compte dédié simplifie tout, mais une offre à 0 € comme <a href="/partenaires/shine">Shine</a> peut suffire'],
        ['Tu dois émettre ou recevoir des factures électroniques', '<span class="yes">Oui</span> : Qonto est plateforme agréée, vérifie la formule qui inclut ce dont tu as besoin'],
        ['Tu as besoin d\'un crédit immobilier', '<span class="partial">Pas ici</span> : Qonto ne finance pas un achat immobilier, garde ta banque pour ton prêt'],
      ],
      note: 'Les règles du compte dédié pour les micro-entrepreneurs : article L613-10 du Code de la sécurité sociale.',
    },
    cout: {
      titre: 'Ce que ça <em>coûte</em>',
      paras: [
        "D'après les relevés d'octobre 2026, les formules pour indépendants vont de Basic (environ 9 € HT par mois à l'année, 11 € HT sans engagement, 30 virements SEPA par mois, un seul utilisateur) à Smart (environ 19 € HT) et Premium (environ 39 € HT). Les formules pour équipes commencent autour de 49 € HT par mois.",
        "Il n'y a pas d'offre gratuite à vie : si tu veux un compte à 0 €, regarde Shine. Une période d'essai gratuite a été proposée aux nouveaux clients : vérifie les conditions au moment de t'inscrire.",
        'Le prix exact, les quotas de virements et de retraits sont ceux affichés par Qonto au moment de souscrire.',
      ],
    },
    limites: [
      'Pas d\'offre gratuite : la première formule est payante, compare avec ton volume réel de virements.',
      "Qonto est un établissement de paiement agréé, pas encore une banque : pas de prêt immobilier ni d'épargne (une demande de licence bancaire a été déposée en 2025).",
      'La formule Basic limite le nombre de virements, de cartes virtuelles et de retraits : regarde ton usage avant de choisir.',
      'Pas d\'agence : tout se fait dans l\'application et avec le service client en ligne.',
    ],
    liens: [
      { href: '/blog/compte-bancaire-pro-hote-lcd-6-raisons-choisir-2026', t: 'Pourquoi un compte pro ?', d: 'Les 6 raisons de séparer tes revenus de location.' },
      { href: '/partenaires/shine', t: 'Shine', d: 'Le compte pro dès 0 € et Shine Facture.' },
      { href: '/blog/creer-societe-conciergerie-en-ligne-legalplace-2026', t: 'Créer ta conciergerie', d: 'Micro-entreprise ou société : le bon statut.' },
      { href: '/services/contrats', t: 'Tes réservations directes payées', d: 'Contrat en ligne, loyer et caution versés sur ton compte.' },
    ],
    faq: [
      { q: 'Qonto est-elle une vraie banque ?', a: "Qonto est un établissement de paiement agréé par l'ACPR. Ton compte a un IBAN français et ton argent est cantonné, c'est-à-dire tenu à part des fonds propres de Qonto, comme l'exige la règle des établissements de paiement. Qonto a déposé une demande de licence bancaire en 2025 ; en attendant, elle ne fait pas de prêt immobilier." },
      { q: 'Combien coûte Qonto pour une location courte durée ?', a: "D'après les relevés d'octobre 2026, la formule Basic coûte environ 9 € HT par mois avec un engagement annuel, ou 11 € HT par mois sans engagement, avec 30 virements SEPA par mois. Les formules Smart et Premium coûtent environ 19 € et 39 € HT par mois. Vérifie la grille officielle avant de souscrire." },
      { q: 'Qonto gère-t-elle la facture électronique ?', a: "Oui : Qonto figure parmi les plateformes agréées par l'administration pour la facture électronique. La réception devient obligatoire pour toutes les entreprises au 1er septembre 2026, l'émission au 1er septembre 2027 pour les petites entreprises concernées." },
      { q: 'Puis-je recevoir mes virements Airbnb et Booking sur Qonto ?', a: "Oui : il suffit de renseigner l'IBAN Qonto comme moyen de versement dans Airbnb, Booking.com et Stripe. Les virements arrivent comme sur n'importe quel compte." },
      { q: 'Qonto ou Shine ?', a: "Les deux répondent au même besoin. Shine a une offre gratuite et un outil de facturation gratuit, Qonto n'a pas d'offre gratuite mais va plus loin pour les sociétés et les équipes (cartes par personne, notes de frais, accès comptable). Pour un ou deux logements en LMNP, Shine peut suffire ; pour une conciergerie ou une société, Qonto est souvent plus confortable." },
    ],
    cta: {
      titre: 'Un compte pro, <em>des chiffres clairs</em>',
      texte: "L'app Guidhôte suit tes revenus logement par logement, prépare tes contrats directs avec paiement en ligne et t'aide à déclarer tes revenus.",
      btn: { label: 'Créer mon compte gratuit', href: 'https://app.guidhote.fr/auth/register' },
    },
    sources: [
      ['Programme d\'affiliation et présentation de Qonto', 'https://qonto.com/fr/affiliate'],
      ['Tarifs Qonto (grille officielle)', 'https://qonto.com/fr/pricing'],
      ['MoneyVox : Qonto agréée plateforme de facturation électronique', 'https://www.moneyvox.fr/banque-pro/actualites/107100/compte-pro-qonto-officiellement-agreee-comme-plateforme-de-facturation-electronique'],
      ['Journal du Net : Qonto dépose une demande de licence bancaire', 'https://www.journaldunet.com/fintech/1542843-qonto-depose-une-demande-de-licence-bancaire/'],
      ['Service-Public.fr : compte bancaire du micro-entrepreneur (article L613-10 du Code de la sécurité sociale)', 'https://entreprendre.service-public.gouv.fr/vosdroits/F35991'],
    ],
  },
  {
    // JD2M (Jedeclaremonmeuble.com, Affilae, numéro d'affilié 244, 17/10/2026).
    // Les prix « après réduction d'impôt » du kit reposaient sur la réduction
    // pour frais de comptabilité (2/3, 915 € max), supprimée par la loi de
    // finances pour 2025 : jamais repris ici.
    slug: 'jd2m',
    releve: 'octobre 2026',
    nom: 'JD2M',
    mono: 'J',
    couleur: '#1F4E8C',
    title: 'JD2M (Je déclare mon meublé) : compta LMNP au réel',
    description: "JD2M (Jedeclaremonmeuble.com) avec Jason Marinho : ta liasse LMNP au réel avec un spécialiste ou un expert-comptable. Prix, offres et limites.",
    eyebrow: 'Partenaire · Comptabilité LMNP',
    h1: 'JD2M : ta déclaration LMNP au réel, <em>avec un spécialiste à côté de toi</em>',
    lead: "JD2M (Jedeclaremonmeuble.com) accompagne les loueurs en meublé depuis 2012 et ne fait que ça : la comptabilité LMNP au régime réel. Je le conseille aux hôtes qui veulent passer au réel sans tout faire seuls, ou qui préfèrent confier leur dossier à un expert-comptable du début à la fin.",
    offre: {
      titre: 'Offre Essentielle dès 299 € TTC/an',
      sous: "Une liasse fiscale par an, relevé d'octobre 2026",
      points: [
        'Logiciel guidé et conseillers spécialisés LMNP',
        'Offre Intégrale : un expert-comptable fait tout pour toi',
        'Frais de comptabilité déductibles de tes recettes au réel',
      ],
      cta: { label: 'Voir les offres JD2M', href: JD2M },
      note: "Lien affilié : JD2M me verse une commission si tu souscris via ce lien, sans aucun surcoût pour toi.",
    },
    // Black Week JD2M (e-mail Affilae du 25/11/2026) : du 23 au 30/11/2026 inclus,
    // affichée seule entre ces dates, puis la page revient à l'offre habituelle.
    bf: {
      du: '2026-11-23T00:00:00+01:00', au: '2026-12-01T00:00:00+01:00',
      tag: 'Black Week · jusqu’au 30 novembre',
      titre: '1 année achetée, la 2e offerte',
      sous: "Tu souscris ton accompagnement pour l'année fiscale 2026 au tarif habituel, l'année fiscale 2027 t'est offerte. Offres Essentielle et Intégrale, pour les nouveaux clients.",
      h1: 'JD2M : ta compta LMNP 2026, <em>et 2027 offerte</em>',
      lead: "Jusqu'au 30 novembre, JD2M (Jedeclaremonmeuble.com) offre l'année fiscale 2027 à ceux qui souscrivent leur accompagnement LMNP pour 2026. Tu as commencé à louer en meublé cette année ? Ta première déclaration LMNP arrive au printemps 2027 : t'organiser maintenant t'évite le rush de mai.",
      points: [
        "Année fiscale 2027 offerte, sans date limite d'utilisation",
        'Offres Essentielle et Intégrale (hors Prestige), nouveaux clients',
        "Souscription et paiement jusqu'au 30 novembre inclus",
      ],
      texte: "<strong>Black Week JD2M :</strong> offre réservée aux nouveaux clients, sur l'Offre Essentielle et l'Offre Intégrale (hors Offre Prestige), pour une 1re année souscrite et payée jusqu'au 30 novembre 2026 inclus. Tu hésites entre micro-BIC et réel ? Les conseillers JD2M font une simulation pour comparer les deux régimes.",
    },
    pourquoi: {
      titre: 'Pourquoi je recommande <em>JD2M</em>',
      items: [
        { icon: 'certificate', t: 'Spécialiste du LMNP', d: "Pas un cabinet généraliste : amortissements, liasse 2031, résidence de tourisme, revente du bien, JD2M ne traite que la location meublée." },
        { icon: 'users', t: 'Tu n\'es pas seul', d: "L'offre Essentielle te guide avec des conseillers ; l'offre Intégrale confie ton dossier à un expert-comptable, qui établit et télédéclare ta liasse." },
        { icon: 'calculator', t: 'Le réel rentable', d: "Au régime réel, amortir le bien et le mobilier efface souvent l'impôt sur tes loyers pendant des années : c'est là que l'accompagnement se rembourse." },
      ],
    },
    fonctions: {
      titre: 'Ce que JD2M fait pour <em>ta location</em>',
      items: [
        { icon: 'chart-line-up', t: 'Amortissements', d: 'Bien découpé par composants, mobilier et travaux amortis sur les bonnes durées.' },
        { icon: 'file-text', t: 'Liasse 2031 et annexes', d: 'Préparées puis télédéclarées aux impôts, au régime réel.' },
        { icon: 'identification-card', t: 'Début d\'activité', d: "Aide pour déclarer ton activité de loueur en meublé et choisir le réel." },
        { icon: 'receipt', t: 'Facture électronique', d: 'JD2M informe ses clients sur la réception obligatoire depuis le 1er septembre 2026.' },
        { icon: 'book-open', t: 'Plus de 200 articles', d: 'Guides gratuits sur la fiscalité du meublé, utiles même sans abonnement.' },
        { icon: 'chat-circle', t: 'Support réactif', d: 'Questions posées à des spécialistes du LMNP, pas à un service client généraliste.' },
      ],
    },
    etapes: [
      { t: 'Choisis ton offre', d: "Essentielle si tu veux faire avec un logiciel guidé et de l'aide, Intégrale si tu veux tout déléguer à un expert-comptable." },
      { t: 'Transmets tes chiffres', d: "recettes brutes (avant commission Airbnb ou Booking), dépenses, prix d'achat du bien et du mobilier, emprunt." },
      { t: 'Ta liasse est télédéclarée', d: "dans les délais de la déclaration de revenus, puis reporte le résultat sur ta déclaration 2042 C PRO." },
    ],
    tableau: {
      titre: 'JD2M, Indy ou micro-BIC : <em>selon ta situation</em>',
      entete: ['Ta situation', 'Mon conseil'],
      lignes: [
        ['Tu restes au micro-BIC', '<span class="partial">Pas besoin</span> : pas de liasse à faire, l\'abattement s\'applique tout seul'],
        ['Premier passage au réel, tu veux être accompagné', '<span class="yes">JD2M Essentielle</span> : logiciel guidé et conseillers spécialisés'],
        ['Tu ne veux rien faire toi-même', '<span class="yes">JD2M Intégrale</span> : un expert-comptable établit et télédéclare ta liasse'],
        ['Tu es à l\'aise et veux le moins cher', '<span class="partial">Indy</span> : outil autonome, voir <a href="/partenaires/indy">l\'offre Indy</a>'],
        ['Société à l\'IS, LMP ou dossier complexe', '<span class="partial">Demande un devis</span> : vérifie que l\'offre couvre ta situation avant de souscrire'],
      ],
      note: 'Le choix entre micro-BIC et réel : voir le simulateur micro-BIC et mon article sur la décision en 2026.',
    },
    cout: {
      titre: 'Ce que ça <em>coûte</em>',
      paras: [
        "D'après les relevés d'octobre 2026, l'offre Essentielle commence à 299 € TTC par an et par liasse fiscale, et l'offre Intégrale (expert-comptable) à 629 € TTC par an, avec un supplément selon le nombre de logements. Vérifie la grille officielle au moment de souscrire.",
        "JD2M affiche aussi des prix « après déduction fiscale », plus bas : ils supposent une tranche d'impôt à 30 % et les prélèvements sociaux. Au réel, les frais de comptabilité sont une charge déductible de tes recettes, ce n'est pas une réduction du prix payé.",
        "Attention aux anciens calculs : la réduction d'impôt de deux tiers des frais de comptabilité (915 € au plus), liée aux centres de gestion agréés, a été supprimée par la loi de finances pour 2025. Elle ne s'applique plus aux revenus 2025, déclarés en 2026.",
      ],
    },
    limites: [
      "Plus cher qu'un outil autonome comme Indy : tu paies l'accompagnement.",
      "Inutile au micro-BIC : le service sert au régime réel.",
      "Ce n'est pas un logiciel de gestion locative : pas de calendrier, pas de lien avec Airbnb ou Booking. Tes recettes à déclarer sont les montants bruts, avant commission.",
      "Au-delà de 23 000 € de recettes en courte durée, des cotisations sociales sont dues même en LMNP : pose la question à ton conseiller avant de choisir.",
    ],
    liens: [
      { href: '/blog/regime-reel-vs-micro-bic-decision-2026', t: 'Micro-BIC ou réel ?', d: 'Comment décider en 2026, chiffres à l\'appui.' },
      { href: '/services/simulateurs/fiscalite-micro-bic', t: 'Simulateur micro-BIC', d: 'Ton impôt estimé selon ton type de meublé.' },
      { href: '/partenaires/indy', t: 'Indy', d: 'La compta LMNP en autonomie, premier mois offert.' },
      { href: '/blog/declarer-lmnp-sans-expert-comptable-decla-fr', t: 'Déclarer sans expert-comptable', d: 'Ce que tu peux faire seul, et ses limites.' },
    ],
    faq: [
      { q: 'Combien coûte JD2M pour un LMNP ?', a: "D'après les relevés d'octobre 2026, l'offre Essentielle commence à 299 € TTC par an et l'offre Intégrale, où un expert-comptable fait tout, à 629 € TTC par an, avec un supplément selon le nombre de logements. Ces frais sont déductibles de tes recettes au régime réel. Vérifie la grille officielle avant de souscrire." },
      { q: 'La réduction d\'impôt pour frais de comptabilité existe-t-elle encore ?', a: "Non. La réduction de deux tiers des frais de comptabilité, plafonnée à 915 €, réservée aux adhérents d'un centre de gestion agréé, a été supprimée par la loi de finances pour 2025 (loi du 14 février 2025). Les frais de comptabilité restent une charge déductible au régime réel." },
      { q: 'JD2M ou Indy ?', a: "Indy est un outil autonome, moins cher : tu fais ta comptabilité toi-même, guidé pas à pas. JD2M est un service spécialisé LMNP avec des conseillers, et une offre où un expert-comptable fait tout. Si tu passes au réel pour la première fois ou si ton dossier est chargé, l'accompagnement de JD2M rassure ; si tu es à l'aise, Indy suffit." },
      { q: 'Ai-je besoin de JD2M au micro-BIC ?', a: "Non. Au micro-BIC, tu reportes tes recettes sur ta déclaration et l'abattement s'applique tout seul. JD2M sert au régime réel, où il faut une comptabilité, des amortissements et une liasse fiscale 2031." },
      { q: 'Quelles recettes déclarer pour mes réservations Airbnb ?', a: "Les montants bruts payés par les voyageurs, pas les virements nets que tu reçois. La commission de la plateforme est une charge. Mes finances, dans l'app Guidhôte, sépare le brut et la commission de chaque séjour, logement par logement." },
    ],
    cta: {
      titre: 'Ta liasse confiée, <em>tes séjours suivis</em>',
      texte: "JD2M s'occupe de ta déclaration. L'app Guidhôte suit tes séjours, tes contrats et tes revenus bruts par logement, pour lui transmettre des chiffres justes.",
      btn: { label: 'Créer mon compte gratuit', href: 'https://app.guidhote.fr/auth/register' },
    },
    sources: [
      ['Offres de comptabilité LMNP de JD2M', 'https://www.jedeclaremonmeuble.com/offres-comptabilite-lmnp/'],
      ['JD2M : suppression de l\'avantage fiscal des OGA', 'https://www.jedeclaremonmeuble.com/suppression-avantage-fiscal-oga/'],
      ['Meilleurtaux : fin de la réduction pour frais de comptabilité', 'https://placement.meilleurtaux.com/placement-financier/actualites/2026-mai/impots-2025-fin-de-la-reduction-comptabilite-oga.html'],
      ['Régimes d\'imposition', 'https://www.impots.gouv.fr/particulier/les-regimes-dimposition'],
    ],
  },
  {
    // Keobiz (cabinet d'expertise comptable, Affilae, numéro d'affilié 936, 27/10/2026).
    // Place : l'expert-comptable complet, pour les hôtes au réel qui ont aussi
    // une société (conciergerie, SCI à l'IS, SASU) ; JD2M reste le spécialiste
    // LMNP, Indy l'outil autonome.
    slug: 'keobiz',
    releve: 'octobre 2026',
    nom: 'Keobiz',
    mono: 'K',
    couleur: '#0B3B5C',
    title: 'Keobiz : expert-comptable LMNP, conciergerie et SCI',
    description: "Keobiz avec Jason Marinho : un cabinet comptable pour ta location meublée au réel, ta conciergerie ou ta société. Pour qui, ce que ça change, limites.",
    eyebrow: 'Partenaire · Expert-comptable',
    h1: 'Keobiz : un expert-comptable <em>pour ta location et ta société</em>',
    lead: "Keobiz est un cabinet d'expertise comptable pour les entrepreneurs, avec une offre dédiée aux loueurs en meublé. Je le conseille aux hôtes qui veulent tout confier à un expert-comptable, surtout quand la location meublée n'est pas leur seule activité : conciergerie, société, SCI.",
    offre: {
      titre: '1 mois offert avec mon lien',
      sous: 'Expert-comptable sur devis, selon ton activité et ton nombre de logements',
      points: [
        '1 mois offert en passant par ce lien (confirmé par Keobiz, octobre 2026)',
        'Offre dédiée aux loueurs en meublé (LMNP au réel)',
        'Comptabilité des sociétés : conciergerie, SASU, SCI',
        'Honoraires déductibles de tes recettes au régime réel',
      ],
      cta: { label: 'Demander un devis Keobiz', href: KEOBIZ },
      note: "Lien affilié : Keobiz me verse une commission si tu deviens client via ce lien, sans aucun surcoût pour toi (tu as au contraire 1 mois offert).",
    },
    pourquoi: {
      titre: 'Pourquoi je recommande <em>Keobiz</em>',
      items: [
        { icon: 'certificate', t: 'Un vrai cabinet', d: "Un expert-comptable s'occupe de ton dossier : ce n'est pas un logiciel où tu fais tout seul." },
        { icon: 'buildings', t: 'Plusieurs activités', d: "Location meublée, conciergerie, société ou SCI : un seul interlocuteur pour l'ensemble, utile quand tes activités se croisent." },
        { icon: 'calculator', t: 'Le réel bien fait', d: "Amortissements, liasse fiscale, déficit reporté : au réel, une erreur coûte vite plus cher que les honoraires." },
      ],
    },
    fonctions: {
      titre: 'Ce que Keobiz fait pour <em>ton activité</em>',
      items: [
        { icon: 'chart-line-up', t: 'Amortissements', d: 'Bien, mobilier et travaux amortis sur les bonnes durées, au régime réel.' },
        { icon: 'file-text', t: 'Déclarations fiscales', d: 'Liasse et déclarations préparées et transmises par le cabinet.' },
        { icon: 'briefcase', t: 'Comptabilité de société', d: "Pour une conciergerie ou une société d'exploitation : bilan, TVA si tu y es soumis." },
        { icon: 'house-line', t: 'SCI et patrimoine', d: 'Comptabilité de SCI, à l\'IR ou à l\'IS, à côté de ta location meublée.' },
        { icon: 'chat-circle', t: 'Un interlocuteur', d: 'Tes questions vont à un expert-comptable, pas à un support généraliste.' },
        { icon: 'book-open', t: 'Guides gratuits', d: 'Le magazine Keobiz explique la fiscalité du meublé, même sans être client.' },
      ],
    },
    etapes: [
      { t: 'Demande un devis', d: "via le lien : décris ton activité (location meublée, conciergerie, société), ton régime et ton nombre de logements." },
      { t: 'Échange avec le cabinet', d: "qui te propose une lettre de mission adaptée : ce qu'il fait, ce que tu fournis, le prix." },
      { t: 'Transmets tes chiffres', d: "recettes brutes (avant commission Airbnb ou Booking), dépenses, prix d'achat du bien et du mobilier, emprunt." },
    ],
    tableau: {
      titre: 'Keobiz, JD2M ou Indy : <em>selon ta situation</em>',
      entete: ['Ta situation', 'Mon conseil'],
      lignes: [
        ['Tu restes au micro-BIC', '<span class="partial">Pas besoin</span> : pas de liasse à faire, l\'abattement s\'applique tout seul'],
        ['LMNP au réel, tu es à l\'aise et veux le moins cher', '<span class="partial">Indy</span> : outil autonome, voir <a href="/partenaires/indy">l\'offre Indy</a>'],
        ['LMNP au réel, accompagné par un spécialiste du meublé', '<span class="partial">JD2M</span> : voir <a href="/partenaires/jd2m">l\'offre JD2M</a>'],
        ['Location meublée et conciergerie ou société', '<span class="yes">Keobiz</span> : un seul expert-comptable pour tes activités'],
        ['SCI à l\'IS, LMP ou dossier chargé', '<span class="yes">Keobiz</span> : demande un devis et vérifie que la lettre de mission couvre ta situation'],
      ],
      note: 'Le choix entre micro-BIC et réel : voir le simulateur micro-BIC et mon article sur la décision en 2026.',
    },
    cout: {
      titre: 'Ce que ça <em>coûte</em>',
      paras: [
        "Keobiz travaille sur devis, avec un abonnement mensuel qui dépend de ton activité, de ton régime et de ton nombre de logements. Les prix trouvés en ligne en octobre 2026 se contredisent : je n'en affiche aucun, demande le tien avant de t'engager. En passant par mon lien, ton premier mois est offert.",
        "Un expert-comptable coûte plus cher qu'un outil où tu fais tout toi-même. Il se justifie quand ton dossier est chargé : plusieurs logements, une société, une SCI, ou peu de temps à y consacrer.",
        "Au régime réel, les honoraires de comptabilité sont une charge déductible de tes recettes. La réduction d'impôt de deux tiers des frais de comptabilité (915 € au plus), liée aux centres de gestion agréés, a été supprimée par la loi de finances pour 2025 : ne la compte plus dans ton calcul.",
      ],
    },
    limites: [
      "Plus cher qu'un outil autonome comme Indy : tu paies le travail d'un expert-comptable.",
      "Inutile si tu restes au micro-BIC avec un seul logement.",
      "Pas de prix public fiable : compare le devis avec JD2M ou un cabinet près de chez toi.",
      "Ce n'est pas un logiciel de gestion locative : pas de calendrier ni de lien avec Airbnb ou Booking. Tes recettes à déclarer sont les montants bruts, avant commission.",
    ],
    liens: [
      { href: '/blog/regime-reel-vs-micro-bic-decision-2026', t: 'Micro-BIC ou réel ?', d: 'Comment décider en 2026, chiffres à l\'appui.' },
      { href: '/services/simulateurs/fiscalite-micro-bic', t: 'Simulateur micro-BIC', d: 'Ton impôt estimé selon ton type de meublé.' },
      { href: '/partenaires/jd2m', t: 'JD2M', d: 'Le spécialiste de la compta LMNP au réel.' },
      { href: '/blog/creer-societe-conciergerie-en-ligne-legalplace-2026', t: 'Créer sa société de conciergerie', d: 'Statut, démarches et frais, avec LegalPlace.' },
    ],
    faq: [
      { q: 'Combien coûte Keobiz pour un LMNP ?', a: "Keobiz travaille sur devis, avec un abonnement mensuel selon ton activité et ton nombre de logements. Les prix trouvés en ligne en octobre 2026 se contredisent, je n'en cite donc aucun : demande un devis. Au régime réel, les honoraires sont déductibles de tes recettes." },
      { q: 'Y a-t-il une offre Keobiz avec Jason Marinho ?', a: "Oui : en passant par mon lien, ton premier mois est offert (confirmé par Keobiz en octobre 2026). Le reste du devis ne change pas." },
      { q: 'Keobiz, JD2M ou Indy ?', a: "Indy est un outil autonome, le moins cher : tu fais ta comptabilité toi-même. JD2M est spécialisé dans le LMNP, avec des conseillers et une offre où un expert-comptable fait tout. Keobiz est un cabinet d'expertise comptable généraliste : il prend tout en charge, location meublée, conciergerie, société ou SCI. Plus ton dossier mélange d'activités, plus Keobiz a du sens." },
      { q: 'Ai-je besoin d\'un expert-comptable au micro-BIC ?', a: "Non. Au micro-BIC, tu reportes tes recettes sur ta déclaration et l'abattement s'applique tout seul. Un expert-comptable sert au régime réel, où il faut une comptabilité, des amortissements et une liasse fiscale, ou dès que tu as une société." },
      { q: 'La réduction d\'impôt pour frais de comptabilité existe-t-elle encore ?', a: "Non. La réduction de deux tiers des frais de comptabilité, plafonnée à 915 €, réservée aux adhérents d'un centre de gestion agréé, a été supprimée par la loi de finances pour 2025. Les honoraires restent une charge déductible au régime réel." },
      { q: 'Quelles recettes déclarer pour mes réservations Airbnb ?', a: "Les montants bruts payés par les voyageurs, pas les virements nets que tu reçois. La commission de la plateforme est une charge. Mes finances, dans l'app Guidhôte, sépare le brut et la commission de chaque séjour, logement par logement." },
    ],
    cta: {
      titre: 'Ta compta confiée, <em>tes séjours suivis</em>',
      texte: "Keobiz s'occupe de ta comptabilité. L'app Guidhôte suit tes séjours, tes contrats et tes revenus bruts par logement, pour transmettre des chiffres justes à ton expert-comptable.",
      btn: { label: 'Créer mon compte gratuit', href: 'https://app.guidhote.fr/auth/register' },
    },
    sources: [
      ['Keobiz : expert-comptable LMNP', 'https://www.keobiz.fr/metier/immobilier/lmnp/'],
      ['Keobiz : LMNP et comptabilité en 2026', 'https://www.keobiz.fr/le-mag/lmnp-comptabilite/'],
      ['Meilleurtaux : fin de la réduction pour frais de comptabilité', 'https://placement.meilleurtaux.com/placement-financier/actualites/2026-mai/impots-2025-fin-de-la-reduction-comptabilite-oga.html'],
      ['Régimes d\'imposition', 'https://www.impots.gouv.fr/particulier/les-regimes-dimposition'],
    ],
  },
  {
    // Orange Travel (Affilae, 17/11/2026). Place : un service à conseiller aux
    // voyageurs étrangers (internet dès l'arrivée, donc moins de questions sur
    // l'accès au logement) et pour les voyages de l'hôte. Pas de réduction.
    slug: 'orange-travel',
    releve: 'novembre 2026',
    nom: 'Orange Travel',
    mono: 'O',
    couleur: '#C2410C',
    title: 'Orange Travel : l’eSIM à conseiller à tes voyageurs',
    description: "Orange Travel avec Jason Marinho : une eSIM de voyage à conseiller à tes voyageurs étrangers, pour avoir internet dès l'arrivée. Pour qui, limites.",
    eyebrow: 'Partenaire · Services aux voyageurs',
    h1: 'Orange Travel : tes voyageurs <em>connectés dès l’arrivée</em>',
    lead: "Orange Travel vend des eSIM et des cartes SIM de voyage de l'opérateur Orange : internet sur place sans frais d'itinérance, dans plus de 100 destinations d'après Orange. Je le conseille aux hôtes qui reçoivent des voyageurs venus de loin : un voyageur qui a du réseau trouve le logement, lit tes instructions et t'écrit sans bloquer devant la porte.",
    offre: {
      titre: 'Internet dès l’atterrissage',
      sous: 'Pas de réduction avec mon lien : le prix est le même que sur le site',
      points: [
        "eSIM à installer avant le départ, active à l'arrivée",
        "Plus de 100 destinations couvertes, d'après Orange Travel",
        "Forfaits Europe avec appels et SMS selon l'offre choisie",
        "Aucun avantage particulier pour toi avec mon lien, je préfère le dire",
      ],
      cta: { label: 'Voir les forfaits', href: ORANGE_TRAVEL },
      note: "Lien affilié : Orange Travel me verse une commission sur les achats faits via ce lien, sans aucun surcoût pour l'acheteur.",
    },
    pourquoi: {
      titre: 'Pourquoi je le <em>présente</em>',
      items: [
        { icon: 'map-pin', t: 'Moins de voyageurs perdus', d: "Avec du réseau, le voyageur suit ton lien de localisation et tes photos d'accès au lieu de t'appeler depuis la rue." },
        { icon: 'key', t: 'Arrivée autonome sans stress', d: "Code de la boîte à clés, appli de la serrure connectée, message de bienvenue : tout passe par le téléphone." },
        { icon: 'shield-check', t: 'Une marque connue', d: "Orange rassure un voyageur étranger plus qu'une eSIM d'une marque qu'il ne connaît pas." },
      ],
    },
    fonctions: {
      titre: 'Ce que tu peux en faire <em>comme hôte</em>',
      items: [
        { icon: 'paper-plane-tilt', t: 'Message avant l’arrivée', d: "Une ligne dans ton message de réservation pour les voyageurs étrangers : « pensez à votre eSIM »." },
        { icon: 'book-open', t: "Livret d'accueil", d: "Une rubrique « internet et téléphone » avec le Wi-Fi du logement et la solution pour être connecté dehors." },
        { icon: 'globe-hemisphere-west', t: 'Voyageurs hors Europe', d: "Américains, Canadiens, Australiens : ceux qui paient le plus cher l'itinérance chez leur opérateur." },
        { icon: 'airplane-tilt', t: 'Tes propres voyages', d: "Pour toi aussi, quand tu pars et que tu dois répondre à tes voyageurs depuis l'étranger." },
        { icon: 'users-three', t: 'Co-hôtes et conciergeries', d: "Un conseil de plus dans tes échanges avec les voyageurs, sans rien gérer toi-même." },
        { icon: 'wifi-high', t: 'En plus du Wi-Fi', d: "Le Wi-Fi du logement reste indispensable : l'eSIM sert dehors, pour le trajet et les sorties." },
      ],
    },
    etapes: [
      { t: 'Choisis la destination', d: "sur le site d'Orange Travel : la France, l'Europe ou un autre pays, et la durée du séjour." },
      { t: 'Installe l’eSIM avant de partir', d: "avec le QR code reçu par e-mail, sur un téléphone compatible eSIM." },
      { t: 'Active-la à l’arrivée', d: "et profite d'internet sur place, sans frais d'itinérance de ton opérateur." },
    ],
    tableau: {
      titre: 'Orange Travel, <em>pour qui</em> ?',
      entete: ['Ton voyageur', 'Mon conseil'],
      lignes: [
        ['Il vient d’un pays de l’Union européenne', '<span class="partial">Souvent inutile</span> : son forfait fonctionne déjà en France grâce à l’itinérance européenne, selon son opérateur'],
        ['Il vient des États-Unis, du Canada, d’Australie ou d’Asie', '<span class="yes">Utile</span> : l’itinérance de son opérateur coûte souvent cher, une eSIM de voyage évite la mauvaise surprise'],
        ['Son téléphone n’accepte pas l’eSIM', '<span class="partial">À vérifier</span> : il faut un téléphone compatible eSIM et débloqué'],
        ['Tu pars toi-même hors d’Europe', '<span class="yes">Utile</span> : pour continuer à répondre à tes voyageurs sans exploser ta facture'],
      ],
      note: "Le choix de l'offre et le prix dépendent de la destination et de la durée : vérifie sur le site avant d'acheter.",
    },
    cout: {
      titre: 'Ce que ça <em>coûte</em>',
      paras: [
        "Le prix dépend de la destination, du volume de données et de la durée. Les tarifs trouvés en ligne en novembre 2026 se contredisent selon la page et la date : je n'en affiche aucun, regarde l'offre au moment de l'achat.",
        "Pour toi, hôte, ça ne coûte rien : tu conseilles une solution, c'est le voyageur qui achète s'il en a besoin.",
      ],
    },
    limites: [
      "Il faut un téléphone compatible eSIM et débloqué, à vérifier avant d'acheter.",
      "Un voyageur européen n'en a souvent pas besoin : son forfait fonctionne en France.",
      "D'autres eSIM de voyage peuvent être moins chères au Go : Orange Travel joue sur la marque et le réseau, pas sur le prix le plus bas.",
      "Ça ne remplace pas le Wi-Fi du logement, que les voyageurs regardent toujours dans les annonces.",
    ],
    liens: [
      { href: '/blog/livret-accueil-digital-creer-location-courte-duree', t: "Ton livret d'accueil digital", d: 'Ce qu’il doit contenir pour les voyageurs.' },
      { href: '/partenaires/sport-decouverte', t: 'Sport Découverte', d: 'Des activités à conseiller autour du logement.' },
      { href: '/partenaires', t: 'Tous les partenaires', d: 'Les outils que je recommande, par catégorie.' },
    ],
    faq: [
      { q: 'Orange Travel, c’est quoi ?', a: "Le service d'eSIM et de cartes SIM de voyage d'Orange : un forfait internet, parfois avec appels et SMS, à utiliser à l'étranger sans frais d'itinérance. D'après Orange Travel, plus de 100 destinations sont couvertes." },
      { q: 'Pourquoi conseiller une eSIM à mes voyageurs ?', a: "Un voyageur connecté trouve le logement avec le GPS, lit ton message d'arrivée, ouvre l'appli de la serrure ou trouve la boîte à clés sans t'appeler depuis la rue. C'est surtout utile pour les voyageurs venus de loin, dont l'itinérance coûte cher." },
      { q: 'Existe-t-il une réduction Orange Travel avec ton lien ?', a: "Non. Le prix est le même que sur le site. Si j'obtiens un code pour les lecteurs, il sera affiché sur cette page." },
      { q: 'Un voyageur européen en a-t-il besoin ?', a: "Souvent non : dans l'Union européenne, l'itinérance est en général incluse dans les forfaits, selon l'opérateur. L'eSIM sert surtout aux voyageurs venus d'autres continents." },
      { q: 'Faut-il un téléphone particulier ?', a: "Oui, un téléphone compatible eSIM et débloqué. Le voyageur peut le vérifier dans les réglages de son téléphone avant d'acheter." },
    ],
    cta: {
      titre: 'Tes voyageurs bien accueillis, <em>du message au départ</em>',
      texte: "Messages, livret, déclarations voyageurs, contrats : l'app Guidhôte t'aide à accueillir tes voyageurs, d'où qu'ils viennent.",
      btn: { label: 'Créer mon compte gratuit', href: 'https://app.guidhote.fr/auth/register' },
    },
    sources: [
      ['Orange Travel', 'https://travel.orange.com/'],
      ['Itinérance dans l’Union européenne (Commission européenne)', 'https://europa.eu/youreurope/citizens/consumers/internet-telecoms/mobile-roaming-costs/index_fr.htm'],
    ],
  },
  {
    slug: 'sport-decouverte',
    releve: 'novembre 2026',
    nom: 'Sport Découverte',
    mono: 'S',
    couleur: '#E85D04',
    title: 'Sport Découverte : activités autour de ta location',
    description: "Sport Découverte avec Jason Marinho : des activités de loisirs à conseiller à tes voyageurs ou à offrir à ton équipe. Pour qui, bons cadeaux, limites.",
    eyebrow: 'Partenaire · Activités et cadeaux',
    h1: 'Sport Découverte : des activités <em>autour de ta location</em>',
    lead: "Sport Découverte est un site français de réservation d'activités de loisirs : sensations, nature, bien-être, sorties en famille, en France et en Belgique. Les activités sont assurées par des prestataires partenaires, Sport Découverte vend et réserve. Je le présente pour deux usages : trouver des idées à glisser dans ton livret d'accueil, et offrir une activité à ton équipe ou à un voyageur fidèle.",
    offre: {
      titre: 'Des activités à réserver ou à offrir',
      sous: 'Pas de réduction avec mon lien : le prix est le même que sur le site',
      points: [
        "Activités en France et en Belgique, assurées par des prestataires partenaires",
        "Bon cadeau valable 1 an à compter de l'achat",
        "Si l'activité choisie coûte moins cher que le bon, la différence devient un avoir",
        "Aucun avantage particulier pour toi avec mon lien, je préfère le dire",
      ],
      cta: { label: 'Voir les activités', href: SPORT_DECOUVERTE },
      note: "Lien affilié : Sport Découverte me verse une commission sur les réservations faites via ce lien, sans aucun surcoût pour toi.",
    },
    pourquoi: {
      titre: 'Pourquoi je le <em>présente</em>',
      items: [
        { icon: 'map-pin', t: 'Des idées près du logement', d: "Pour compléter la partie « que faire autour » de ton livret d'accueil, surtout les jours de pluie ou avec des enfants." },
        { icon: 'gift', t: 'Un cadeau qui marque', d: "Pour remercier ton équipe de ménage, ton co-hôte, un propriétaire que tu gères, ou un voyageur qui revient chaque année." },
        { icon: 'calendar-check', t: 'Réservé en ligne', d: "Le voyageur ou la personne qui reçoit le bon choisit sa date avec le prestataire, tu n'as rien à organiser." },
      ],
    },
    fonctions: {
      titre: 'Ce que tu peux en faire <em>comme hôte</em>',
      items: [
        { icon: 'book-open', t: "Livret d'accueil", d: "Repère 3 ou 4 activités proches du logement et décris-les avec tes mots, en plus de tes adresses." },
        { icon: 'users-three', t: 'Familles et groupes', d: "Des sorties à proposer aux familles et aux groupes d'amis, qui cherchent quoi faire avant d'arriver." },
        { icon: 'hand-heart', t: 'Fidéliser ton équipe', d: "Un bon cadeau en fin d'année pour l'équipe de ménage : un geste qui compte quand le turnover coûte cher." },
        { icon: 'house-line', t: 'Remercier un propriétaire', d: "En conciergerie, un cadeau pour un propriétaire qui te confie son logement depuis longtemps." },
        { icon: 'users', t: 'Voyageur fidèle', d: "Une activité offerte à un voyageur qui revient ou qui t'a envoyé des amis, en réservation directe." },
        { icon: 'magnifying-glass', t: 'Connaître ta région', d: "Parcourir ce qui existe autour de toi pour mieux conseiller tes voyageurs, même sans rien réserver." },
      ],
    },
    etapes: [
      { t: 'Cherche autour du logement', d: "via le lien : filtre par lieu et par type d'activité, et regarde les avis de chaque activité." },
      { t: 'Choisis ce que tu en fais', d: "une liste d'idées pour ton livret, ou un bon cadeau à offrir (vérifie qu'il existe des activités près de chez la personne)." },
      { t: 'Lis les conditions', d: "durée de validité, prolongation, annulation météo : elles changent d'une activité à l'autre." },
    ],
    tableau: {
      titre: 'Sport Découverte ou un partenaire local : <em>selon ton objectif</em>',
      entete: ['Ton objectif', 'Mon conseil'],
      lignes: [
        ["Gagner quelque chose sur les activités de tes voyageurs", '<span class="partial">Partenariat local</span> : négocie en direct avec un prestataire près de chez toi, voir <a href="/blog/partenariats-locaux-hotes-lcd-restaurants-activites">mon article</a>'],
        ["Trouver vite des idées d'activités autour du logement", '<span class="yes">Sport Découverte</span> : parcours ce qui existe, puis choisis ce que tu conseilles'],
        ["Offrir un cadeau à ton équipe, un co-hôte ou un propriétaire", '<span class="yes">Sport Découverte</span> : un bon cadeau, à condition qu\'il y ait des activités près de chez la personne'],
        ["Réserver une activité précise à la dernière minute", '<span class="partial">En direct</span> : le prestataire connaît ses disponibilités du jour'],
      ],
      note: "Si tu mets mon lien dans ton livret, c'est moi qui touche la commission, pas toi. Pour gagner quelque chose sur les activités de tes voyageurs, un partenariat direct avec un prestataire local reste la meilleure option.",
    },
    cout: {
      titre: 'Ce que ça <em>coûte</em>',
      paras: [
        "Le prix dépend de chaque activité. Mon lien ne change rien au prix : tu paies la même chose qu'en allant directement sur le site.",
        "Un bon cadeau est valable 1 an à compter de l'achat. D'après les conditions de vente, une prolongation est possible une fois, payante, à demander avant la fin de validité ; après l'expiration, le bon n'est pas remboursé. Si tu offres un bon, dis-le à la personne pour qu'elle réserve sans attendre.",
      ],
    },
    limites: [
      "Aucun avantage pour toi avec mon lien : ni réduction, ni commission reversée.",
      "Sport Découverte n'est pas l'opérateur des activités : en cas de souci sur place, c'est le prestataire qui gère, Sport Découverte fait l'intermédiaire.",
      "Les avis sont contrastés : bonne note sur le site, plus partagée sur Trustpilot et les forums de consommateurs, surtout sur les bons cadeaux (validité, prolongation, dates disponibles).",
      "Un bon cadeau oblige à réserver dans l'année : vérifie qu'il y a des créneaux près de chez la personne avant de l'offrir.",
    ],
    liens: [
      { href: '/blog/partenariats-locaux-hotes-lcd-restaurants-activites', t: 'Partenariats locaux', d: 'Restaurants, activités, vélos : négocier en direct.' },
      { href: '/blog/livret-accueil-digital-creer-location-courte-duree', t: "Livret d'accueil digital", d: 'Ce qu\'il doit contenir et comment le créer.' },
      { href: '/blog/equipe-menage-conciergerie-recruter-fideliser', t: 'Fidéliser ton équipe de ménage', d: 'Recruter, former et garder les bonnes personnes.' },
      { href: '/blog/programme-parrainage-voyageurs-fidelisation-lcd', t: 'Parrainage voyageurs', d: 'Faire revenir tes voyageurs et leurs amis.' },
    ],
    faq: [
      { q: "Qu'est-ce que Sport Découverte ?", a: "Un site français de réservation d'activités de loisirs et de sport en France et en Belgique : sensations, nature, bien-être, sorties en famille. Les activités sont assurées par des prestataires partenaires ; Sport Découverte vend les activités et les bons cadeaux, et fait l'intermédiaire." },
      { q: "Y a-t-il une réduction avec le lien de Jason Marinho ?", a: "Non. Mon lien est un lien affilié : Sport Découverte me verse une commission sur les réservations, sans surcoût pour toi, mais sans réduction non plus." },
      { q: "Combien de temps un bon cadeau Sport Découverte est-il valable ?", a: "1 an à compter de l'achat. D'après les conditions de vente, la prolongation est possible une fois, payante, à demander avant la fin de validité ; un bon expiré n'est pas remboursé. Si l'activité choisie coûte moins cher que le bon, la différence devient un avoir." },
      { q: "Puis-je mettre Sport Découverte dans mon livret d'accueil ?", a: "Oui, comme n'importe quelle adresse que tu conseilles. Si tu utilises mon lien, la commission est pour moi, pas pour toi. Pour gagner quelque chose sur les activités de tes voyageurs, signe plutôt un partenariat direct avec un prestataire local." },
      { q: "Les avis sur Sport Découverte sont-ils bons ?", a: "Ils sont contrastés. Les activités sont bien notées sur le site, l'avis global est plus partagé sur Trustpilot et sur les forums de consommateurs, surtout à propos des bons cadeaux (validité d'un an, prolongation payante, dates disponibles). Lis les avis de l'activité précise avant de réserver ou d'offrir." },
      { q: "Que faire si l'activité est annulée à cause de la météo ?", a: "Ça arrive surtout pour les activités de plein air (vol, parapente, montgolfière). Ce qui se passe dépend de l'activité et du prestataire : Sport Découverte l'explique dans sa page d'engagements. Lis ces conditions avant de réserver ou d'offrir." },
    ],
    cta: {
      titre: 'Ton livret d\'accueil, <em>en ligne</em>',
      texte: "Pour partager tes activités et tes adresses avec tes voyageurs, Driing propose un livret d'accueil digital, avec la réservation directe sans commission. Driing est co-fondée par Jason.",
      btn: { label: 'Découvrir Driing', href: 'https://driing.co' },
    },
    sources: [
      ['Sport Découverte : conditions de vente', 'https://www.sport-decouverte.com/cgv.html'],
      ['Sport Découverte : coffret cadeau', 'https://www.sport-decouverte.com/coffret-cadeau.html'],
      ['Sport Découverte : nos engagements', 'https://www.sport-decouverte.com/magazine/nos-engagements-en-toute-transparence/'],
      ['Avis sur Trustpilot', 'https://fr.trustpilot.com/review/www.sport-decouverte.com'],
    ],
  },
  {
    slug: 'payfit',
    releve: 'décembre 2026',
    nom: 'PayFit',
    mono: 'P',
    couleur: '#0F6FDE',
    title: 'PayFit : la paie de ta conciergerie en ligne',
    description: "PayFit avec Jason Marinho : un logiciel de paie et RH pour les conciergeries et sociétés LCD qui ont des salariés. Pour qui, prix, alternatives, limites.",
    eyebrow: 'Partenaire · Paie et RH',
    h1: 'PayFit : la paie de ton équipe, <em>sans y passer tes soirées</em>',
    lead: "PayFit est un logiciel français de paie et de ressources humaines en ligne, créé en 2015, pour les TPE et PME. Je le présente pour un cas précis : ta conciergerie ou ta société de location a des salariés (ménage, linge, accueil des voyageurs) et tu veux faire les fiches de paie et les déclarations sans tout confier à un cabinet. Si tu n'as aucun salarié, tu n'en as pas besoin.",
    offre: {
      titre: 'Une démo pour voir si ça colle à ton équipe',
      sous: 'Pas de réduction avec mon lien : le prix est celui de PayFit, sur devis selon ton effectif',
      points: [
        'Fiches de paie et déclarations sociales (DSN) préparées par le logiciel',
        'Congés, absences et notes de frais gérés en ligne par tes salariés',
        "D'après PayFit : offres à partir de 66 € par mois, selon l'effectif",
        "Aucun avantage particulier avec mon lien, je préfère le dire",
      ],
      cta: { label: 'Découvrir PayFit', href: PAYFIT },
      note: "Lien affilié : PayFit me verse une commission quand tu demandes une démo ou deviens client via ce lien, sans aucun surcoût pour toi.",
    },
    pourquoi: {
      titre: 'Pourquoi je le <em>présente</em>',
      items: [
        { icon: 'users-three', t: 'Une équipe qui grandit', d: "Une conciergerie qui passe de 1 à 5 salariés découvre vite le poids de la paie : heures variables, week-ends, remplacements en haute saison." },
        { icon: 'clock', t: 'Du temps gagné', d: "Le logiciel prépare les fiches de paie et les déclarations à partir des heures et des absences saisies, au lieu de tout refaire chaque mois." },
        { icon: 'user-circle', t: 'Tes salariés autonomes', d: "Chacun retrouve ses fiches de paie et pose ses congés en ligne : moins de questions par message en pleine saison." },
      ],
    },
    fonctions: {
      titre: 'Ce que PayFit fait <em>pour une conciergerie</em>',
      items: [
        { icon: 'file-text', t: 'Fiches de paie', d: "Calculées à partir des heures, des primes et des absences saisies dans le mois." },
        { icon: 'paper-plane-tilt', t: 'Déclarations sociales', d: "La DSN mensuelle est préparée par le logiciel, à partir des mêmes données." },
        { icon: 'calendar-check', t: 'Congés et absences', d: "Demandes et validations en ligne, soldes de congés à jour pour toute l'équipe." },
        { icon: 'receipt', t: 'Notes de frais', d: "Pour les trajets et les achats de tes équipes entre deux logements (option selon l'offre)." },
        { icon: 'user-plus', t: 'Arrivées et départs', d: "Embauche, fin de contrat et documents associés, utiles avec les saisonniers." },
        { icon: 'chats-circle', t: 'Accompagnement', d: "Une équipe d'accompagnement pour la mise en place et les questions de paie, selon l'offre choisie." },
      ],
    },
    etapes: [
      { t: 'Compte tes salariés', d: "et tes saisonniers de l'année : le prix et l'intérêt de PayFit en dépendent." },
      { t: 'Demande une démo', d: "via le lien : montre ton cas réel (heures variables, week-ends, plusieurs logements) et demande le prix exact." },
      { t: 'Compare', d: "avec ton expert-comptable et avec le TESE de l'Urssaf avant de signer, surtout pour 1 ou 2 salariés." },
    ],
    tableau: {
      titre: 'PayFit, TESE ou expert-comptable : <em>selon ta situation</em>',
      entete: ['Ta situation', 'Mon conseil'],
      lignes: [
        ["Hôte sans salarié, tu fais tout toi-même ou avec une conciergerie", '<span class="no">Pas besoin</span> : aucune paie à faire'],
        ["Conciergerie avec 1 ou 2 salariés, peu de variations", '<span class="partial">TESE de l\'Urssaf</span> : gratuit pour les petites entreprises, à comparer avant tout logiciel'],
        ["Conciergerie avec une équipe et des heures qui changent chaque mois", '<span class="yes">PayFit</span> : la paie et les congés au même endroit, tes salariés autonomes'],
        ["Tu veux tout déléguer, paie comprise", '<span class="partial">Expert-comptable</span> : voir <a href="/partenaires/keobiz">l\'offre Keobiz</a>, paie possible en plus de la compta'],
      ],
      note: "PayFit ne remplace pas ton expert-comptable pour la comptabilité et le bilan : c'est un outil de paie et de RH.",
    },
    cout: {
      titre: 'Ce que ça <em>coûte</em>',
      paras: [
        "D'après PayFit (présentation de son programme partenaire, décembre 2026), les offres commencent à 66 € par mois. Le prix réel dépend du nombre de salariés et des options : au-delà de quelques salariés, PayFit fait un devis. Les relevés publiés sur internet ne concordent pas : fie-toi à la grille et au devis de PayFit.",
        "Mon lien ne change rien au prix. Un abonnement de paie est une charge déductible pour ta société.",
      ],
    },
    limites: [
      "Inutile si tu n'as aucun salarié : un hôte qui loue seul ou avec une conciergerie n'a pas de paie à faire.",
      "Pour 1 ou 2 salariés, le TESE de l'Urssaf (gratuit) ou ton expert-comptable peut suffire : compare avant de t'abonner.",
      "Ce n'est pas un logiciel de comptabilité : ton bilan et ta liasse restent à faire ailleurs.",
      "Le prix se fait souvent sur devis : demande-le par écrit, options comprises, avant de t'engager.",
    ],
    liens: [
      { href: '/blog/equipe-menage-conciergerie-recruter-fideliser', t: 'Recruter et fidéliser ton équipe', d: 'Ménage et conciergerie : garder les bonnes personnes.' },
      { href: '/blog/creer-conciergerie-airbnb-2025', t: 'Créer ta conciergerie', d: 'Statut, contrats, outils : les étapes.' },
      { href: '/blog/logiciels-conciergerie-comparatif-2026', t: 'Logiciels de conciergerie', d: 'Les outils de gestion comparés.' },
      { href: '/partenaires/keobiz', t: 'Offre Keobiz', d: 'Expert-comptable pour ta société.' },
    ],
    faq: [
      { q: "Qu'est-ce que PayFit ?", a: "Un logiciel français de paie et de ressources humaines en ligne, créé en 2015, pour les TPE et PME. Il prépare les fiches de paie et les déclarations sociales, et gère les congés, absences et notes de frais." },
      { q: "PayFit est-il utile pour un hôte Airbnb ?", a: "Seulement si tu as des salariés, par exemple une conciergerie avec une équipe de ménage. Un hôte qui loue seul ou passe par une conciergerie n'a pas de paie à faire." },
      { q: "Combien coûte PayFit ?", a: "D'après PayFit, à partir de 66 € par mois ; le prix dépend du nombre de salariés et des options, et se fait souvent sur devis. Demande le prix exact pendant la démo." },
      { q: "Y a-t-il une réduction avec le lien de Jason Marinho ?", a: "Non. Mon lien est un lien affilié : PayFit me verse une commission, sans surcoût pour toi, mais sans réduction non plus." },
      { q: "Quelle alternative gratuite pour 1 ou 2 salariés ?", a: "Le TESE (titre emploi service entreprise) de l'Urssaf, un service gratuit pour simplifier les formalités et la paie des petites entreprises. Compare-le avec PayFit et avec ton expert-comptable." },
    ],
    cta: {
      titre: 'Tes équipes de ménage, <em>organisées</em>',
      texte: "Pour trouver des équipes de ménage près de tes logements et organiser les passages, l'annuaire et le planning ménage de l'app sont gratuits pour les hôtes.",
      btn: { label: "Voir l'annuaire ménage", href: '/annuaires/menage' },
    },
    sources: [
      ['PayFit : nos offres', 'https://payfit.com/fr/nos-offres/'],
      ['Urssaf : le TESE', 'https://www.letese.urssaf.fr/'],
    ],
  },
  {
    slug: 'samboat',
    releve: 'décembre 2026',
    nom: 'SamBoat',
    mono: 'S',
    couleur: '#0B7285',
    title: 'SamBoat : prix, permis et fonctionnement, mon avis',
    description: "SamBoat, comment ça marche : prix moyens d'un bateau à moteur ou d'un voilier, permis, skipper, caution, loueurs professionnels. Mon avis et les limites.",
    eyebrow: 'Partenaire · Activités et cadeaux',
    h1: 'SamBoat : une sortie en bateau <em>pour tes voyageurs</em>',
    lead: "SamBoat est une plateforme française de location de bateaux, entre particuliers et loueurs professionnels : voilier, bateau à moteur, catamaran, avec ou sans skipper. Je la présente pour un usage : donner à tes voyageurs une idée de sortie sur l'eau quand ton logement est près de la mer ou d'un lac (Arcachon, Annecy, la Côte d'Azur, la Bretagne).",
    offre: {
      titre: 'Une idée de sortie à glisser dans ton livret',
      sous: 'Pas de réduction avec mon lien : le prix est fixé par chaque propriétaire de bateau',
      points: [
        'Bateaux à louer avec ou sans skipper',
        'Sans permis bateau, la location avec skipper reste possible',
        'Assurance annulation et rachat de caution proposés en option',
        "Aucun avantage particulier pour toi avec mon lien, je préfère le dire",
      ],
      cta: { label: 'Voir les bateaux', href: SAMBOAT },
      note: "Lien affilié : SamBoat me verse une commission sur les locations faites via ce lien, sans aucun surcoût pour toi ni pour tes voyageurs.",
    },
    pourquoi: {
      titre: 'Pourquoi je la <em>présente</em>',
      items: [
        { icon: 'anchor', t: 'Une activité qui marque', d: "Une journée en mer ou sur un lac est souvent le souvenir qui reste d'un séjour, et que tes voyageurs racontent dans leur avis." },
        { icon: 'map-pin', t: 'Près de ton logement', d: "La plateforme réunit des bateaux dans beaucoup de ports et de lacs : ton voyageur cherche autour de son lieu de séjour." },
        { icon: 'steering-wheel', t: 'Avec ou sans permis', d: "Avec un skipper, même un voyageur sans permis bateau peut partir ; les plus expérimentés louent sans skipper." },
      ],
    },
    fonctions: {
      titre: 'Ce que tu peux en faire <em>comme hôte</em>',
      items: [
        { icon: 'book-open', t: "Livret d'accueil", d: "Une rubrique « sur l'eau » avec le port le plus proche et le lien de recherche, à côté de tes adresses." },
        { icon: 'users-three', t: 'Groupes et familles', d: "Une sortie à proposer aux groupes d'amis et aux familles, qui préparent leurs journées avant d'arriver." },
        { icon: 'sun', t: 'Haute saison', d: "Un argument de plus dans ton annonce et tes messages d'avant séjour, l'été sur le littoral." },
        { icon: 'heart', t: 'Séjours à deux', d: "Une idée pour un anniversaire ou une demande en mariage, souvent préparés avec l'hôte." },
        { icon: 'lifebuoy', t: 'Bien informer', d: "Rappeler les règles de base : permis selon la puissance du moteur, carburant souvent en plus, météo." },
        { icon: 'magnifying-glass', t: 'Connaître ta zone', d: "Repérer ce qui existe dans ton port pour conseiller tes voyageurs avec des exemples concrets." },
      ],
    },
    etapes: [
      { t: 'Cherche autour du logement', d: "via le lien : port ou lac le plus proche, dates, avec ou sans skipper." },
      { t: 'Repère 2 ou 3 types de sortie', d: "une demi-journée en famille, une journée avec skipper, un coucher de soleil : décris-les avec tes mots dans ton livret." },
      { t: 'Préviens des conditions', d: "permis, caution, carburant et annulation varient d'un bateau à l'autre : ton voyageur les lit avant de réserver." },
    ],
    tableau: {
      titre: 'SamBoat ou un loueur local : <em>selon ton objectif</em>',
      entete: ['Ton objectif', 'Mon conseil'],
      lignes: [
        ["Gagner quelque chose sur les sorties de tes voyageurs", '<span class="partial">Partenariat local</span> : négocie en direct avec un loueur ou un skipper de ton port, voir <a href="/blog/partenariats-locaux-hotes-lcd-restaurants-activites">mon article</a>'],
        ["Donner vite une idée de sortie en bateau autour du logement", '<span class="yes">SamBoat</span> : ton voyageur compare les bateaux disponibles et réserve seul'],
        ["Voyageur sans permis bateau", '<span class="yes">SamBoat avec skipper</span> : le skipper pilote, à prévoir dans le budget'],
        ["Logement loin de la mer ou d'un lac", '<span class="no">Pas utile</span> : choisis des activités proches, voir <a href="/partenaires/sport-decouverte">Sport Découverte</a>'],
      ],
      note: "Si tu mets mon lien dans ton livret, c'est moi qui touche la commission, pas toi. Pour gagner quelque chose sur les sorties de tes voyageurs, un partenariat direct avec un loueur de ton port reste la meilleure option.",
    },
    cout: {
      titre: 'Ce que ça <em>coûte</em>',
      paras: [
        "Chaque propriétaire fixe son prix, selon le bateau, sa taille et la saison. Les moyennes données par SamBoat : environ 300 € par jour pour un bateau à moteur, hors essence ; 2 400 € par semaine pour un voilier monocoque et 4 300 € pour un catamaran.",
        "Compte aussi environ 200 € par jour pour un skipper, et souvent le carburant en plus. Une caution est demandée, gérée par le propriétaire ou par SamBoat.",
        "Mon lien ne change rien au prix : ton voyageur paie la même chose qu'en allant directement sur le site.",
      ],
    },
    limites: [
      "Aucun avantage pour toi avec mon lien : ni réduction, ni commission reversée.",
      "SamBoat met en relation : la sortie dépend du propriétaire ou du loueur du bateau, et de la météo.",
      "Sans skipper, un permis bateau est obligatoire pour un moteur de plus de 6 chevaux : rappelle-le à tes voyageurs.",
      "Utile seulement près de la mer, d'un lac ou d'une rivière navigable.",
    ],
    liens: [
      { href: '/blog/partenariats-locaux-hotes-lcd-restaurants-activites', t: 'Partenariats locaux', d: 'Restaurants, activités, loueurs : négocier en direct.' },
      { href: '/blog/livret-accueil-digital-creer-location-courte-duree', t: "Livret d'accueil digital", d: "Ce qu'il doit contenir et comment le créer." },
      { href: '/partenaires/sport-decouverte', t: 'Sport Découverte', d: 'Activités de loisirs à conseiller ou à offrir.' },
      { href: '/blog/accueillir-famille-enfants-airbnb-equipement', t: 'Accueillir les familles', d: 'Équipements et idées qui les fidélisent.' },
    ],
    faq: [
      { q: "Qu'est-ce que SamBoat ?", a: "Une plateforme française de location de bateaux entre particuliers et loueurs professionnels : voilier, bateau à moteur, catamaran, avec ou sans skipper." },
      { q: "Faut-il un permis pour louer un bateau sur SamBoat ?", a: "Sans skipper, un permis bateau est obligatoire pour un bateau à moteur de plus de 6 chevaux. Sans permis, il reste la location avec skipper, qui pilote le bateau." },
      { q: "Combien coûte la location d'un bateau sur SamBoat ?", a: "D'après SamBoat, environ 300 € par jour en moyenne pour un bateau à moteur, hors essence. Un voilier se loue plutôt à la semaine : environ 2 400 € pour un monocoque et 4 300 € pour un catamaran. Le prix dépend du bateau, de sa taille et de la saison." },
      { q: "SamBoat est-il ouvert aux loueurs professionnels ?", a: "Oui. Les loueurs, concessionnaires, chantiers navals, bateaux-écoles et associations peuvent y ajouter leur flotte gratuitement, indiquer leurs disponibilités et recevoir des demandes de location. Pour toi, c'est aussi une façon de repérer les professionnels de ton port avant de leur proposer un partenariat." },
      { q: "Faut-il un permis pour louer un voilier ?", a: "En France, aucun permis n'est obligatoire pour un voilier. Certains loueurs professionnels en demandent quand même un pour leur assurance, et les règles changent à l'étranger." },
      { q: "Combien coûte un skipper ?", a: "D'après SamBoat, environ 200 € par jour en moyenne, en plus de la location. Le carburant est souvent facturé en supplément." },
      { q: "Y a-t-il une réduction avec le lien de Jason Marinho ?", a: "Non. Mon lien est un lien affilié : SamBoat me verse une commission sur les locations, sans surcoût pour toi ni pour tes voyageurs, mais sans réduction non plus." },
      { q: "Puis-je mettre SamBoat dans mon livret d'accueil ?", a: "Oui, comme n'importe quelle adresse que tu conseilles. Si tu utilises mon lien, la commission est pour moi. Pour gagner quelque chose sur les sorties de tes voyageurs, signe plutôt un partenariat avec un loueur de ton port." },
    ],
    cta: {
      titre: 'Ton livret d\'accueil, <em>en ligne</em>',
      texte: "Pour partager tes activités et tes adresses avec tes voyageurs, Driing propose un livret d'accueil digital, avec la réservation directe sans commission. Driing est co-fondée par Jason.",
      btn: { label: 'Découvrir Driing', href: 'https://driing.co' },
    },
    sources: [
      ['SamBoat : prix moyens et questions fréquentes', 'https://www.samboat.fr/'],
      ['SamBoat : louer ses bateaux quand on est professionnel', 'https://www.samboat.fr/professionnels'],
      ['SamBoat : aide', 'https://www.samboat.fr/aide'],
      ['SamBoat : réservation et paiement', 'https://www.samboat.fr/aide/reservation-paiement-12'],
    ],
  },
  {
    slug: 'bankin',
    releve: 'décembre 2026',
    nom: "Bankin'",
    mono: 'B',
    couleur: '#2F6F4E',
    title: "Bankin' : suivre l'argent de ta location au même endroit",
    description: "Bankin' avec Jason Marinho : une appli de budget qui réunit tes comptes et classe tes dépenses pour suivre l'argent de ta location. Prix, limites.",
    eyebrow: 'Partenaire · Budget et suivi',
    h1: "Bankin' : l'argent de ta location, <em>au même endroit</em>",
    lead: "Bankin' est une application française de gestion de budget : tu y connectes tes comptes bancaires, elle classe tes dépenses par catégories et t'envoie des alertes. Je la présente pour les hôtes qui louent en nom propre et veulent voir d'un coup d'œil ce que la location rapporte et coûte, compte perso et compte de location réunis.",
    offre: {
      titre: "Une appli de budget, avec une formule gratuite",
      sous: 'Pas de réduction avec mon lien',
      points: [
        'Tous tes comptes bancaires réunis dans une seule appli',
        'Dépenses classées automatiquement, catégories personnalisables',
        'Alertes sur les opérations et le solde de tes comptes',
        "Aucun avantage particulier pour toi avec mon lien, je préfère le dire",
      ],
      cta: { label: "Découvrir Bankin'", href: BANKIN },
      note: "Lien affilié : Bankin' me verse une commission si tu installes l'appli via ce lien, sans aucun surcoût pour toi.",
    },
    pourquoi: {
      titre: 'Pourquoi je la <em>présente</em>',
      items: [
        { icon: 'eye', t: 'Tout voir au même endroit', d: "Les versements d'Airbnb et de Booking, les factures de ménage et d'énergie, ton compte perso : une seule vue." },
        { icon: 'tag', t: 'Des catégories à toi', d: "Crée une catégorie « location » pour isoler ce que ton logement rapporte et coûte chaque mois." },
        { icon: 'bell', t: 'Pas de mauvaise surprise', d: "Une alerte quand un versement arrive ou quand un compte passe sous un seuil, utile avant les grosses dépenses de rentrée." },
      ],
    },
    fonctions: {
      titre: "Ce que tu peux en faire <em>comme hôte</em>",
      items: [
        { icon: 'bank', t: 'Comptes réunis', d: "Connecte ton compte perso et ton compte dédié à la location, même s'ils sont dans deux banques différentes." },
        { icon: 'chart-pie', t: 'Budget par catégorie', d: "Ménage, linge, énergie, abonnements, travaux : suis chaque poste de ta location mois par mois." },
        { icon: 'arrows-left-right', t: 'Versements des plateformes', d: "Repère chaque versement d'Airbnb ou de Booking et vérifie qu'il correspond à tes réservations." },
        { icon: 'warning', t: 'Alertes de solde', d: "Prévenu avant qu'un compte passe dans le rouge, surtout en basse saison." },
        { icon: 'piggy-bank', t: 'Épargne de précaution', d: "Mets de côté pour les remplacements d'équipements et la taxe foncière, et suis ton objectif." },
        { icon: 'receipt', t: 'Factures à surveiller', d: "Bankin' signale les abonnements et factures récurrents (énergie, box, assurance) à comparer." },
      ],
    },
    etapes: [
      { t: "Installe l'appli", d: "via le lien, sur ton téléphone, et commence par la formule gratuite." },
      { t: 'Connecte tes comptes', d: "perso et location : la connexion passe par l'authentification forte de ta banque." },
      { t: 'Crée ta catégorie location', d: "et classe les premiers mois : la suite se fait de plus en plus seule." },
    ],
    tableau: {
      titre: "Bankin', compte pro ou comptabilité : <em>selon ton besoin</em>",
      entete: ['Ton besoin', 'Mon conseil'],
      lignes: [
        ["Voir ce que ta location rapporte et coûte, en plus de ton budget perso", '<span class="yes">Bankin\'</span> : tous tes comptes réunis et classés'],
        ["Séparer vraiment l'argent de la location", '<span class="partial">Un compte dédié</span> : voir <a href="/partenaires/shine">l\'offre Shine</a> ou <a href="/blog/compte-bancaire-pro-hote-lcd-6-raisons-choisir-2026">mon article</a>'],
        ["Tenir ta comptabilité LMNP au réel", '<span class="no">Pas Bankin\'</span> : un outil comptable, voir <a href="/partenaires/indy">Indy</a> ou <a href="/partenaires/jd2m">JD2M</a>'],
        ["Conciergerie ou société avec plusieurs comptes pro", '<span class="partial">Outil de ta banque pro</span> ou ton expert-comptable, plus adaptés'],
      ],
      note: "Bankin' t'aide à suivre ton argent ; il ne fait ni ta comptabilité, ni ta déclaration de revenus.",
    },
    cout: {
      titre: 'Ce que ça <em>coûte</em>',
      paras: [
        "Bankin' a une formule gratuite et des abonnements payants (Bankin' Plus, Bankin' Pro) qui ajoutent des fonctions. Les prix affichés varient selon les boutiques d'applications et les relevés : fie-toi au prix indiqué dans l'appli au moment de t'abonner.",
        "Commence par la formule gratuite : pour suivre l'argent d'une location, elle suffit souvent.",
      ],
    },
    limites: [
      "Aucun avantage pour toi avec mon lien : ni réduction, ni commission reversée.",
      "Ce n'est pas un logiciel de comptabilité : pour le régime réel, il te faut un outil comptable ou un expert-comptable.",
      "Ça ne remplace pas un compte dédié : réunir les comptes dans une appli n'est pas les séparer.",
      "L'appli propose aussi des offres de crédit : n'emprunte jamais pour combler un trou de trésorerie sans avoir compris pourquoi il existe.",
    ],
    liens: [
      { href: '/blog/compte-bancaire-pro-hote-lcd-6-raisons-choisir-2026', t: 'Compte bancaire pro', d: '6 raisons de séparer ton argent de location.' },
      { href: '/blog/budget-annuel-hote-lcd-grille-couts', t: 'Budget annuel d\'un hôte', d: 'La grille des coûts à prévoir.' },
      { href: '/partenaires/shine', t: 'Offre Shine', d: 'Un compte dédié pour ta location.' },
      { href: '/partenaires/indy', t: 'Offre Indy', d: 'La compta LMNP au réel.' },
    ],
    faq: [
      { q: "Qu'est-ce que Bankin' ?", a: "Une application française de gestion de budget : elle réunit tes comptes bancaires, classe tes dépenses par catégories et t'envoie des alertes sur tes comptes." },
      { q: "Bankin' est-il gratuit ?", a: "Il existe une formule gratuite, et des abonnements payants (Bankin' Plus et Bankin' Pro) avec plus de fonctions. Le prix exact est indiqué dans l'appli." },
      { q: "Bankin' peut-il remplacer ma comptabilité LMNP ?", a: "Non. Bankin' t'aide à suivre ton argent, il ne tient pas de comptabilité et ne prépare pas ta liasse fiscale. Pour le régime réel, il te faut un outil comptable ou un expert-comptable." },
      { q: "Y a-t-il une réduction avec le lien de Jason Marinho ?", a: "Non. Mon lien est un lien affilié : Bankin' me verse une commission, sans surcoût pour toi, mais sans réduction non plus." },
      { q: "Faut-il un compte bancaire séparé pour sa location ?", a: "Ce n'est pas obligatoire en nom propre, mais c'est vivement conseillé pour y voir clair. Bankin' réunit tes comptes ; il ne les sépare pas : ouvre un compte dédié si tu veux vraiment isoler l'argent de la location." },
    ],
    cta: {
      titre: 'Tes revenus de location, <em>suivis</em>',
      texte: "Dans l'app, ton calendrier et ton journal des revenus sont gratuits, avec les simulateurs de rentabilité et de fiscalité pour préparer ta déclaration.",
      btn: { label: 'Créer mon compte gratuit', href: 'https://app.guidhote.fr/auth/register' },
    },
    sources: [
      ["Bankin' sur l'App Store", 'https://apps.apple.com/fr/app/id447040033'],
    ],
  },
]
