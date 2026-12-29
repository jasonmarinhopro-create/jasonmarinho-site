// Études de revenus, lot 3 (29/12/2026) : textes propres à chaque ville.
import { EUROMOIS, airdna } from './etudes-sources.mjs'

const TOUQUET = { t: 'Règlement du Touquet commenté par un cabinet d\'avocats', u: 'https://kohenavocats.fr/2026/12/13/location-saisonniere-le-touquet-residence-secondaire-120-jours-depassement/' }
const HONFLEUR = { t: 'Ville de Honfleur', u: 'https://www.ville-honfleur.com/' }
const DEAUVILLE = { t: 'Ville de Deauville, meublés de tourisme', u: 'https://www.mairie-deauville.fr/ville/mise-en-location-de-meuble-de-tourisme' }

export const LOT3 = {
  Honfleur: {
    insee: '14333', region: 'FRD1', plafond: 120, annonces: '745',
    description: (c, e) => `Un T2 à Honfleur : ${e(c.revenu)} par an sur Airbnb, ${e(c.reste)} après frais. Autorisation limitée à six ans, SCI exclues, saisons et prix d'achat.`,
    retenir: (c, e) => [
      `L'autorisation simple dure trois ans, se renouvelle une fois, puis s'arrête : <b>six ans au total</b>.`,
      `Une <b>SCI n'y a pas droit</b>. Achète en nom propre, ou prévois une compensation.`,
      `Pendant ces années, un T2 laisse <b>${e(c.reste)} après frais</b>, contre ${e(c.loyerAn)} de loyers.`,
    ],
    versus: (c, e) => `Il faut ${c.seuil} nuits pour rattraper un loyer, soit un week-end sur deux et l'été. Mais compare sur dix ans : six années de nuits, puis quatre de bail classique.`,
    achat: (c, e) => `Le m² est à ${e(c.prixM2)}, raisonnable pour un port aussi visité. Le crédit dure 25 ans, l'autorisation six : vérifie que la mensualité passe aussi avec un simple loyer.`,
    ou: {
      titre: 'Du bassin <em>à la plage</em>', tag: 'Quartiers',
      texte: 'Tout tient dans une petite demi-heure de marche. Le vrai critère est la voiture : au centre, on ne se gare pas.',
      photos: [
        { img: 'honfleur-bassin', nom: 'Vieux Bassin', texte: 'Les hautes maisons d\'ardoise. La carte postale, avec le bruit des terrasses.' },
        { img: 'honfleur-catherine', nom: 'Sainte-Catherine', texte: 'L\'église en bois et les galeries. Escaliers raides : annonce-les.' },
        { img: 'honfleur-grace', nom: 'Côte de Grâce', texte: 'Sur la hauteur, au vert, avec vue sur l\'estuaire.' },
        { img: 'honfleur-butin', nom: 'Vers la plage du Butin', texte: 'Du calme, un jardin, une place pour la voiture.' },
      ],
    },
    temps: [
      { img: 'honfleur-printemps', mois: [4, 5], quand: 'Avril et mai', titre: 'Les longs week-ends', texte: 'Paris est à deux heures. Les ponts se vendent en trois nuits.' },
      { img: 'honfleur-marins', mois: [5], quand: 'Pentecôte, 16 et 17 mai 2027', titre: 'La Fête des Marins', texte: 'Bateaux décorés et bénédiction de la mer. Une tradition de plus de 160 ans.' },
      { img: 'honfleur-ete', mois: [7, 8], quand: 'Juillet et août', titre: 'L\'été au port', texte: '37 % des nuits de l\'ex-Basse-Normandie. Les familles combinent Honfleur et les plages.' },
      { img: 'honfleur-hiver', mois: [11, 12, 1, 2], quand: 'De novembre à février', titre: 'Les couples', texte: 'Un poêle, un bain, une bonne table à côté : l\'hiver se loue à deux.' },
    ],
    tempsSource: [{ t: 'Office de tourisme de Honfleur', u: 'https://www.ot-honfleur.fr/' }, EUROMOIS],
    regles: [
      ['Un particulier, un logement', 'Autorisation temporaire de trois ans, renouvelable une seule fois sur demande.'],
      ['Après six ans', 'Il faut compenser : transformer en logement un local de même surface, dans le même secteur.'],
      ['Une société, SCI comprise', 'Pas d\'autorisation temporaire. La compensation s\'impose dès le départ.'],
      ['Ta résidence principale', '120 jours par an, avec déclaration.'],
    ],
    reglesSource: HONFLEUR,
    idees: [
      ['Écris la date de fin sur ton plan de financement', 'Six ans après l\'accord, ton revenu change. Mieux vaut l\'avoir prévu que le découvrir.'],
      ['Offre une vraie place de parking', 'Même louée dans une résidence voisine. C\'est la phrase qui déclenche la réservation.'],
      ['Montre l\'escalier en photo', 'Les vieilles maisons sont étroites. Ceux qui réservent en le sachant ne s\'en plaignent pas.'],
    ],
    faq: (c, e) => [
      ['Peut-on louer via une SCI à Honfleur ?', 'Pas avec l\'autorisation temporaire : elle est réservée aux particuliers. Une SCI doit passer par la compensation.'],
      ['Combien rapporte un T2 à Honfleur ?', `Environ ${e(c.revenu)} par an, ${c.n} nuits à ${e(c.adr)}. Commission et ménage retirés, tu gardes ${e(c.reste)}.`],
      ['Que faire au bout de six ans ?', 'Compenser, passer au bail à l\'année ou au bail mobilité, ou reprendre le logement pour toi. Certains vendent à ce moment-là.'],
      ['Et si je travaille avec un autre propriétaire ?', 'L\'autorisation est personnelle. Elle ne se prête pas et ne se transmet pas avec le logement.'],
    ],
    sources: [airdna('normandy', 'honfleur', 'septembre 2026')],
  },

  Deauville: {
    insee: '14220', region: 'FRD1', plafond: 120, annonces: '1 023',
    description: (c, e) => `Un T2 à Deauville : ${e(c.revenu)} par an sur Airbnb, ${e(c.reste)} après frais. Autorisation dès la première nuit, festival, courses et prix d'achat.`,
    retenir: (c, e) => [
      `Une ville de <b>week-ends</b> : ${c.n} nuits louées par an, à ${e(c.adr)} en moyenne pour un T2.`,
      `Une résidence secondaire demande une autorisation <b>dès la première nuit</b>, pour trois ans.`,
      `Un achat à crédit s'<b>équilibre tout juste</b>. Les charges de copropriété font pencher la balance.`,
    ],
    versus: (c, e) => `Au-delà de ${c.seuil} nuits, la courte durée l'emporte. L'écart de ${e(Math.round((c.reste - c.loyerAn) / 100) * 100)} par an paie surtout une chose : pouvoir venir chez toi quand tu veux.`,
    achat: (c, e) => `${e(c.prixM2)} le m², presque le double de Honfleur à quinze kilomètres. Dans les belles résidences anciennes, demande le détail des charges : façade, ascenseur, gardien.`,
    ou: {
      titre: 'Les Planches, <em>les courses</em> ou la gare', tag: 'Quartiers',
      texte: 'Beaucoup de voyageurs arrivent de Paris en train, sans voiture. La distance à la gare est donc un vrai argument.',
      photos: [
        { img: 'deauville-planches', nom: 'Les Planches', texte: 'Les cabines aux noms d\'acteurs et les parasols de couleur.' },
        { img: 'deauville-centre', nom: 'Le centre', texte: 'Colombages, boutiques et marché. Tout à pied, même l\'hiver.' },
        { img: 'deauville-hippodrome', nom: 'La Touques', texte: 'Près de l\'hippodrome. Le secteur des amateurs de chevaux.' },
        { img: 'deauville-port', nom: 'Les ports', texte: 'Des appartements avec balcon sur les bateaux, face à Trouville.' },
      ],
    },
    temps: [
      { img: 'deauville-printemps', mois: [3, 4, 5], quand: 'De mars à mai', titre: 'Les échappées', texte: 'Deux nuits, du vendredi au dimanche. Un départ à 17 heures vaut de l\'or.' },
      { img: 'deauville-courses', mois: [7, 8], quand: 'Juillet et août', titre: 'Les courses et la plage', texte: 'Le grand meeting hippique occupe l\'été. Loue à la semaine.' },
      { img: 'deauville-festival', mois: [9], quand: 'Début septembre', titre: 'Le cinéma américain', texte: 'Du 4 au 13 septembre en 2026. Bloque la même période dès maintenant pour 2027.' },
      { img: 'deauville-hiver', mois: [11, 12, 1, 2], quand: 'De novembre à février', titre: 'La mer en manteau', texte: '15 % des nuits environ. Séminaires et couples prennent la relève, en semaine aussi.' },
    ],
    tempsSource: [{ t: 'Festival de Deauville', u: 'https://www.festival-deauville.com/en' }, EUROMOIS],
    regles: [
      ['Une résidence secondaire', 'Déclaration, numéro et autorisation de changement d\'usage, avant la première nuit.'],
      ['Trois ans, non cessible', 'L\'autorisation est accordée au demandeur. Un acheteur doit refaire la sienne.'],
      ['Ta résidence principale', 'Moins de 120 jours par an : une simple déclaration suffit. Au-delà, il faut l\'autorisation.'],
      ['La copropriété', 'Tu dois attester que le règlement de l\'immeuble ne s\'oppose pas à la location touristique.'],
    ],
    reglesSource: DEAUVILLE,
    idees: [
      ['Vise l\'horaire du train', 'Une arrivée calée sur les trains du vendredi soir, un départ après le déjeuner du dimanche. Le voyageur gagne presque une journée.'],
      ['Prépare un kit de plage', 'Quatre serviettes dédiées, un coupe-vent, un jeu. Ton linge de bain blanc te dira merci.'],
      ['Contacte les écuries', 'Pendant les ventes et les courses, propriétaires et entraîneurs cherchent calme et parking. Ils reviennent chaque année.'],
    ],
    faq: (c, e) => [
      ['Faut-il une autorisation pour louer sa résidence secondaire à Deauville ?', 'Oui, dès la première nuit. La demande se fait en ligne, sur le même site que la déclaration.'],
      ['Quel revenu pour un T2 à Deauville ?', `${e(c.revenu)} de recettes par an en moyenne, ${e(c.reste)} après la commission et le ménage.`],
      ['Un locataire peut-il louer sur Airbnb à Deauville ?', 'La mairie l\'envisage, avec l\'accord écrit du propriétaire joint à la demande.'],
      ['Deauville ou Trouville ?', 'Les deux villes se touchent, mais chacune a sa mairie et ses règles. Trouville est plus populaire, Deauville plus chère à l\'achat.'],
    ],
    sources: [airdna('normandy', 'deauville', 'août 2026')],
  },

  'Le Touquet': {
    insee: '62826', region: 'FRE1', plafond: 120, annonces: '1 293',
    description: (c, e) => `Un T2 au Touquet : ${e(c.revenu)} par an sur Airbnb, ${e(c.reste)} après frais. Limite de 120 jours, Enduropale 2027, forêt ou mer et prix d'achat.`,
    retenir: (c, e) => [
      `Depuis septembre 2025, une résidence secondaire se loue <b>120 jours par an au plus</b>.`,
      `Avec ce plafond, un T2 peut laisser jusqu'à <b>${e(c.plafond(120))}</b>, au tarif moyen.`,
      `La saison est la plus <b>étalée</b> de cette série : février et octobre comptent vraiment.`,
    ],
    versus: (c, e) => `Le loyer est dépassé à ${c.seuil} nuits, bien avant la limite. Les 120 jours sont donc largement suffisants : l'enjeu devient de choisir les meilleurs.`,
    achat: (c, e) => `${e(c.prixM2)} le m² : on paie la station, ses villas et sa forêt. La location ne couvre pas le crédit. Elle allège une maison que tu veux de toute façon.`,
    ou: {
      titre: 'Côté mer <em>ou côté forêt</em>', tag: 'Quartiers',
      texte: 'Deux clientèles se partagent la station. Celle de la plage vient à pied et regarde la vue. Celle de la forêt vient en voiture et regarde le jardin.',
      photos: [
        { img: 'touquet-digue', nom: 'La digue', texte: 'Les immeubles face au sable. Vue, ascenseur et local à vélos.' },
        { img: 'touquet-centre', nom: 'La rue Saint-Jean', texte: 'Boutiques et chocolatiers. Tout se fait sans voiture.' },
        { img: 'touquet-foret', nom: 'La forêt', texte: 'Villas anglo-normandes, golf et silence. Pour des familles entières.' },
        { img: 'touquet-canche', nom: 'La baie de Canche', texte: 'Sentiers, oiseaux et couchers de soleil, loin de l\'agitation.' },
      ],
    },
    temps: [
      { img: 'touquet-enduro', mois: [1], quand: '29 au 31 janvier 2027', titre: 'L\'Enduropale', texte: 'Les motos envahissent la plage. Prévois un endroit fermé pour le matériel et la boue.' },
      { img: 'touquet-printemps', mois: [4, 5, 6], quand: 'D\'avril à juin', titre: 'Les week-ends du Nord', texte: 'Lille, la Belgique et Paris se relaient. Deux nuits suffisent souvent.' },
      { img: 'touquet-ete', mois: [7, 8], quand: 'Juillet et août', titre: 'Chars à voile et châteaux', texte: '26 % des nuits de la région seulement : l\'été compte moins qu\'ailleurs.' },
      { img: 'touquet-automne', mois: [9, 10, 11], quand: 'De septembre à novembre', titre: 'Golf et grand air', texte: 'Les groupes d\'amis du golf arrivent avec leurs sacs. Donne la largeur du placard.' },
    ],
    tempsSource: [{ t: 'JDS, Enduropale 2027', u: 'https://www.jds.fr/actu/programme-de-l-enduropale-du-touquet-2027-horaires-des-courses-et-animations-au-touquet-paris-plage-1908678_A' }, EUROMOIS],
    regles: [
      ['Une résidence secondaire', 'Autorisation personnelle et 120 jours par an au maximum, pour un premier logement.'],
      ['Un deuxième logement', 'D\'après les sources que j\'ai pu lire, il exige une compensation : créer un logement ailleurs.'],
      ['Ta résidence principale', '120 jours également, sans changement d\'usage.'],
      ['À confirmer', 'Je n\'ai pas pu lire le texte officiel. Demande-le à la mairie avant de t\'engager.'],
    ],
    reglesSource: TOUQUET,
    idees: [
      ['Classe tes 120 jours', 'Note les week-ends et les vacances de toutes les zones, belges comprises, et vends les plus demandés d\'abord.'],
      ['Refuse les nuits à perte', 'Avec un plafond, chaque nuit bradée en remplace une bonne. Monte ton prix plancher.'],
      ['Traduis en anglais et en néerlandais', 'L\'Angleterre et la Belgique sont tout près. Un livret traduit te distingue de tes voisins.'],
    ],
    faq: (c, e) => [
      ['Combien de jours peut-on louer au Touquet ?', '120 jours par an, y compris pour une résidence secondaire selon le règlement appliqué depuis septembre 2025.'],
      ['Combien rapporte un T2 au Touquet ?', `L'annonce moyenne fait ${c.n} nuits et ${e(c.revenu)} de recettes. En s'arrêtant à 120 jours, il reste environ ${e(c.plafond(120))} après frais.`],
      ['La limite s\'applique-t-elle aux anciennes locations ?', 'Cela dépend de la date de ton autorisation. Seule la mairie peut te répondre sur ton cas.'],
      ['Peut-on louer pendant l\'Enduropale ?', 'Oui, et ces nuits comptent dans tes 120 jours. Demande une caution : le sable et la graisse voyagent avec les motards.'],
    ],
    sources: [{ t: 'AirDNA, 2026', u: 'https://www.airdna.co/vacation-rental-data/app/fr/hauts-de-france' }],
  },

  Carcassonne: {
    insee: '11069', region: 'FRJ1', plafond: 120, annonces: '1 939',
    description: (c, e) => `Un T2 à Carcassonne : ${e(c.revenu)} par an sur Airbnb, ${e(c.reste)} après frais, autant qu'un loyer. Achat à petit prix, Cité, festival et règles.`,
    retenir: (c, e) => [
      `Le <b>m² le moins cher</b> des études françaises : ${e(c.prixM2)}. Un T2 coûte autour de ${e(c.achat)}.`,
      `L'annonce moyenne laisse ${e(c.reste)}, <b>à peu près un loyer</b>. Il faut faire mieux que la moyenne.`,
      `Avec un crédit aussi léger, <b>la mensualité est couverte</b> dans les deux cas.`,
    ],
    versus: (c, e) => `Match nul : ${c.n} nuits louées en moyenne, ${c.seuil} pour égaler un loyer. Celui qui ouvre aussi d'avril à octobre passe devant. Celui qui n'ouvre que l'été ferait mieux de signer un bail.`,
    achat: (c, e) => `Environ ${e(c.mens)} de crédit par mois : c'est ici que l'entrée est la plus facile. Méfie-toi du revers. Dans la Bastide, un prix bas cache souvent une toiture, une façade ou un DPE à refaire.`,
    ou: {
      titre: 'La Cité d\'en haut, <em>la ville d\'en bas</em>', tag: 'Quartiers',
      texte: 'Tout le monde rêve des remparts. La plupart des voyageurs dorment en bas, et c\'est très bien ainsi.',
      photos: [
        { img: 'carcassonne-cite', nom: 'La Cité', texte: 'Dormir dans les remparts. Rare, magique, et sans voiture.' },
        { img: 'carcassonne-bastide', nom: 'La Bastide', texte: 'Les rues en damier, les Halles, la gare. Le bon rapport entre prix et services.' },
        { img: 'carcassonne-pont', nom: 'Au pied du Pont Vieux', texte: 'La vue sur la Cité illuminée le soir.' },
        { img: 'carcassonne-canal', nom: 'Le long du canal', texte: 'Le canal du Midi et ses cyclistes. Pense à l\'abri à vélos.' },
      ],
    },
    temps: [
      { img: 'carcassonne-printemps', mois: [4, 5, 6], quand: 'D\'avril à juin', titre: 'Les remparts sans la foule', texte: 'Les Espagnols à Pâques, les cyclistes ensuite.' },
      { img: 'carcassonne-festival', mois: [7], quand: '8 au 28 juillet 2027', titre: 'Le Festival', texte: 'Des concerts au théâtre de la Cité presque chaque soir.' },
      { img: 'carcassonne-feu', mois: [7], quand: '14 juillet', titre: 'L\'embrasement de la Cité', texte: 'L\'un des feux les plus courus de France. Une fenêtre bien tournée se loue des mois avant.' },
      { img: 'carcassonne-automne', mois: [9, 10, 11], quand: 'De septembre à novembre', titre: 'Les vignes', texte: 'Minervois et Corbières en couleurs. Propose une étape, pas seulement une nuit.' },
    ],
    tempsSource: [{ t: 'InfoConcert, festival 2027', u: 'https://www.infoconcert.com/' }, { t: 'Tourisme Occitanie', u: 'https://www.tourisme-occitanie.com/festival-de-carcassonne/carcassonne/fmaocci' }, EUROMOIS],
    regles: [
      ['Déclarer', 'Tout meublé de tourisme se déclare à la commune, et la taxe de séjour se télédéclare.'],
      ['Une résidence secondaire', 'Je n\'ai trouvé aucun règlement de changement d\'usage publié. Demande par écrit si ton adresse est concernée.'],
      ['Ta résidence principale', '120 jours par an, la règle nationale.'],
      ['Aux abords des remparts', 'Le secteur est protégé : volets, climatiseur ou enseigne demandent un accord avant travaux.'],
    ],
    reglesSource: { t: 'Carcassonne, déclaration et taxe de séjour', u: 'https://carcassonne.taxesejour.fr/portail/homepage-declaloc' },
    idees: [
      ['Fais dormir une nuit de plus', 'La Cité se visite en une demi-journée. Ajoute une fiche avec les châteaux cathares, Lagrasse et le canal.'],
      ['Garde un budget travaux', 'À ce prix d\'achat, dix mille euros bien placés, literie et isolation d\'abord, changent ta note plus que le quartier.'],
      ['Reste ouvert hors saison', 'De novembre à mars, vise les missions et les formations : un tarif au mois, sans ménage entre deux.'],
    ],
    faq: (c, e) => [
      ['Est-ce rentable d\'investir à Carcassonne ?', `Le prix joue pour toi : environ ${e(c.achat)} pour un T2, et une mensualité proche de ${e(c.mens)}. Mais ajoute les travaux, la taxe foncière et les charges avant de conclure.`],
      ['Combien rapporte un T2 à Carcassonne ?', `${e(c.revenu)} par an en moyenne pour ${c.n} nuits, soit ${e(c.reste)} après commission et ménage.`],
      ['Peut-on acheter dans la Cité ?', 'Très peu de logements s\'y vendent. Vérifie l\'accès, les livraisons et les travaux autorisés avant de tomber amoureux.'],
      ['Courte durée ou location classique ?', 'À revenu moyen égal, le bail classique demande moins de travail. La courte durée se défend si tu habites près et que tu ouvres au moins sept mois.'],
    ],
    sources: [airdna('occitania', 'carcassonne', '2026')],
  },

  'Saint-Tropez': {
    insee: '83119', region: 'FRL0', plafond: 120, annonces: '340',
    description: (c, e) => `Un T2 à Saint-Tropez : ${e(c.revenu)} par an sur Airbnb en ${c.n} nuits, ${e(c.reste)} après frais. Peu de nuits, prix élevés, achat difficile à rembourser.`,
    retenir: (c, e) => [
      `Le T2 moyen ne loue que <b>${c.n} nuits par an</b>, à ${e(c.adr)} la nuit.`,
      `<b>${c.seuil} nuits</b> valent une année de loyer. Un bon été suffit.`,
      `À ${e(c.prixM2)} le m², la location <b>ne rembourse pas</b> l'achat. Elle paie l'entretien.`,
    ],
    versus: (c, e) => `Quelques semaines d'été font mieux que douze mois de bail. C'est le modèle local : la maison sert à ses propriétaires, puis se loue quand ils n'y sont pas.`,
    achat: (c, e) => `Un T2 de 40 m² dépasse ${e(c.achat - c.achat % 10000)}. Il manque environ ${e(-Math.round(c.solde / 10) * 10)} chaque mois pour payer le crédit. Ce marché se décide avec du patrimoine, pas avec un tableau de rentabilité.`,
    ou: {
      titre: 'Le port, <em>la citadelle</em>, les plages', tag: 'Secteurs',
      texte: 'En août, une seule route mène au village. Selon l\'adresse, ton voyageur ira partout à pied, ou nulle part sans patience.',
      photos: [
        { img: 'tropez-port', nom: 'Le Vieux-Port', texte: 'Les yachts et les terrasses. Tard dans la nuit aussi.' },
        { img: 'tropez-ponche', nom: 'La Ponche', texte: 'L\'ancien quartier des pêcheurs, avec sa petite plage.' },
        { img: 'tropez-citadelle', nom: 'La Citadelle', texte: 'Au-dessus des toits, plus calme, et une vue qui se photographie seule.' },
        { img: 'tropez-pampelonne', nom: 'Vers Pampelonne', texte: 'Les villas et la grande plage, sur la commune voisine de Ramatuelle.' },
      ],
    },
    temps: [
      { img: 'tropez-bravades', mois: [5], quand: 'Mi-mai', titre: 'Les Bravades', texte: 'La fête du village, en costume et au son des mousquets. Préviens les dormeurs.' },
      { img: 'tropez-ete', mois: [7, 8], quand: 'Juillet et août', titre: 'Les semaines d\'or', texte: 'Sept nuits minimum, caution et inventaire signés. Pas de place à l\'improvisation.' },
      { img: 'tropez-voiles', mois: [9, 10], quand: 'Fin septembre', titre: 'Les Voiles', texte: 'Du 26 septembre au 4 octobre en 2026 : équipages et passionnés prolongent la saison.' },
      { img: 'tropez-hiver', mois: [11, 12, 1, 2, 3], quand: 'De novembre à mars', titre: 'Le village au repos', texte: 'Beaucoup d\'adresses ferment. Le bon moment pour repeindre et réparer.' },
    ],
    tempsSource: [{ t: 'Les Voiles de Saint-Tropez', u: 'https://www.lesvoilesdesaint-tropez.fr/en' }, { t: 'Office de tourisme, Bravades', u: 'https://www.sainttropeztourisme.com/fr/fiche/regate-des-bravades-7660588' }],
    regles: [
      ['Déclarer et collecter', 'La déclaration passe par le portail de la commune, avec la taxe de séjour.'],
      ['Une résidence secondaire', 'Aucun règlement de changement d\'usage trouvé en accès libre. Exige une réponse écrite de la mairie avant l\'achat.'],
      ['Ta résidence principale', '120 jours par an. Pas de vote connu de moi pour descendre à 90.'],
      ['Le règlement de copropriété', 'Dans les résidences de standing, il interdit parfois la location courte. Lis-le avant l\'offre.'],
    ],
    reglesSource: { t: 'Saint-Tropez, déclaration et taxe de séjour', u: 'https://sainttropez.taxesejour.fr/portail/homepage-declaloc' },
    idees: [
      ['Fais un contrat complet', 'À ce prix, conditions d\'annulation, caution et nombre d\'invités s\'écrivent. Les fêtes sont le premier risque.'],
      ['Donne l\'heure des bouchons', 'Arriver avant 10 heures ou après 20 heures change tout. Signale aussi les bateaux navettes du golfe.'],
      ['Vends septembre', 'Eau chaude, tables libres, Voiles à l\'horizon : c\'est le mois où un petit prix en moins remplit une semaine entière.'],
    ],
    faq: (c, e) => [
      ['Combien rapporte un appartement à Saint-Tropez ?', `L'annonce moyenne d'un T2 encaisse ${e(c.revenu)} par an, avec seulement ${c.n} nuits. Les villas jouent dans une autre catégorie.`],
      ['Pourquoi trouve-t-on des chiffres bien plus élevés ?', 'Ils incluent souvent les villas de tout le golfe. J\'ai retenu la moyenne la plus prudente, celle des annonces du village.'],
      ['Faut-il passer par une agence ?', 'Si tu vis loin, une présence sur place est presque obligatoire en été. Compare la commission et demande qui se déplace la nuit.'],
      ['Sainte-Maxime ou Cogolin, une alternative ?', 'Oui pour le budget d\'achat. On rejoint Saint-Tropez en bateau depuis Sainte-Maxime, un argument simple à écrire.'],
    ],
    sources: [airdna('default', 'saint-tropez', 'mai 2026')],
  },

  Courchevel: {
    insee: '73227', region: 'FRK2', plafond: 120, annonces: '1 310',
    description: (c, e) => `Un T2 à Courchevel : ${e(c.revenu)} par an sur Airbnb pour ${c.n} nuits, ${e(c.reste)} après frais. Une moyenne tirée par le luxe, étage par étage.`,
    retenir: (c, e) => [
      `Le <b>revenu le plus élevé</b> de toutes les études : ${e(c.revenu)} pour un T2.`,
      `Prudence : les chalets de luxe <b>tirent la moyenne</b> vers le haut. Un studio au Praz n'a rien à voir avec 1850.`,
      `La saison va du <b>4 décembre 2026 au 18 avril 2027</b>. Tout se joue là.`,
    ],
    versus: (c, e) => `${c.seuil} nuits pour égaler une année de loyer, soit moins de trois semaines de ski. La comparaison n'a presque pas de sens ici, sauf pour loger un saisonnier et dormir tranquille.`,
    achat: (c, e) => `Sur le papier, tout passe, même à ${e(c.prixM2)} le m². Ne t'y fie pas sans vérifier : prends les prix d'annonces comparables, au même étage et de la même taille, puis refais le calcul.`,
    ou: {
      titre: 'Une station, <em>quatre altitudes</em>', tag: 'Niveaux',
      texte: 'À Courchevel, l\'altitude dit le prix. Le même appartement change de clientèle en quelques virages.',
      photos: [
        { img: 'courchevel-1850', nom: 'Courchevel, à 1 850 m', texte: 'Palaces, boutiques et ski aux pieds. Le voyageur attend un service d\'hôtel.' },
        { img: 'courchevel-moriond', nom: 'Moriond, à 1 650 m', texte: 'Du soleil l\'après-midi et une ambiance de familles.' },
        { img: 'courchevel-village', nom: 'Village, à 1 550 m', texte: 'Accès direct au domaine et prix plus abordables.' },
        { img: 'courchevel-praz', nom: 'Le Praz, à 1 300 m', texte: 'Un vrai village, son lac et les tremplins de saut.' },
      ],
    },
    temps: [
      { img: 'courchevel-ouverture', mois: [12], quand: 'Dès le 4 décembre 2026', titre: 'L\'ouverture', texte: 'Les passionnés avant la foule. Un bon tarif de lancement ramène les premiers avis.' },
      { img: 'courchevel-fetes', mois: [12, 1], quand: 'Noël et janvier', titre: 'Les fêtes', texte: 'La période la plus chère. La clientèle étrangère prolonge souvent en janvier.' },
      { img: 'courchevel-fevrier', mois: [2, 3], quand: 'Février et mars', titre: 'Les familles', texte: 'Vacances scolaires par zone, forfait des 3 Vallées et cours de ski à réserver tôt.' },
      { img: 'courchevel-ete', mois: [7, 8], quand: 'Juillet et août', titre: 'L\'été des cyclistes', texte: 'Le col de la Loze attire les grimpeurs. Petit revenu, mais un logement qui respire.' },
    ],
    tempsSource: [{ t: 'Courchevel, dates de la saison', u: 'https://courchevel.com/' }],
    regles: [
      ['Déclarer', 'La mairie tient une page dédiée aux meublés et répond aux questions de numéro d\'enregistrement.'],
      ['Changement d\'usage', 'Je n\'ai trouvé aucune délibération qui l\'impose à Courchevel. Demande confirmation écrite.'],
      ['Ta résidence principale', '120 jours par an, la règle nationale.'],
      ['Résidence de tourisme', 'Beaucoup d\'appartements sont liés par un bail commercial à un exploitant : lis-le avant d\'acheter.'],
    ],
    reglesSource: { t: 'Mairie de Courchevel, meublés de tourisme', u: 'https://www.mairie-courchevel.com/services-et-infos-pratiques/tourisme-et-commerce/meubles-de-tourisme.html' },
    idees: [
      ['Annonce ton niveau dans le titre', 'Écris 1550 ou 1850 tout de suite. Une déception à l\'arrivée coûte plus cher qu\'une réservation manquée.'],
      ['Prévois le transfert', 'Un contact de chauffeur, l\'horaire du bus gratuit entre les niveaux, la dépose des bagages. Le reste suit.'],
      ['Réserve ton équipe de ménage en été', 'Les équipes signent leur hiver dès septembre. Après, il ne reste personne pour le samedi.'],
    ],
    faq: (c, e) => [
      ['Le chiffre de cette étude vaut-il pour un studio ?', `Non. Il s'agit d'une moyenne de station : ${e(c.revenu)} pour un T2 comprend des biens de très grand standing. Compte nettement moins pour un petit logement ancien.`],
      ['Quelle altitude choisir pour investir ?', 'Village et Le Praz demandent moins de capital. Moriond plaît aux familles. 1850 exige un niveau de prestation que peu de propriétaires peuvent tenir seuls.'],
      ['Combien de semaines dure la saison ?', `Un peu plus de dix-neuf, du 4 décembre 2026 au 18 avril 2027. En moyenne, un logement est proposé ${c.ouvert} nuits sur l'année.`],
      ['Peut-on louer à un saisonnier ?', 'Oui, et la demande est forte. Le revenu est plus bas, mais fixe, sans ménage hebdomadaire ni nuits vides.'],
    ],
    sources: [{ t: 'AirDNA, 2026', u: 'https://www.airdna.co/vacation-rental-data/app/fr/auvergne-rhone-alpes' }, { t: 'AirDNA, hiver 2025-2026', u: 'https://www.airdna.co/blog/cheapest-most-expensive-winter-destinations-europe' }],
  },

  'Val d\'Isère': {
    insee: '73304', region: 'FRK2', plafond: 120, annonces: '1 061',
    description: (c, e) => `Un T2 à Val d'Isère : ${e(c.revenu)} par an sur Airbnb en ${c.n} nuits, ${e(c.reste)} après frais. Marché en recul, achat très cher, règles et saisons.`,
    retenir: (c, e) => [
      `Peu de nuits, un prix fort : ${c.n} par an pour un T2, à <b>${e(c.adr)}</b> chacune.`,
      `Le marché <b>recule</b> : AirDNA compte 27 % d'annonces en moins en un an, et des revenus en baisse de 19 %.`,
      `À ${e(c.prixM2)} le m², c'est <b>l'achat le plus cher</b> de cette série.`,
    ],
    versus: (c, e) => `Quatre semaines de ski valent un an de loyer. Le logement moyen n'est ouvert que ${c.ouvert} nuits : les propriétaires gardent le reste pour eux.`,
    achat: (c, e) => `Il manque environ ${e(-Math.round(c.solde / 10) * 10)} par mois pour couvrir le crédit d'un T2. Pour s'approcher de l'équilibre, il faudrait ouvrir tout l'hiver, et accepter de skier ailleurs.`,
    ou: {
      titre: 'Skis aux pieds, <em>ou navette</em>', tag: 'Secteurs',
      texte: 'La navette gratuite relie les hameaux. Dis à quelle distance est l\'arrêt, en minutes et avec des chaussures de ski.',
      photos: [
        { img: 'valdisere-centre', nom: 'Le vieux village', texte: 'L\'église, la pierre, les commerces. La plus grosse demande.' },
        { img: 'valdisere-daille', nom: 'La Daille', texte: 'À l\'entrée de la station, au pied du funiculaire. Souvent moins cher.' },
        { img: 'valdisere-fornet', nom: 'Le Fornet', texte: 'Un hameau tranquille, sur la route du col de l\'Iseran.' },
        { img: 'valdisere-face', nom: 'Côté front de neige', texte: 'Vue sur la Face de Bellevarde, celle des champions.' },
      ],
    },
    temps: [
      { img: 'valdisere-criterium', mois: [12], quand: 'Mi-décembre', titre: 'La Coupe du monde', texte: 'Le Critérium de la Première Neige lance l\'hiver. Les équipes cherchent des lits simples.' },
      { img: 'valdisere-hiver', mois: [1, 2, 3], quand: 'De janvier à mars', titre: 'Le cœur de l\'hiver', texte: 'Britanniques et familles françaises se succèdent, du samedi au samedi.' },
      { img: 'valdisere-printemps', mois: [4], quand: 'Avril', titre: 'La neige de printemps', texte: 'L\'altitude tient la neige quand d\'autres ferment. Terrasse et soleil en première photo.' },
      { img: 'valdisere-ete', mois: [7, 8], quand: 'Juillet et août', titre: 'Le col de l\'Iseran', texte: 'Cyclistes et randonneurs. Un garage à vélos fermé fait la différence.' },
    ],
    tempsSource: [{ t: 'Critérium de la Première Neige', u: 'https://worldcup-valdisere.com/en/history' }],
    regles: [
      ['Déclarer en ligne', 'La commune a un portail pour la taxe de séjour et les demandes liées aux meublés.'],
      ['Une résidence secondaire', 'Le portail prévoit une demande de changement d\'usage. Je n\'ai pas trouvé la délibération : appelle la mairie avant tout.'],
      ['Ta résidence principale', '120 jours par an, sauf vote contraire que je n\'ai pas trouvé.'],
      ['Le DPE en altitude', 'Les appartements des années 1970 sont souvent mal notés. Le diagnostic se demande avant l\'offre, pas après.'],
    ],
    reglesSource: { t: 'Val d\'Isère, portail de déclaration', u: 'https://valdisere.taxesejour.fr/portail/homepage-declaloc' },
    idees: [
      ['Ouvre une semaine de plus', 'Une seule semaine d\'avril supplémentaire peut payer ta taxe foncière. Commence par là avant de baisser tes prix.'],
      ['Parle anglais dès le titre', 'La station est très britannique. Une annonce traduite par un humain inspire plus confiance.'],
      ['Mesure le trajet jusqu\'aux pistes', 'Filme-le, de la porte au premier télésiège. Trente secondes valent dix lignes de texte.'],
    ],
    faq: (c, e) => [
      ['Combien rapporte un T2 à Val d\'Isère ?', `En moyenne ${e(c.revenu)} de recettes et ${e(c.reste)} après frais, pour ${c.n} nuits louées sur ${c.ouvert} proposées.`],
      ['Pourquoi le revenu est-il si loin de Courchevel ?', 'Les logements y sont ouverts deux fois moins longtemps, et la part de très grand luxe est plus faible dans la moyenne.'],
      ['Le recul du marché est-il inquiétant ?', 'Moins d\'annonces, c\'est aussi moins de concurrence. Mais des revenus en baisse invitent à prévoir une marge avant d\'emprunter.'],
      ['Tignes est-elle une bonne alternative ?', 'Le domaine skiable est relié. Les prix d\'achat et les règles diffèrent : fais le même calcul pour les deux communes.'],
    ],
    sources: [airdna('auvergne-rhone-alpes', 'val-d-isere', 'juin 2026')],
  },
}
