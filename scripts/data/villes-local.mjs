// Contenu local VÉRIFIÉ pour les pages ville ménage / photographe
// (menage-lcd-{slug}, photographe-lcd-{slug}), injecté par
// scripts/inject-local-villes.mjs. Relevé en septembre 2026 : la
// réglementation et la taxe de séjour changent souvent, revérifier (et
// mettre à jour `verifie`) avant toute modification. Pas de tiret cadratin.
//
// Pour ajouter une ville : copier un bloc, vérifier chaque fait par
// recherche web, citer les sources, puis `node scripts/inject-local-villes.mjs`.

const ENREGISTREMENT = {
  label: "Guide pratique 2025 de la réglementation des meublés de tourisme (ministère)",
  url: 'https://www.ecologie.gouv.fr/sites/default/files/documents/25113_GuidePratique2025MeubleTourisme.pdf',
}
const TARIFS = {
  label: 'Service-Public : tarifs de la taxe de séjour par commune',
  url: 'https://entreprendre.service-public.gouv.fr/vosdroits/R46583',
}
const REGLES = {
  label: 'economie.gouv.fr : règles de location d’une résidence principale en meublé de tourisme',
  url: 'https://www.economie.gouv.fr/particuliers/impots-et-fiscalite/gerer-mon-impot-sur-le-revenu/location-meublee-de-tourisme-quelles-sont-les-regles-respecter-pour-sa-residence',
}

// « à Lyon », « au Mans », « aux Sables-d'Olonne » ; « de Lyon », « du Mans », « des Sables-d'Olonne »
export const aVille = v => /^Les\s/.test(v) ? `aux ${v.slice(4)}` : /^Le\s/.test(v) ? `au ${v.slice(3)}` : `à ${v}`
export const deVille = v => /^Les\s/.test(v) ? `des ${v.slice(4)}` : /^Le\s/.test(v) ? `du ${v.slice(3)}` : `de ${v}`

// Faits communs à toutes les villes où aucune règle locale plus stricte n'a
// été confirmée : on n'affirme jamais 90 jours ni un taux précis sans source.
const REG_NUM = "<strong>Numéro d'enregistrement</strong> à afficher sur chaque annonce : la loi Le Meur l'a généralisé au 20 mai 2026. Un téléservice national est annoncé ; en attendant, la mairie ou l'intercommunalité le délivre."
const REG_USAGE_GEN = "<strong>Résidence secondaire ou logement dédié :</strong> demandez en mairie si une autorisation de changement d'usage est exigée. Depuis la loi Le Meur, toute commune peut instaurer ce régime."
const reg120 = v => `<strong>Résidence principale : 120 nuits par an maximum</strong> (plafond national). La loi Le Meur permet à la commune de l'abaisser à 90 nuits : vérifiez la délibération en vigueur ${aVille(v)}.`
const taxeGen = v => `Logement non classé : un taux voté localement, <strong>entre 1 % et 5 % du prix HT de la nuitée par personne</strong>, dans la limite d'un plafond, plus une éventuelle taxe additionnelle départementale. Le tarif exact appliqué ${aVille(v)} figure dans la base officielle des tarifs par commune.`
const faqTaxeGen = v => `Pour un meublé non classé, le taux est voté localement <strong>entre 1 % et 5 % du prix HT de la nuitée par personne</strong>, dans la limite d'un plafond, plus une éventuelle taxe additionnelle départementale. Airbnb la collecte en général pour vous ; en réservation directe, vous la collectez et la reversez à la collectivité ${deVille(v)}.`
const faqPlafondGen = (v, suite) => `Le plafond national est de <strong>120 nuits par an</strong> pour une résidence principale louée en meublé de tourisme, et la loi Le Meur permet à la commune de l'abaisser à 90 nuits par délibération : vérifiez la règle en vigueur ${aVille(v)} auprès de la mairie avant de louer. ${suite || "Pour un logement qui n'est pas votre résidence principale, renseignez-vous sur une éventuelle autorisation de changement d'usage."}`

function ville(o) {
  return {
    ville: o.ville,
    verifie: 'septembre 2026',
    reglementation: [o.plafond || reg120(o.ville), o.usage || REG_USAGE_GEN, REG_NUM],
    taxe: o.taxe || taxeGen(o.ville),
    pics: o.pics,
    menage: o.menage,
    photo: o.photo,
    faqPlafond: o.faqPlafond || faqPlafondGen(o.ville, o.faqSuite),
    faqTaxe: o.faqTaxe || faqTaxeGen(o.ville),
    sources: [...(o.sources && o.sources.length ? o.sources : [REGLES]), ENREGISTREMENT, TARIFS, ...(o.evSources || [])],
  }
}

export const VILLES_LOCAL = {
  paris: {
    ville: 'Paris',
    verifie: 'septembre 2026',
    reglementation: [
      "<strong>Résidence principale : 90 nuits par an maximum</strong> (plafond abaissé par la loi Le Meur de novembre 2024), après déclaration en ligne auprès de la Ville de Paris.",
      "<strong>Résidence secondaire ou logement dédié : autorisation de changement d'usage avec compensation obligatoire avant la première nuit.</strong> Sans elle, l'amende civile peut atteindre 100 000 € par logement.",
      "<strong>Numéro d'enregistrement</strong> à afficher sur chaque annonce, via le téléservice national obligatoire au plus tard le 20 mai 2026.",
    ],
    taxe: "Logement non classé : <strong>5 % du prix HT de la nuitée par personne</strong>, dans la limite d'un plafond. À Paris s'ajoutent une taxe additionnelle départementale et, depuis 2024, une <strong>taxe additionnelle de 200 % au profit d'Île-de-France Mobilités</strong> : la note grimpe vite pour un logement non classé.",
    pics: [
      "Salon de l'Agriculture : du 21 février au 1er mars 2026 (Paris Expo Porte de Versailles)",
      "Fashion Week femme : du 2 au 10 mars, puis du 28 septembre au 6 octobre 2026",
      "Roland-Garros : du 24 mai au 7 juin 2026",
    ],
    menage: [
      "<strong>Moins de rotations, plus concentrées :</strong> avec 90 nuits par an sur les résidences principales, beaucoup d'hôtes louent surtout pendant les pics. Réservez votre équipe plusieurs semaines avant les grandes dates.",
      "<strong>Logistique parisienne :</strong> stationnement rare et cher, immeubles anciens souvent sans ascenseur. Une équipe qui se déplace en transports et travaille avec une blanchisserie qui collecte et livre le linge gagne un temps précieux.",
      "<strong>Clients récurrents côté pros :</strong> les logements dédiés à la location avec changement d'usage (et les conciergeries qui les gèrent) tournent toute l'année. Ce sont les contrats les plus réguliers.",
    ],
    photo: [
      "<strong>La lumière est le vrai défi :</strong> étages bas, cours intérieures, rues étroites. Shootez au moment où la pièce principale reçoit le plus de jour, et gardez un éclairage chaud pour les pièces aveugles.",
      "<strong>Ce qui fait cliquer :</strong> une vue sur les toits ou un monument, un balcon, les moulures et le parquet d'un immeuble ancien. Si vous l'avez, c'est la photo de couverture.",
      "<strong>Timing :</strong> faites les photos avant les pics (printemps, Roland-Garros, Fashion Week) pour que l'annonce soit prête quand la demande monte.",
    ],
    faqPlafond: "À Paris, une résidence principale peut être louée en meublé de tourisme <strong>90 nuits par an maximum</strong>, après déclaration auprès de la Ville. Au-delà, ou pour un logement qui n'est pas votre résidence principale, il faut une autorisation de changement d'usage avec compensation, sous peine d'une amende civile pouvant atteindre 100 000 €.",
    faqTaxe: "Pour un meublé non classé, la taxe de séjour est de <strong>5 % du prix HT de la nuitée par personne</strong>, dans la limite d'un plafond, auxquels s'ajoutent à Paris une taxe additionnelle départementale et une taxe additionnelle de 200 % au profit d'Île-de-France Mobilités depuis 2024. Airbnb la collecte en général pour vous ; en réservation directe, c'est à vous de la collecter et de la reverser.",
    sources: [
      { label: 'Chambre des notaires de Paris : location meublée touristique', url: 'https://paris.notaires.fr/fr/actualites/location-meublee-touristique-de-nouvelles-regles-administratives-et-fiscales-apprehender' },
      { label: 'Service-Public : évolution en 2026 de la taxe de séjour à Paris', url: 'https://entreprendre.service-public.gouv.fr/actualites/A17929' },
      ENREGISTREMENT,
      { label: 'Paris je t’aime : grands événements', url: 'https://parisjetaime.com/eng/convention/article/top-events-paris-a1210' },
    ],
  },

  lyon: {
    ville: 'Lyon',
    verifie: 'septembre 2026',
    reglementation: [
      "<strong>Résidence principale : 90 jours par an maximum depuis 2026</strong> (la Ville de Lyon a abaissé le plafond de 120 à 90 jours en juin 2025), après déclaration en ligne.",
      "<strong>Logement qui n'est pas votre résidence principale : autorisation de changement d'usage préalable.</strong> Le numéro d'enregistrement ne vaut pas autorisation.",
      "<strong>Numéro d'enregistrement</strong> à afficher sur chaque annonce, via le téléservice national obligatoire au plus tard le 20 mai 2026.",
    ],
    taxe: "Logement non classé : <strong>5 % du prix HT de la nuitée par personne</strong>, dans la limite d'un plafond fixé par la Métropole de Lyon, à déclarer <strong>chaque trimestre</strong> sur le portail de la Métropole (au plus tard le 20 du mois qui suit le trimestre) quand vous la collectez vous-même.",
    pics: [
      "Fête des Lumières : du 5 au 8 décembre 2026, le pic de l'année",
      "Salons et congrès à Eurexpo et à la Cité Internationale, plus un fort tourisme d'affaires en semaine",
    ],
    menage: [
      "<strong>La Fête des Lumières se prépare tôt :</strong> quatre soirs, des check-in et check-out enchaînés, et toutes les équipes sollicitées en même temps. Bloquez vos créneaux dès l'automne.",
      "<strong>Rythme affaires :</strong> le tourisme d'affaires crée des séjours courts en semaine, donc des turnovers en milieu de semaine, pas seulement le dimanche.",
      "<strong>Avec 90 jours par an sur les résidences principales,</strong> la demande régulière vient surtout des logements dédiés à la location et des conciergeries qui les gèrent.",
    ],
    photo: [
      "<strong>Ce qui fait cliquer :</strong> une vue sur Fourvière, la Saône ou le Rhône, les pierres et plafonds à la française du Vieux-Lyon et des pentes de la Croix-Rousse.",
      "<strong>Pensez aux voyageurs d'affaires :</strong> montrez clairement le bureau, le wifi, la proximité des transports. C'est ce qu'ils cherchent en premier.",
      "<strong>Timing :</strong> mettez vos photos à jour avant l'automne pour que l'annonce soit prête pour la Fête des Lumières.",
    ],
    faqPlafond: "Depuis 2026, une résidence principale à Lyon peut être louée en meublé de tourisme <strong>90 jours par an maximum</strong> (contre 120 auparavant), après déclaration en ligne. Pour un logement qui n'est pas votre résidence principale, une autorisation de changement d'usage est nécessaire avant de louer.",
    faqTaxe: "Pour un meublé non classé, la taxe de séjour est de <strong>5 % du prix HT de la nuitée par personne</strong>, dans la limite d'un plafond fixé par la Métropole de Lyon. Airbnb la collecte en général pour vous ; en réservation directe, vous la collectez et la déclarez chaque trimestre sur le portail de la Métropole.",
    sources: [
      { label: 'Ville de Lyon : déclarer un meublé de tourisme', url: 'https://www.lyon.fr/demarche/logement-habitat/declarer-un-meuble-de-tourisme' },
      { label: 'Métropole de Lyon : portail de la taxe de séjour', url: 'https://taxe-sejour.grandlyon.com/' },
      ENREGISTREMENT,
      { label: 'Ville de Lyon : dates de la Fête des Lumières 2026', url: 'https://www.fetedeslumieres.lyon.fr/en/page/dates-and-opening-hours' },
    ],
  },

  bordeaux: {
    ville: 'Bordeaux',
    verifie: 'septembre 2026',
    reglementation: [
      "<strong>Résidence principale : 90 jours par an maximum depuis le 1er janvier 2026</strong> dans la commune de Bordeaux, en dessous du plafond national de 120 jours.",
      "<strong>Résidence secondaire ou logement dédié : autorisation de changement d'usage avec compensation</strong> (création d'un logement équivalent remis sur le marché).",
      "<strong>Numéro d'enregistrement</strong> à afficher sur chaque annonce, via le téléservice national obligatoire au plus tard le 20 mai 2026.",
    ],
    taxe: "Logement non classé : <strong>5 % du prix HT de la nuitée par personne</strong>, dans la limite d'un plafond fixé par Bordeaux Métropole, à déclarer sur le portail de la taxe de séjour de la Métropole quand vous la collectez vous-même.",
    pics: [
      "Week-end des Grands Crus et 10 ans de la Cité du Vin : début juin 2026",
      "Saison des vendanges en septembre et octobre, avec les visites de châteaux",
      "Bordeaux Fête le Vin fait une pause en 2026 et revient du 7 au 11 juillet 2027",
    ],
    menage: [
      "<strong>Une saison qui s'étire :</strong> printemps, été puis vendanges. Les équipes les plus demandées sont réservées dès mai : anticipez.",
      "<strong>Logements en pierre du XVIIIe :</strong> sols anciens, escaliers, parfois pas d'ascenseur. Prévoyez le temps et le matériel adaptés dans le devis.",
      "<strong>Avec 90 jours par an sur les résidences principales</strong> et la compensation exigée pour les autres, la demande régulière vient surtout des logements autorisés et des conciergeries.",
    ],
    photo: [
      "<strong>Ce qui fait cliquer :</strong> la pierre blonde des façades, les balcons en fer forgé, les parquets anciens, une vue sur les quais ou la Garonne.",
      "<strong>L'univers du vin :</strong> une photo d'ambiance (table dressée, verres, carte des vignobles proches) parle directement aux voyageurs qui viennent pour l'œnotourisme.",
      "<strong>Timing :</strong> faites les photos au printemps, avant la saison, avec la lumière chaude de fin de journée sur la pierre.",
    ],
    faqPlafond: "Depuis le 1er janvier 2026, une résidence principale à Bordeaux peut être louée en meublé de tourisme <strong>90 jours par an maximum</strong>. Pour une résidence secondaire ou un logement dédié, il faut une autorisation de changement d'usage avec compensation.",
    faqTaxe: "Pour un meublé non classé, la taxe de séjour est de <strong>5 % du prix HT de la nuitée par personne</strong>, dans la limite d'un plafond fixé par Bordeaux Métropole. Airbnb la collecte en général pour vous ; en réservation directe, vous la collectez et la déclarez sur le portail de la Métropole.",
    sources: [
      { label: 'Ville de Bordeaux : location touristique, le guide des propriétaires', url: 'https://www.bordeaux.fr/location-touristique-bordeaux--guide-proprietaires' },
      { label: 'Bordeaux Métropole : portail de la taxe de séjour', url: 'https://taxedesejour.bordeaux-metropole.fr/' },
      ENREGISTREMENT,
      { label: 'Bordeaux Fête le Vin : programme et prochaine édition', url: 'https://blog.ruedesvignerons.com/guide-des-destinations/bordeaux-fete-le-vin/' },
    ],
  },

  annecy: ville({
    ville: 'Annecy',
    usage: "<strong>Autre logement : changement d'usage avec compensation</strong> dans le Grand Annecy (création d'un logement équivalent dans le même secteur). La résidence principale louée dans la limite du plafond en est dispensée.",
    faqSuite: "Pour un autre logement, le Grand Annecy exige une autorisation de changement d'usage avec compensation, ce qui rend l'opération très coûteuse pour un particulier.",
    pics: [
      "Festival international du film d'animation, chaque année en juin",
      "Fête du Lac, début août : la soirée la plus demandée de l'été",
      "Hiver : voyageurs en route vers les stations des Aravis",
    ],
    menage: [
      "<strong>Un été très concentré :</strong> juillet et août autour du lac, avec des changements de voyageurs le samedi. Une équipe capable d'enchaîner plusieurs logements le même jour est précieuse.",
      "<strong>Deux jeux de linge par lit :</strong> en août, les blanchisseries du bassin sont très sollicitées. Un stock d'avance évite les retards entre deux séjours.",
      "<strong>Vieille ville :</strong> rues piétonnes et parkings payants le long du Thiou. Intégrez le temps d'accès dans le tarif.",
    ],
    photo: [
      "<strong>Ce qui fait cliquer :</strong> une vue sur le lac ou sur les montagnes (Tournette, Semnoz), un balcon, une terrasse. Si vous l'avez, c'est la photo de couverture.",
      "<strong>Le lac au petit matin :</strong> eau calme et lumière douce. Programmez la séance tôt pour les vues extérieures.",
      "<strong>Deux saisons :</strong> une photo d'été (baignade, vélo autour du lac) et une d'hiver (cheminée, proximité des pistes) pour vendre toute l'année.",
    ],
    sources: [
      { label: "Ville d'Annecy : déclaration des meublés de tourisme", url: 'https://www.annecy.fr/annuaires/catalogue-des-demarches/detail/declaration-prealable-dhebergement-meubles-de-tourisme' },
    ],
  }),

  nice: ville({
    ville: 'Nice',
    plafond: "<strong>Résidence principale : 90 nuits par an maximum depuis le 1er janvier 2026</strong> (délibération du conseil municipal du 23 mai 2025).",
    usage: "<strong>Résidence secondaire ou logement dédié : changement d'usage avec compensation obligatoire</strong> (règle du « un pour un » : un local transformé en logement pour chaque logement loué aux touristes).",
    faqPlafond: "Depuis le 1er janvier 2026, une résidence principale à Nice peut être louée en meublé de tourisme <strong>90 nuits par an maximum</strong>. Pour une résidence secondaire, il faut une autorisation de changement d'usage avec compensation obligatoire.",
    pics: [
      "Carnaval de Nice, chaque année en février",
      "Été : saison balnéaire de juin à septembre",
      "Congrès et salons au palais Acropolis toute l'année",
    ],
    menage: [
      "<strong>Clients réguliers :</strong> avec 90 nuits pour les résidences principales, la demande stable vient des logements autorisés avec compensation, souvent gérés par des conciergeries. Ce sont les contrats à viser.",
      "<strong>Sable et sel :</strong> serviettes de plage, sable dans les douches, sel sur les baies vitrées. Prévoyez vitres et terrasse à chaque passage en été.",
      "<strong>Vieux-Nice :</strong> ruelles piétonnes, immeubles sans ascenseur. Une équipe à pied avec chariot et un point de dépôt du linge gagne du temps.",
    ],
    photo: [
      "<strong>Ce qui fait cliquer :</strong> la mer depuis le balcon, la Promenade des Anglais, les façades ocre et les volets du Vieux-Nice.",
      "<strong>Lumière de la Côte :</strong> évitez midi en plein été, trop dur. La fin d'après-midi réchauffe les façades et la mer.",
      "<strong>Montrez la clim et l'extérieur :</strong> en été, c'est ce que les voyageurs filtrent en premier. Une photo claire répond à la question avant qu'on la pose.",
    ],
    sources: [
      { label: "Métropole Nice Côte d'Azur : logements en meublés touristiques", url: 'https://www.nicecotedazur.org/services/logement/autorisations-de-changements-dusage/logements-en-meubles-touristiques/' },
    ],
  }),

  strasbourg: ville({
    ville: 'Strasbourg',
    plafond: "<strong>Résidence principale : 120 nuits par an maximum</strong> (plafond national, que Strasbourg n'avait pas abaissé à 90 à ma dernière vérification : surveillez les annonces de la Ville).",
    usage: "<strong>Autre logement : autorisation de changement d'usage</strong> à demander à la Ville avant de louer.",
    pics: [
      "Marché de Noël, de fin novembre à fin décembre : le pic de l'année",
      "Sessions plénières du Parlement européen, environ une semaine par mois",
      "Été : visiteurs de la Petite France et de la Route des vins",
    ],
    menage: [
      "<strong>Décembre, le mois critique :</strong> le marché de Noël remplit la ville pendant des semaines. Réservez votre équipe dès septembre.",
      "<strong>Semaines de session :</strong> les pros du Parlement arrivent le lundi et repartent le jeudi. Prévoyez des turnovers en milieu de semaine.",
      "<strong>Grande-Île piétonne :</strong> le centre est largement fermé aux voitures. Prévoyez accès et stationnement dans le devis.",
    ],
    photo: [
      "<strong>Ce qui fait cliquer :</strong> les colombages de la Petite France, une vue sur la cathédrale, les poutres apparentes.",
      "<strong>Une photo d'hiver :</strong> une ambiance chaleureuse (lumières chaudes, plaid) aide à vendre décembre, le mois le plus cher.",
      "<strong>Voyageurs d'affaires :</strong> bureau, wifi et temps d'accès au tram et au quartier européen dans la légende.",
    ],
    sources: [
      { label: 'Strasbourg.eu : changement d’usage et meublé de tourisme', url: 'https://www.strasbourg.eu/activite-pro-ou-meuble-de-tourisme' },
      { label: 'Ville et Eurométropole de Strasbourg : taxe de séjour', url: 'https://taxedesejourems.strasbourg.eu/' },
    ],
  }),

  biarritz: ville({
    ville: 'Biarritz',
    usage: "<strong>Autre logement : changement d'usage avec compensation</strong>, comme dans les 24 communes en zone tendue de la Communauté Pays Basque (création d'un logement au moins équivalent). La résidence principale louée dans la limite du plafond en est dispensée.",
    faqSuite: "Pour un autre logement, la Communauté Pays Basque impose le principe de compensation : il faut remettre sur le marché un logement au moins équivalent.",
    pics: [
      "Été : plages et surf de juillet à fin août",
      "Printemps et automne : saison du surf et des séminaires",
      "Fêtes de Bayonne toutes proches, fin juillet",
    ],
    menage: [
      "<strong>Du sable partout :</strong> planches, combinaisons, serviettes. Un aspirateur puissant et un passage sur la douche extérieure à chaque rotation.",
      "<strong>Humidité océanique :</strong> aérez, contrôlez joints et moisissures des salles de bain à chaque passage en saison.",
      "<strong>Samedis d'août :</strong> les départs et arrivées sur la côte basque rallongent les trajets. Planifiez des créneaux larges entre deux logements.",
    ],
    photo: [
      "<strong>Ce qui fait cliquer :</strong> une vue sur l'océan, la Grande Plage, le phare ou le Rocher de la Vierge.",
      "<strong>Ciel changeant :</strong> la lumière atlantique varie vite. Gardez une séance souple et shootez dès qu'une éclaircie arrive.",
      "<strong>Le surf comme argument :</strong> rack à planches, douche extérieure, local : montrez-les, les surfeurs filtrent là-dessus.",
    ],
    sources: [
      { label: 'Communauté Pays Basque : louer un meublé de tourisme', url: 'https://www.communaute-paysbasque.fr/logement-et-urbanisme/la-location-dun-meuble-de-tourisme-au-pays-basque' },
      { label: 'Ville de Biarritz : règlement des locations saisonnières', url: 'https://www.biarritz.fr/mes-demarches-desmartxak/location-touristique/reglement-des-locations-saisonnieres' },
    ],
  }),

  'la-rochelle': ville({
    ville: 'La Rochelle',
    usage: "<strong>Autre logement : changement d'usage encadré par l'Agglo.</strong> Compensation obligatoire aux Minimes, en centre-ville et au Gabut, et 3 autorisations temporaires au maximum par propriétaire dans les communes en zone tendue.",
    faqSuite: "Pour un autre logement, l'Agglo exige une autorisation de changement d'usage, avec compensation obligatoire aux Minimes, en centre-ville et au Gabut.",
    pics: [
      "Francofolies, chaque année en juillet",
      "Grand Pavois, salon nautique à flot, en fin d'été",
      "Été : l'île de Ré et les plages à proximité",
    ],
    menage: [
      "<strong>Francofolies et été :</strong> plusieurs soirs d'affilée complets, avec des départs tôt. Calez vos créneaux de juillet dès le printemps.",
      "<strong>Vent et air marin :</strong> sel sur les vitres, sable rapporté de Ré. Vitres et sols dans chaque prestation d'été.",
      "<strong>Vieux-Port et centre :</strong> rues à arcades et stationnement limité. Intégrez la logistique dans le devis.",
    ],
    photo: [
      "<strong>Ce qui fait cliquer :</strong> les tours du Vieux-Port, les arcades, la pierre claire, une vue sur les bateaux.",
      "<strong>Fin de journée :</strong> la lumière atlantique dore la pierre de la ville. C'est le bon créneau.",
      "<strong>Montrez les vélos :</strong> La Rochelle se visite à vélo. Un local ou des vélos fournis méritent une photo.",
    ],
    sources: [
      { label: 'Agglo La Rochelle : meublés de tourisme', url: 'https://www.agglo-larochelle.fr/meubles-de-tourisme' },
    ],
  }),

  marseille: ville({
    ville: 'Marseille',
    plafond: "<strong>Résidence principale : 90 nuits par an maximum depuis le 1er janvier 2026</strong> (contre 120 auparavant). Dépassement : amende civile jusqu'à 15 000 €.",
    usage: "<strong>Autre logement : changement d'usage avec compensation obligatoire</strong>, selon le cadre local. Peu de demandes sont accordées.",
    faqPlafond: "Depuis le 1er janvier 2026, une résidence principale à Marseille peut être louée en meublé de tourisme <strong>90 nuits par an maximum</strong>, sous peine d'une amende civile pouvant atteindre 15 000 €. Pour un autre logement, il faut une autorisation de changement d'usage avec compensation.",
    pics: [
      "Été : saison balnéaire et calanques",
      "Escales de croisière au printemps et en été",
      "Concerts et matchs au stade Vélodrome",
    ],
    menage: [
      "<strong>Clients réguliers :</strong> avec 90 jours et la compensation, les contrats stables viennent des logements autorisés et des conciergeries qui les gèrent.",
      "<strong>Chaleur :</strong> en été, passez tôt, vérifiez la clim et les moustiquaires, fermez les volets au départ.",
      "<strong>Circulation :</strong> les trajets entre quartiers sont longs. Regroupez vos logements par secteur (Vieux-Port, Endoume, Joliette).",
    ],
    photo: [
      "<strong>Ce qui fait cliquer :</strong> une vue sur le Vieux-Port, Notre-Dame de la Garde ou la mer, une terrasse sur les toits.",
      "<strong>Lumière méditerranéenne :</strong> intense à midi. Visez le matin ou la fin d'après-midi pour éviter les contrastes.",
      "<strong>Nommez le quartier :</strong> les voyageurs cherchent un secteur (Panier, Vallon des Auffes, Cours Julien). Montrez-le en photo et en légende.",
    ],
    sources: [
      { label: 'Ville de Marseille : changements d’usage', url: 'https://www.marseille.fr/logement-urbanisme/logement/changements-d-usage' },
      { label: 'France Bleu : Marseille limite à 90 jours', url: 'https://www.francebleu.fr/infos/economie-social/airbnb-90-jours-de-location-de-residence-principale-marseille-serre-la-vis-sur-les-meubles-touristiques-9173181' },
    ],
  }),

  toulouse: ville({
    ville: 'Toulouse',
    usage: "<strong>Autre logement : changement d'usage avec compensation</strong>, sauf dérogation : un particulier peut obtenir jusqu'à 2 autorisations sans compensation sur la commune.",
    faqSuite: "Pour un autre logement, il faut une autorisation de changement d'usage, avec compensation au-delà de 2 autorisations par particulier.",
    pics: [
      "Tourisme d'affaires toute l'année (aéronautique, spatial)",
      "Matchs du Stade Toulousain",
      "Congrès et salons au MEETT, le parc des expositions",
    ],
    menage: [
      "<strong>Rythme affaires :</strong> arrivées le lundi, départs le jeudi ou le vendredi. Les turnovers tombent en semaine plus que le week-end.",
      "<strong>Missions longues :</strong> les pros de l'aéronautique restent souvent plusieurs semaines. Proposez un ménage hebdomadaire en cours de séjour.",
      "<strong>Étés chauds :</strong> vérifiez clim et ventilateurs, aérez tôt le matin.",
    ],
    photo: [
      "<strong>Ce qui fait cliquer :</strong> la brique rose, une vue sur la Garonne, le Capitole ou les toits.",
      "<strong>Voyageurs pros :</strong> un bureau bien éclairé, le wifi, le temps d'accès au métro et à la zone aéroportuaire.",
      "<strong>Fin de journée :</strong> la brique prend une teinte orangée magnifique. Shootez les extérieurs à ce moment-là.",
    ],
    sources: [
      { label: 'Toulouse Métropole : louer en meublé de tourisme', url: 'https://metropole.toulouse.fr/demarches/louer-un-local-meuble-pour-du-tourisme-ou-de-courtes-durees' },
    ],
  }),

  montpellier: ville({
    ville: 'Montpellier',
    plafond: "<strong>Résidence principale : 90 nuits par an maximum depuis le 1er janvier 2026</strong> (délibération du conseil municipal d'octobre 2025).",
    usage: "<strong>Autre logement : changement d'usage limité à 4 ans</strong>, sans renouvellement automatique, et quota de 770 meublés dans l'Écusson, déjà atteint.",
    faqPlafond: "Depuis le 1er janvier 2026, une résidence principale à Montpellier peut être louée en meublé de tourisme <strong>90 nuits par an maximum</strong>. Pour un autre logement, il faut une autorisation de changement d'usage, et le quota de l'Écusson est atteint.",
    pics: [
      "Été : plages de Palavas et Carnon à une vingtaine de minutes",
      "Festival Montpellier Danse, en juin et juillet",
      "Rentrée universitaire en septembre : étudiants et parents",
    ],
    menage: [
      "<strong>Écusson sous quota :</strong> aucune nouvelle autorisation tant que le plafond est atteint. Les logements déjà autorisés sont les clients à fidéliser.",
      "<strong>Retour de plage :</strong> en été, beaucoup de voyageurs font l'aller-retour vers la mer. Sols et douches demandent plus de temps.",
      "<strong>Chaleur :</strong> passages tôt le matin, contrôle de la clim, volets fermés au départ pour garder le logement frais.",
    ],
    photo: [
      "<strong>Ce qui fait cliquer :</strong> les ruelles de l'Écusson, la place de la Comédie, une terrasse, une piscine en résidence.",
      "<strong>La mer en légende :</strong> dites combien de minutes jusqu'à la plage et comment y aller (tram, parking).",
      "<strong>Lumière :</strong> très forte à midi en été. Shootez le matin pour des blancs propres.",
    ],
    sources: [
      { label: 'Montpellier : changement d’usage des locaux d’habitation', url: 'https://www.montpellier.fr/en/daily-life/living-here/housing/change-dusage-of-dwelling-spaces' },
      { label: 'Plan Immobilier : la réglementation à Montpellier', url: 'https://www.plan-immobilier.fr/actualites-immobilieres/locations-touristiques-la-reglementation-a-montpellier' },
    ],
  }),

  nantes: ville({
    ville: 'Nantes',
    plafond: "<strong>Résidence principale : 120 nuits par an maximum</strong> : Nantes a choisi de ne pas abaisser le plafond à 90 à ce jour.",
    usage: "<strong>Résidence secondaire : autorisation de changement d'usage préalable</strong> auprès de Nantes Métropole.",
    faqPlafond: "À Nantes, une résidence principale peut être louée en meublé de tourisme <strong>120 nuits par an maximum</strong> : la Ville n'a pas abaissé ce plafond à 90 à ce jour. Pour une résidence secondaire, une autorisation de changement d'usage est nécessaire avant de louer.",
    pics: [
      "Le Voyage à Nantes, parcours d'art de juillet à fin août",
      "La Folle Journée, festival de musique classique fin janvier ou début février",
      "Congrès et salons toute l'année",
    ],
    menage: [
      "<strong>L'été du Voyage à Nantes :</strong> touristes à la semaine, changements le week-end. Réservez vos créneaux dès mai.",
      "<strong>Hiver affaires :</strong> hors saison, surtout des séjours pros en semaine. Proposez des créneaux en milieu de semaine.",
      "<strong>Tram et vélo :</strong> entre le centre et l'île de Nantes, ils vont souvent plus vite que la voiture d'un logement à l'autre.",
    ],
    photo: [
      "<strong>Ce qui fait cliquer :</strong> une vue sur la Loire, le château des ducs de Bretagne, le quartier Graslin, le tuffeau.",
      "<strong>Légende :</strong> citez la ligne verte du Voyage à Nantes ou les Machines de l'île si elles sont proches. C'est ce que cherchent les touristes.",
      "<strong>Ciel nantais :</strong> lumière souvent douce et grise. Allumez les lampes chaudes et exposez bien l'intérieur.",
    ],
    sources: [
      { label: 'Nantes Métropole : changement d’usage d’un logement', url: 'https://metropole.nantes.fr/mes-services-mon-quotidien/connaitre-les-demarches-relatives-au-changement-d-usage-d-un-logement' },
      { label: 'Nantes Métropole : enregistrer un meublé de tourisme', url: 'https://metropole.nantes.fr/mes-services-mon-quotidien/enregistrer-un-meuble-de-tourisme-ou-une-chambre-d-hote' },
    ],
  }),

  lille: ville({
    ville: 'Lille',
    plafond: "<strong>Résidence principale : 120 nuits par an maximum</strong> (plafond national, que Lille n'avait pas abaissé à 90 à ma dernière vérification).",
    usage: "<strong>Autre logement :</strong> une autorisation de changement d'usage peut être exigée. Les règles sont précisées par la Métropole européenne de Lille.",
    pics: [
      "Braderie de Lille, le premier week-end de septembre : le pic de l'année",
      "Marché de Noël, de fin novembre à fin décembre",
      "Voyageurs d'affaires venus de Paris, Londres et Bruxelles, salons à Lille Grand Palais",
    ],
    menage: [
      "<strong>La Braderie :</strong> tout se loue le même week-end, avec des départs le dimanche soir et le lundi. Bloquez vos équipes des mois à l'avance.",
      "<strong>Séjours éclairs :</strong> une ou deux nuits en semaine près des gares. Prévoyez des passages rapides et bien rodés.",
      "<strong>Vieux-Lille :</strong> pavés, rues étroites, stationnement cher. Organisez les passages à pied ou à vélo cargo.",
    ],
    photo: [
      "<strong>Ce qui fait cliquer :</strong> les briques et façades flamandes du Vieux-Lille, la Grand-Place, les poutres et cheminées.",
      "<strong>Lumière du Nord :</strong> ciel souvent couvert. Choisissez les heures les plus claires et gardez un éclairage chaud.",
      "<strong>Les gares en légende :</strong> indiquez le temps à pied jusqu'à Lille-Flandres ou Lille-Europe, argument clé pour les pros.",
    ],
    sources: [
      { label: 'Métropole européenne de Lille : meublés de tourisme', url: 'https://www.lillemetropole.fr/meubles-de-tourisme' },
    ],
  }),

  'aix-en-provence': ville({
    ville: 'Aix-en-Provence',
    usage: "<strong>Autre logement : autorisation de changement d'usage à obtenir avant de louer</strong>, puis déclaration du meublé.",
    faqSuite: "Pour un autre logement, Aix-en-Provence exige d'abord une autorisation de changement d'usage.",
    pics: [
      "Festival d'Aix (art lyrique), chaque année en juillet",
      "Printemps et été : Sainte-Victoire, marchés et villages de Provence",
      "Rentrée universitaire et tourisme d'affaires",
    ],
    menage: [
      "<strong>Juillet du festival :</strong> spectateurs sur plusieurs nuits, clientèle exigeante. Soignez le linge et la présentation.",
      "<strong>Mas et villas autour d'Aix :</strong> ajoutez l'entretien de la piscine et des extérieurs à votre offre.",
      "<strong>Centre ancien :</strong> ruelles piétonnes et stationnement limité. Comptez le temps d'accès.",
    ],
    photo: [
      "<strong>Ce qui fait cliquer :</strong> hôtels particuliers, fontaines, tomettes, une vue sur la Sainte-Victoire.",
      "<strong>L'extérieur d'abord :</strong> terrasse sous les platanes, piscine. En Provence, c'est souvent la photo de couverture.",
      "<strong>Lumière :</strong> la fin de journée sur la pierre dorée, et l'ombre des volets à l'intérieur pour l'ambiance.",
    ],
    sources: [
      { label: 'Paul Duvaux : changement d’usage, les règles ville par ville', url: 'https://www.paulduvaux.com/documentations/location-meublee-et-parahotellerie/item/611-changement-d-usage-et-numero-d-enregistrement-des-meubles-de-tourisme' },
      { label: "Aix-en-Provence : portail de la taxe de séjour", url: 'https://aixenprovence.taxesejour.fr/portail/homepage-declaloc' },
    ],
  }),

  cannes: ville({
    ville: 'Cannes',
    pics: [
      "Festival de Cannes, chaque année en mai",
      "Salons au Palais des Festivals : MIPIM en mars, Cannes Lions en juin, MIPCOM en octobre",
      "Été balnéaire",
    ],
    menage: [
      "<strong>Salons = séjours pros :</strong> quelques nuits, loués cher, avec un niveau de propreté attendu maximal.",
      "<strong>Rotations serrées :</strong> entre deux événements, un logement peut changer de voyageurs en quelques heures. Il faut une équipe disponible le jour même.",
      "<strong>Linge hôtelier :</strong> pour ces clientèles, linge de qualité et présentation soignée font la différence.",
    ],
    photo: [
      "<strong>Ce qui fait cliquer :</strong> la mer, la Croisette, le Suquet, une terrasse ou un toit-terrasse.",
      "<strong>Clientèle pro :</strong> montrez un espace de travail et la distance à pied jusqu'au Palais des Festivals.",
      "<strong>Timing :</strong> photos à jour avant mars, pour être prêt pour la saison des salons.",
    ],
  }),

  avignon: ville({
    ville: 'Avignon',
    pics: [
      "Festival d'Avignon (IN et OFF), chaque année en juillet : du 4 au 25 juillet en 2026",
      "Printemps : Palais des Papes, pont d'Avignon, Luberon",
      "Automne : vendanges des Côtes du Rhône",
    ],
    menage: [
      "<strong>Un mois décisif :</strong> juillet pèse lourd dans l'année, avec des troupes qui restent trois semaines. Proposez un ménage hebdomadaire en cours de séjour.",
      "<strong>Chaleur de juillet :</strong> ventilateurs, clim et linge léger à vérifier à chaque passage.",
      "<strong>Intra-muros :</strong> circulation difficile pendant le festival. Organisez-vous à pied.",
    ],
    photo: [
      "<strong>Ce qui fait cliquer :</strong> les remparts, le Palais des Papes, une cour intérieure, une terrasse ombragée.",
      "<strong>Pour les compagnies :</strong> montrez le nombre de couchages et un grand espace commun pour répéter ou se retrouver.",
      "<strong>Timing :</strong> photos prêtes dès l'hiver, les compagnies réservent tôt pour juillet.",
    ],
    evSources: [
      { label: "Festival d'Avignon : édition 2026", url: 'https://festival-avignon.com/fr/edition-2026/programmation/par-date' },
    ],
  }),

  chamonix: ville({
    ville: 'Chamonix',
    usage: "<strong>Autre logement : autorisation de changement d'usage obligatoire</strong> dans la vallée (Chamonix, Les Houches, Servoz, Vallorcine), limitée à 1 par personne à Chamonix.",
    faqSuite: "Pour un autre logement, la vallée de Chamonix exige une autorisation de changement d'usage, limitée à une par personne à Chamonix.",
    pics: [
      "Hiver : ski de décembre à avril",
      "Été : alpinisme et randonnée",
      "UTMB, fin août : le pic de l'été",
    ],
    menage: [
      "<strong>Deux saisons pleines :</strong> hiver et été, avec des intersaisons creuses. Recrutez avant décembre et avant juin.",
      "<strong>Neige et boue :</strong> chaussures de ski, vêtements mouillés. Entrées, sols et séchoirs à traiter à chaque passage.",
      "<strong>Semaine de l'UTMB :</strong> coureurs et accompagnants remplissent la vallée fin août. Bloquez vos créneaux dès le printemps.",
    ],
    photo: [
      "<strong>Ce qui fait cliquer :</strong> la vue sur le Mont-Blanc ou l'Aiguille du Midi, le bois, la cheminée, un balcon.",
      "<strong>Deux jeux de photos :</strong> hiver sous la neige, été au vert. Changez la photo de couverture selon la saison.",
      "<strong>Le local à skis :</strong> casier, sèche-chaussures, distance aux remontées. Montrez-le, c'est un critère de choix.",
    ],
    sources: [
      { label: 'Ville de Chamonix : meublés de tourisme et PLU', url: 'https://www.chamonix.fr/demarches/logement-jhabitat-cham/meubles-de-tourisme-2/' },
    ],
  }),

  'saint-malo': ville({
    ville: 'Saint-Malo',
    usage: "<strong>Autre logement : changement d'usage soumis à des quotas par secteur</strong>, avec une seule autorisation par propriétaire. Le quota de l'intra-muros a été atteint dès son ouverture.",
    faqSuite: "Pour un autre logement, Saint-Malo applique des quotas d'autorisations de changement d'usage par secteur, avec une autorisation par propriétaire.",
    pics: [
      "Route du Rhum : départ de Saint-Malo tous les 4 ans, début novembre (dernière édition en 2026, prochaine attendue en 2030)",
      "Étonnants Voyageurs, festival du livre, au week-end de la Pentecôte",
      "La Route du Rock en août, et tout l'été sur la Côte d'Émeraude",
    ],
    menage: [
      "<strong>La Route du Rhum :</strong> tous les 4 ans, deux semaines complètes en plein automne. Les années de course, prévoyez vos équipes comme en été.",
      "<strong>Plages en pleine ville :</strong> sable rapporté dans les logements. Sols et douches à soigner à chaque passage.",
      "<strong>Ville close :</strong> accès en voiture limité intra-muros. Anticipez stationnement et transport du linge.",
    ],
    photo: [
      "<strong>Ce qui fait cliquer :</strong> les remparts, le granit, une vue sur le Grand Bé ou la plage du Sillon.",
      "<strong>Les marées :</strong> la vue change du tout au tout entre haute et basse mer. Shootez à marée haute pour les vues mer.",
      "<strong>Timing :</strong> annonce prête au printemps pour l'été ; les années de Route du Rhum, à jour aussi avant l'automne.",
    ],
    sources: [
      { label: 'Ville de Saint-Malo : meublés de tourisme', url: 'https://www.saint-malo.fr/accueil/vivre/meubles-de-tourisme/' },
    ],
    evSources: [
      { label: 'Ville de Saint-Malo : dates officielles de la Route du Rhum 2026', url: 'https://www.saint-malo.fr/actualites/route-du-rhum-destination-guadeloupe-2026-les-dates-officielles-annoncees/' },
    ],
  }),

  rennes: ville({
    ville: 'Rennes',
    usage: "<strong>Résidence secondaire : autorisation de changement d'usage</strong> à demander à la Ville de Rennes avant de louer.",
    faqSuite: "Pour une résidence secondaire, une autorisation de changement d'usage est nécessaire à Rennes.",
    pics: [
      "Trans Musicales, début décembre",
      "Rentrée universitaire en septembre",
      "Étape vers Saint-Malo et le Mont-Saint-Michel, tourisme d'affaires toute l'année",
    ],
    menage: [
      "<strong>Rythme étudiant et pro :</strong> séjours courts en semaine, parents à la rentrée. Des turnovers réguliers toute l'année.",
      "<strong>Trans Musicales :</strong> quelques soirs très demandés, départs tardifs. Prévoyez des créneaux l'après-midi.",
      "<strong>Pans de bois :</strong> escaliers étroits dans le centre ancien. Matériel léger et adapté.",
    ],
    photo: [
      "<strong>Ce qui fait cliquer :</strong> les maisons à pans de bois, la place des Lices, le parc du Thabor.",
      "<strong>Accès :</strong> Paris est à environ 1 h 30 en TGV. Mentionnez la gare et le métro dans la légende.",
      "<strong>Lumière bretonne :</strong> ciel variable. Éclairez bien l'intérieur et profitez des éclaircies pour l'extérieur.",
    ],
    sources: [
      { label: 'Rennes Métropole : taxe de séjour et déclaration des meublés', url: 'https://economie.metropole.rennes.fr/collecter-la-taxe-de-sejour-et-declarer-un-meuble-de-tourisme-ou-une-chambre-dhotes/' },
    ],
  }),

  colmar: ville({
    ville: 'Colmar',
    usage: "<strong>Autre logement : changement d'usage avec compensation dès le 2e logement</strong> (dès le 1er pour une société), à reconstituer près du centre pour les logements du périmètre central.",
    faqSuite: "Pour un autre logement, Colmar exige une autorisation de changement d'usage, avec compensation dès le deuxième logement (dès le premier pour une société).",
    pics: [
      "Marchés de Noël, de fin novembre à fin décembre : le pic de l'année",
      "Foire aux vins d'Alsace, fin juillet et début août",
      "Été : Route des vins et villages viticoles",
    ],
    menage: [
      "<strong>Décembre :</strong> week-ends complets et visiteurs venus de loin. Réservez vos équipes dès la rentrée.",
      "<strong>Petites surfaces, gros flux :</strong> studios et deux-pièces de la Petite Venise tournent vite. Des passages courts et bien rodés.",
      "<strong>Colombages :</strong> escaliers raides et parquets anciens. Produits adaptés au bois.",
    ],
    photo: [
      "<strong>Ce qui fait cliquer :</strong> la Petite Venise, les colombages colorés, une fenêtre sur les canaux.",
      "<strong>Une photo de Noël :</strong> une ambiance de décembre aide à vendre la période la plus chère.",
      "<strong>Villages viticoles :</strong> Eguisheim ou Riquewihr à quelques minutes, à mentionner en légende.",
    ],
    sources: [
      { label: 'Ville de Colmar : déclarer une location meublée touristique', url: 'https://www.colmar.fr/meuble-de-tourisme' },
      { label: 'Ville de Colmar : règlement du changement d’usage', url: 'https://www.colmar.fr/sites/colmar.fr/files/documents/reglement-et-plan-changement-usage-meubles-tourisme.pdf' },
    ],
  }),

  dijon: ville({
    ville: 'Dijon',
    pics: [
      "Foire internationale et gastronomique, fin octobre et début novembre",
      "Septembre et octobre : vendanges sur la route des Grands Crus",
      "Toute l'année : Cité internationale de la gastronomie et du vin, Climats de Bourgogne",
    ],
    menage: [
      "<strong>Ville étape :</strong> beaucoup de séjours d'une nuit sur la route du sud. Ménages rapides et fréquents, créneaux en fin de matinée.",
      "<strong>Automne gourmand :</strong> vendanges et foire gastronomique. Le pic va de septembre à novembre, pas seulement l'été.",
      "<strong>Secteur sauvegardé :</strong> immeubles anciens, parquets. Produits adaptés au bois.",
    ],
    photo: [
      "<strong>Ce qui fait cliquer :</strong> les toits de tuiles vernissées, le palais des ducs, les hôtels particuliers.",
      "<strong>Univers du vin :</strong> une photo d'ambiance autour des vins de Bourgogne parle aux œnotouristes.",
      "<strong>Accès :</strong> parking et distance à la gare en légende, les voyageurs en étape filtrent là-dessus.",
    ],
  }),

  arcachon: ville({
    ville: 'Arcachon',
    usage: "<strong>Autre logement : autorisation de changement d'usage</strong> à obtenir auprès de la mairie d'Arcachon.",
    faqSuite: "Pour un autre logement, Arcachon exige une autorisation de changement d'usage.",
    pics: [
      "Été : juillet et août, un pic très concentré",
      "Dune du Pilat et Cap Ferret à proximité",
      "Week-ends et vacances scolaires : clientèle bordelaise",
    ],
    menage: [
      "<strong>Samedis d'été :</strong> la plupart des locations changent le samedi. Une équipe renforcée en juillet et août.",
      "<strong>Sable et pins :</strong> sable de la dune, aiguilles de pin. Aspiration et sols à chaque passage.",
      "<strong>Villas de la Ville d'Hiver :</strong> grandes maisons anciennes. Un temps de ménage adapté à la surface.",
    ],
    photo: [
      "<strong>Ce qui fait cliquer :</strong> les villas de la Ville d'Hiver, le bassin, les cabanes ostréicoles, la dune.",
      "<strong>Les marées :</strong> la vue sur le bassin est plus belle à marée haute. Planifiez la séance en conséquence.",
      "<strong>Montrez l'extérieur :</strong> jardin, terrasse, vélos. À Arcachon, on vit dehors.",
    ],
    sources: [
      { label: "Mairie d'Arcachon : meublés de tourisme", url: 'https://www.ville-arcachon.fr/locations-et-hebergements-de-courte-duree-meuble-de-tourisme/' },
    ],
  }),

  deauville: ville({
    ville: 'Deauville',
    pics: [
      "Festival du cinéma américain, début septembre",
      "Août : courses hippiques et ventes de yearlings",
      "Week-ends toute l'année : Parisiens à environ 2 heures de train",
    ],
    menage: [
      "<strong>Rythme week-end :</strong> arrivées le vendredi soir, départs le dimanche. Les passages se concentrent le dimanche après-midi et le lundi.",
      "<strong>Clientèle exigeante :</strong> niveau hôtelier attendu, linge impeccable.",
      "<strong>Air marin :</strong> sel sur les vitres, humidité. Aération et contrôle des salles de bain.",
    ],
    photo: [
      "<strong>Ce qui fait cliquer :</strong> les villas normandes à colombages, les Planches, les parasols colorés.",
      "<strong>Ciel normand :</strong> changeant. Shootez par temps clair et éclairez bien l'intérieur.",
      "<strong>Timing :</strong> annonce prête avant l'été, pour la saison des courses et du festival.",
    ],
  }),

  reims: ville({
    ville: 'Reims',
    pics: [
      "Toute l'année : visites des maisons de Champagne",
      "Marché de Noël au pied de la cathédrale, de fin novembre à fin décembre",
      "Septembre : vendanges en Champagne",
    ],
    menage: [
      "<strong>Séjours courts :</strong> une ou deux nuits pour la Champagne. Turnovers fréquents, souvent en semaine.",
      "<strong>Arrivées en TGV :</strong> beaucoup de voyageurs arrivent en fin de matinée. Prévoyez des créneaux tôt.",
      "<strong>Verres et vaisselle :</strong> on déguste. Contrôlez systématiquement la verrerie.",
    ],
    photo: [
      "<strong>Ce qui fait cliquer :</strong> une vue sur la cathédrale, les façades Art déco, les coteaux champenois.",
      "<strong>Ambiance Champagne :</strong> verres et seau à champagne sur la table. Une photo d'ambiance vend l'expérience.",
      "<strong>Accès :</strong> distance à pied de la gare et des maisons de Champagne en légende.",
    ],
  }),

  tours: ville({
    ville: 'Tours',
    pics: [
      "Printemps et été : châteaux de la Loire (Chenonceau, Amboise, Villandry)",
      "La Loire à Vélo, d'avril à octobre",
      "Tourisme d'affaires et universitaire toute l'année",
    ],
    menage: [
      "<strong>Étape des châteaux :</strong> séjours de deux ou trois nuits. Rotations en semaine autant que le week-end.",
      "<strong>Cyclistes :</strong> vélos, sacoches, vêtements de pluie. Des sols faciles à entretenir et un espace pour le matériel.",
      "<strong>Tuffeau :</strong> maisons en pierre parfois humides. Aérez à chaque passage.",
    ],
    photo: [
      "<strong>Ce qui fait cliquer :</strong> le Vieux-Tours, la place Plumereau, les maisons à pans de bois, la Loire.",
      "<strong>Local vélo :</strong> garage ou local sécurisé. Les cyclistes de la Loire à Vélo le cherchent.",
      "<strong>Lumière :</strong> le tuffeau clair prend bien la lumière de fin de journée.",
    ],
  }),

  metz: ville({
    ville: 'Metz',
    pics: [
      "Fêtes de la Mirabelle, fin août",
      "Marchés de Noël, de fin novembre à fin décembre",
      "Centre Pompidou-Metz et tourisme d'affaires, avec le Luxembourg tout proche",
    ],
    menage: [
      "<strong>Pros et frontaliers :</strong> séjours en semaine liés au Luxembourg. Des turnovers réguliers du lundi au vendredi.",
      "<strong>Immeubles anciens :</strong> pierre de Jaumont, escaliers. Prévoyez le temps d'accès.",
      "<strong>Décembre :</strong> marchés de Noël et week-ends pleins. Réservez tôt.",
    ],
    photo: [
      "<strong>Ce qui fait cliquer :</strong> la pierre jaune de Jaumont, la cathédrale Saint-Étienne, la Moselle.",
      "<strong>Voyageurs pros :</strong> bureau, wifi, parking, temps de trajet vers la gare et vers Luxembourg.",
      "<strong>Lumière :</strong> la pierre jaune rayonne en fin de journée.",
    ],
  }),

  rouen: ville({
    ville: 'Rouen',
    pics: [
      "Armada de Rouen : prochaine édition du 17 au 27 juin 2027",
      "Fêtes Jeanne d'Arc, fin mai",
      "Week-ends depuis Paris et tourisme d'affaires",
    ],
    menage: [
      "<strong>L'Armada 2027 :</strong> dix jours où la ville est pleine. Préparez vos équipes bien à l'avance.",
      "<strong>Colombages :</strong> maisons anciennes, escaliers raides. Matériel léger et produits adaptés au bois.",
      "<strong>Week-ends parisiens :</strong> départs le dimanche. Concentrez les passages le dimanche après-midi et le lundi.",
    ],
    photo: [
      "<strong>Ce qui fait cliquer :</strong> la cathédrale, le Gros-Horloge, les colombages, les quais de Seine.",
      "<strong>Intérieurs anciens :</strong> poutres et tomettes. Lumière chaude et grand angle modéré pour ne pas déformer.",
      "<strong>Timing :</strong> annonce à jour bien avant l'Armada de juin 2027.",
    ],
    evSources: [
      { label: "France 3 : dates de la prochaine Armada de Rouen", url: 'https://france3-regions.franceinfo.fr/normandie/seine-maritime/rouen/decouvrez-les-dates-de-la-prochaine-edition-de-l-armada-de-rouen-2903372.html' },
    ],
  }),

  perpignan: ville({
    ville: 'Perpignan',
    pics: [
      "Visa pour l'Image, festival de photojournalisme, fin août et septembre",
      "Été : plages de Canet et Côte Vermeille",
      "Toute l'année : étape vers l'Espagne",
    ],
    menage: [
      "<strong>Été chaud :</strong> clim, moustiquaires, passages tôt le matin.",
      "<strong>Retour de plage :</strong> Canet est tout proche. Sols et douches prennent plus de temps en été.",
      "<strong>Saison prolongée :</strong> Visa pour l'Image fait durer la demande en septembre. Gardez l'équipe au-delà d'août.",
    ],
    photo: [
      "<strong>Ce qui fait cliquer :</strong> le Castillet, les façades colorées, les terrasses, les palmiers.",
      "<strong>Lumière catalane :</strong> dure à midi. Shootez tôt ou tard.",
      "<strong>Mer et montagne :</strong> Canigou et plages à proximité. Donnez les temps de trajet.",
    ],
  }),

  grenoble: ville({
    ville: 'Grenoble',
    pics: [
      "Hiver : ski dans les stations proches (Chamrousse, Les Sept Laux)",
      "Toute l'année : recherche, universités et industrie",
      "Été : randonnée en Chartreuse, Vercors et Belledonne",
    ],
    menage: [
      "<strong>Voyageurs d'affaires :</strong> séjours de plusieurs nuits en semaine. Proposez un ménage en cours de séjour.",
      "<strong>Skieurs :</strong> équipement mouillé et chaussures. Entrées et sols à soigner en hiver.",
      "<strong>Chercheurs et étudiants :</strong> séjours de moyenne durée à la rentrée, avec un ménage hebdomadaire à vendre.",
    ],
    photo: [
      "<strong>Ce qui fait cliquer :</strong> la vue sur les montagnes, la Bastille et ses « bulles », les toits.",
      "<strong>Accès :</strong> tram, parking, temps de route vers les stations dans la légende.",
      "<strong>Lumière :</strong> vallée encaissée, soleil bas l'hiver. Shootez en milieu de journée.",
    ],
  }),

  bayonne: ville({
    ville: 'Bayonne',
    usage: "<strong>Autre logement : changement d'usage avec compensation</strong>, comme dans les 24 communes en zone tendue de la Communauté Pays Basque. La résidence principale louée dans la limite du plafond en est dispensée.",
    faqSuite: "Pour un autre logement, la Communauté Pays Basque impose le principe de compensation : il faut remettre sur le marché un logement au moins équivalent.",
    pics: [
      "Fêtes de Bayonne, fin juillet : cinq jours, le pic de l'année",
      "Foire au jambon, au printemps",
      "Été : plages d'Anglet et de Biarritz à quelques minutes",
    ],
    menage: [
      "<strong>Après les Fêtes :</strong> logements très sollicités. Prévoyez un ménage renforcé à la sortie (sols, textiles, literie).",
      "<strong>Petit et Grand Bayonne :</strong> rues étroites, stationnement difficile. Comptez le temps d'accès.",
      "<strong>Humidité :</strong> climat océanique. Aération et surveillance des salles de bain.",
    ],
    photo: [
      "<strong>Ce qui fait cliquer :</strong> les maisons à colombages colorés sur la Nive, la cathédrale, les quais.",
      "<strong>Ambiance basque :</strong> linge basque, rouge et blanc, sans surcharger.",
      "<strong>Les plages en légende :</strong> Anglet et Biarritz sont à quelques minutes, dites-le.",
    ],
    sources: [
      { label: 'Communauté Pays Basque : louer un meublé de tourisme', url: 'https://www.communaute-paysbasque.fr/logement-et-urbanisme/la-location-dun-meuble-de-tourisme-au-pays-basque' },
    ],
  }),

  caen: ville({
    ville: 'Caen',
    pics: [
      "Commémorations du Débarquement, autour du 6 juin",
      "Toute l'année : Mémorial de Caen et plages du Débarquement",
      "Rentrée universitaire en septembre",
    ],
    menage: [
      "<strong>Début juin :</strong> commémorations et visiteurs du monde entier. Réservez vos équipes tôt.",
      "<strong>Séjours mémoriels :</strong> souvent deux ou trois nuits. Des rotations en semaine.",
      "<strong>Immeubles de la Reconstruction :</strong> souvent avec ascenseur, logistique simple. Un argument pour un tarif serré.",
    ],
    photo: [
      "<strong>Ce qui fait cliquer :</strong> l'abbaye aux Hommes, le château, le port de plaisance.",
      "<strong>Accès :</strong> temps de route vers les plages du Débarquement et le Mémorial dans la légende.",
      "<strong>Ciel normand :</strong> intérieurs bien éclairés, éclaircies pour l'extérieur.",
    ],
  }),

  vannes: ville({
    ville: 'Vannes',
    pics: [
      "Été : golfe du Morbihan et ses îles (île d'Arz, île aux Moines)",
      "Printemps et automne : voile et randonnée sur le sentier côtier",
      "Ponts de mai et vacances scolaires",
    ],
    menage: [
      "<strong>Samedis d'été :</strong> la plupart des changements tombent le samedi. Une équipe renforcée.",
      "<strong>Air marin :</strong> humidité, sel. Aérez et contrôlez les salles de bain.",
      "<strong>Intra-muros :</strong> maisons anciennes et accès en voiture limité. Comptez le temps d'accès.",
    ],
    photo: [
      "<strong>Ce qui fait cliquer :</strong> les remparts et leurs jardins, les lavoirs, les maisons à pans de bois, le port.",
      "<strong>Le golfe :</strong> une vue sur l'eau ou un bateau fait une photo de couverture idéale.",
      "<strong>Marées :</strong> shootez à marée haute pour les vues sur le golfe.",
    ],
  }),

  angers: ville({
    ville: 'Angers',
    pics: [
      "Festival Premiers Plans, en janvier",
      "Accroche-Cœurs, festival des arts de la rue, en septembre",
      "Printemps et été : châteaux, vignobles d'Anjou et Loire à Vélo",
    ],
    menage: [
      "<strong>Ville universitaire :</strong> séjours de rentrée et missions en semaine. Une demande régulière hors saison.",
      "<strong>Ardoise et tuffeau :</strong> maisons anciennes. Aération et produits adaptés.",
      "<strong>Cyclistes :</strong> sols faciles à entretenir et espace pour les vélos.",
    ],
    photo: [
      "<strong>Ce qui fait cliquer :</strong> le château et ses tours, la cathédrale, l'ardoise et le tuffeau.",
      "<strong>Ville verte :</strong> un jardin ou un balcon fleuri mérite sa photo.",
      "<strong>Accès :</strong> tram et gare en légende.",
    ],
  }),

  'la-baule': ville({
    ville: 'La Baule',
    pics: [
      "Été : une baie et une plage de près de 9 km",
      "Jumping international, en juin",
      "Week-ends et vacances : clientèle nantaise et parisienne",
    ],
    menage: [
      "<strong>Saison concentrée :</strong> juillet et août, changements le samedi. Une équipe renforcée ces deux mois.",
      "<strong>Sable :</strong> la plage à quelques pas. Aspiration et douches à chaque passage.",
      "<strong>Résidences balnéaires :</strong> parkings souterrains, badges d'accès. Récupérez-les avant la saison.",
    ],
    photo: [
      "<strong>Ce qui fait cliquer :</strong> la baie, les villas balnéaires, les pins.",
      "<strong>Vue mer :</strong> si vous l'avez, c'est la photo de couverture.",
      "<strong>Fin de journée :</strong> la lumière du soir sur la baie est le bon créneau pour les photos extérieures.",
    ],
  }),

  chambery: ville({
    ville: 'Chambéry',
    pics: [
      "Hiver : étape vers les stations de Savoie",
      "Été : lacs du Bourget et d'Aiguebelette",
      "Tourisme d'affaires et universitaire toute l'année",
    ],
    menage: [
      "<strong>Nuits d'étape :</strong> en hiver, beaucoup de voyageurs dorment une nuit avant de monter en station. Rotations le vendredi et le samedi.",
      "<strong>Skieurs :</strong> équipement mouillé. Entrées et sols à soigner.",
      "<strong>Vieille ville :</strong> escaliers et ruelles. Matériel léger.",
    ],
    photo: [
      "<strong>Ce qui fait cliquer :</strong> la fontaine des Éléphants, le château des ducs de Savoie, les montagnes.",
      "<strong>Accès :</strong> temps de route vers les stations et le lac du Bourget en légende.",
      "<strong>Deux saisons :</strong> changez la photo de couverture entre l'hiver et l'été.",
    ],
  }),

  sete: ville({
    ville: 'Sète',
    pics: [
      "Fête de la Saint-Louis et tournoi de joutes, fin août",
      "Été : plages du lido et festivals au théâtre de la Mer",
      "Toute l'année : étang de Thau et ports",
    ],
    menage: [
      "<strong>Retour de plage :</strong> sable et serviettes. Sols et douches à chaque passage.",
      "<strong>Canaux :</strong> stationnement difficile dans le centre. Comptez le temps d'accès.",
      "<strong>Mont Saint-Clair :</strong> maisons en pente et escaliers. Prévoyez le transport du linge.",
    ],
    photo: [
      "<strong>Ce qui fait cliquer :</strong> les canaux, les bateaux colorés, la vue du mont Saint-Clair sur la mer et l'étang de Thau.",
      "<strong>Couleurs :</strong> façades pastel et lumière méditerranéenne. Shootez le matin.",
      "<strong>Légende :</strong> citez la proximité des plages et des parcs à huîtres de l'étang.",
    ],
  }),

  brest: ville({
    ville: 'Brest',
    pics: [
      "Toute l'année : Marine nationale, recherche océanographique, missions pros",
      "Été : Océanopolis, départs vers Ouessant et Molène",
      "Rentrée universitaire en septembre",
    ],
    menage: [
      "<strong>Missions pros :</strong> séjours en semaine. Des turnovers réguliers hors saison.",
      "<strong>Pluie et vent :</strong> entrées et sols humides. Tapis et produits adaptés.",
      "<strong>Séchage du linge :</strong> plus long en hiver. Prévoyez deux jeux par lit.",
    ],
    photo: [
      "<strong>Ce qui fait cliquer :</strong> une vue sur la rade, le port, le pont de Recouvrance.",
      "<strong>Ciel breton :</strong> guettez les éclaircies pour l'extérieur, éclairez bien l'intérieur.",
      "<strong>Accès :</strong> tram et téléphérique urbain en légende.",
    ],
  }),

  pau: ville({
    ville: 'Pau',
    pics: [
      "Grand Prix de Pau, au printemps",
      "Hiver : stations des Pyrénées béarnaises",
      "Toute l'année : étape vers Lourdes, pros et étudiants",
    ],
    menage: [
      "<strong>Pros et étudiants :</strong> séjours en semaine. Une demande régulière hors saison.",
      "<strong>Skieurs :</strong> en hiver, équipement mouillé. Entrées et sols à soigner.",
      "<strong>Maisons béarnaises :</strong> grands volumes, parquets. Un temps de ménage adapté à la surface.",
    ],
    photo: [
      "<strong>Ce qui fait cliquer :</strong> le boulevard des Pyrénées et sa vue sur la chaîne, le château.",
      "<strong>Vue montagne :</strong> les sommets se voient mieux le matin par temps clair.",
      "<strong>Accès :</strong> funiculaire, gare et parking en légende.",
    ],
  }),

  'saint-tropez': ville({
    ville: 'Saint-Tropez',
    usage: "<strong>Résidence secondaire : autorisation de changement d'usage obligatoire</strong> avant de louer.",
    faqSuite: "Pour une résidence secondaire, une autorisation de changement d'usage est obligatoire à Saint-Tropez.",
    pics: [
      "Été : juillet et août, un pic extrême",
      "Les Voiles de Saint-Tropez, fin septembre et début octobre",
      "Mai, juin et septembre : des ailes de saison de plus en plus demandées",
    ],
    menage: [
      "<strong>Standard haut de gamme :</strong> linge hôtelier, finitions parfaites, produits d'accueil.",
      "<strong>Villas avec piscine :</strong> extérieurs, terrasse et piscine à inclure dans l'offre.",
      "<strong>Circulation estivale :</strong> la route de la presqu'île est saturée en été. Prévoyez de larges marges entre deux villas.",
    ],
    photo: [
      "<strong>Ce qui fait cliquer :</strong> le port, les façades pastel, la mer, la piscine.",
      "<strong>Concurrence pro :</strong> les villas voisines ont des photos de magazine. Un photographe professionnel est ici un minimum.",
      "<strong>Heure dorée :</strong> piscine et terrasse au coucher du soleil pour la photo de couverture.",
    ],
    sources: [
      { label: 'Saint-Tropez : plateforme de la taxe de séjour et des meublés', url: 'https://sainttropez.taxesejour.fr/' },
    ],
  }),

  honfleur: ville({
    ville: 'Honfleur',
    pics: [
      "Week-ends toute l'année : clientèle parisienne",
      "Fête des Marins, à la Pentecôte",
      "Printemps et été, vacances scolaires",
    ],
    menage: [
      "<strong>Rythme week-end :</strong> départs le dimanche. Les passages se concentrent le dimanche après-midi et le lundi.",
      "<strong>Maisons étroites :</strong> escaliers raides sur plusieurs étages. Matériel léger.",
      "<strong>Humidité :</strong> estuaire et air marin. Aérez et contrôlez les salles de bain.",
    ],
    photo: [
      "<strong>Ce qui fait cliquer :</strong> le Vieux Bassin, les maisons hautes à ardoises, l'église Sainte-Catherine en bois.",
      "<strong>La lumière des peintres :</strong> Honfleur a inspiré Boudin et les impressionnistes. Shootez tôt le matin sur le bassin.",
      "<strong>Intérieur :</strong> poutres et cheminée, avec un éclairage chaud.",
    ],
  }),

  'le-touquet': ville({
    ville: 'Le Touquet',
    pics: [
      "Enduropale, course de motos sur la plage, début février",
      "Été : plage et forêt",
      "Week-ends toute l'année : clientèle parisienne, du Nord et britannique",
    ],
    menage: [
      "<strong>Enduropale :</strong> un week-end d'hiver complet, avec sable et boue rapportés. Un ménage renforcé à prévoir.",
      "<strong>Rythme week-end :</strong> départs le dimanche. Concentrez les passages le dimanche et le lundi.",
      "<strong>Villas en forêt :</strong> aiguilles de pin et humidité. Entrées et terrasses à soigner.",
    ],
    photo: [
      "<strong>Ce qui fait cliquer :</strong> les villas anglo-normandes dans les pins, la plage immense, le front de mer.",
      "<strong>Clientèle britannique :</strong> une légende en anglais et le temps de route depuis Calais.",
      "<strong>Ciel du Nord :</strong> profitez des éclaircies, éclairez bien l'intérieur.",
    ],
  }),

  carcassonne: ville({
    ville: 'Carcassonne',
    pics: [
      "Embrasement de la Cité, le 14 juillet",
      "Festival de Carcassonne, en été",
      "Printemps et automne : la Cité et les châteaux cathares",
    ],
    menage: [
      "<strong>Séjours d'une ou deux nuits :</strong> les visiteurs de la Cité enchaînent. Des rotations fréquentes.",
      "<strong>Chaleur :</strong> en été, clim et volets fermés au départ.",
      "<strong>Accès :</strong> la Cité est largement piétonne. Préférez les logements de la Bastide pour une logistique simple.",
    ],
    photo: [
      "<strong>Ce qui fait cliquer :</strong> une vue sur les remparts de la Cité, surtout illuminés le soir.",
      "<strong>Heure bleue :</strong> la Cité éclairée au crépuscule fait une photo de couverture très forte.",
      "<strong>Accès :</strong> parking et distance à pied de la Cité en légende.",
    ],
  }),

  ajaccio: ville({
    ville: 'Ajaccio',
    usage: "<strong>Autre logement : autorisation préalable de changement d'usage</strong>, exigée par la Ville depuis le 1er mai 2025.",
    faqSuite: "Pour un autre logement, Ajaccio exige une autorisation préalable de changement d'usage depuis le 1er mai 2025.",
    pics: [
      "Été : juillet et août",
      "Fêtes napoléoniennes, autour du 15 août",
      "Printemps et automne : randonnée et golfe plus calme",
    ],
    menage: [
      "<strong>Horaires des ferries et des avions :</strong> arrivées tôt le matin ou tard le soir. Adaptez les créneaux.",
      "<strong>Chaleur et sable :</strong> clim, douches, sols à chaque passage en été.",
      "<strong>Linge :</strong> sur l'île, les blanchisseries sont très sollicitées en été. Un stock d'avance est indispensable.",
    ],
    photo: [
      "<strong>Ce qui fait cliquer :</strong> le golfe, la citadelle, une vue vers les îles Sanguinaires.",
      "<strong>Coucher de soleil :</strong> les Sanguinaires au soleil couchant, c'est la carte postale d'Ajaccio.",
      "<strong>Extérieur :</strong> terrasse et vue mer en couverture.",
    ],
    sources: [
      { label: "Mairie d'Ajaccio : régulation des meublés de tourisme", url: 'https://ajaccio.corsica/regulation-meubles-tourisme-ville-dajaccio-anticipe-mise-oeuvre-loi/' },
    ],
  }),

  antibes: ville({
    ville: 'Antibes',
    pics: [
      "Jazz à Juan, en juillet",
      "Été balnéaire à Juan-les-Pins et au Cap d'Antibes",
      "Port Vauban : équipages et visiteurs de grands yachts en saison",
    ],
    menage: [
      "<strong>Équipages :</strong> séjours de plusieurs semaines. Proposez un ménage hebdomadaire.",
      "<strong>Sable et sel :</strong> vitres et terrasses à chaque passage.",
      "<strong>Vieil Antibes :</strong> ruelles et stationnement difficile. Comptez le temps d'accès.",
    ],
    photo: [
      "<strong>Ce qui fait cliquer :</strong> les remparts, le Vieil Antibes, le fort Carré, Port Vauban.",
      "<strong>Vue mer ou port :</strong> photo de couverture si vous l'avez.",
      "<strong>Lumière :</strong> fin d'après-midi sur les remparts.",
    ],
  }),

  sarlat: ville({
    ville: 'Sarlat',
    pics: [
      "Été : châteaux et vallée de la Dordogne",
      "Festival des Jeux du Théâtre, en juillet et août",
      "Fête de la Truffe, en janvier",
    ],
    menage: [
      "<strong>Gîtes avec piscine :</strong> entretien de la piscine et des extérieurs à ajouter.",
      "<strong>Samedis d'été :</strong> changements à la semaine. Une équipe renforcée en juillet et août.",
      "<strong>Pierre et poutres :</strong> maisons anciennes, poussière de pierre. Produits adaptés.",
    ],
    photo: [
      "<strong>Ce qui fait cliquer :</strong> la pierre ocre, les toits de lauzes, les ruelles médiévales.",
      "<strong>Extérieur :</strong> piscine et vue sur la campagne en couverture.",
      "<strong>Lumière :</strong> la pierre dorée en fin de journée.",
    ],
  }),

  nimes: ville({
    ville: 'Nîmes',
    pics: [
      "Feria de Pentecôte",
      "Feria des Vendanges, en septembre",
      "Toute l'année : Arènes et Maison Carrée, inscrite à l'UNESCO en 2023",
    ],
    menage: [
      "<strong>Ferias :</strong> quelques jours très intenses, groupes nombreux. Un ménage renforcé à la sortie.",
      "<strong>Chaleur :</strong> clim et volets fermés au départ en été.",
      "<strong>Écusson :</strong> centre ancien piéton. Comptez le temps d'accès.",
    ],
    photo: [
      "<strong>Ce qui fait cliquer :</strong> les Arènes, la Maison Carrée, les jardins de la Fontaine.",
      "<strong>Groupes :</strong> pour les ferias, montrez le nombre de couchages et l'espace commun.",
      "<strong>Lumière :</strong> fin d'après-midi sur la pierre.",
    ],
  }),

  'le-mans': ville({
    ville: 'Le Mans',
    pics: [
      "24 Heures du Mans (automobile) : semaine de course en juin, du 10 au 14 juin en 2026",
      "24 Heures Motos, au printemps",
      "Toute l'année : Cité Plantagenêt et tourisme d'affaires",
    ],
    menage: [
      "<strong>Semaine des 24 Heures :</strong> la plus chère de l'année, avec des groupes. Un ménage renforcé à la sortie.",
      "<strong>Séjours de groupe :</strong> beaucoup de couchages. Prévoyez le linge en conséquence.",
      "<strong>Hors course :</strong> séjours pros en semaine.",
    ],
    photo: [
      "<strong>Ce qui fait cliquer :</strong> la Cité Plantagenêt, les maisons à pans de bois, la cathédrale.",
      "<strong>Pour les 24 Heures :</strong> montrez le nombre de couchages, le parking et le temps jusqu'au circuit.",
      "<strong>Timing :</strong> annonce prête dès l'hiver, les passionnés réservent tôt.",
    ],
    evSources: [
      { label: 'FIA WEC : 24 Heures du Mans 2026', url: 'https://www.fiawec.com/fr/race/24-heures-du-mans-2026' },
    ],
  }),

  versailles: ville({
    ville: 'Versailles',
    taxe: "Logement non classé : <strong>5 % du prix HT de la nuitée par personne</strong>, plafonné à 4,80 €, tarifs votés par Versailles Grand Parc (délibération du 25/06/2024). S'y ajoutent les taxes additionnelles départementale (10 %), du Grand Paris (15 %) et d'Île-de-France Mobilités (200 %) : le voyageur paie 16,25 % du prix HT par personne, et 15,60 € au plus par nuit.",
    faqTaxe: "Pour un meublé non classé, la taxe de séjour votée à Versailles est de <strong>5 % du prix HT de la nuitée par personne, plafonnée à 4,80 €</strong>. Avec les taxes additionnelles (départementale 10 %, Grand Paris 15 %, Île-de-France Mobilités 200 %), le voyageur paie 16,25 % du prix HT, et 15,60 € au plus par personne et par nuit. Airbnb la collecte en général pour vous ; en réservation directe, vous la collectez et la reversez à Versailles Grand Parc.",
    pics: [
      "Grandes Eaux musicales du château, d'avril à octobre",
      "Toute l'année : visiteurs du château, à 30 minutes de Paris",
      "Tourisme d'affaires dans les Yvelines",
    ],
    menage: [
      "<strong>Visiteurs du château :</strong> séjours de deux ou trois nuits. Rotations régulières d'avril à octobre.",
      "<strong>Clientèle internationale :</strong> niveau hôtelier attendu, linge impeccable.",
      "<strong>Stationnement :</strong> payant dans le centre. Intégrez-le au devis.",
    ],
    photo: [
      "<strong>Ce qui fait cliquer :</strong> les façades classiques, les parquets, une vue sur les jardins ou le château.",
      "<strong>Accès :</strong> distance à pied du château et des gares vers Paris en légende.",
      "<strong>Intérieurs classiques :</strong> moulures et cheminées, avec une lumière naturelle douce.",
    ],
    sources: [
      { label: 'Versailles Grand Parc : guide pratique 2026 de la taxe de séjour', url: 'https://www.versaillesgrandparc.fr/fileadmin/www.versaillesgrandparc.fr/MEDIA/Au_quotidien/Tourisme_-Destination_Versailles_Grand_Parc/Guide_pratique_Taxe_de_sejour_2026.pdf' },
      REGLES,
    ],
  }),

  megeve: ville({
    ville: 'Megève',
    pics: [
      "Hiver : ski de mi-décembre à avril, avec des pics à Noël et en février",
      "Été : randonnée, golf et villages de montagne",
      "Toute l'année : une clientèle haut de gamme",
    ],
    menage: [
      "<strong>Chalets haut de gamme :</strong> niveau hôtelier, linge premium, finitions parfaites.",
      "<strong>Neige :</strong> chaussures, skis, vêtements mouillés. Entrées et séchoirs à chaque passage.",
      "<strong>Samedis d'hiver :</strong> changements à la semaine. Une équipe renforcée en saison.",
    ],
    photo: [
      "<strong>Ce qui fait cliquer :</strong> le bois, la cheminée, la vue sur le Mont-Blanc, le village enneigé.",
      "<strong>Chalets de prestige :</strong> la concurrence a des photos de magazine. Un photographe professionnel s'impose.",
      "<strong>Deux saisons :</strong> couverture d'hiver et couverture d'été.",
    ],
  }),

  beaune: ville({
    ville: 'Beaune',
    pics: [
      "Vente des vins des Hospices de Beaune, le troisième dimanche de novembre",
      "Septembre : vendanges",
      "Printemps et été : route des Grands Crus et Hôtel-Dieu",
    ],
    menage: [
      "<strong>Week-end des Hospices :</strong> le pic de l'année. Réservez vos équipes dès septembre.",
      "<strong>Séjours courts :</strong> deux ou trois nuits pour les œnotouristes. Rotations fréquentes.",
      "<strong>Verrerie :</strong> on déguste. Contrôlez verres et vaisselle à chaque passage.",
    ],
    photo: [
      "<strong>Ce qui fait cliquer :</strong> les toits vernissés de l'Hôtel-Dieu, les caves, les vignes.",
      "<strong>Ambiance vin :</strong> une table dressée avec des verres parle aux œnotouristes.",
      "<strong>Automne :</strong> les vignes dorées d'octobre font une photo d'extérieur superbe.",
    ],
  }),

  epernay: ville({
    ville: 'Épernay',
    pics: [
      "Habits de Lumière, en décembre",
      "Toute l'année : avenue de Champagne et visites de caves",
      "Septembre : vendanges",
    ],
    menage: [
      "<strong>Séjours courts :</strong> une ou deux nuits pour les visites de caves. Rotations fréquentes.",
      "<strong>Verrerie :</strong> à contrôler systématiquement.",
      "<strong>Habits de Lumière :</strong> un week-end très demandé. Réservez tôt.",
    ],
    photo: [
      "<strong>Ce qui fait cliquer :</strong> l'avenue de Champagne, les coteaux, les vignes.",
      "<strong>Ambiance Champagne :</strong> seau et coupes sur la table pour la photo d'ambiance.",
      "<strong>Automne :</strong> vignes dorées en octobre.",
    ],
  }),

  etretat: ville({
    ville: 'Étretat',
    pics: [
      "Week-ends toute l'année : clientèle parisienne",
      "Été : falaises et plage de galets",
      "Printemps : randonnée sur le sentier des douaniers",
    ],
    menage: [
      "<strong>Rythme week-end :</strong> départs le dimanche. Concentrez les passages le dimanche après-midi et le lundi.",
      "<strong>Randonneurs :</strong> boue et galets rapportés. Entrées et sols à soigner.",
      "<strong>Petites maisons :</strong> escaliers et accès étroits. Matériel léger.",
    ],
    photo: [
      "<strong>Ce qui fait cliquer :</strong> les falaises, l'Aiguille, la porte d'Aval, la plage de galets.",
      "<strong>Coucher de soleil :</strong> les falaises au soleil couchant font une couverture forte.",
      "<strong>Accès :</strong> temps à pied jusqu'à la plage et parking en légende.",
    ],
  }),

  menton: ville({
    ville: 'Menton',
    pics: [
      "Fête du Citron, en février",
      "Hiver doux : longs séjours",
      "Été balnéaire",
    ],
    menage: [
      "<strong>Longs séjours d'hiver :</strong> ménage hebdomadaire à proposer.",
      "<strong>Sable et sel :</strong> vitres et terrasses en été.",
      "<strong>Vieille ville en pente :</strong> escaliers. Matériel léger.",
    ],
    photo: [
      "<strong>Ce qui fait cliquer :</strong> les façades colorées de la vieille ville, la basilique, la mer.",
      "<strong>Hiver ensoleillé :</strong> une photo de terrasse au soleil en février vend la douceur de l'hiver.",
      "<strong>Accès :</strong> distance à la gare et à la frontière italienne en légende.",
    ],
  }),

  dinard: ville({
    ville: 'Dinard',
    pics: [
      "Festival du film britannique, à l'automne",
      "Été : plages et villas Belle Époque",
      "Route du Rhum à Saint-Malo, juste en face : départ tous les 4 ans, début novembre (prochaine édition attendue en 2030)",
    ],
    menage: [
      "<strong>Grandes villas :</strong> surfaces importantes. Un temps de ménage adapté.",
      "<strong>Sable et air marin :</strong> sols et vitres.",
      "<strong>Automne :</strong> festival et Route du Rhum prolongent la saison.",
    ],
    photo: [
      "<strong>Ce qui fait cliquer :</strong> les villas Belle Époque, la plage de l'Écluse, la vue sur Saint-Malo.",
      "<strong>Marées :</strong> shootez à marée haute pour les vues mer.",
      "<strong>Clientèle britannique :</strong> une légende en anglais aide.",
    ],
  }),

  quimper: ville({
    ville: 'Quimper',
    pics: [
      "Festival de Cornouaille, en juillet",
      "Été : plages du Finistère sud",
      "Toute l'année : cathédrale et faïenceries",
    ],
    menage: [
      "<strong>Festival de Cornouaille :</strong> une semaine très demandée. Réservez tôt.",
      "<strong>Pluie :</strong> entrées et sols humides. Tapis et produits adaptés.",
      "<strong>Maisons anciennes :</strong> escaliers. Matériel léger.",
    ],
    photo: [
      "<strong>Ce qui fait cliquer :</strong> la cathédrale Saint-Corentin, les maisons à pans de bois, l'Odet.",
      "<strong>Accès :</strong> temps de route vers les plages en légende.",
      "<strong>Ciel breton :</strong> éclaircies pour l'extérieur.",
    ],
  }),

  nancy: ville({
    ville: 'Nancy',
    pics: [
      "Fêtes de Saint-Nicolas, début décembre",
      "Le Livre sur la Place, en septembre",
      "Toute l'année : place Stanislas et tourisme d'affaires",
    ],
    menage: [
      "<strong>Saint-Nicolas :</strong> un week-end très demandé. Réservez tôt.",
      "<strong>Pros et étudiants :</strong> séjours en semaine.",
      "<strong>Immeubles anciens :</strong> parquets et escaliers.",
    ],
    photo: [
      "<strong>Ce qui fait cliquer :</strong> la place Stanislas, l'Art nouveau, les vitraux de l'École de Nancy.",
      "<strong>Détails Art nouveau :</strong> une ferronnerie ou un vitrail dans le logement mérite sa photo.",
      "<strong>Accès :</strong> distance à pied de la place et de la gare en légende.",
    ],
  }),

  troyes: ville({
    ville: 'Troyes',
    pics: [
      "Toute l'année : magasins d'usine, surtout le week-end",
      "Printemps et été : lacs de la forêt d'Orient et Champagne de la Côte des Bar",
      "Tourisme d'affaires",
    ],
    menage: [
      "<strong>Week-ends shopping :</strong> séjours d'une ou deux nuits. Rotations le dimanche.",
      "<strong>Pans de bois :</strong> maisons anciennes, escaliers.",
      "<strong>Pros :</strong> séjours en semaine.",
    ],
    photo: [
      "<strong>Ce qui fait cliquer :</strong> les maisons à pans de bois colorés, la ruelle des Chats, la cathédrale.",
      "<strong>Accès :</strong> parking et temps jusqu'aux magasins d'usine en légende.",
      "<strong>Couleurs :</strong> façades colorées, shootez par temps clair.",
    ],
  }),

  bastia: ville({
    ville: 'Bastia',
    pics: [
      "Été : juillet et août",
      "Arrivées en ferry depuis le continent et l'Italie",
      "Printemps et automne : Cap Corse et randonnée",
    ],
    menage: [
      "<strong>Horaires des ferries :</strong> arrivées tôt ou tard. Adaptez les créneaux.",
      "<strong>Chaleur :</strong> clim et volets en été.",
      "<strong>Linge :</strong> stock d'avance, les blanchisseries de l'île sont très sollicitées en été.",
    ],
    photo: [
      "<strong>Ce qui fait cliquer :</strong> le Vieux-Port, la citadelle, les façades colorées.",
      "<strong>Accès :</strong> distance au port et à l'aéroport en légende.",
      "<strong>Lumière :</strong> matin sur le Vieux-Port.",
    ],
  }),

  'clermont-ferrand': ville({
    ville: 'Clermont-Ferrand',
    pics: [
      "Festival du court métrage, fin janvier et début février",
      "Été : chaîne des Puys, Vulcania",
      "Toute l'année : ASM Clermont et tourisme d'affaires",
    ],
    menage: [
      "<strong>Festival du court métrage :</strong> dix jours très demandés en plein hiver. Réservez tôt.",
      "<strong>Pros :</strong> séjours en semaine.",
      "<strong>Pierre de Volvic :</strong> immeubles anciens sombres. Éclairage et aération.",
    ],
    photo: [
      "<strong>Ce qui fait cliquer :</strong> la cathédrale en pierre noire, la vue sur le puy de Dôme.",
      "<strong>Pierre sombre :</strong> éclairez bien l'intérieur.",
      "<strong>Accès :</strong> tram, gare, temps de route vers les volcans en légende.",
    ],
  }),

  poitiers: ville({
    ville: 'Poitiers',
    pics: [
      "Futuroscope, surtout pendant les vacances scolaires",
      "Rentrée universitaire en septembre",
      "Toute l'année : étape sur l'A10",
    ],
    menage: [
      "<strong>Familles du Futuroscope :</strong> séjours de une à trois nuits. Rotations fréquentes pendant les vacances.",
      "<strong>Étudiants :</strong> moyenne durée à la rentrée.",
      "<strong>Nuit d'étape :</strong> rotations rapides.",
    ],
    photo: [
      "<strong>Ce qui fait cliquer :</strong> Notre-Dame-la-Grande, le centre ancien.",
      "<strong>Familles :</strong> montrez les couchages enfants et le parking.",
      "<strong>Accès :</strong> temps jusqu'au Futuroscope en légende.",
    ],
  }),

  // Ajoutée le 06/10/2026 (photographe client installé en Vendée). Relevé
  // d'octobre 2026 : règles de Les Sables d'Olonne Agglomération.
  'les-sables-d-olonne': {
    ...ville({
      ville: "Les Sables-d'Olonne",
      taxe: "Logement non classé : <strong>5 % du prix HT de la nuitée par personne, plafonné à 4,00 €</strong>, plus la taxe additionnelle départementale de la Vendée (10 %), soit 4,40 € au plus par personne et par nuit. Tarifs votés par l'agglomération des Sables-d'Olonne, inchangés en 2026.",
      faqPlafond: "Une résidence principale (occupée au moins 8 mois par an) peut être louée en meublé de tourisme <strong>120 nuits par an maximum</strong>, après déclaration auprès de l'agglomération, qui délivre le numéro d'enregistrement à afficher sur chaque annonce. Pour tout autre logement, il faut en plus une <strong>autorisation de changement d'usage</strong>, dans la limite du nombre de meublés de tourisme fixé par l'agglomération.",
      faqTaxe: "Pour un meublé non classé, la taxe de séjour est de <strong>5 % du prix HT de la nuitée par personne, plafonnée à 4,00 €</strong>, plus 10 % de taxe additionnelle départementale (4,40 € au plus). Airbnb la collecte en général pour vous ; en réservation directe, vous la collectez et la reversez à l'agglomération des Sables-d'Olonne.",
      pics: [
        "Juillet et août : la Grande Plage et le remblai, le cœur de la saison",
        "Vendée Globe : village et départ en novembre, tous les 4 ans (prochaine édition en 2028)",
        "Ponts de mai et week-ends de printemps",
      ],
      menage: [
        "<strong>Saison courte et intense :</strong> l'essentiel des rotations se joue en juillet et août, souvent le samedi. Calez vos créneaux d'été dès le printemps et prévoyez du renfort pour les samedis.",
        "<strong>Sable et air marin :</strong> sable rapporté de la plage, sel sur les vitres. Sols, douches et vitres dans chaque prestation d'été.",
        "<strong>Hors saison :</strong> peu de rotations mais des remises en état avant l'été (vitres, matelas, extérieurs). C'est le moment de signer des contrats avec les conciergeries.",
      ],
      photo: [
        "<strong>Ce qui fait cliquer :</strong> une vue sur la mer ou le port, une terrasse, la Grande Plage à quelques minutes à pied.",
        "<strong>Distance à la plage :</strong> c'est le premier critère des voyageurs. Indiquez-la dans la légende de la photo de couverture.",
        "<strong>Timing :</strong> faites les photos au printemps, avant les réservations d'été, avec la lumière atlantique de fin de journée.",
      ],
      sources: [
        { label: "Les Sables d'Olonne Agglomération : déclaration, changement d'usage et taxe de séjour", url: 'https://taxe.3douest.com/lsoagglo.php' },
        { label: "Les Sables d'Olonne Agglomération : plafond de meublés de tourisme (conseil communautaire, 2022)", url: 'https://www.lsoagglo.fr/media/compte_rendu_conseil_com_mars_22_1.pdf' },
        { label: "Taxe de séjour 2026 aux Sables-d'Olonne", url: 'https://openlmnp.fr/taxe-de-sejour/les-sables-dolonne-85' },
      ],
      evSources: [{ label: 'Vendée Globe', url: 'https://www.vendeeglobe.org/' }],
    }),
    verifie: 'octobre 2026',
    marche: {
      releve: 'octobre 2026',
      sources: [
        { label: "AirROI : marché Airbnb des Sables-d'Olonne (annonces, prix, occupation)", url: "https://airroi.com/airbnb-data/france/pays-de-la-loire/les-sables-d'olonne" },
        { label: "AirDNA : taux d'occupation aux Sables-d'Olonne", url: 'https://www.airdna.co/vacation-rental-data/app/fr/default/les-sables-d-olonne/seasonality' },
      ],
    },
    reglementation: [
      "<strong>Résidence principale : 120 nuits par an maximum</strong>, après déclaration auprès de l'agglomération des Sables-d'Olonne.",
      "<strong>Autre logement : autorisation de changement d'usage obligatoire</strong> avant toute location touristique, dans toutes les communes de l'agglomération, avec un <strong>plafond de 2 514 meublés de tourisme</strong> autorisés sur l'agglomération depuis 2022.",
      "<strong>Numéro d'enregistrement</strong> délivré par l'agglomération, à afficher sur chaque annonce.",
    ],
  },

  'saint-raphael': {
    ...ville({
      "ville": "Saint-Raphaël",
      "usage": "<strong>Résidence secondaire ou logement dédié : déclaration préalable en mairie</strong> avant de louer. Demandez à la Ville si une autorisation de changement d'usage est aussi exigée : depuis la loi Le Meur, toute commune peut l'instaurer.",
      "pics": [
        "Juillet et août : plages, criques de l'Esterel et sorties en mer, la haute saison",
        "Début juillet : Saint-Raph' Jazz Festival (du 9 au 12 juillet en 2026)",
        "Décembre : marché et illuminations de Noël (du 5 décembre 2026 au 3 janvier 2027)",
        "Printemps et automne : randonnée dans l'Esterel, golf et week-ends au soleil"
      ],
      "menage": [
        "<strong>Sable, sel et piscine :</strong> l'été, comptez le rinçage de la terrasse, des serviettes de plage et de la douche extérieure à chaque rotation.",
        "<strong>Deux secteurs :</strong> le centre d'un côté, Boulouris, Le Dramont et Agay de l'autre. La route de la corniche est chargée l'été, groupez les logements proches.",
        "<strong>Samedis d'août :</strong> les départs et les arrivées tombent le même jour. Réservez votre équipe dès le printemps."
      ],
      "photo": [
        "<strong>Ce qui fait cliquer :</strong> la mer depuis la terrasse, les roches rouges de l'Esterel, une piscine au soleil.",
        "<strong>Lumière :</strong> les roches rouges sont plus belles en fin de journée. Prévoyez une photo extérieure à cette heure-là.",
        "<strong>Timing :</strong> faites les photos en mai ou en juin, avant que les plages et le port se remplissent."
      ],
      "sources": [
        {
          "label": "Ville de Saint-Raphaël : taxe de séjour",
          "url": "https://www.ville-saintraphael.fr/utile/economie/taxe-de-sejour"
        }
      ],
      "evSources": [
        {
          "label": "Ville de Saint-Raphaël : agenda de l'été 2026",
          "url": "https://www.ville-saintraphael.fr/fileadmin/PUBLICATIONS/DAC/Agenda_%C3%A9t%C3%A9_2026_couv_A4.pdf"
        },
        {
          "label": "Côte d'Azur France : Noël à Saint-Raphaël",
          "url": "https://cotedazurfrance.fr/offres/noel-a-saint-raphael-saint-raphael-fr-6937788/"
        }
      ]
    }),
    verifie: "décembre 2026",
    marche: {"releve":"décembre 2026","sources":[{"label":"AirDNA : marché de la location courte durée, Saint-Raphaël (annonces, occupation, prix moyen)","url":"https://www.airdna.co/vacation-rental-data/app/fr/provence-alpes-cote-d-azur/saint-raphael/overview"}]},
  },

  frejus: {
    ...ville({
      "ville": "Fréjus",
      "usage": "<strong>Résidence secondaire ou logement dédié : déclaration en mairie</strong>, en ligne sur DéclaLoc ou avec le formulaire Cerfa 14004*04. D'après le portail de la Ville, cette déclaration suffit, sans autorisation à demander. Vérifiez avant de louer : la commune peut changer la règle.",
      "pics": [
        "Juillet et août : plages de Fréjus et de Saint-Aygulf, la haute saison",
        "Octobre : le Roc d'Azur, grand rendez-vous du VTT à la base nature",
        "Décembre : fêtes de Noël, marché et foire aux santons (du 5 décembre 2026 au 2 janvier 2027)",
        "Printemps et automne : patrimoine romain, vélo et week-ends au bord de la mer"
      ],
      "menage": [
        "<strong>Grandes résidences de vacances :</strong> à Port-Fréjus et à Saint-Aygulf, plusieurs logements au même endroit. Une équipe peut enchaîner sans reprendre la voiture.",
        "<strong>Sable partout :</strong> entrée, douche, canapé. Prévoyez l'aspirateur à chaque rotation et un tapis de plus l'été.",
        "<strong>Voyageurs du Roc d'Azur :</strong> des vélos et de la boue. Un coin extérieur pour laver le matériel évite un ménage beaucoup plus long."
      ],
      "photo": [
        "<strong>Ce qui fait cliquer :</strong> la plage ou le port depuis le balcon, une terrasse ombragée, une rue du centre ancien.",
        "<strong>Familles :</strong> montrez les couchages, la résidence, la piscine et le parking.",
        "<strong>Timing :</strong> faites les photos au printemps, quand la plage est encore vide et la lumière douce."
      ],
      "sources": [
        {
          "label": "Commune de Fréjus : déclarer un meublé de tourisme",
          "url": "https://frejus.taxesejour.fr/portail/homepage-declaloc"
        },
        {
          "label": "Office de tourisme de Fréjus : taxe de séjour",
          "url": "https://www.frejus.fr/espace-pro/accompagnement/taxe-de-sejour-2/"
        }
      ],
      "evSources": [
        {
          "label": "Côte d'Azur France : Noël à Fréjus",
          "url": "https://cotedazurfrance.fr/offres/noel-a-frejus-frejus-fr-2983006/"
        },
        {
          "label": "Esterel Côte d'Azur : agenda des manifestations",
          "url": "https://www.esterel-cotedazur.com/en/visit/agenda/page/8"
        }
      ]
    }),
    verifie: "décembre 2026",
    marche: {"releve":"décembre 2026","sources":[{"label":"AirDNA : marché de la location courte durée, Fréjus (annonces, occupation, prix moyen)","url":"https://www.airdna.co/vacation-rental-data/app/fr/provence-alpes-cote-d-azur/frejus/overview"}]},
  },

  hyeres: {
    ...ville({
      "ville": "Hyères",
      "usage": "<strong>Résidence secondaire ou logement dédié : déclaration préalable obligatoire</strong> avant de louer, en ligne ou en mairie. Demandez à la Ville si une autorisation de changement d'usage est aussi exigée : depuis la loi Le Meur, toute commune peut l'instaurer.",
      "pics": [
        "De juin à septembre : plages de la presqu'île de Giens et bateaux pour Porquerolles et Port-Cros",
        "Octobre : festival international de mode, de photographie et d'accessoires, villa Noailles (du 15 au 18 octobre en 2026)",
        "Printemps et automne : voile, windsurf et kitesurf à l'Almanarre, une clientèle de sportifs",
        "Toute l'année : l'aéroport de Toulon-Hyères et la clientèle de passage"
      ],
      "menage": [
        "<strong>Sable et vent :</strong> à Giens et à l'Almanarre, le sable entre partout. Comptez les baies vitrées, les rails et la terrasse dans la prestation.",
        "<strong>Accès l'été :</strong> la presqu'île n'a que deux routes, vite chargées en juillet et en août. Prévoyez large entre deux logements.",
        "<strong>Sur les îles :</strong> à Porquerolles, le linge voyage en bateau. Un stock sur place évite bien des soucis."
      ],
      "photo": [
        "<strong>Ce qui fait cliquer :</strong> la mer, les pins, une terrasse, et la vieille ville avec ses arches et ses fleurs.",
        "<strong>Sportifs :</strong> montrez le local à matériel, la douche extérieure et le parking.",
        "<strong>Timing :</strong> faites les photos en mai, avant l'affluence des îles."
      ],
      "sources": [
        {
          "label": "Métropole Toulon Provence Méditerranée : déclarer votre activité de location",
          "url": "https://metropoletpm.fr/demarches/declarer-votre-activite-de-location-de-meubles-de-tourisme-et-chambres-dhotes"
        }
      ],
      "evSources": [
        {
          "label": "Villa Noailles : festival de Hyères, 41e édition",
          "url": "https://villanoailles.com/en/festivals/41e-festival-international-de-mode-de-photographie-et-d-accessoires-hyeres"
        }
      ]
    }),
    verifie: "décembre 2026",
    marche: {"releve":"décembre 2026","sources":[{"label":"AirDNA : marché de la location courte durée, Hyères (annonces, occupation, prix moyen)","url":"https://www.airdna.co/vacation-rental-data/app/fr/provence-alpes-cote-d-azur/hyeres/overview"}]},
  },

  'cagnes-sur-mer': {
    ...ville({
      "ville": "Cagnes-sur-Mer",
      "usage": "<strong>Résidence secondaire ou logement dédié : déclaration préalable en mairie</strong> avant de louer. Demandez aussi à la mairie si une autorisation de changement d'usage s'applique : la commune fait partie de la Métropole Nice Côte d'Azur, où certaines villes, dont Nice, l'exigent.",
      "pics": [
        "Juillet et août : plages du Cros-de-Cagnes et visiteurs de la Côte d'Azur",
        "De décembre à mars : meeting d'hiver de l'hippodrome (du 2 décembre 2026 au 14 mars 2027)",
        "Mai : Festival de Cannes et Grand Prix de Monaco, avec des voyageurs qui se logent plus loin",
        "Toute l'année : l'aéroport de Nice, à quelques kilomètres, et la clientèle professionnelle"
      ],
      "menage": [
        "<strong>Occupation élevée :</strong> peu de jours vides entre deux séjours. Une équipe de secours évite d'annuler une arrivée.",
        "<strong>Haut-de-Cagnes :</strong> rues en pente et accès limité aux voitures. Comptez le portage du linge dans le temps et dans le tarif.",
        "<strong>Arrivées tardives :</strong> les vols du soir à Nice décalent les entrées. Prévoyez une boîte à clés."
      ],
      "photo": [
        "<strong>Ce qui fait cliquer :</strong> la vue sur la mer ou sur le château Grimaldi, une terrasse, une ruelle du village.",
        "<strong>Voyageurs sans voiture :</strong> indiquez la distance à la gare et à la plage en légende.",
        "<strong>Timing :</strong> l'hiver est lumineux ici : des photos en février donnent un ciel net et des plages calmes."
      ],
      "sources": [
        {
          "label": "Cagnes-sur-Mer : télédéclaration de la taxe de séjour",
          "url": "https://cagnessurmer.taxesejour.fr/"
        }
      ],
      "evSources": [
        {
          "label": "Nice Côte d'Azur Tourisme : meeting hippique d'hiver",
          "url": "https://www.explorenicecotedazur.com/evenement/meeting-hippique-dhiver/"
        }
      ]
    }),
    verifie: "décembre 2026",
    marche: {"releve":"décembre 2026","sources":[{"label":"AirDNA : marché de la location courte durée, Cagnes-sur-Mer (annonces, occupation, prix moyen)","url":"https://www.airdna.co/vacation-rental-data/app/fr/provence-alpes-cote-d-azur/cagnes-sur-mer/overview"}]},
  },

  'le-havre': {
    ...ville({
      "ville": "Le Havre",
      "usage": "<strong>Tout meublé de tourisme se déclare à la mairie du Havre avant de louer, résidence principale comprise</strong> : formulaire Cerfa 14004 au service Commerce, ou en ligne. Demandez au même service si une autorisation de changement d'usage s'applique à votre logement.",
      "pics": [
        "De fin juin à fin septembre : Un Été au Havre, art contemporain en ville (du 27 juin au 20 septembre en 2026)",
        "De mai à septembre : escales de croisière et week-ends à la mer",
        "Automne des années impaires : départ de la Transat Café L'Or, avec une ville très remplie",
        "Toute l'année : le port, l'industrie et les chantiers, une demande pro en semaine"
      ],
      "menage": [
        "<strong>Clientèle pro :</strong> des séjours du lundi au vendredi et des arrivées en soirée. Un créneau fixe le vendredi suffit souvent.",
        "<strong>Immeubles Perret :</strong> grands appartements et baies vitrées. Les vitres prennent du temps, comptez-les à part.",
        "<strong>Nuit avant le ferry ou la croisière :</strong> des départs très tôt et des séjours d'une nuit. Une remise en état rapide se négocie au forfait."
      ],
      "photo": [
        "<strong>Ce qui fait cliquer :</strong> la lumière des grandes fenêtres, une vue sur la mer ou sur l'église Saint-Joseph, une déco années 1950.",
        "<strong>Clientèle pro :</strong> montrez le bureau, la cuisine équipée et le stationnement.",
        "<strong>Timing :</strong> faites les photos avant fin juin, pour être prêt au lancement d'Un Été au Havre."
      ],
      "sources": [
        {
          "label": "Ville du Havre : déclaration de meublé de tourisme",
          "url": "https://lehavre.fr/services-au-quotidien/commerces-entreprises/declaration-de-meuble-de-tourisme"
        }
      ],
      "evSources": [
        {
          "label": "Le Havre Étretat Tourisme : Un Été au Havre 2026",
          "url": "https://www.lehavre-etretat-tourisme.com/en/fiche/le-havre/un-ete-au-havre-2026_TFOFMANOR076V5268AT/"
        }
      ]
    }),
    verifie: "décembre 2026",
    marche: {"releve":"décembre 2026","sources":[{"label":"AirDNA : marché de la location courte durée, Le Havre (annonces, occupation, prix moyen)","url":"https://www.airdna.co/vacation-rental-data/app/fr/normandy/le-havre/overview"}]},
  },

  'aix-les-bains': {
    ...ville({
      "ville": "Aix-les-Bains",
      "usage": "<strong>Résidence secondaire ou logement dédié : déclaration préalable</strong> avant de louer, selon la démarche indiquée par la Ville et Grand Lac. Demandez à la mairie si une autorisation de changement d'usage est aussi exigée : depuis la loi Le Meur, toute commune peut l'instaurer.",
      "pics": [
        "Juillet : festival Musilac, au bord du lac (du 8 au 11 juillet en 2027)",
        "Juillet et août : plages, bateaux et vélo autour du lac du Bourget",
        "Saison thermale : des curistes pour des séjours de trois semaines",
        "Hiver : ski et raquettes au Revard, à une vingtaine de kilomètres"
      ],
      "menage": [
        "<strong>Séjours de curistes :</strong> trois semaines sur place, donc moins de rotations. Proposez un ménage chaque semaine avec changement du linge.",
        "<strong>Musilac :</strong> quatre soirs de concert et une ville pleine. Bloquez votre équipe dès que les dates sont annoncées.",
        "<strong>Retour du lac :</strong> maillots, serviettes et sable. Un étendoir et un bac à l'entrée limitent les dégâts."
      ],
      "photo": [
        "<strong>Ce qui fait cliquer :</strong> le lac et les montagnes depuis le balcon, une façade Belle Époque.",
        "<strong>Curistes :</strong> montrez la cuisine, un vrai fauteuil, l'ascenseur et la distance aux thermes.",
        "<strong>Timing :</strong> faites les photos en juin, quand le lac est bleu et avant Musilac."
      ],
      "sources": [
        {
          "label": "Ville d'Aix-les-Bains : déclarer un meublé de tourisme",
          "url": "https://www.aixlesbains.fr/annuaires/catalogue-des-demarches/detail/declarer-un-meuble-de-tourisme"
        },
        {
          "label": "Grand Lac : la taxe de séjour",
          "url": "https://grand-lac.fr/au-quotidien/amenagement-et-developpement-du-territoire/tourisme/la-taxe-de-sejour"
        }
      ],
      "evSources": [
        {
          "label": "Sortir à Paris : Musilac 2027, dates et programme",
          "url": "https://www.sortiraparis.com/en/getaways-from-paris/southeast/articles/50323-musilac-2027-the-libertines-ibeyi-nto-and-the-rest-of-the-lineup"
        }
      ]
    }),
    verifie: "décembre 2026",
    marche: {"releve":"décembre 2026","sources":[{"label":"AirDNA : marché de la location courte durée, Aix-les-Bains (annonces, occupation, prix moyen)","url":"https://www.airdna.co/vacation-rental-data/app/fr/auvergne-rhone-alpes/aix-les-bains/overview"}]},
  },

  blois: {
    ...ville({
      "ville": "Blois",
      "usage": "<strong>Résidence secondaire ou logement dédié : déclaration en mairie</strong> avant de louer, avec le formulaire disponible en mairie ou sur Service-Public. Demandez à la Ville si une autorisation de changement d'usage est aussi exigée : depuis la loi Le Meur, toute commune peut l'instaurer.",
      "pics": [
        "D'avril à septembre : châteaux de la Loire et Loire à Vélo, la haute saison",
        "Octobre : les Rendez-vous de l'histoire (du 7 au 11 octobre en 2026), avec une ville complète",
        "Vacances scolaires : la Maison de la magie et le ZooParc de Beauval, une clientèle de familles",
        "Toute l'année : week-ends en couple, à moins de deux heures de Paris en train"
      ],
      "menage": [
        "<strong>Séjours d'une ou deux nuits :</strong> les visiteurs enchaînent les châteaux. Beaucoup de rotations, donc une équipe disponible en semaine aussi.",
        "<strong>Cyclistes :</strong> boue, sacoches et lessives. Un abri à vélos et une machine à laver changent tout.",
        "<strong>Rendez-vous de l'histoire :</strong> cinq jours complets en octobre. Calez les créneaux dès l'annonce des dates."
      ],
      "photo": [
        "<strong>Ce qui fait cliquer :</strong> une vue sur la Loire, le château ou les toits d'ardoise, des poutres, une cheminée.",
        "<strong>Cyclistes :</strong> montrez l'abri à vélos et la distance à l'itinéraire de la Loire à Vélo.",
        "<strong>Timing :</strong> faites les photos en avril ou en mai, avec les jardins en fleurs, avant l'arrivée des familles."
      ],
      "sources": [
        {
          "label": "Blois Chambord : ouvrir un meublé de tourisme ou une chambre d'hôtes",
          "url": "https://www.bloischambord.com/en/members-area/chambre-dhotes-reference-other-labels-and-brands/"
        }
      ],
      "evSources": [
        {
          "label": "Les Rendez-vous de l'histoire, 29e édition",
          "url": "https://www.defense.gouv.fr/chemins-memoire/evenements/29e-rendez-vous-lhistoire-blois"
        }
      ]
    }),
    verifie: "décembre 2026",
    marche: {"releve":"décembre 2026","sources":[{"label":"AirDNA : marché de la location courte durée, Blois (annonces, occupation, prix moyen)","url":"https://www.airdna.co/vacation-rental-data/app/fr/centre-val-de-loire"}]},
  },

  'la-ciotat': {
    ...ville({
      "ville": "La Ciotat",
      "usage": "<strong>Résidence secondaire ou logement dédié : autorisation de changement d'usage obligatoire dès la première nuit</strong> (règlement appliqué depuis le 15 septembre 2022). Elle est personnelle, valable 3 ans et renouvelable, et se demande en ligne sur declaloc.fr, comme le numéro d'enregistrement.",
      "faqPlafond": "À La Ciotat, une résidence principale peut être louée en meublé de tourisme <strong>120 nuits par an maximum</strong>, sans autorisation de changement d'usage mais avec un numéro d'enregistrement. Pour tout autre logement, l'autorisation de changement d'usage est obligatoire dès la première nuit.",
      "pics": [
        "De juin à septembre : plages et calanques de Figuerolles et du Mugel",
        "Juin : festival du Premier Film à l'Eden-Théâtre (du 10 au 14 juin en 2026)",
        "Septembre : Lumexplore, festival du film d'exploration (du 9 au 13 septembre en 2026)",
        "Toute l'année : les chantiers de grands yachts, avec des équipages et des techniciens en mission"
      ],
      "menage": [
        "<strong>Équipages en mission :</strong> des séjours de plusieurs semaines hors saison. Proposez un ménage hebdomadaire avec linge.",
        "<strong>Vieux port :</strong> ruelles et immeubles sans ascenseur. Le portage du linge compte dans le tarif.",
        "<strong>Samedis d'été :</strong> plages et calanques remplissent les rues. Donnez à l'équipe une place de parking ou un créneau tôt le matin."
      ],
      "photo": [
        "<strong>Ce qui fait cliquer :</strong> le Bec de l'Aigle, une calanque, le vieux port avec ses façades colorées.",
        "<strong>Lumière :</strong> le matin éclaire bien le port et les plages. Fermez à moitié les volets en plein midi.",
        "<strong>Timing :</strong> faites les photos en mai. L'été, l'accès aux massifs peut être fermé selon le risque d'incendie."
      ],
      "sources": [
        {
          "label": "Destination La Ciotat : réglementation et procédure",
          "url": "https://www.destinationlaciotat.com/app/uploads/laciotat/2023/04/reglementationprocedure.pdf"
        },
        {
          "label": "Métropole Aix-Marseille-Provence : règlement de changement d'usage de La Ciotat",
          "url": "https://deliberations.ampmetropole.fr/documents/metropole/deliberations/2022/06/30/ANNEXE/24174_V10%20Projet%20reglement%20changement%20usage%20la%20ciotat%20002.pdf"
        }
      ],
      "evSources": [
        {
          "label": "Destination La Ciotat : festival du Premier Film",
          "url": "https://en.destinationlaciotat.com/offers/first-film-festival-la-ciotat-en-4018994/"
        },
        {
          "label": "Destination La Ciotat : Lumexplore",
          "url": "https://en.destinationlaciotat.com/offers/lumexplore-international-film-festival-of-scientific-and-environmental-exploration-la-ciotat-en-4067450/"
        }
      ]
    }),
    verifie: "décembre 2026",
    marche: {"releve":"décembre 2026","sources":[{"label":"AirDNA : marché de la location courte durée, La Ciotat (annonces, occupation, prix moyen)","url":"https://www.airdna.co/vacation-rental-data/app/fr/provence-alpes-cote-d-azur/la-ciotat/overview"}]},
  },

  'valence-drome': {
    ...ville({
      "ville": "Valence",
      "usage": "<strong>Résidence secondaire ou logement dédié : déclaration préalable auprès de la mairie</strong>, en ligne sur DéclaLoc ou avec le formulaire Cerfa 14004*04. Demandez à la Ville si une autorisation de changement d'usage est aussi exigée : depuis la loi Le Meur, toute commune peut l'instaurer.",
      "pics": [
        "Septembre : festival Valence en Gastronomie, au champ de Mars (du 10 au 13 septembre en 2026)",
        "Juillet et août : l'étape sur la route du sud, souvent pour une seule nuit",
        "Printemps et été : le Vercors, la ViaRhôna à vélo et les vignobles de la vallée du Rhône",
        "Toute l'année : déplacements professionnels, étudiants et hôpital, une demande régulière en semaine"
      ],
      "menage": [
        "<strong>Nuits d'étape :</strong> l'été, des arrivées en fin de journée et des départs tôt. Un ménage par jour est possible, prévoyez-le dans le prix.",
        "<strong>Clientèle pro :</strong> des séjours en semaine et des logements libres le week-end, le bon moment pour un ménage de fond.",
        "<strong>Petits prix de nuit :</strong> le ménage pèse lourd dans le total. Un forfait fixe par taille de logement rassure les voyageurs."
      ],
      "photo": [
        "<strong>Ce qui fait cliquer :</strong> une terrasse, la vue sur Crussol ou sur le Vercors, une façade du centre ancien.",
        "<strong>Voyageurs d'étape :</strong> montrez le parking, la climatisation et le lit prêt dès les premières photos.",
        "<strong>Timing :</strong> faites les photos au printemps, avant les départs en vacances vers le sud."
      ],
      "sources": [
        {
          "label": "Ville de Valence : chambres d'hôtes et meublés de tourisme",
          "url": "https://www.valence.fr/mon-quotidien/commerce/reglementation-commerce/chambres-dhotes-et-meubles-de-tourisme/"
        },
        {
          "label": "Valence Romans Agglo : déclaration et taxe de séjour",
          "url": "https://valenceromans.taxesejour.fr/portail/homepage-declaloc"
        }
      ],
      "evSources": [
        {
          "label": "Valence en Gastronomie 2026 : dates",
          "url": "https://www.jds.fr/valence/manifestations/festival/valence-en-gastronomie-festival-2026-1333619_A"
        }
      ]
    }),
    verifie: "décembre 2026",
    marche: {"releve":"décembre 2026","sources":[{"label":"AirDNA : marché de la location courte durée, Valence (annonces, occupation, prix moyen)","url":"https://www.airdna.co/vacation-rental-data/app/fr/auvergne-rhone-alpes/valence/overview"}]},
  },

  'les-deux-alpes': {
    ...ville({
      "ville": "Les Deux Alpes",
      "usage": "<strong>Résidence secondaire ou logement dédié : déclaration obligatoire en mairie.</strong> La commune délivre un numéro à afficher sur chaque annonce et propose un espace en ligne pour déclarer le logement et la taxe de séjour. Demandez-lui si une autorisation de changement d'usage est aussi exigée.",
      "pics": [
        "De fin novembre à début mai : la saison de ski (du 28 novembre 2026 au 2 mai 2027)",
        "Noël, Nouvel An et février : les semaines les plus demandées de l'année",
        "Mai : ski en haute altitude annoncé pour la fin du mois",
        "Juillet et août : VTT de descente, randonnée et cols de l'Oisans à vélo"
      ],
      "menage": [
        "<strong>Tout le monde le samedi :</strong> l'hiver, les séjours changent le même jour. Réservez votre équipe avant l'ouverture de la station.",
        "<strong>Neige et matériel :</strong> sols mouillés, chaussures et skis. Un tapis absorbant et un casier propre font gagner du temps.",
        "<strong>Fin de saison :</strong> profitez de mai et de l'automne pour le grand ménage, les matelas et les petites réparations."
      ],
      "photo": [
        "<strong>Ce qui fait cliquer :</strong> les sommets depuis le balcon, un salon chaleureux, la neige sur les toits.",
        "<strong>Pratique :</strong> montrez le casier à skis, le sèche-chaussures et la distance aux remontées en légende.",
        "<strong>Timing :</strong> deux séries, une sous la neige et une en été. Les photos d'hiver se font en janvier, entre Noël et février."
      ],
      "sources": [
        {
          "label": "Mairie des Deux Alpes",
          "url": "https://www.mairie2alpes.fr/"
        },
        {
          "label": "Les 2 Alpes, club propriétaires : pourquoi et comment louer",
          "url": "https://clubproprietaires.les2alpes.com/pourquoi-et-comment-louer"
        }
      ],
      "evSources": [
        {
          "label": "Skiworld : saison 2026-2027 des 2 Alpes",
          "url": "https://www.skiworld.co.uk/blog/?p=15681"
        }
      ]
    }),
    verifie: "décembre 2026",
    marche: {"releve":"décembre 2026","sources":[{"label":"AirROI : marché de la location courte durée aux Deux Alpes (annonces 2025, occupation et prix moyen 2026)","url":"https://airroi.com/airbnb-data/france/auvergne-rh%C3%B4ne-alpes/les-deux-alpes"}]},
  },

  agde: {
    ...ville({
      "ville": "Agde",
      "usage": "<strong>Résidence secondaire ou logement dédié : déclaration en mairie</strong> avant de louer, en ligne ou avec le formulaire Cerfa 14004*04. Pour le changement d'usage, le portail de la commune renvoie vers la mairie : demandez-lui si une autorisation s'applique à votre logement.",
      "pics": [
        "Juillet et août : plages du Cap d'Agde et du Grau d'Agde, la haute saison",
        "Fin juillet : fête de la mer au Cap d'Agde (le 26 juillet en 2026)",
        "Toussaint : Salon nautique d'automne, au port du Cap d'Agde (du 28 octobre au 1er novembre en 2026)",
        "Avril à juin et septembre : longs week-ends, vélo et canal du Midi"
      ],
      "menage": [
        "<strong>Résidences du Cap :</strong> beaucoup d'appartements au même endroit. Une équipe peut enchaîner plusieurs logements sans reprendre la voiture.",
        "<strong>Sable et climatisation :</strong> l'été, ajoutez les rails de baie vitrée et les filtres de climatisation à la liste.",
        "<strong>Remise en route :</strong> après un hiver fermé, prévoyez un grand ménage en mars, avant les vacances de printemps."
      ],
      "photo": [
        "<strong>Ce qui fait cliquer :</strong> la mer ou le port depuis la loggia, une piscine de résidence, une terrasse meublée.",
        "<strong>Petits appartements :</strong> rangez tout et ouvrez les volets. Montrez clairement le coin nuit et la cabine.",
        "<strong>Timing :</strong> faites les photos en mai, avec les plages propres et la piscine ouverte."
      ],
      "sources": [
        {
          "label": "Ville d'Agde : la taxe de séjour",
          "url": "https://www.ville-agde.fr/economie/finances/la-taxe-de-sejour"
        },
        {
          "label": "Agde : déclarer un meublé de tourisme",
          "url": "https://agde.taxesejour.fr/portail/homepage-declaloc"
        }
      ],
      "evSources": [
        {
          "label": "Hérault Tourisme : Salon nautique d'automne",
          "url": "https://www.herault-tourisme.com/fr/fiche/fetes-et-manifestations/salon-nautique-d-automne-27eme-edition-cap-d-agde_TFOFMALAR034V52T0J3/"
        },
        {
          "label": "Hérault Tourisme : fête de la mer",
          "url": "https://www.herault-tourisme.com/fr/fiche/fetes-et-manifestations/fete-de-la-mer-cap-d-agde-agde_TFOFMALAR034V52T0IQ/"
        }
      ]
    }),
    verifie: "décembre 2026",
    marche: {"releve":"décembre 2026","sources":[{"label":"AirDNA : marché de la location courte durée, Agde (annonces, occupation, prix moyen)","url":"https://www.airdna.co/vacation-rental-data/app/fr"}]},
  },

  'porto-vecchio': {
    ...ville({
      "ville": "Porto-Vecchio",
      "usage": "<strong>Résidence secondaire : autorisation de changement d'usage à demander à la mairie</strong>, règlement appliqué depuis le 1er avril 2025. D'après la presse locale, les autorisations sont temporaires et les premières courent jusqu'au 31 décembre 2026 : demandez dès maintenant à la mairie comment les renouveler.",
      "pics": [
        "Juillet et août : Palombaggia, Santa Giulia et la citadelle, la très haute saison",
        "Début août : Porto-Vecchio Jazz Festival (du 3 au 7 août en 2026)",
        "14 et 15 août : fêtes de l'Assomption, avec feu d'artifice et procession",
        "Mai, juin et septembre : couples et randonneurs, avec une mer encore douce"
      ],
      "menage": [
        "<strong>Villas avec piscine :</strong> comptez les extérieurs, le mobilier de jardin et le local de bain. Deux personnes valent mieux qu'une.",
        "<strong>Routes de plage :</strong> l'été, les accès à Palombaggia et à Santa Giulia sont saturés. Prévoyez un passage tôt le matin.",
        "<strong>Linge :</strong> réservez la blanchisserie avant la saison, tout le sud de l'île travaille en même temps."
      ],
      "photo": [
        "<strong>Ce qui fait cliquer :</strong> la mer turquoise, la piscine, une terrasse à l'ombre des pins.",
        "<strong>Vue du ciel :</strong> un drone montre bien la distance à la plage. Demandez au photographe s'il est déclaré pour voler.",
        "<strong>Timing :</strong> faites les photos fin mai ou début juin : végétation verte, lumière douce, plages vides."
      ],
      "sources": [
        {
          "label": "Corse Net Infos : Porto-Vecchio et les meublés de tourisme",
          "url": "https://www.corsenetinfos.corsica/Porto-Vecchio-serre-la-vis-aux-meubles-de-tourisme-declaration-obligatoire-des-le-1er-avril_a82926.html"
        },
        {
          "label": "Conseil municipal de Porto-Vecchio, octobre 2024",
          "url": "https://politique.pappers.fr/commune/document/72bdb5e48445a4964553d9d11f4e48ca"
        }
      ],
      "evSources": [
        {
          "label": "Porto-Vecchio Jazz Festival",
          "url": "https://www.festivalenfrance.com/festival/porto-vecchio-jazz-festival"
        },
        {
          "label": "Office de tourisme de Porto-Vecchio : fêtes du 14 août",
          "url": "https://www.portovecchio-tourisme.corsica/agenda/festivites-du-14-aout-a-portivechju-2/"
        }
      ]
    }),
    verifie: "décembre 2026",
    marche: {"releve":"décembre 2026","sources":[{"label":"AirDNA : marché de la location courte durée, Porto-Vecchio (annonces, occupation, prix moyen)","url":"https://www.airdna.co/vacation-rental-data/app/fr/corsica/porto-vecchio/overview"}]},
  },

  anglet: {
    ...ville({
      "ville": "Anglet",
      "usage": "<strong>Résidence secondaire : autorisation de changement d'usage obligatoire dès le premier jour</strong>, délivrée par la mairie pour 3 ans et pour un seul logement. Le règlement du Pays basque prévoit aussi une compensation dans certains cas : posez la question à la mairie avant d'acheter ou de louer.",
      "faqPlafond": "À Anglet, une résidence principale peut être louée en meublé de tourisme <strong>120 jours par an maximum</strong>, sans autorisation de changement d'usage mais avec un numéro d'enregistrement. Pour une résidence secondaire, l'autorisation est obligatoire dès le premier jour de location.",
      "pics": [
        "Juillet et août : plages, surf et vacances en famille, la haute saison",
        "Fin juillet : Anglet Beach Rugby Festival, plage de la Barre (du 30 juillet au 2 août en 2026)",
        "Fin août : Surf de Nuit (le 28 août en 2026)",
        "Printemps et automne : les meilleures vagues, le golf de Chiberta et les week-ends"
      ],
      "menage": [
        "<strong>Surfeurs :</strong> sable, combinaisons mouillées et planches. Une douche extérieure et un coin de rangement font gagner du temps à chaque départ.",
        "<strong>Humidité de l'océan :</strong> aérez, surveillez les joints et les placards. Un petit déshumidificateur aide l'hiver.",
        "<strong>Pas de train au bord de mer :</strong> les équipes viennent en voiture. Indiquez où se garer, surtout à la Chambre d'Amour."
      ],
      "photo": [
        "<strong>Ce qui fait cliquer :</strong> l'océan, une terrasse en bois, un intérieur clair et simple.",
        "<strong>Surf :</strong> montrez le rangement des planches et écrivez la distance aux plages.",
        "<strong>Timing :</strong> profitez d'une journée claire de mai ou de septembre, la lumière de fin de journée est la plus belle."
      ],
      "sources": [
        {
          "label": "Ville d'Anglet : location de meublés de courte durée",
          "url": "https://www.anglet.fr/ma-ville/ma-mairie/fiche-pratique/actualites/location-de-meubles-de-courte-duree/"
        },
        {
          "label": "Communauté Pays basque : demande de changement d'usage",
          "url": "https://www.communaute-paysbasque.fr/mes-demarches/demarches/faire-une-demande-de-changement-dusage"
        }
      ],
      "evSources": [
        {
          "label": "Guide du Pays basque : Anglet Beach Rugby Festival",
          "url": "https://www.guide-du-paysbasque.com/fr/agenda/evenements-sportifs/anglet-46/anglet-beach-rugby-festival-129461.html"
        },
        {
          "label": "Unidivers : Surf de Nuit à Anglet",
          "url": "https://unidivers.fr/event/surf-de-nuit-anglet-anglet-pyrenees-atlantiques-2026-08-28/"
        }
      ]
    }),
    verifie: "décembre 2026",
    marche: {"releve":"décembre 2026","sources":[{"label":"AirROI : marché de la location courte durée à Anglet (annonces, occupation, prix moyen)","url":"https://www.airroi.com/data-portal/markets/anglet-france"}]},
  },

  capbreton: {
    ...ville({
      "ville": "Capbreton",
      "usage": "<strong>Résidence secondaire ou logement dédié : déclaration obligatoire en mairie</strong> avant de louer, en ligne ou avec le formulaire Cerfa 14004*04. Pour le changement d'usage, le portail de la commune renvoie vers les services de la mairie : appelez-les avant de publier votre annonce.",
      "pics": [
        "Juillet et août : plages, marchés et sorties en mer, la haute saison",
        "Mai : festival du Conte (du 13 au 17 mai en 2026)",
        "Mi-juin : fête de la mer (les 13 et 14 juin en 2026)",
        "Septembre et octobre : les surfeurs et les grandes compétitions chez les voisins d'Hossegor"
      ],
      "menage": [
        "<strong>Sable et résine de pin :</strong> prévoyez un paillasson dehors, un autre dedans et un aspirateur solide.",
        "<strong>Vélos et planches :</strong> un abri fermé évite de les retrouver dans le salon. Le ménage est plus court.",
        "<strong>Maisons avec jardin :</strong> aiguilles de pin, mobilier et barbecue. Comptez l'extérieur dans la prestation."
      ],
      "photo": [
        "<strong>Ce qui fait cliquer :</strong> l'océan, l'estacade, une terrasse sous les pins.",
        "<strong>À vélo :</strong> les pistes relient le port, les plages et Hossegor. Montrez les vélos s'ils sont prêtés.",
        "<strong>Timing :</strong> faites les photos en mai ou en juin, avec le jardin vert et la lumière du soir."
      ],
      "sources": [
        {
          "label": "Ville de Capbreton : déclarer un meublé de tourisme",
          "url": "https://capbreton.taxesejour.fr/portail/homepage-declaloc"
        }
      ],
      "evSources": [
        {
          "label": "Ville de Capbreton : festival du Conte 2026",
          "url": "https://www.capbreton.fr/fileadmin/mediatheque/Presse/CP/260310_FestivalConte_Capbreton_CP.pdf"
        },
        {
          "label": "JDS : fête de la mer de Capbreton 2026",
          "url": "https://www.jds.fr/capbreton/actu/programme-de-la-fete-de-la-mer-2026-a-capbreton-80-ans-d-une-celebration-maritime-incontournable-1590340_A"
        }
      ]
    }),
    verifie: "décembre 2026",
    marche: {"releve":"décembre 2026","sources":[{"label":"AirDNA : marchés de Nouvelle-Aquitaine, dont Capbreton (annonces, occupation, prix moyen)","url":"https://www.airdna.co/vacation-rental-data/app/fr/new-aquitaine"}]},
  },

  dunkerque: {
    ...ville({
      "ville": "Dunkerque",
      "usage": "<strong>Résidence secondaire : autorisation de changement d'usage à Malo-les-Bains, à Rosendaël et à Dunkerque centre</strong>, d'après l'office de tourisme. Partout dans la ville, la déclaration préalable en mairie est obligatoire (Cerfa 14004). Les résidences principales ne sont pas concernées par l'autorisation.",
      "pics": [
        "Janvier à mars : le carnaval, avec les Trois Joyeuses autour de Mardi gras (du 7 au 9 février en 2027)",
        "Avril à septembre : week-ends et vacances à Malo-les-Bains, char à voile et kitesurf",
        "Mai et juin : visiteurs de l'opération Dynamo, dont beaucoup de Britanniques",
        "Toute l'année : le port, l'industrie et les chantiers, une demande pro en semaine"
      ],
      "menage": [
        "<strong>Carnaval :</strong> des groupes, des costumes et des nuits courtes. Prévoyez plus de temps au départ et une caution claire dans l'annonce.",
        "<strong>Clientèle de chantier :</strong> séjours longs et chaussures de travail. Un ménage chaque semaine garde le logement en bon état.",
        "<strong>Vent et sable :</strong> à Malo, les vitres et les entrées se salissent vite. Ajoutez-les à chaque passage."
      ],
      "photo": [
        "<strong>Ce qui fait cliquer :</strong> une vue sur la digue, une façade de villa malouine, un salon lumineux.",
        "<strong>Clientèle pro :</strong> montrez le parking, le bureau, la machine à laver et les vrais lits séparés.",
        "<strong>Timing :</strong> guettez une journée de ciel bleu entre avril et juin, la lumière du Nord est alors superbe."
      ],
      "sources": [
        {
          "label": "Office de tourisme de Dunkerque : mon projet de meublé de tourisme",
          "url": "https://www.dunkerque-tourisme.fr/espace-partenaire/createurs-dhebergements/mon-projet-de-meuble-de-tourisme/"
        }
      ],
      "evSources": [
        {
          "label": "JDS : carnaval de Dunkerque",
          "url": "https://www.jds.fr/dunkerque/manifestations/carnaval/carnaval-de-dunkerque-179722_A"
        }
      ]
    }),
    verifie: "décembre 2026",
    marche: {"releve":"décembre 2026","sources":[{"label":"AirDNA : marché de la location courte durée, Dunkerque (annonces, occupation, prix moyen)","url":"https://www.airdna.co/vacation-rental-data/app/fr/hauts-de-france/dunkerque/overview"}]},
  },

  'saint-nazaire': {
    ...ville({
      "ville": "Saint-Nazaire",
      "usage": "<strong>Résidence secondaire : d'après la page de la Ville, pas d'autorisation de changement d'usage ni de numéro d'enregistrement à Saint-Nazaire.</strong> Il faut en revanche déclarer ses locations sur l'espace de la taxe de séjour. Cette page n'est pas récente et la loi Le Meur a changé les règles : vérifiez en mairie avant de louer.",
      "pics": [
        "Toute l'année : les chantiers navals et l'aéronautique, une forte demande pro en semaine",
        "Fin juillet : festival Les Escales, dans le port (du 24 au 26 juillet en 2026)",
        "Juillet et août : plages, sentier des douaniers et visites d'Escal'Atlantic",
        "Printemps et automne : week-ends entre l'estuaire, la Brière et La Baule"
      ],
      "menage": [
        "<strong>Équipes des chantiers :</strong> des séjours de plusieurs semaines et des horaires décalés. Fixez un jour de ménage et prévenez avant de passer.",
        "<strong>Colocations de mission :</strong> plusieurs chambres occupées en même temps. Le linge et la cuisine prennent plus de temps que le reste.",
        "<strong>L'été :</strong> la clientèle change et les séjours raccourcissent. Prévoyez une deuxième personne en juillet et en août."
      ],
      "photo": [
        "<strong>Ce qui fait cliquer :</strong> une vue sur la mer ou sur le port, un intérieur propre et fonctionnel.",
        "<strong>Clientèle pro :</strong> montrez les lits simples, le bureau, le lave-linge et le stationnement.",
        "<strong>Timing :</strong> faites les photos au printemps, puis refaites la terrasse ou le jardin avant l'été."
      ],
      "sources": [
        {
          "label": "Ville de Saint-Nazaire : meublés touristiques et taxe de séjour",
          "url": "https://www.saintnazaire.fr/demarches-administratives/declarer-la-taxe-de-sejour/"
        }
      ],
      "evSources": [
        {
          "label": "JDS : festival Les Escales de Saint-Nazaire",
          "url": "https://www.jds.fr/saint-nazaire/manifestations/festival/festival-les-escales-267241_A"
        }
      ]
    }),
    verifie: "décembre 2026",
    marche: {"releve":"décembre 2026","sources":[{"label":"AirDNA : marché de la location courte durée, Saint-Nazaire (annonces, occupation, prix moyen)","url":"https://www.airdna.co/vacation-rental-data/app/fr/pays-de-la-loire/saint-nazaire/supply"}]},
  },

  albi: {
    ...ville({
      "ville": "Albi",
      "usage": "<strong>Résidence secondaire ou logement dédié : déclaration préalable en mairie</strong> avant de louer (formulaire Cerfa 14004). Demandez à la Ville si une autorisation de changement d'usage est aussi exigée : depuis la loi Le Meur, toute commune peut l'instaurer.",
      "pics": [
        "Juillet : festival Pause Guitare (du 7 au 11 juillet en 2027)",
        "D'avril à octobre : la cité épiscopale et la route des bastides",
        "Juillet et août : la haute saison, avec beaucoup de séjours d'une ou deux nuits",
        "Toute l'année : le circuit d'Albi, l'école des Mines et l'université, une demande régulière"
      ],
      "menage": [
        "<strong>Séjours très courts :</strong> les visiteurs font étape une ou deux nuits. Un forfait fixe par passage évite les surprises.",
        "<strong>Centre piéton :</strong> ruelles et escaliers anciens. Comptez le portage du linge et trouvez un stationnement proche.",
        "<strong>Pause Guitare :</strong> cinq jours où tout est plein. Bloquez votre équipe dès l'annonce des dates."
      ],
      "photo": [
        "<strong>Ce qui fait cliquer :</strong> la brique rouge, une vue sur la cathédrale ou sur le Tarn, des poutres.",
        "<strong>Couleurs :</strong> la brique est plus belle en fin de journée. Évitez midi, qui écrase les tons.",
        "<strong>Fraîcheur :</strong> l'été est chaud. Montrez la climatisation, les volets ou la cour ombragée."
      ],
      "sources": [
        {
          "label": "Ville d'Albi : portail de la taxe de séjour",
          "url": "https://albi.taxesejour.fr/"
        },
        {
          "label": "Albi Tourisme : documents pratiques pour les hébergeurs",
          "url": "https://www.albi-tourisme.fr/espace-pro/documents-pratiques/"
        }
      ],
      "evSources": [
        {
          "label": "Tourisme Occitanie : festival Pause Guitare 2027",
          "url": "https://www.tourisme-occitanie.com/fr/fiche/fete-et-manifestation/festival-pause-guitare-sud-de-france-2027-albi_TFOSITRA2_EVE_5511714/"
        }
      ]
    }),
    verifie: "décembre 2026",
    marche: {"releve":"décembre 2026","sources":[{"label":"AirDNA : marché de la location courte durée, Albi (annonces, occupation, prix moyen)","url":"https://www.airdna.co/vacation-rental-data/app/fr/occitania/albi/overview"}]},
  },

  villeurbanne: {
    ...ville({
      "ville": "Villeurbanne",
      "usage": "<strong>Résidence secondaire : simple déclaration à la mairie de Villeurbanne</strong> (formulaire Cerfa en ligne, par courrier ou sur place), sans demande de changement d'usage ni numéro d'enregistrement, d'après la page de la Ville. Attention, les règles de Lyon, juste à côté, sont bien plus strictes.",
      "pics": [
        "Toute l'année : déplacements professionnels et salons lyonnais, une demande forte en semaine",
        "Début décembre : Fête des Lumières à Lyon (du 5 au 8 décembre en 2026)",
        "Rentrée et examens : le campus de la Doua, avec des étudiants, des parents et des chercheurs",
        "Toute l'année : concerts et matchs dans les grandes salles de l'agglomération"
      ],
      "menage": [
        "<strong>Séjours courts en semaine :</strong> beaucoup d'arrivées tardives. Une boîte à clés et un ménage en début d'après-midi fonctionnent bien.",
        "<strong>Immeubles en ville :</strong> étages, ascenseurs et digicodes. Donnez toutes les informations d'accès par écrit.",
        "<strong>Fête des Lumières :</strong> quatre nuits très demandées. Prévoyez un ménage chaque jour si vous acceptez les séjours d'une nuit."
      ],
      "photo": [
        "<strong>Ce qui fait cliquer :</strong> un salon clair, un vrai bureau, une vue dégagée sur les Gratte-Ciel ou sur Lyon.",
        "<strong>Transports :</strong> écrivez en légende la ligne de métro ou de tramway et le temps jusqu'à la Part-Dieu.",
        "<strong>Petites surfaces :</strong> une pièce bien rangée et trois angles différents valent mieux que dix photos semblables."
      ],
      "sources": [
        {
          "label": "Ville de Villeurbanne : déclarer un meublé de tourisme",
          "url": "https://www.villeurbanne.fr/demarches/habitat-logement/declarer-un-meuble-de-tourisme"
        }
      ],
      "evSources": [
        {
          "label": "Only Lyon Tourisme : Fête des Lumières",
          "url": "https://www.visiterlyon.com/sortir/les-grands-evenements/fete-des-lumieres"
        }
      ]
    }),
    verifie: "décembre 2026",
    marche: {"releve":"décembre 2026","sources":[{"label":"AirDNA : marchés d'Auvergne-Rhône-Alpes, dont Villeurbanne (annonces, occupation, prix moyen)","url":"https://www.airdna.co/vacation-rental-data/app/fr/auvergne-rhone-alpes"}]},
  },

  cholet: {
    ...ville({
      "ville": "Cholet",
      "usage": "<strong>Résidence secondaire ou logement dédié : déclaration préalable en mairie</strong> avant de louer (formulaire Cerfa 14004). Demandez à la Ville si une autorisation de changement d'usage est aussi exigée : depuis la loi Le Meur, toute commune peut l'instaurer.",
      "pics": [
        "D'avril à début novembre : la saison du Puy du Fou, surtout les week-ends et l'été",
        "Avril : le carnaval de Cholet, avec son défilé de nuit (le 25 avril en 2026)",
        "Juillet et août : familles en route vers le parc, la Vendée et l'océan",
        "Toute l'année : entreprises, formations et chantiers, une demande régulière en semaine"
      ],
      "menage": [
        "<strong>Familles du Puy du Fou :</strong> une ou deux nuits, avec des retours tard après le spectacle du soir. Proposez un départ un peu plus tardif et calez le ménage après.",
        "<strong>Lits à refaire :</strong> beaucoup de couchages occupés. Un deuxième jeu de linge par lit est indispensable l'été.",
        "<strong>Semaine et week-end :</strong> la clientèle change le vendredi. C'est le créneau à réserver en premier."
      ],
      "photo": [
        "<strong>Ce qui fait cliquer :</strong> une grande tablée, des chambres pour les enfants, un jardin.",
        "<strong>Puy du Fou :</strong> écrivez le temps de trajet dès la première légende, c'est ce que cherchent les familles.",
        "<strong>Timing :</strong> faites les photos en mars, avant l'ouverture de la saison."
      ],
      "sources": [
        {
          "label": "Ministère de l'Économie : les meublés de tourisme",
          "url": "https://www.entreprises.gouv.fr/fr/tourisme/conseils-strategie/meubles-de-tourisme"
        }
      ],
      "evSources": [
        {
          "label": "JDS : carnaval de Cholet",
          "url": "https://www.jds.fr/cholet/manifestations/carnaval/carnaval-de-cholet-1677842_A"
        }
      ]
    }),
    verifie: "décembre 2026",
    marche: {"releve":"décembre 2026","sources":[{"label":"AirDNA : marché de la location courte durée, Cholet (annonces, occupation, prix moyen)","url":"https://www.airdna.co/vacation-rental-data/app/fr/pays-de-la-loire/cholet/overview"}]},
  },

  biscarrosse: {
    ...ville({
      "ville": "Biscarrosse",
      "usage": "<strong>Résidence secondaire ou logement dédié : déclaration préalable en mairie</strong> avant de louer (formulaire Cerfa 14004). Demandez à la Ville si une autorisation de changement d'usage est aussi exigée : depuis la loi Le Meur, toute commune peut l'instaurer.",
      "pics": [
        "Juillet et août : l'océan et les lacs, la haute saison des familles",
        "Mai : portes ouvertes de l'aéroclub des hydravions (les 30 et 31 mai en 2026)",
        "Mai, juin et septembre : vélo, surf et longs week-ends",
        "Toute l'année : le site d'essais des Landes, avec des missions professionnelles"
      ],
      "menage": [
        "<strong>Sable, pins et lac :</strong> trois sources de saleté en une journée. Un point d'eau dehors change la durée du ménage.",
        "<strong>Plage, bourg et lacs :</strong> comptez une dizaine de kilomètres entre les secteurs. Groupez les logements par zone.",
        "<strong>Hors saison :</strong> aérez les maisons fermées et vérifiez l'humidité avant les vacances de printemps."
      ],
      "photo": [
        "<strong>Ce qui fait cliquer :</strong> la terrasse sous les pins, le lac au coucher du soleil, l'océan à pied.",
        "<strong>Familles :</strong> montrez les vélos, le jardin clos et les chambres des enfants.",
        "<strong>Timing :</strong> faites les photos en juin, avec la lumière longue du soir et le jardin prêt."
      ],
      "sources": [
        {
          "label": "Ville de Biscarrosse : taxe de séjour",
          "url": "https://www.ville-biscarrosse.fr/contacts/finances-taxe-de-sejour/"
        }
      ],
      "evSources": [
        {
          "label": "Landes Atlantique : portes ouvertes de l'aéroclub Aquitaine Hydravions",
          "url": "https://www.landes-holidays.com/agenda/portes-ouvertes-aeroclub-aquitaine-hydravions-fmaaqu040v513cu6"
        }
      ]
    }),
    verifie: "décembre 2026",
    marche: {"releve":"décembre 2026","sources":[{"label":"AirDNA : marchés de Nouvelle-Aquitaine, dont Biscarrosse (annonces, occupation, prix moyen)","url":"https://www.airdna.co/vacation-rental-data/app/fr/new-aquitaine"}]},
  },

  arles: {
    ...ville({
      "ville": "Arles",
      "usage": "<strong>Résidence secondaire : autorisation de changement d'usage obligatoire</strong>, délivrée par la mairie pour 3 ans d'après le règlement municipal de 2024. Un numéro d'enregistrement doit aussi figurer sur toutes les annonces, même pour une résidence principale.",
      "faqPlafond": "À Arles, une résidence principale peut être louée en meublé de tourisme <strong>120 jours par an maximum</strong>, avec un numéro d'enregistrement. Au-delà, et pour toute résidence secondaire, le règlement municipal exige une autorisation de changement d'usage.",
      "pics": [
        "De juillet à début octobre : les Rencontres de la photographie (du 5 juillet au 3 octobre en 2027), avec un pic la première semaine",
        "Pâques : la feria, qui ouvre la saison",
        "Mi-septembre : la Feria du Riz (du 11 au 13 septembre en 2026)",
        "Printemps et automne : la Camargue, les Alpilles et les week-ends culturels"
      ],
      "menage": [
        "<strong>Semaine d'ouverture des Rencontres :</strong> toute la ville est pleine en même temps. Réservez votre équipe dès le printemps.",
        "<strong>Maisons anciennes :</strong> escaliers étroits, tomettes et poutres. Le ménage prend plus de temps que dans un appartement récent de même taille.",
        "<strong>Moustiques et poussière :</strong> aux portes de la Camargue, contrôlez les moustiquaires et les rebords de fenêtres à chaque passage."
      ],
      "photo": [
        "<strong>Un public qui a l'œil :</strong> beaucoup de voyageurs viennent pour la photographie. Des images soignées font vraiment la différence ici.",
        "<strong>Ce qui fait cliquer :</strong> une terrasse sur les toits, une pierre apparente, des volets de couleur.",
        "<strong>Lumière :</strong> elle est dure à midi. Prévoyez la séance le matin ou en fin de journée."
      ],
      "sources": [
        {
          "label": "Ville d'Arles : faire de la location saisonnière",
          "url": "https://arles.fr/sinvestir/location-saisonniere/"
        },
        {
          "label": "Ville d'Arles : règlement du changement d'usage, 2024",
          "url": "https://arles.fr/app/uploads/2024/03/Deliberation-2024_0066-Nouveau-reglement-municipal-relatif-au-changement-dusage-de-locaux-dhabitation-pour-la-location-saisonniere.pdf"
        }
      ],
      "evSources": [
        {
          "label": "JDS : les Rencontres d'Arles",
          "url": "https://www.jds.fr/expos/les-rencontres-d-arles-265522_A"
        }
      ]
    }),
    verifie: "décembre 2026",
    marche: {"releve":"décembre 2026","sources":[{"label":"AirDNA : marché de la location courte durée, Arles (annonces, occupation, prix moyen)","url":"https://www.airdna.co/vacation-rental-data/app/fr/provence-alpes-cote-d-azur/arles/overview"}]},
  },

  'saint-remy-de-provence': {
    ...ville({
      "ville": "Saint-Rémy-de-Provence",
      "usage": "<strong>Numéro d'enregistrement obligatoire pour tout meublé de tourisme</strong>, résidence principale ou non : la mairie le délivre et il doit apparaître dans l'annonce. Pour une résidence secondaire, demandez aussi en mairie si une autorisation de changement d'usage est exigée.",
      "pics": [
        "Lundi de Pentecôte : la fête de la Transhumance (le 25 mai en 2026)",
        "Juin à septembre : la haute saison des mas avec piscine",
        "Mercredi matin : le grand marché provençal, toute l'année",
        "Avril, mai et octobre : randonnée dans les Alpilles, vélo et séjours de couples"
      ],
      "menage": [
        "<strong>Mas et grandes maisons :</strong> comptez la piscine, le pool house et les terrasses à part. Un forfait à la surface habitable ne suffit pas.",
        "<strong>Clientèle exigeante :</strong> draps repassés, accueil soigné et vaisselle impeccable. Prévoyez une liste de contrôle avec photos.",
        "<strong>Mistral :</strong> après un jour de vent, repassez sur les terrasses et le mobilier avant l'arrivée."
      ],
      "photo": [
        "<strong>Ce qui fait cliquer :</strong> la piscine, les oliviers, une table dressée sous une treille.",
        "<strong>Le détail :</strong> tissus, pierre et objets chinés. Quelques gros plans justifient un prix élevé.",
        "<strong>Timing :</strong> choisissez la mi-juin, avec la lavande et le jardin au plus beau."
      ],
      "sources": [
        {
          "label": "Mairie de Saint-Rémy-de-Provence : taxe de séjour et enregistrement",
          "url": "https://www.mairie-saintremydeprovence.com/vos-demarches/demarches-mairie/taxes-de-sejour/"
        }
      ],
      "evSources": [
        {
          "label": "Provence-Alpes-Côte d'Azur Tourisme : Transhumance 2026",
          "url": "https://provence-alpes-cotedazur.com/en/things-to-do/events/all-events/transhumance-2026-saint-remy-de-provence-en-3090470"
        }
      ]
    }),
    verifie: "décembre 2026",
    marche: {"releve":"décembre 2026","sources":[{"label":"AirROI : marché de la location courte durée à Saint-Rémy-de-Provence (annonces, occupation, prix moyen)","url":"https://www.airroi.com/airbnb-data/france/provence-alpes-c%C3%B4te-d'azur/saint-r%C3%A9my-de-provence"}]},
  },

  'sainte-maxime': {
    ...ville({
      "ville": "Sainte-Maxime",
      "usage": "<strong>Déclaration préalable en mairie obligatoire</strong> pour une résidence secondaire : l'office de tourisme demande d'ailleurs un numéro d'enregistrement valide pour classer un meublé. Demandez à la mairie si une autorisation de changement d'usage est aussi exigée.",
      "pics": [
        "Juillet et août : plages et golfe de Saint-Tropez, la très haute saison",
        "Début février : le Corso du Mimosa, sur la promenade (le 7 février en 2027)",
        "Mai, juin et septembre : couples, plaisance et longs week-ends",
        "Fin septembre et début octobre : les régates de Saint-Tropez, juste en face"
      ],
      "menage": [
        "<strong>Circulation du golfe :</strong> l'été, la route côtière est saturée. Choisissez une équipe installée à Sainte-Maxime même.",
        "<strong>Appartements vue mer :</strong> le sel marque les vitres et les garde-corps. Un coup de chiffon à chaque départ garde la vue nette.",
        "<strong>Villas des collines :</strong> piscine, jardin et accès en pente. Prévoyez du temps en plus pour les extérieurs."
      ],
      "photo": [
        "<strong>Ce qui fait cliquer :</strong> le golfe depuis la terrasse, la piscine, un salon ouvert sur la mer.",
        "<strong>Vue mer :</strong> photographiez-la depuis l'intérieur, avec la baie ouverte, pour montrer ce que l'on voit vraiment.",
        "<strong>Timing :</strong> faites les photos en mai, avant les parasols et la foule."
      ],
      "sources": [
        {
          "label": "Office de tourisme de Sainte-Maxime : classement de meublés",
          "url": "https://www.sainte-maxime.com/fr/footer/classement-de-meubles/"
        }
      ],
      "evSources": [
        {
          "label": "Côte d'Azur France : Corso du Mimosa",
          "url": "https://cotedazurfrance.fr/offres/corso-du-mimosa-sainte-maxime-fr-5226569/"
        }
      ]
    }),
    verifie: "décembre 2026",
    marche: {"releve":"décembre 2026","sources":[{"label":"AirDNA : marchés de Provence-Alpes-Côte d'Azur, dont Sainte-Maxime (annonces, occupation, prix moyen)","url":"https://www.airdna.co/vacation-rental-data/app/fr/provence-alpes-cote-d-azur"}]},
  },

  'thonon-les-bains': {
    ...ville({
      "ville": "Thonon-les-Bains",
      "usage": "<strong>Déclaration avec enregistrement obligatoire en mairie</strong>, votée par la Ville en 2023. Les textes locaux mentionnent aussi une autorisation de changement d'usage hors résidence principale, mais le portail de la commune n'est pas clair sur ce point : faites-vous confirmer la règle par la mairie avant de louer.",
      "pics": [
        "Juillet et août : le Léman, les plages et le port de Rives",
        "Fin juillet : les Fondus du Macadam, festival des arts de la rue (du 29 juillet au 1er août en 2026)",
        "Début septembre : la foire de Crête, le premier jeudi du mois",
        "De décembre à mars : skieurs en route vers les Portes du Soleil et étapes d'une nuit"
      ],
      "menage": [
        "<strong>Séjours variés :</strong> une nuit d'étape l'hiver, trois semaines pour une cure. Prévoyez deux tarifs avec votre équipe.",
        "<strong>Main-d'œuvre :</strong> la Suisse voisine attire beaucoup de salariés. Trouvez votre équipe tôt et proposez des passages réguliers.",
        "<strong>Calcaire :</strong> surveillez les parois de douche et la robinetterie, un détail que les voyageurs voient tout de suite."
      ],
      "photo": [
        "<strong>Ce qui fait cliquer :</strong> le lac depuis le balcon, une terrasse, les montagnes derrière.",
        "<strong>Deux saisons :</strong> une série l'été et une photo d'hiver chaleureuse, l'annonce sert toute l'année.",
        "<strong>Brume du lac :</strong> choisissez une matinée claire, sinon la vue disparaît."
      ],
      "sources": [
        {
          "label": "Thonon-les-Bains : déclarer un meublé de tourisme",
          "url": "https://thonon.taxesejour.fr/portail/homepage-declaloc"
        },
        {
          "label": "Conseil municipal de Thonon, 20 mars 2023",
          "url": "https://www.ville-thonon.fr/app/uploads/2024/03/proces-verbal-CM-20-03-2023.pdf"
        }
      ],
      "evSources": [
        {
          "label": "Haute-Savoie Mont-Blanc : les Fondus du Macadam",
          "url": "https://hautesavoiemontblanc-tourisme.com/en/offers/fondus-du-macadam-festival-thonon-les-bains-en-5895726/"
        },
        {
          "label": "Haute-Savoie Mont-Blanc : la foire de Crête",
          "url": "https://hautesavoiemontblanc-tourisme.com/en/offers/539th-crete-fair-thonon-les-bains-en-5866293/"
        }
      ]
    }),
    verifie: "décembre 2026",
    marche: {"releve":"décembre 2026","sources":[{"label":"AirDNA : marché de la location courte durée, Thonon-les-Bains (annonces, occupation, prix moyen)","url":"https://www.airdna.co/vacation-rental-data/app/fr/auvergne-rhone-alpes/thonon-les-bains/overview"}]},
  },

  'bourg-saint-maurice': {
    ...ville({
      "ville": "Bourg-Saint-Maurice",
      "usage": "<strong>Enregistrement obligatoire pour chaque logement</strong>, y compris une résidence principale : le numéro doit figurer sur toutes les annonces. Hors résidence principale, une demande de changement d'usage est aussi à faire en ligne, avec des précisions selon les secteurs des Arcs : suivez le guide de la mairie.",
      "pics": [
        "Du 12 décembre 2026 au 24 avril 2027 : la saison d'hiver des Arcs, avec un pic en février",
        "Mi-juillet : la fête de l'Edelweiss, au bourg (le 12 juillet en 2026)",
        "De mi-juin à mi-septembre : vélo, randonnée et eaux vives",
        "Mi-août : le festival Les Jours Heureux (du 11 au 14 août en 2026)"
      ],
      "menage": [
        "<strong>Samedi en station :</strong> tout tourne le même jour, sur quelques heures. Une équipe par résidence évite les trajets.",
        "<strong>Neige et sel :</strong> prévoyez des bacs à chaussures et un vrai lavage des sols à chaque départ.",
        "<strong>Station ou bourg :</strong> la route de montée peut bloquer. Demandez à l'équipe si elle vit en haut ou en bas."
      ],
      "photo": [
        "<strong>Ce qui fait cliquer :</strong> les sommets depuis le balcon, un coin chaleureux, l'accès aux pistes.",
        "<strong>Deux saisons :</strong> prenez la vue sous la neige et en été, puis changez la couverture au printemps.",
        "<strong>Petites surfaces :</strong> montrez les couchages un par un et le casier à skis."
      ],
      "sources": [
        {
          "label": "Mairie de Bourg-Saint-Maurice : meublés de tourisme",
          "url": "https://www.bourgsaintmaurice.fr/demarches-administratives/meubles-de-tourisme"
        },
        {
          "label": "Les Arcs : les démarches du loueur",
          "url": "https://en.lesarcs.com/maison-des-proprietaires/tax-info/obligatory-steps-to-be-taken-by-the-lessor"
        }
      ],
      "evSources": [
        {
          "label": "Les Arcs : dates d'ouverture",
          "url": "https://www.lesarcs.com/en/news-top-les-arcs-press-headquarters"
        },
        {
          "label": "Les Arcs : la fête de l'Edelweiss",
          "url": "https://en.lesarcs.com/to-do-in-les-arcs/events/the-edelweiss-festival"
        }
      ]
    }),
    verifie: "décembre 2026",
    marche: {"releve":"décembre 2026","sources":[{"label":"AirDNA : marchés d'Auvergne-Rhône-Alpes, dont Bourg-Saint-Maurice (annonces, occupation, prix moyen)","url":"https://www.airdna.co/vacation-rental-data/app/fr/auvergne-rhone-alpes"}]},
  },

  gerardmer: {
    ...ville({
      "ville": "Gérardmer",
      "usage": "<strong>Déclaration préalable en mairie obligatoire</strong> pour louer un meublé de tourisme (formulaire Cerfa 14004*04), avec remise d'un récépissé. La page de la mairie ne parle pas de changement d'usage : posez la question avant de louer une résidence secondaire.",
      "pics": [
        "Fin janvier : le Festival international du film fantastique (du 26 au 31 janvier en 2027)",
        "De décembre à mars : ski, luge et vacances scolaires",
        "Au printemps : la fête des Jonquilles, une année sur deux",
        "Juillet et août : baignade, bateau et randonnée autour du lac"
      ],
      "menage": [
        "<strong>Grands chalets :</strong> dix couchages et plus, un sauna ou un bain nordique. Comptez deux personnes et l'entretien de l'eau à part.",
        "<strong>Poêle et cheminée :</strong> cendres, vitre et bois à rentrer. Ajoutez-les à la liste de chaque départ d'hiver.",
        "<strong>Accès en hiver :</strong> chemins enneigés. Prévenez l'équipe si les pneus neige sont indispensables."
      ],
      "photo": [
        "<strong>Ce qui fait cliquer :</strong> le chalet sous la neige, le bain nordique, la vue sur le lac.",
        "<strong>Groupes :</strong> montrez la grande table et chaque chambre, avec le nombre de lits.",
        "<strong>Automne :</strong> les forêts vosgiennes sont superbes en octobre, une bonne période pour refaire vos photos."
      ],
      "sources": [
        {
          "label": "Mairie de Gérardmer : déclaration des meublés",
          "url": "https://mairie-gerardmer.fr/tourisme/d%C3%A9claration-des-meubl%C3%A9s-et-des-chambres-d%E2%80%99h%C3%B4tes"
        }
      ],
      "evSources": [
        {
          "label": "JDS : Festival international du film fantastique",
          "url": "https://www.jds.fr/manifestations/festival/festival-international-film-fantastique-gerardmer-117288_A"
        }
      ]
    }),
    verifie: "décembre 2026",
    marche: {"releve":"décembre 2026","sources":[{"label":"AirDNA : marché de la location courte durée, Gérardmer (annonces, occupation, prix moyen)","url":"https://www.airdna.co/vacation-rental-data/app/fr/grand-est/gerardmer/overview"}]},
  },

  tarbes: {
    ...ville({
      "ville": "Tarbes",
      "usage": "<strong>Déclaration en mairie obligatoire pour tout meublé de tourisme</strong>, en ligne sur le téléservice DéclaLoc. La demande de changement d'usage, quand elle s'applique, passe par le même site : le service Commerce de la mairie vous dira si votre logement est concerné.",
      "pics": [
        "Fin juillet : Equestria, le festival du cheval, au haras (du 21 au 26 juillet en 2026)",
        "Mi-août : Tarbes en Tango (une dizaine de jours, jusqu'au 23 août en 2026)",
        "Juillet : cyclistes en route vers le Tourmalet et l'Aubisque",
        "Toute l'année : aéronautique, université et hôpital, une demande de semaine"
      ],
      "menage": [
        "<strong>Prix de nuit bas :</strong> le ménage pèse lourd dans vos comptes. Fixez un minimum de deux nuits ou un forfait serré.",
        "<strong>Séjours de travail :</strong> proposez un passage par semaine, linge compris, plutôt qu'un grand ménage à la fin.",
        "<strong>Cyclistes et skieurs :</strong> prévoyez un coin pour le matériel et un nettoyage rapide de l'entrée."
      ],
      "photo": [
        "<strong>Ce qui fait cliquer :</strong> un logement propre et clair, un vrai bureau, une vue sur les Pyrénées.",
        "<strong>Clientèle pro :</strong> montrez le parking, la cuisine et l'espace de travail.",
        "<strong>Prix doux :</strong> de bonnes photos permettent de sortir du lot sans baisser le tarif."
      ],
      "sources": [
        {
          "label": "Tarbes : déclarer un meublé de tourisme",
          "url": "https://tarbes.taxesejour.fr/portail/homepage-declaloc"
        },
        {
          "label": "Ville de Tarbes : taxe de séjour",
          "url": "https://www.tarbes.fr/demarche-administrative/declaration-de-la-taxe-de-sejour/"
        }
      ],
      "evSources": [
        {
          "label": "Tourisme Occitanie : festival Equestria",
          "url": "https://www.tourisme-occitanie.com/fr/fiche/fete-et-manifestation/festival-equestria-magie-du-cheval-et-des-arts-tarbes_TFOFMAMIP065V525BQY/"
        },
        {
          "label": "Tourisme Occitanie : Tarbes en Tango",
          "url": "https://www.tourisme-occitanie.com/fr/fiche/fete-et-manifestation/festival-international-tarbes-en-tango-tarbes_TFOFMAMIP065V528RJJ/"
        }
      ]
    }),
    verifie: "décembre 2026",
    marche: {"releve":"décembre 2026","sources":[{"label":"AirDNA : marché de la location courte durée, Tarbes (annonces, occupation, prix moyen)","url":"https://www.airdna.co/vacation-rental-data/app/fr/occitania/tarbes/overview"}]},
  },

  cassis: {
    ...ville({
      "ville": "Cassis",
      "usage": "<strong>Résidence secondaire : autorisation de changement d'usage obligatoire</strong>, à demander en ligne au service urbanisme de la mairie. D'après le règlement publié par la Ville, l'autorisation temporaire dure un an et se renouvelle. La déclaration du meublé en mairie s'ajoute à cette autorisation.",
      "pics": [
        "D'avril à octobre : les Calanques, à pied et en bateau",
        "Fin juin : les fêtes de la mer et de la Saint-Pierre, sur le port (du 26 au 28 juin en 2026)",
        "Juillet et août : très forte demande, accès au massif réglementé selon le risque d'incendie",
        "Vacances d'hiver : quelques belles journées et des séjours de deux nuits"
      ],
      "menage": [
        "<strong>Stationnement :</strong> le centre est presque inaccessible l'été. Donnez à l'équipe une place ou un point de dépose précis.",
        "<strong>Escaliers et ruelles :</strong> tout se porte à la main. Gardez un stock de linge sur place pour éviter les allers-retours.",
        "<strong>Séjours courts :</strong> deux ou trois nuits en moyenne saison. Prévoyez un ménage rapide et un prix fixe."
      ],
      "photo": [
        "<strong>Ce qui fait cliquer :</strong> le cap Canaille ou le port depuis la terrasse.",
        "<strong>Fin de journée :</strong> la falaise devient rouge au coucher du soleil. C'est le moment à ne pas manquer.",
        "<strong>Accès :</strong> ajoutez une photo de l'entrée et du parking, la première question des voyageurs."
      ],
      "sources": [
        {
          "label": "Ville de Cassis : meublés de tourisme",
          "url": "https://www.cassis.fr/gerer-mon-quotidien/urbanisme-et-habitat/meubles-de-tourisme"
        },
        {
          "label": "Cassis : règlement du changement d'usage",
          "url": "https://www.cassis.fr/sites/default/files/2025-01/R%C3%A8glement%20fixant%20les%20conditions%20de%20d%C3%A9livrance%20des%20autorisations.pdf"
        }
      ],
      "evSources": [
        {
          "label": "Provence-Alpes-Côte d'Azur Tourisme : fêtes de la mer de Cassis",
          "url": "https://provence-alpes-cotedazur.com/que-faire/sortir/toutes-les-sorties/fetes-de-la-mer-fete-de-la-saint-pierre-et-des-pecheurs-cassis-fr-2876387/"
        }
      ]
    }),
    verifie: "décembre 2026",
    marche: {"releve":"décembre 2026","sources":[{"label":"AirDNA : marché de la location courte durée, Cassis (annonces, occupation, prix moyen)","url":"https://www.airdna.co/vacation-rental-data/app/fr/provence-alpes-cote-d-azur/cassis/overview"}]},
  },

  calvi: {
    ...ville({
      "ville": "Calvi",
      "usage": "<strong>Résidence secondaire ou logement dédié : déclaration préalable en mairie</strong> avant de louer (formulaire Cerfa 14004). Demandez à la mairie de Calvi si une autorisation de changement d'usage est aussi exigée : depuis la loi Le Meur, toute commune peut l'instaurer.",
      "pics": [
        "Fin juin : Jazz in Calvi (du 23 au 26 juin en 2026)",
        "Juillet et août : la baie, les plages et le port, la haute saison",
        "Mai, juin et septembre : randonneurs du GR20, au départ de Calenzana tout proche",
        "De novembre à mars : une activité très réduite, le bon moment pour les travaux"
      ],
      "menage": [
        "<strong>Saison courte :</strong> réservez votre équipe avant avril, les hôtels recrutent en même temps que vous.",
        "<strong>Vols et ferries :</strong> les horaires décident de l'heure du ménage. Demandez-les aux voyageurs dès la réservation.",
        "<strong>Fermeture d'hiver :</strong> protégez la literie, coupez l'eau et prévoyez une vraie remise en route au printemps."
      ],
      "photo": [
        "<strong>Ce qui fait cliquer :</strong> la citadelle, la baie ou les montagnes enneigées au printemps.",
        "<strong>Plage à pied :</strong> si c'est le cas, montrez le chemin et écrivez les minutes.",
        "<strong>Timing :</strong> fin mai offre une eau claire, un maquis en fleurs et peu de monde."
      ],
      "sources": [
        {
          "label": "Ministère de l'Économie : les meublés de tourisme",
          "url": "https://www.entreprises.gouv.fr/fr/tourisme/conseils-strategie/meubles-de-tourisme"
        }
      ],
      "evSources": [
        {
          "label": "Visit Corsica : Jazz in Calvi",
          "url": "https://www.visit-corsica.com/fr/Mon-sejour/Manifestations/Toutes-les-manifestations/JAZZ-IN-CALVI-FESTIVAL"
        }
      ]
    }),
    verifie: "décembre 2026",
    marche: {"releve":"décembre 2026","sources":[{"label":"AirDNA : marchés de Corse, dont Calvi (annonces, occupation, prix moyen)","url":"https://www.airdna.co/vacation-rental-data/app/fr/corsica"}]},
  },

  lacanau: {
    ...ville({
      "ville": "Lacanau",
      "usage": "<strong>Déclaration en mairie obligatoire</strong> pour un meublé de tourisme hors résidence principale : la commune propose un formulaire en ligne et remet un récépissé. La page de la Ville ne parle pas de changement d'usage : demandez confirmation à la mairie avant de louer.",
      "pics": [
        "Mi-juillet : le Lacanau Pro, compétition de surf (du 8 au 14 juillet en 2026)",
        "Juillet et août : l'océan et le lac, la haute saison des familles",
        "Fin septembre : le semi-marathon de Lacanau (le 27 septembre en 2026)",
        "Printemps et automne : surf, vélo et week-ends des Bordelais"
      ],
      "menage": [
        "<strong>Sable partout :</strong> un point d'eau dehors et des serviettes de plage dédiées raccourcissent chaque ménage.",
        "<strong>Océan ou lac :</strong> une dizaine de kilomètres les séparent. Regroupez vos logements par secteur avec la même équipe.",
        "<strong>Week-ends hors saison :</strong> des séjours de deux nuits et des départs le dimanche soir. Vérifiez que l'équipe travaille le lundi matin."
      ],
      "photo": [
        "<strong>Ce qui fait cliquer :</strong> la terrasse en bois sous les pins, l'océan, les planches prêtes à partir.",
        "<strong>Familles :</strong> montrez les vélos, le jardin et la distance à la plage.",
        "<strong>Timing :</strong> juin et septembre donnent la plus belle lumière, sans la foule."
      ],
      "sources": [
        {
          "label": "Ville de Lacanau : déclarer un meublé de tourisme",
          "url": "https://www.lacanau.fr/mes-demarches/tourisme/declarer-un-meuble-de-tourisme/"
        }
      ],
      "evSources": [
        {
          "label": "ActuNautique : Caraïbos Lacanau Pro 2026",
          "url": "https://www.actunautique.com/2026/03/caraibos-lacanau-pro-2026-45-editions-pour-celebrer-une-legende-europeenne-du-surf.html"
        },
        {
          "label": "Marathons.com : semi-marathon de Lacanau",
          "url": "https://www.marathons.com/fr/divers/un-premier-semi-marathon-a-lacanau-le-27-septembre-2026-marathons-com-a-rencontre-les-organisateurs_73g3"
        }
      ]
    }),
    verifie: "décembre 2026",
    marche: {"releve":"décembre 2026","sources":[{"label":"AirDNA : marché de la location courte durée, Lacanau (annonces, occupation, prix moyen)","url":"https://www.airdna.co/vacation-rental-data/app/fr/new-aquitaine/lacanau/supply"}]},
  },

  'bagneres-de-luchon': {
    ...ville({
      "ville": "Bagnères-de-Luchon",
      "usage": "<strong>Résidence secondaire ou logement dédié : déclaration préalable en mairie</strong> avant de louer (formulaire Cerfa 14004), par le service en ligne DéclaLoc ou sur papier. Demandez à la mairie si une autorisation de changement d'usage est aussi exigée : je n'ai pas trouvé de règle propre à Luchon.",
      "pics": [
        "Vacances de Noël et de février : le ski à Superbagnères et à Peyragudes",
        "Juillet et août : la randonnée vers le lac d'Oô et le port de Vénasque",
        "Fin août : la Fête des fleurs (annoncée du 20 au 22 août en 2027)",
        "Du printemps à l'automne : les curistes, qui restent souvent trois semaines"
      ],
      "menage": [
        "<strong>Sorties de ski :</strong> sols mouillés, sel et traces de chaussures. Prévoyez un tapis épais, un égouttoir à chaussures et un temps de ménage plus long l'hiver.",
        "<strong>Curistes :</strong> un séjour de trois semaines ne se prépare pas comme un week-end. Proposez un passage et un change de linge en cours de séjour.",
        "<strong>Samedis de vacances :</strong> toute la vallée change de voyageurs le même jour. Réservez votre équipe avant l'ouverture de la saison."
      ],
      "photo": [
        "<strong>La montagne depuis la fenêtre :</strong> si un sommet se voit, montrez-le dès les premières images.",
        "<strong>Deux saisons, deux séries :</strong> une photo sous la neige et une photo d'été évitent de paraître fermé la moitié de l'année.",
        "<strong>Le concret qui rassure :</strong> casier à skis, local à vélos, distance de la télécabine et des thermes."
      ],
      "sources": [
        {
          "label": "Communauté de communes Pyrénées Haut-Garonnaises : déclaration des meublés",
          "url": "https://ccphg.taxesejour.fr/portail/homepage-declaloc"
        }
      ],
      "evSources": [
        {
          "label": "JDS : Fête des fleurs 2027",
          "url": "https://www.jds.fr/manifestations/fete-des-fleurs-2027-1772939_A"
        }
      ]
    }),
    verifie: "décembre 2026",
    marche: {"releve":"décembre 2026","sources":[{"label":"AirDNA : marché de la location courte durée, Bagnères-de-Luchon (annonces, occupation, prix moyen)","url":"https://www.airdna.co/vacation-rental-data/app/fr/occitania/bagneres-de-luchon/overview"}]},
  },

  bandol: {
    ...ville({
      "ville": "Bandol",
      "usage": "<strong>Résidence secondaire : autorisation de changement d'usage à demander à la mairie</strong>, à la suite de la déclaration en ligne sur DéclaLoc. Les autorisations publiées par la Ville sont nominatives, valables 5 ans et ne se transmettent pas à un acheteur.",
      "faqPlafond": "À Bandol, une résidence principale peut être louée en meublé de tourisme <strong>120 jours par an maximum</strong>, la limite nationale. Pour une résidence secondaire, il faut une autorisation de changement d'usage, demandée en même temps que la déclaration.",
      "pics": [
        "Juillet et août : la haute saison des plages",
        "Premier week-end de décembre : la Fête des vins de Bandol, sur le port",
        "Mai, juin et septembre : la mer sans la foule, le sentier du littoral et les domaines viticoles",
        "Ponts de printemps : les week-ends des Marseillais et des Toulonnais"
      ],
      "menage": [
        "<strong>Sable et sel :</strong> rincez la douche, la terrasse et les rails de baie vitrée à chaque départ. Le sel ternit vite les vitres face à la mer.",
        "<strong>Résidences de bord de mer :</strong> vérifiez le badge, l'ascenseur et la place de parking avant d'envoyer votre équipe un samedi d'août.",
        "<strong>Jours de mistral :</strong> aiguilles de pin et poussière s'installent sur les balcons. Prévoyez un coup de balai dehors, même quand l'intérieur est propre."
      ],
      "photo": [
        "<strong>La vue mer d'abord :</strong> si elle existe, elle ouvre l'annonce. Si elle est partielle, dites-le : un voyageur déçu l'écrit dans son avis.",
        "<strong>La terrasse mise en scène :</strong> une table dressée au soleil couchant parle mieux qu'une chambre vide.",
        "<strong>Lumière :</strong> le matin pour l'intérieur, la fin de journée pour l'extérieur."
      ],
      "sources": [
        {
          "label": "Office de tourisme de Bandol : déclarer son meublé",
          "url": "https://www.bandoltourisme.fr/espace-pro/loueurs-saisonniers/declarer-son-logement/"
        },
        {
          "label": "Mairie de Bandol : exemple d'autorisation de changement d'usage, 2023",
          "url": "https://www.bandol.fr/wp-content/uploads/2023/08/ACU_2023_977_1029.pdf"
        }
      ],
      "evSources": [
        {
          "label": "Routard : la fête du millésime à Bandol",
          "url": "https://www.routard.com/fr/agenda/a/fete-du-millesime-a-bandol"
        }
      ]
    }),
    verifie: "décembre 2026",
    marche: {"releve":"décembre 2026","sources":[{"label":"AirDNA : marché de la location courte durée, Bandol (annonces, occupation, prix moyen)","url":"https://www.airdna.co/vacation-rental-data/app/fr/provence-alpes-cote-d-azur/bandol/overview"}]},
  },

  dinan: {
    ...ville({
      "ville": "Dinan",
      "usage": "<strong>Résidence secondaire : autorisation de changement d'usage obligatoire dès la première nuit</strong>, avec un nombre de places limité par secteur depuis le 1er janvier 2025 : 220 intra-muros, 20 au Petit Fort, 20 au port, 20 au bourg de Léhon et 150 en périphérie. Quand un secteur est complet, la demande passe en liste d'attente.",
      "faqPlafond": "À Dinan, une résidence principale louée <strong>moins de 120 jours par an</strong> est dispensée d'autorisation. Pour une résidence secondaire, il faut une autorisation de changement d'usage, dans la limite des places de chaque secteur. Elle est personnelle et tombe si le logement est vendu.",
      "pics": [
        "Juillet et août : la saison, entre remparts, Rance et plages de la Côte d'Émeraude",
        "Juillet, une année sur deux : la Fête des remparts (annoncée les 24 et 25 juillet en 2027)",
        "Ponts de mai et vacances de Pâques : les week-ends en Bretagne",
        "Toute l'année : les visiteurs du Mont-Saint-Michel et de Saint-Malo"
      ],
      "menage": [
        "<strong>Centre ancien :</strong> rues pavées et accès limité en voiture. Prévoyez du linge en petits sacs et un point de stationnement précis pour votre équipe.",
        "<strong>Maisons à pans de bois :</strong> escaliers raides, planchers et poutres. Comptez plus de temps que pour un appartement récent.",
        "<strong>Humidité :</strong> aérez à chaque passage et surveillez les joints, surtout dans les logements en pierre côté Rance."
      ],
      "photo": [
        "<strong>Le décor compte autant que le logement :</strong> une image de la rue ou du port situe tout de suite l'annonce.",
        "<strong>Petites pièces sombres :</strong> allumez toutes les lampes, ouvrez les volets et photographiez en milieu de journée.",
        "<strong>Les détails anciens :</strong> une poutre, une cheminée ou une fenêtre à petits carreaux font la différence."
      ],
      "sources": [
        {
          "label": "Ville de Dinan : déclaration de meublés de tourisme",
          "url": "https://www.dinan.fr/vivre-a-dinan/economie-tourisme-et-emploi/declaration-de-meubles-de-tourisme/"
        }
      ],
      "evSources": [
        {
          "label": "JDS : Fête des remparts de Dinan 2027",
          "url": "https://www.jds.fr/dinan/manifestations/fetes/fete-des-remparts-de-dinan-264183_A"
        }
      ]
    }),
    verifie: "décembre 2026",
    marche: {"releve":"décembre 2026","sources":[{"label":"AirDNA : marché de la location courte durée, Dinan (annonces, occupation, prix moyen)","url":"https://www.airdna.co/vacation-rental-data/app/fr/brittany/dinan/overview"}]},
  },

  perigueux: {
    ...ville({
      "ville": "Périgueux",
      "usage": "<strong>Résidence secondaire ou logement dédié : déclaration préalable en mairie</strong> avant de louer (formulaire Cerfa 14004, en ligne ou sur papier). La plateforme du Grand Périgueux renvoie vers la mairie pour savoir si une demande de changement d'usage est nécessaire : posez la question avant la première location.",
      "pics": [
        "Début juillet : Mimos, le festival des arts du mime et du geste",
        "Juillet et août : la Dordogne, ses grottes et ses châteaux",
        "De décembre à février : les marchés au gras et aux truffes",
        "Toute l'année : les déplacements professionnels en semaine"
      ],
      "menage": [
        "<strong>Séjours courts en semaine :</strong> des arrivées tardives et des départs tôt le matin. Une boîte à clés et une équipe disponible en matinée changent tout.",
        "<strong>Vieux centre :</strong> escaliers en pierre et appartements sans ascenseur. Laissez le matériel lourd sur place.",
        "<strong>Cuisines utilisées :</strong> les voyageurs reviennent du marché avec de quoi cuisiner. Contrôlez le four, la hotte et les plaques à chaque départ."
      ],
      "photo": [
        "<strong>Pierre blonde et poutres :</strong> une lumière douce de fin de journée les met en valeur.",
        "<strong>Le coin bureau :</strong> une table, une prise et une bonne chaise en photo attirent les séjours de semaine.",
        "<strong>La table du marché :</strong> quelques produits locaux sur la table racontent la région sans un mot."
      ],
      "sources": [
        {
          "label": "Grand Périgueux : déclaration des meublés de tourisme",
          "url": "https://grandperigueux.taxesejour.fr/portail/homepage-declaloc"
        }
      ],
      "evSources": [
        {
          "label": "Festivals en France : Mimos",
          "url": "https://www.festivalenfrance.com/festival/festival-mimos"
        }
      ]
    }),
    verifie: "décembre 2026",
    marche: {"releve":"décembre 2026","sources":[{"label":"AirDNA : marché de la location courte durée, Périgueux (annonces, occupation, prix moyen)","url":"https://www.airdna.co/vacation-rental-data/app/fr/new-aquitaine/perigueux/overview"}]},
  },

  dax: {
    ...ville({
      "ville": "Dax",
      "usage": "<strong>Résidence secondaire ou logement dédié : déclaration préalable en mairie</strong> avant de louer (formulaire Cerfa 14004), même pour des curistes. Je n'ai pas trouvé de règle locale plus stricte : demandez à la mairie de Dax si une autorisation de changement d'usage est exigée.",
      "pics": [
        "Mi-août : la feria de Dax (du 12 au 16 août en 2026)",
        "De mars à novembre : les curistes, avec un séjour type de trois semaines",
        "Juillet et août : les vacanciers qui rayonnent entre plages et Pays basque",
        "Printemps et automne : la pleine saison thermale, souvent plus régulière que l'été"
      ],
      "menage": [
        "<strong>Séjours de trois semaines :</strong> proposez un passage en milieu de séjour, avec change des draps et des serviettes.",
        "<strong>Salle de bain irréprochable :</strong> un public souvent âgé regarde la douche, le tapis antidérapant et les joints avant le reste.",
        "<strong>Feria :</strong> les séjours se suivent sans pause et le logement souffre. Prévoyez un vrai ménage de fond juste après."
      ],
      "photo": [
        "<strong>Montrez l'accès :</strong> ascenseur, rez-de-chaussée, douche sans marche. Pour un curiste, c'est ce qui décide.",
        "<strong>Une cuisine équipée :</strong> on y prépare ses repas pendant trois semaines. Ouvrez un placard sur une photo.",
        "<strong>La distance des thermes :</strong> indiquez-la en légende, en minutes à pied."
      ],
      "sources": [
        {
          "label": "Ministère de l'Économie : les meublés de tourisme",
          "url": "https://www.entreprises.gouv.fr/fr/tourisme/conseils-strategie/meubles-de-tourisme"
        }
      ],
      "evSources": [
        {
          "label": "Landes Tourisme : la feria de Dax",
          "url": "https://www.tourismelandes.com/decouvrir-la-destination/temps-forts/feria-de-dax/"
        }
      ]
    }),
    verifie: "décembre 2026",
    marche: {"releve":"décembre 2026","sources":[{"label":"AirDNA : marché de la location courte durée, Dax (annonces, occupation, prix moyen)","url":"https://www.airdna.co/vacation-rental-data/app/fr/new-aquitaine/dax/overview"}]},
  },

  vichy: {
    ...ville({
      "ville": "Vichy",
      "usage": "<strong>Résidence secondaire ou logement dédié : déclaration préalable obligatoire</strong>, en ligne ou avec le formulaire Cerfa 14004, à envoyer au service fiscalité de Vichy Communauté d'après le guide 2026 des porteurs de projet. Ce guide renvoie à la mairie pour les règles d'urbanisme : demandez-lui si un changement d'usage est exigé.",
      "pics": [
        "Fin août : l'Ironman de Vichy (le 23 août en 2026)",
        "De mars à novembre : les curistes, avec un séjour type de trois semaines",
        "L'été : le lac d'Allier, les festivals et les compétitions sportives",
        "De l'automne au printemps : la saison de l'opéra"
      ],
      "menage": [
        "<strong>Week-ends de compétition :</strong> arrivées et départs groupés, vélos et chaussures dans l'entrée. Prévoyez un coin pour le matériel et un tapis résistant.",
        "<strong>Parquets et moulures :</strong> dans les immeubles Belle Époque, le parquet ancien craint l'eau. Donnez la bonne consigne à votre équipe.",
        "<strong>Curistes :</strong> un passage en cours de séjour, avec change du linge, évite une remise en état lourde au bout de trois semaines."
      ],
      "photo": [
        "<strong>Hauts plafonds et moulures :</strong> tenez l'appareil à mi-hauteur et bien droit, sinon les murs penchent.",
        "<strong>Le quartier thermal :</strong> une image du parc des Sources situe le logement d'un coup d'œil.",
        "<strong>Pour les sportifs :</strong> montrez où ranger un vélo, c'est rare et recherché."
      ],
      "sources": [
        {
          "label": "Vichy Destinations : guide des porteurs de projet, meublés et gîtes, 2026",
          "url": "https://vichymonamour.fr/app/uploads/vichy/2026/04/GUIDE-DES-PORTEURS-DE-PROJET_Meubles-et-Gites_A4_WEB.pdf"
        }
      ],
      "evSources": [
        {
          "label": "Finishers : Ironman de Vichy",
          "url": "https://www.finishers.com/en/event/ironman-de-vichy"
        }
      ]
    }),
    verifie: "décembre 2026",
    marche: {"releve":"décembre 2026","sources":[{"label":"AirDNA : marché de la location courte durée, Vichy (annonces, occupation, prix moyen)","url":"https://www.airdna.co/vacation-rental-data/app/fr/auvergne-rhone-alpes/vichy/overview"}]},
  },

  fontainebleau: {
    ...ville({
      "ville": "Fontainebleau",
      "usage": "<strong>Hors résidence principale : renseignez-vous en mairie sur le changement d'usage</strong> avant de louer, puis déclarez le logement sur DéclaLoc (ou avec le formulaire Cerfa 14004). C'est la démarche indiquée par l'agglomération du Pays de Fontainebleau. Louer sans déclaration expose à une amende.",
      "pics": [
        "Printemps et automne : la haute saison de l'escalade sur les blocs de la forêt",
        "Début juin : le Festival de l'histoire de l'art au château (annoncé du 4 au 6 juin en 2027)",
        "Toute l'année : les étudiants et les intervenants de l'INSEAD",
        "Week-ends et ponts : les Parisiens en quête de forêt"
      ],
      "menage": [
        "<strong>Grimpeurs et randonneurs :</strong> sable de la forêt et magnésie partout. Prévoyez un aspirateur puissant et un endroit pour secouer les affaires dehors.",
        "<strong>Séjours étudiants :</strong> quelques semaines ou quelques mois. Fixez dès le départ un passage régulier, plutôt qu'un gros ménage à la fin.",
        "<strong>Dimanche soir et lundi :</strong> les départs du week-end se concentrent là. Confirmez les horaires avec votre équipe le jeudi."
      ],
      "photo": [
        "<strong>Deux publics, deux preuves :</strong> un bureau et le wifi pour l'école, un rangement pour les crash-pads et les vélos pour la forêt.",
        "<strong>L'extérieur :</strong> cour, jardin ou balcon. Près de Paris, c'est un vrai argument.",
        "<strong>La gare et le château :</strong> indiquez les temps de trajet à pied en légende."
      ],
      "sources": [
        {
          "label": "Pays de Fontainebleau : déclaration des meublés de tourisme",
          "url": "https://paysdefontainebleau.taxesejour.fr/portail/homepage-declaloc"
        }
      ],
      "evSources": [
        {
          "label": "Fontainebleau Tourisme : Festival de l'histoire de l'art",
          "url": "https://www.fontainebleau-tourisme.com/en/file/6053286/art-history-festival"
        }
      ]
    }),
    verifie: "décembre 2026",
    marche: {"releve":"décembre 2026","sources":[{"label":"AirDNA : marché de la location courte durée, Fontainebleau (annonces, occupation, prix moyen)","url":"https://www.airdna.co/vacation-rental-data/app/fr/ile-de-france/fontainebleau/overview"}]},
  },

  'boulogne-sur-mer': {
    ...ville({
      "ville": "Boulogne-sur-Mer",
      "usage": "<strong>Déclaration en mairie obligatoire</strong> pour un meublé de tourisme, en ligne ou à l'hôtel de ville. Sans elle, l'amende peut aller jusqu'à 450 € d'après la Ville. Sa page ne dit pas clairement si une autorisation de changement d'usage est exigée pour une résidence secondaire : demandez-le au service urbanisme.",
      "pics": [
        "Juillet et août : la plage et la Côte d'Opale",
        "Mi-juillet, une année sur deux : la Côte d'Opale fête la mer (du 16 au 19 juillet en 2026)",
        "Début juillet : la Course des Caps, à la voile (départ annoncé le 4 juillet en 2027)",
        "Toutes les vacances scolaires : les familles qui viennent pour Nausicaá"
      ],
      "menage": [
        "<strong>Familles et sable :</strong> lit bébé, chaise haute et sable dans la douche. Prévoyez une liste de contrôle propre aux enfants.",
        "<strong>Air marin :</strong> vitres salées et humidité. Un passage sur les fenêtres et une bonne aération à chaque départ évitent les mauvaises odeurs.",
        "<strong>Séjours d'une nuit :</strong> beaucoup de voyageurs font étape avant ou après la traversée. Demandez à votre équipe un tarif pour les rotations rapides."
      ],
      "photo": [
        "<strong>La vue sur le port ou la mer :</strong> même lointaine, elle mérite une image, sans tricher sur la distance.",
        "<strong>Ciel gris, lumière douce :</strong> ne l'attendez pas pour rien. Un temps couvert donne des intérieurs sans ombres dures.",
        "<strong>L'équipement famille :</strong> lits superposés, jeux, lit parapluie. Les parents choisissent là-dessus."
      ],
      "sources": [
        {
          "label": "Ville de Boulogne-sur-Mer : déclarer un hébergement de tourisme",
          "url": "https://www.ville-boulogne-sur-mer.fr/demarches-et-services/urbanisme/declarer-un-hebergement-de-tourisme"
        }
      ],
      "evSources": [
        {
          "label": "La Gazette France : la mer à l'honneur à Boulogne-sur-Mer",
          "url": "https://www.lagazettefrance.fr/article/la-mer-a-l-honneur-a-boulogne-sur-mer-du-16-au-19-juillet"
        },
        {
          "label": "Banque Populaire : la Course des Caps",
          "url": "https://www.banquepopulaire.fr/nord/conseils/la-course-des-caps/"
        }
      ]
    }),
    verifie: "décembre 2026",
    marche: {"releve":"décembre 2026","sources":[{"label":"AirDNA : marché de la location courte durée, Boulogne-sur-Mer (annonces, occupation, prix moyen)","url":"https://www.airdna.co/vacation-rental-data/app/fr/hauts-de-france/boulogne-sur-mer/overview"}]},
  },

  'boulogne-billancourt': {
    ...ville({
      "ville": "Boulogne-Billancourt",
      "usage": "<strong>Résidence secondaire : autorisation de changement d'usage obligatoire dès le premier jour, avec compensation</strong>. Il faut transformer en logement un local de surface équivalente, dans la même commune. C'est le règlement de Grand Paris Seine Ouest, en vigueur depuis le 1er septembre 2025. Un numéro d'enregistrement est aussi exigé.",
      "faqPlafond": "À Boulogne-Billancourt, une résidence principale peut être louée en meublé de tourisme <strong>120 jours par an maximum</strong>, la limite nationale, avec un numéro d'enregistrement sur l'annonce. Vérifiez auprès de la Ville si ce plafond a été abaissé. Une résidence secondaire demande une autorisation avec compensation.",
      "pics": [
        "De fin mai à début juin : Roland-Garros (du 17 mai au 6 juin en 2027, qualifications comprises)",
        "Soirs de match et de concert : le Parc des Princes et La Seine Musicale",
        "En semaine, hors août : les voyageurs d'affaires",
        "Juillet, août et décembre : les visiteurs de Paris"
      ],
      "menage": [
        "<strong>Immeubles gardés :</strong> prévenez le gardien et prévoyez un badge pour votre équipe. Un double bloqué, c'est un ménage raté.",
        "<strong>Clientèle d'affaires :</strong> chemise à repasser et arrivée tardive. Un fer en état et une salle de bain impeccable passent avant la décoration.",
        "<strong>Stationnement cher :</strong> privilégiez une équipe qui vient en métro ou à vélo, avec le matériel laissé sur place."
      ],
      "photo": [
        "<strong>Le métro en légende :</strong> « ligne 9 ou 10 à cinq minutes » vaut autant qu'une belle photo.",
        "<strong>Petites surfaces :</strong> rangez tout, dégagez le sol et photographiez depuis l'angle de la pièce, sans grand-angle extrême.",
        "<strong>Le bureau :</strong> montrez-le avec la lampe allumée, c'est le premier critère en semaine."
      ],
      "sources": [
        {
          "label": "Grand Paris Seine Ouest : location meublée touristique",
          "url": "https://www.seineouest.fr/vos-services/habitat/location-meublee-touristique"
        },
        {
          "label": "Grand Paris Seine Ouest : règlement du changement d'usage, 2025",
          "url": "https://www.seineouest.fr/app/uploads/2025/09/Reglement-changement-usage-GPSO.pdf"
        }
      ],
      "evSources": [
        {
          "label": "LTA : le calendrier de Roland-Garros 2027",
          "url": "https://www.lta.org.uk/fan-zone/roland-garros/news/what-is-the-schedule"
        }
      ]
    }),
    verifie: "décembre 2026",
    marche: {"releve":"décembre 2026","sources":[{"label":"AirDNA : marchés d'Île-de-France, dont Boulogne-Billancourt (annonces, occupation, prix moyen)","url":"https://www.airdna.co/vacation-rental-data/app/fr/ile-de-france"}]},
  },

  montreuil: {
    ...ville({
      "ville": "Montreuil",
      "usage": "<strong>Résidence secondaire, ou résidence principale louée plus de 120 jours par an : autorisation de changement d'usage</strong>, à demander au service urbanisme de Montreuil d'après Est Ensemble. Cette page n'est pas datée : demandez à la Ville la règle en vigueur et la marche à suivre pour le numéro d'enregistrement avant de publier votre annonce.",
      "faqPlafond": "À Montreuil, une résidence principale peut être louée en meublé de tourisme <strong>120 jours par an maximum</strong>, la limite nationale. Au-delà, ou pour une résidence secondaire, Est Ensemble indique qu'il faut une autorisation de changement d'usage. Vérifiez auprès de la Ville si le plafond a été abaissé.",
      "pics": [
        "Fin novembre : le Salon du livre et de la presse jeunesse (du 25 au 30 novembre en 2026)",
        "Mai et juin : la haute saison des visiteurs de Paris",
        "Mi-octobre : les portes ouvertes des ateliers d'artistes",
        "Toute l'année : les salons parisiens et les tournages"
      ],
      "menage": [
        "<strong>Forte occupation :</strong> les séjours s'enchaînent. Une équipe de secours et deux jeux de linge vous évitent d'annuler.",
        "<strong>Lofts et ateliers :</strong> grandes hauteurs, verrières et sols en béton. Précisez qui nettoie les vitres, et à quelle fréquence.",
        "<strong>Accès en métro :</strong> laissez l'aspirateur et les produits sur place : beaucoup d'équipes se déplacent sans voiture."
      ],
      "photo": [
        "<strong>Le caractère du lieu :</strong> verrière, brique ou jardin. C'est ce que Paris n'offre pas au même prix.",
        "<strong>Volumes :</strong> dans un loft, placez une personne ou un meuble repère, sinon l'échelle se perd.",
        "<strong>Trajet :</strong> indiquez la ligne de métro et le temps jusqu'à Nation ou République."
      ],
      "sources": [
        {
          "label": "Est Ensemble : meublé de tourisme",
          "url": "https://www.est-ensemble.fr/meuble-de-tourisme"
        }
      ],
      "evSources": [
        {
          "label": "Ministère de l'Éducation nationale : le Salon du livre et de la presse jeunesse",
          "url": "https://www.education.gouv.fr/le-salon-du-livre-et-de-la-presse-jeunesse-465798"
        }
      ]
    }),
    verifie: "décembre 2026",
    marche: {"releve":"décembre 2026","sources":[{"label":"AirDNA : marchés d'Île-de-France, dont Montreuil (annonces, occupation, prix moyen)","url":"https://www.airdna.co/vacation-rental-data/app/fr/ile-de-france"}]},
  },

  royan: {
    ...ville({
      "ville": "Royan",
      "usage": "<strong>Enregistrement en ligne et autorisation de changement d'usage obligatoires depuis le 1er juillet 2025</strong>, même pour un logement déjà déclaré en mairie. La demande se dépose sur DéclaLoc, la Ville l'instruit, et l'autorisation est à renouveler tous les 3 ans. Pour votre résidence principale, demandez au service urbanisme ce qui s'applique.",
      "pics": [
        "Juillet et août : la pleine saison des plages",
        "Fin juillet : Un Violon sur le Sable, concerts sur la Grande Conche (les 25, 28 et 31 juillet en 2026)",
        "Ponts de mai et Pâques : les premiers week-ends à la mer",
        "Septembre : les couples et les retraités, avec une mer encore douce"
      ],
      "menage": [
        "<strong>Sable partout :</strong> bac à pieds dehors, siphon de douche à vider et canapé à aspirer à chaque départ.",
        "<strong>Front de mer :</strong> les vitres et les volets se couvrent de sel. Prévoyez un passage dehors, au moins une fois par semaine en été.",
        "<strong>Samedis chargés :</strong> en juillet et août, presque tout le monde change le même jour. Bloquez votre équipe dès le printemps."
      ],
      "photo": [
        "<strong>L'architecture des années 1950 :</strong> balcons, lignes courbes et façades blanches ont leur public. Montrez l'immeuble.",
        "<strong>La conche la plus proche :</strong> une photo de la plage et le temps à pied en légende.",
        "<strong>Le soir :</strong> la lumière tombe sur l'estuaire. Une image de la terrasse au couchant vaut le retour."
      ],
      "sources": [
        {
          "label": "Ville de Royan : régulation des meublés de tourisme",
          "url": "https://ville-royan.fr/w/r%C3%A9gulation-des-meubl%C3%A9s-de-tourisme"
        },
        {
          "label": "Royan Atlantique : déclarer un meublé",
          "url": "https://pro.royanatlantique.fr/nos-services/les-cles-de-ma-loc-page-meuble/declarer-mon-activite/"
        }
      ],
      "evSources": [
        {
          "label": "Festivals en France : Un Violon sur le Sable",
          "url": "https://www.festivalenfrance.com/festival/un-violon-sur-le-sable"
        }
      ]
    }),
    verifie: "décembre 2026",
    marche: {"releve":"décembre 2026","sources":[{"label":"AirDNA : marché de la location courte durée, Royan (annonces, occupation, prix moyen)","url":"https://www.airdna.co/vacation-rental-data/app/fr/new-aquitaine/royan/overview"}]},
  },

  briancon: {
    ...ville({
      "ville": "Briançon",
      "usage": "<strong>Résidence secondaire ou logement dédié : déclaration en mairie avant de louer</strong>, gratuite et possible en ligne sur la plateforme du Briançonnais. Elle vous renvoie à la mairie pour le changement d'usage : demandez si une autorisation est exigée pour votre adresse avant de publier votre annonce.",
      "pics": [
        "De décembre à avril : la saison de ski à Serre Chevalier",
        "Juillet et août : la randonnée, le vélo dans les cols et les Écrins",
        "Mi-juillet : les épreuves de course en montagne (17 et 18 juillet en 2026)",
        "Vacances de Noël et de février : les semaines les plus demandées"
      ],
      "menage": [
        "<strong>Neige et sel :</strong> tapis absorbant à l'entrée, égouttoir à chaussures et serpillière à chaque passage.",
        "<strong>Vieille ville :</strong> rues en pente et circulation limitée. Un petit chariot et du linge laissé sur place évitent des allers-retours.",
        "<strong>Départs du samedi :</strong> la route du Montgenèvre et celle de Grenoble peuvent bloquer. Prévoyez une marge pour votre équipe."
      ],
      "photo": [
        "<strong>La vue sur les sommets :</strong> c'est la première image si elle existe, volets ouverts et ciel dégagé.",
        "<strong>Deux séries :</strong> neige et été. Changez la photo de couverture en avril et en novembre.",
        "<strong>Le local à skis et à vélos :</strong> une photo suffit, mais elle décide beaucoup de sportifs."
      ],
      "sources": [
        {
          "label": "Communauté de communes du Briançonnais : déclaration des meublés",
          "url": "https://hautesvallees.taxesejour.fr/portail/homepage-declaloc"
        }
      ],
      "evSources": [
        {
          "label": "U-Trail : la course en montagne à Briançon en 2026",
          "url": "https://www2.u-trail.com/la-coupe-du-monde-de-course-en-montagne-va-se-courir-a-nouveau-a-briancon-en-2026/"
        }
      ]
    }),
    verifie: "décembre 2026",
    marche: {"releve":"décembre 2026","sources":[{"label":"AirDNA : marché de la location courte durée, Briançon (annonces, occupation, prix moyen)","url":"https://www.airdna.co/vacation-rental-data/app/fr/provence-alpes-cote-d-azur/briancon/overview"}]},
  },

  'trouville-sur-mer': {
    ...ville({
      "ville": "Trouville-sur-Mer",
      "usage": "<strong>Résidence secondaire : autorisation de changement d'usage obligatoire dès le premier jour</strong>, après avoir obtenu un numéro d'enregistrement. Elle dure 3 ans, se renouvelle une seule fois (6 ans au plus) et ne se transmet pas. D'après le règlement, un logement situé dans une résidence de tourisme n'est pas concerné. Le texte a été modifié le 30 juin 2025 : lisez la dernière version.",
      "faqPlafond": "À Trouville-sur-Mer, une résidence principale peut être louée en meublé de tourisme <strong>120 jours par an maximum</strong>, la limite nationale, avec un numéro d'enregistrement sur l'annonce. Vérifiez auprès de la mairie si ce plafond a été abaissé. Une résidence secondaire demande une autorisation de changement d'usage, limitée à 6 ans.",
      "pics": [
        "Tous les week-ends, même l'hiver : les Parisiens, à deux heures de train",
        "Juillet et août : la saison des plages",
        "Début septembre : Off-Courts, le festival du court métrage (du 5 au 11 septembre en 2026)",
        "Ponts de mai et Toussaint : des séjours courts, réservés tard"
      ],
      "menage": [
        "<strong>Rythme du week-end :</strong> arrivées le vendredi soir, départs le dimanche. Il faut une équipe disponible le dimanche après-midi ou le lundi matin.",
        "<strong>Immeubles anciens :</strong> étages sans ascenseur et escaliers étroits. Laissez l'aspirateur et le linge de rechange sur place.",
        "<strong>Humidité du bord de mer :</strong> aérez, chauffez un peu entre deux séjours et surveillez l'odeur des placards."
      ],
      "photo": [
        "<strong>Petites surfaces :</strong> beaucoup de studios. Dégagez tout et montrez le lit, le coin repas et la vue en trois images nettes.",
        "<strong>Le décor normand :</strong> une façade à colombages ou un bout de plage situe l'annonce en une seconde.",
        "<strong>L'hiver aussi :</strong> un plaid, une lampe allumée et la mer grise font réserver en novembre."
      ],
      "sources": [
        {
          "label": "Ville de Trouville-sur-Mer : déclarer un meublé de tourisme",
          "url": "https://www.trouville.fr/la-mairie/vos-demarches-administratives/declarez-votre-meuble-de-tourisme/"
        },
        {
          "label": "Trouville-sur-Mer : règlement du changement d'usage, 30 juin 2025",
          "url": "https://www.trouville.fr/wp-content/uploads/2025/10/Reglement-changement-dusage-deliberation-du-CM-du-30.06.2025.pdf"
        }
      ],
      "evSources": [
        {
          "label": "Festivals en France : Off-Courts Trouville",
          "url": "https://www.festivalenfrance.com/festival/festival-off-courts-trouville"
        }
      ]
    }),
    verifie: "décembre 2026",
    marche: {"releve":"décembre 2026","sources":[{"label":"AirDNA : marché de la location courte durée, Trouville-sur-Mer (annonces, occupation, prix moyen)","url":"https://www.airdna.co/vacation-rental-data/app/fr/normandy/trouville-sur-mer/overview"}]},
  },

  concarneau: {
    ...ville({
      "ville": "Concarneau",
      "usage": "<strong>Nouvelle location hors résidence principale : autorisation de changement d'usage obligatoire depuis le 1er mai 2026</strong>, à demander en ligne. Elle dure 3 ans. Dans le secteur le plus tendu, au sud-ouest de la commune, chaque propriétaire n'a droit qu'à une seule autorisation. Un délai était prévu jusqu'au 1er novembre 2026 pour les logements déjà déclarés.",
      "faqPlafond": "À Concarneau, une résidence principale louée <strong>moins de 120 jours par an</strong> n'a pas besoin de l'autorisation de changement d'usage, d'après la Ville. Les autres locations doivent l'obtenir avant de commencer.",
      "pics": [
        "Mi-août : le Festival des Filets Bleus (annoncé du 11 au 15 août en 2027)",
        "Juillet et août : la ville close et les plages",
        "Ponts de mai et vacances de Pâques : les week-ends en Cornouaille",
        "Toute l'année : les marins, les chantiers navals et les déplacements professionnels"
      ],
      "menage": [
        "<strong>Maisons de pêcheurs :</strong> petites pièces, escaliers raides et murs épais. Aérez longtemps et comptez du temps pour les étages.",
        "<strong>Retour de plage et de bateau :</strong> prévoyez un fil à linge, un bac pour les bottes et un nettoyage de l'entrée à chaque départ.",
        "<strong>Semaine des Filets Bleus :</strong> stationnement difficile dans le centre. Convenez d'une heure de passage tôt le matin."
      ],
      "photo": [
        "<strong>Le port ou la ville close :</strong> si on les voit de la fenêtre, c'est la première image.",
        "<strong>Lumière bretonne :</strong> elle change vite. Prévoyez une séance d'une demi-journée, pas d'une heure.",
        "<strong>Couleurs simples :</strong> du blanc, du bois et un détail marin. Trop de filets et de bouées fatiguent l'œil."
      ],
      "sources": [
        {
          "label": "Ville de Concarneau : magazine Sillage, janvier 2026",
          "url": "https://www.concarneau.fr/app/uploads/15/1/2026/01/Sillage-112_WEB.pdf"
        },
        {
          "label": "Ouest-France : l'autorisation désormais obligatoire",
          "url": "https://www.ouest-france.fr/societe/logement/meubles-de-tourisme-une-autorisation-desormais-obligatoire-pour-louer-dans-cette-ville-du-finistere-469b9a86-447a-11f1-8492-0dabd481308d"
        }
      ],
      "evSources": [
        {
          "label": "JDS : les festivals du Finistère",
          "url": "https://www.jds.fr/finistere/agenda/festival-269_B"
        }
      ]
    }),
    verifie: "décembre 2026",
    marche: {"releve":"décembre 2026","sources":[{"label":"AirDNA : marché de la location courte durée, Concarneau (annonces, occupation, prix moyen)","url":"https://www.airdna.co/vacation-rental-data/app/fr/brittany/concarneau/overview"}]},
  },

  bergerac: {
    ...ville({
      "ville": "Bergerac",
      "usage": "<strong>Résidence secondaire ou logement dédié : déclaration préalable en mairie obligatoire</strong> (formulaire Cerfa 14004), que le logement soit classé ou non. Une résidence principale en est dispensée d'après l'office de tourisme. Je n'ai pas trouvé de règle locale sur le changement d'usage : demandez à la mairie.",
      "pics": [
        "Juillet et août : le Périgord, ses châteaux et la Dordogne en canoë",
        "Mi-juillet : la Fête de la Vinée (annoncée le 11 juillet en 2026)",
        "Septembre et octobre : les vendanges et les soirées dans les vignobles",
        "D'avril à octobre : les voyageurs britanniques"
      ],
      "menage": [
        "<strong>Maisons avec jardin ou piscine :</strong> séparez le ménage de l'entretien extérieur. Ce sont deux métiers et deux tarifs.",
        "<strong>Vaisselle et verres :</strong> on vient ici pour le vin. Contrôlez les verres un par un, une trace se voit tout de suite.",
        "<strong>Pierre et poutres :</strong> les toiles d'araignée reviennent vite dans les maisons anciennes. Ajoutez les plafonds à la liste."
      ],
      "photo": [
        "<strong>L'extérieur :</strong> table sous les arbres, vigne ou rivière. C'est ce que cherchent les voyageurs du Périgord.",
        "<strong>Colombages et pierre :</strong> photographiez-les en lumière rasante, le matin ou en fin d'après-midi.",
        "<strong>Légendes en deux langues :</strong> avec une clientèle britannique, un mot d'anglais sous la photo aide à réserver."
      ],
      "sources": [
        {
          "label": "Pays de Bergerac, espace professionnel : locations de vacances",
          "url": "https://pro.pays-bergerac-tourisme.com/vos-infos-pro/r%C3%A9glementation-infos-juridiques/locations-de-vacances/"
        }
      ],
      "evSources": [
        {
          "label": "Festivals en France : la Fête de la Vinée",
          "url": "https://www.festivalenfrance.com/festival/fete-de-la-vinee"
        }
      ]
    }),
    verifie: "décembre 2026",
    marche: {"releve":"décembre 2026","sources":[{"label":"AirDNA : marché de la location courte durée, Bergerac (annonces, occupation, prix moyen)","url":"https://www.airdna.co/vacation-rental-data/app/fr/new-aquitaine/bergerac/overview"}]},
  },

  cahors: {
    ...ville({
      "ville": "Cahors",
      "usage": "<strong>Résidence secondaire ou logement dédié : déclaration en mairie obligatoire</strong> (formulaire Cerfa 14004). Sans elle, la contravention peut aller jusqu'à 450 € d'après l'office de tourisme. La plateforme du Grand Cahors renvoie à la mairie pour le changement d'usage : posez la question avant de louer.",
      "pics": [
        "Mi-juillet : le Cahors Blues Festival (du 9 au 11 juillet en 2026)",
        "Juillet et août : la vallée du Lot, Saint-Cirq-Lapopie et les grottes",
        "D'avril à octobre : les marcheurs de Compostelle, souvent pour une nuit",
        "Septembre et octobre : les vendanges et l'arrière-saison"
      ],
      "menage": [
        "<strong>Marcheurs d'une nuit :</strong> chaussures boueuses, lessive et départ à l'aube. Un ménage court et bien rodé, tous les jours en saison.",
        "<strong>Ruelles du centre :</strong> accès difficile en voiture. Choisissez une équipe proche, qui peut venir à pied.",
        "<strong>Étés très chauds :</strong> volets fermés, ventilateurs propres et réfrigérateur vérifié à chaque passage."
      ],
      "photo": [
        "<strong>Le pont Valentré :</strong> une image en fin de galerie, avec le temps à pied, situe le logement.",
        "<strong>Fraîcheur :</strong> murs épais, climatisation ou cour ombragée. L'été, cette photo fait réserver.",
        "<strong>Contraste des ruelles :</strong> évitez midi. Le matin, la pierre est plus douce et les ombres moins dures."
      ],
      "sources": [
        {
          "label": "Office de tourisme Cahors Vallée du Lot : les meublés de tourisme",
          "url": "https://www.cahorsvalleedulot.com/pro/informations-hebergeurs/meubles/"
        },
        {
          "label": "Grand Cahors : déclaration des meublés",
          "url": "https://grandcahors.taxesejour.fr/portail/homepage-declaloc"
        }
      ],
      "evSources": [
        {
          "label": "Tourisme Occitanie : Cahors Blues Festival",
          "url": "https://www.tourisme-occitanie.com/cahors-blues-festival/cahors/fmaocci"
        }
      ]
    }),
    verifie: "décembre 2026",
    marche: {"releve":"décembre 2026","sources":[{"label":"AirDNA : marché de la location courte durée, Cahors (annonces, occupation, prix moyen)","url":"https://www.airdna.co/vacation-rental-data/app/fr/occitania/cahors/overview"}]},
  },

  castres: {
    ...ville({
      "ville": "Castres",
      "usage": "<strong>Résidence secondaire ou logement dédié : déclaration préalable en mairie</strong> avant de louer (formulaire Cerfa 14004). Je n'ai pas trouvé de règle propre à Castres : demandez à la mairie si une autorisation de changement d'usage est exigée, puis gardez sa réponse par écrit.",
      "pics": [
        "D'août à juin : les matchs à domicile du Castres Olympique",
        "Début juillet : le festival de danse Les Extravadanses (annoncé du 4 au 11 juillet en 2026)",
        "Début août : le festival Couleurs du Monde (annoncé du 2 au 10 août en 2026)",
        "En semaine, toute l'année : les déplacements professionnels"
      ],
      "menage": [
        "<strong>Séjours de semaine :</strong> des clients qui reviennent. Une propreté constante compte plus que la décoration.",
        "<strong>Lendemains de match :</strong> départs groupés le dimanche. Prévenez votre équipe dès la sortie du calendrier.",
        "<strong>Petits prix, petit budget :</strong> à ce tarif de nuit, un ménage trop cher mange la marge. Visez des séjours de deux nuits minimum."
      ],
      "photo": [
        "<strong>Les maisons sur l'Agout :</strong> le décor le plus connu de la ville, à garder pour une image d'ambiance.",
        "<strong>Le bureau et le wifi :</strong> votre premier public travaille. Montrez une vraie table.",
        "<strong>Peu d'annonces, peu de concurrence :</strong> une série nette et lumineuse suffit souvent à sortir du lot."
      ],
      "sources": [
        {
          "label": "Ministère de l'Économie : les meublés de tourisme",
          "url": "https://www.entreprises.gouv.fr/fr/tourisme/conseils-strategie/meubles-de-tourisme"
        }
      ],
      "evSources": [
        {
          "label": "Festivals en France : Les Extravadanses",
          "url": "https://festivalenfrance.com/festival/les-extravadanses"
        },
        {
          "label": "Festivals en France : Couleurs du Monde",
          "url": "https://festivalenfrance.com/festival/couleurs-du-monde"
        }
      ]
    }),
    verifie: "décembre 2026",
    marche: {"releve":"décembre 2026","sources":[{"label":"AirDNA : marché de la location courte durée, Castres (annonces, occupation, prix moyen)","url":"https://www.airdna.co/vacation-rental-data/app/fr/occitania/castres/overview"}]},
  },

  agen: {
    ...ville({
      "ville": "Agen",
      "usage": "<strong>Résidence secondaire ou logement dédié : déclaration préalable en mairie</strong> avant de louer (formulaire Cerfa 14004). Je n'ai pas trouvé de règle propre à Agen : demandez à la mairie si une autorisation de changement d'usage est exigée avant de publier votre annonce.",
      "pics": [
        "Dernier week-end d'août : les Fêtes d'Agen, l'ancien Grand Pruneau Show (28 et 29 août en 2026)",
        "En semaine, toute l'année : les professionnels et les stagiaires en formation",
        "De mai à septembre : les cyclistes du canal des Deux Mers",
        "Juillet et août : les étapes d'une nuit entre Bordeaux et Toulouse"
      ],
      "menage": [
        "<strong>Séjours longs en semaine :</strong> un passage hebdomadaire avec change du linge évite une remise en état lourde.",
        "<strong>Étapes d'une nuit :</strong> arrivée tardive, départ à l'aube. Automatisez les clés et gardez un ménage rapide.",
        "<strong>Cyclistes :</strong> prévoyez un coin pour les vélos et un chiffon à chaîne, vos serviettes vous remercieront."
      ],
      "photo": [
        "<strong>Pratique avant tout :</strong> parking, bureau, cuisine équipée. Trois photos qui rassurent un professionnel.",
        "<strong>Le pont-canal :</strong> une belle image de fin de galerie, surtout si les cyclistes sont votre public.",
        "<strong>Appartements du centre :</strong> brique, hauts plafonds et balcons méritent une vue large et bien droite."
      ],
      "sources": [
        {
          "label": "Ministère de l'Économie : les meublés de tourisme",
          "url": "https://www.entreprises.gouv.fr/fr/tourisme/conseils-strategie/meubles-de-tourisme"
        }
      ],
      "evSources": [
        {
          "label": "JDS : les Fêtes d'Agen 2026",
          "url": "https://www.jds.fr/manifestations/fetes/les-fetes-d-agen-267332_A"
        }
      ]
    }),
    verifie: "décembre 2026",
    marche: {"releve":"décembre 2026","sources":[{"label":"AirDNA : marché de la location courte durée, Agen (annonces, occupation, prix moyen)","url":"https://www.airdna.co/vacation-rental-data/app/fr/new-aquitaine/agen/overview"}]},
  },

  vincennes: {
    ...ville({
      "ville": "Vincennes",
      "usage": "<strong>Résidence secondaire : autorisation de changement d'usage obligatoire avant toute location, avec compensation dès le premier logement</strong>, d'après la Ville. Il faut aussi un numéro d'enregistrement, délivré par le service Tourisme de Paris Est Marne et Bois.",
      "plafond": "<strong>Résidence principale : 90 nuits par an maximum depuis le 1er novembre 2025</strong>, d'après une fiche de la Ville de Vincennes. Au-delà, il faut une autorisation de changement d'usage.",
      "faqPlafond": "À Vincennes, une résidence principale peut être louée en meublé de tourisme <strong>90 jours par an maximum depuis le 1er novembre 2025</strong>, d'après une fiche de la Ville. Au-delà, ou pour une résidence secondaire, il faut une autorisation de changement d'usage.",
      "pics": [
        "De fin juin à début septembre : les concerts gratuits du Parc floral (du 24 juin au 6 septembre en 2026)",
        "Mai, juin et septembre : la haute saison des visiteurs de Paris",
        "Vacances scolaires : les familles, entre le château, le zoo et la capitale",
        "En semaine : les voyageurs d'affaires de l'Est parisien"
      ],
      "menage": [
        "<strong>Forte occupation :</strong> les séjours s'enchaînent. Prévoyez deux jeux de linge et une équipe de secours.",
        "<strong>Immeubles anciens :</strong> parquet, moulures et ascenseur minuscule. Laissez le matériel dans un placard fermé.",
        "<strong>Familles :</strong> lit bébé, chaise haute et jouets se nettoient à chaque départ. Ajoutez-les à la liste."
      ],
      "photo": [
        "<strong>La lumière du parquet :</strong> rideaux ouverts, le matin. C'est le charme de ces appartements.",
        "<strong>Le trajet en légende :</strong> métro ligne 1 ou RER A, avec le temps jusqu'au centre de Paris.",
        "<strong>Le bois et le château :</strong> une seule image d'ambiance suffit, pas cinq."
      ],
      "sources": [
        {
          "label": "Ville de Vincennes : fiche location saisonnière, novembre 2025",
          "url": "https://www.vincennes.fr/sites/default/files/2025-11/Fiches%20COPRO%20-%20location%20saisonnie%CC%80re_vd.pdf"
        },
        {
          "label": "Ville de Vincennes : atelier sur la location saisonnière, octobre 2025",
          "url": "https://www.vincennes.fr/sites/default/files/2025-10/2025_10_13_club_copro_atelier_6_location_saisonnie%CC%80re.pdf"
        }
      ],
      "evSources": [
        {
          "label": "Sortir à Paris : Paris Jazz Festival au Parc floral",
          "url": "https://www.sortiraparis.com/en/what-to-see-in-paris/concerts-music-festival/articles/53319-paris-jazz-festival-2026-free-concerts-return-this-summer-at-parc-floral-the-program"
        }
      ]
    }),
    verifie: "décembre 2026",
    marche: {"releve":"décembre 2026","sources":[{"label":"AirDNA : marché de la location courte durée, Vincennes (annonces, occupation, prix moyen)","url":"https://www.airdna.co/vacation-rental-data/app/fr/ile-de-france/vincennes/overview"}]},
  },

  'rueil-malmaison': {
    ...ville({
      "ville": "Rueil-Malmaison",
      "usage": "<strong>Résidence secondaire : autorisation de changement d'usage obligatoire</strong>. Sous conditions, un particulier peut en obtenir une seule sans compensation, pour 3 ans non renouvelables. Pour une société ou une SCI, elle est accordée avec compensation. La page de la Ville s'appuie sur un règlement de 2019 : vérifiez qu'il est toujours en vigueur.",
      "faqPlafond": "À Rueil-Malmaison, une résidence principale peut être louée en meublé de tourisme <strong>120 jours par an maximum</strong>, la limite nationale. Vérifiez auprès de la Ville si ce plafond a été abaissé. Une résidence secondaire demande une autorisation de changement d'usage.",
      "pics": [
        "En semaine, hors août : les voyageurs d'affaires de Rueil-sur-Seine et de la Défense",
        "Week-end de la Pentecôte : le Festival des Premiers Romantiques (du 22 au 25 mai en 2026)",
        "Mai, juin et septembre : la haute saison de Paris et de Versailles",
        "Vacances scolaires : les familles, avec un logement plus grand qu'à Paris"
      ],
      "menage": [
        "<strong>Clientèle d'affaires :</strong> arrivée tardive et départ tôt. Une salle de bain parfaite et un lit bien tendu comptent plus que tout.",
        "<strong>Résidences sécurisées :</strong> badge, code et place de parking à prévoir pour votre équipe, pas seulement pour le voyageur.",
        "<strong>Mois d'août :</strong> la demande professionnelle s'arrête. C'est le bon moment pour un grand ménage et les petites réparations."
      ],
      "photo": [
        "<strong>Le bureau et la lumière :</strong> votre premier public travaille. Montrez une table dégagée près de la fenêtre.",
        "<strong>L'espace :</strong> à prix égal, vous offrez plus de mètres carrés qu'à Paris. Une photo large du séjour le prouve.",
        "<strong>Le RER A en légende :</strong> temps à pied jusqu'à la gare, puis temps jusqu'à la Défense."
      ],
      "sources": [
        {
          "label": "Ville de Rueil-Malmaison : meublés de tourisme",
          "url": "https://www.villederueil.fr/meubles-de-tourisme/"
        },
        {
          "label": "Ville de Rueil-Malmaison : changement d'usage",
          "url": "https://www.villederueil.fr/vos-services/urbanisme/autorisations-durbanisme/changement-dusage/"
        }
      ],
      "evSources": [
        {
          "label": "Sortir à Paris : le Festival des Premiers Romantiques",
          "url": "https://www.sortiraparis.com/en/what-to-see-in-paris/concerts-music-festival/articles/329032-pentecost-festival-2026-the-festival-of-the-early-romantics-in-rueil-malmaison"
        }
      ]
    }),
    verifie: "décembre 2026",
    marche: {"releve":"décembre 2026","sources":[{"label":"AirDNA : marché de la location courte durée, Rueil-Malmaison (annonces, occupation, prix moyen)","url":"https://www.airdna.co/vacation-rental-data/app/fr/ile-de-france/rueil-malmaison/overview"}]},
  },

  'lege-cap-ferret': {
    ...ville({
      "ville": "Lège-Cap-Ferret",
      "usage": "<strong>Résidence secondaire ou logement dédié : déclaration préalable en mairie</strong> avant de louer. Je n'ai pas trouvé de règle propre à Lège-Cap-Ferret sur le changement d'usage : demandez à la mairie si une autorisation est exigée, puis gardez sa réponse par écrit.",
      "pics": [
        "Mi-août : la Fête de la Mer au Canon (du 14 au 16 août en 2026)",
        "Juillet et août : la pleine saison, plages et bassin",
        "Ponts de mai et juin : les week-ends des Bordelais",
        "Septembre : une arrière-saison douce, sans les bouchons"
      ],
      "menage": [
        "<strong>Sable partout :</strong> douche extérieure, tapis à l'entrée et aspiration soignée. Comptez plus de temps qu'en ville.",
        "<strong>Une seule route :</strong> les samedis d'été, la presqu'île est saturée. Votre équipe doit loger ou stocker son linge sur place.",
        "<strong>Aiguilles de pin et terrasses :</strong> prévoyez un passage de souffleur ou de balai dehors à chaque départ."
      ],
      "photo": [
        "<strong>Le bassin ou les pins :</strong> montrez dès la première image ce que l'on voit de la terrasse.",
        "<strong>Dedans et dehors :</strong> baies ouvertes, table dressée : ici, on loue un extérieur autant qu'une maison.",
        "<strong>Hors saison :</strong> une cheminée ou un plaid aident à remplir octobre et avril."
      ],
      "sources": [
        {
          "label": "Ministère de l'Économie : les meublés de tourisme",
          "url": "https://www.entreprises.gouv.fr/fr/tourisme/conseils-strategie/meubles-de-tourisme"
        }
      ],
      "evSources": [
        {
          "label": "Quoi faire à Bordeaux : la Fête de la Mer au Canon 2026",
          "url": "https://quoifaireabordeaux.com/fete-de-la-mer-au-canon-2026-programme/"
        }
      ]
    }),
    verifie: "décembre 2026",
    marche: {"releve":"décembre 2026","sources":[{"label":"AirDNA : marché de la location courte durée, Lège-Cap-Ferret (annonces, occupation, prix moyen)","url":"https://www.airdna.co/vacation-rental-data/app/fr/new-aquitaine"}]},
  },

  'font-romeu': {
    ...ville({
      "ville": "Font-Romeu",
      "usage": "<strong>Résidence secondaire : autorisation de changement d'usage dès la première nuit</strong>, d'après le portail de la taxe de séjour de la commune. L'hébergement doit aussi être enregistré, même en résidence principale. Confirmez la démarche auprès de la mairie avant de publier votre annonce.",
      "faqPlafond": "D'après le portail de la taxe de séjour de Font-Romeu, une résidence principale louée <strong>dans la limite de 90 ou 120 jours par an</strong> n'a pas besoin d'autorisation de changement d'usage, mais elle doit être enregistrée. Demandez à la mairie laquelle des deux limites s'applique.",
      "pics": [
        "Décembre à mars : la saison de ski (ouverture annoncée le 4 décembre en 2026)",
        "Début janvier : la Coupe d'Europe de ski freestyle (du 4 au 8 janvier en 2027)",
        "Vacances de février : la période la plus demandée",
        "Juillet et août : randonnée, fraîcheur et stages sportifs"
      ],
      "menage": [
        "<strong>Neige et chaussures :</strong> bac à l'entrée, tapis absorbant et séchage du sol à chaque départ d'hiver.",
        "<strong>Rotations du samedi :</strong> toute la station change le même jour. Fixez vos créneaux avant décembre.",
        "<strong>Appartements de station :</strong> petits, avec beaucoup de couchages. Le linge prend plus de temps que le sol."
      ],
      "photo": [
        "<strong>Le soleil :</strong> c'est la réputation de la station. Photographiez le séjour quand il est inondé de lumière.",
        "<strong>Deux saisons :</strong> une série sous la neige, une en été : votre annonce ne doit pas dormir six mois.",
        "<strong>Le casier à skis et le parking :</strong> montrez-les : ce sont les premières questions des familles."
      ],
      "sources": [
        {
          "label": "Commune de Font-Romeu-Odeillo-Via : portail de la taxe de séjour",
          "url": "https://taxedesejour.ofeaweb.fr/ts/fontromeu"
        }
      ],
      "evSources": [
        {
          "label": "Tourisme Pyrénées-Orientales : la Coupe d'Europe de ski freestyle",
          "url": "https://www.tourisme-pyreneesorientales.com/agenda/coupe-deurope-de-ski-freestyle-du-4-au-8-janvier-font-romeu-odeillo-via-fr-6949908/"
        },
        {
          "label": "Skiinfo : la station de Font-Romeu Pyrénées 2000",
          "url": "https://www.skiinfo.fr/pyrenees/font-romeu-pyrenees-2000/station-de-ski.html"
        }
      ]
    }),
    verifie: "décembre 2026",
    marche: {"releve":"décembre 2026","sources":[{"label":"AirDNA : marché de la location courte durée, Font-Romeu (annonces, occupation, prix moyen)","url":"https://www.airdna.co/vacation-rental-data/app/fr/occitania/font-romeu-odeillo-via/overview"}]},
  },

  'ax-les-thermes': {
    ...ville({
      "ville": "Ax-les-Thermes",
      "usage": "<strong>Résidence secondaire ou logement dédié : déclaration préalable en mairie</strong> avant de louer. Je n'ai pas trouvé de règle propre à Ax-les-Thermes sur le changement d'usage : demandez à la mairie si une autorisation est exigée, puis gardez sa réponse par écrit.",
      "pics": [
        "Décembre à mars : la saison de ski",
        "Fin juillet et début août : le festival Spectacles de Grands Chemins (du 28 juillet au 1er août en 2026)",
        "Du printemps à l'automne : les curistes, pour des séjours de trois semaines",
        "Toute l'année : les bains et les week-ends des Toulousains"
      ],
      "menage": [
        "<strong>Séjours de cure :</strong> trois semaines sur place. Proposez un passage en cours de séjour, avec le change du linge.",
        "<strong>Hiver humide :</strong> sols mouillés et chaussures de ski : prévoyez un bac, un tapis et de l'aération.",
        "<strong>Serviettes en nombre :</strong> entre les bains et le ski, elles partent vite. Gardez deux jeux d'avance."
      ],
      "photo": [
        "<strong>Montagne et bains :</strong> une image d'ambiance de chaque aide le voyageur à comprendre le lieu.",
        "<strong>La distance à la télécabine :</strong> écrivez-la en minutes à pied, en légende.",
        "<strong>Confort de cure :</strong> un vrai fauteuil, une cuisine équipée : les longs séjours regardent cela d'abord."
      ],
      "sources": [
        {
          "label": "Ministère de l'Économie : les meublés de tourisme",
          "url": "https://www.entreprises.gouv.fr/fr/tourisme/conseils-strategie/meubles-de-tourisme"
        }
      ],
      "evSources": [
        {
          "label": "Ariège Pyrénées : Spectacles de Grands Chemins",
          "url": "https://www.ariegepyrenees.com/agenda/spectacles-de-grands-chemins-en-haute-ariege/"
        }
      ]
    }),
    verifie: "décembre 2026",
    marche: {"releve":"décembre 2026","sources":[{"label":"AirDNA : marché de la location courte durée, Ax-les-Thermes (annonces, occupation, prix moyen)","url":"https://www.airdna.co/vacation-rental-data/app/fr/occitania/ax-les-thermes/overview"}]},
  },

  dieppe: {
    ...ville({
      "ville": "Dieppe",
      "usage": "<strong>Autorisation de changement d'usage obligatoire, avec un nombre de places limité par zone.</strong> En hyper-centre, le plafond baisse chaque année : 7,5 % des logements en 2024, 5 % prévus en janvier 2027. Quand une zone est complète, aucune autorisation n'est délivrée. Les demandes se déposent entre le 1er septembre et le 31 octobre. Un numéro d'enregistrement est obligatoire pour tous depuis le 1er janvier 2024.",
      "pics": [
        "Septembre 2027 : le Festival international de cerfs-volants (annoncé du 11 au 19 septembre)",
        "Juillet et août : la plage et le port",
        "Ponts de mai et week-ends de printemps : les Parisiens",
        "Samedi matin, toute l'année : le grand marché du centre"
      ],
      "menage": [
        "<strong>Séjours de deux nuits :</strong> beaucoup de départs le dimanche. Prévoyez une équipe disponible ce jour-là.",
        "<strong>Galets et embruns :</strong> vitres salées et entrée à nettoyer à chaque passage.",
        "<strong>Immeubles anciens :</strong> escaliers étroits et pas d'ascenseur : stockez le linge sur place si vous pouvez."
      ],
      "photo": [
        "<strong>Le port ou la mer :</strong> s'ils se voient de la fenêtre, c'est la première image.",
        "<strong>Ciel gris :</strong> attendez une éclaircie, ou allumez toutes les lampes : une photo terne fait fuir.",
        "<strong>Semaine des cerfs-volants :</strong> une image de la plage à cette date parle tout de suite aux habitués."
      ],
      "sources": [
        {
          "label": "Ville de Dieppe : délibération sur les meublés de tourisme, 3 octobre 2023",
          "url": "https://www.dieppe.fr/fileadmin/mediatheque_ville-de-dieppe/D%C3%A9lib%C3%A9rations/Conseil_municipal/2023/Conseil_municipal_du_3_octobre_2023/DB41-031023_-_Logements_en_meubl%C3%A9s_de_Tourisme.pdf"
        },
        {
          "label": "Ville de Dieppe : brochure sur les quotas",
          "url": "https://www.calameo.com/dieppe/books/0014459253a7d4b0cfa30"
        },
        {
          "label": "Dieppe-Normandie Tourisme : les démarches pour louer",
          "url": "https://uk.dieppetourisme.com/espace-pro/les-demarches-pour-mettre-en-location-votre-bien/"
        }
      ],
      "evSources": [
        {
          "label": "Normandie Tourisme : le Festival international de cerfs-volants",
          "url": "https://en.normandie-tourisme.fr/programme/evenement-festival-international-de-cerfs-volants/"
        }
      ]
    }),
    verifie: "décembre 2026",
    marche: {"releve":"décembre 2026","sources":[{"label":"AirDNA : marché de la location courte durée, Dieppe (annonces, occupation, prix moyen)","url":"https://www.airdna.co/vacation-rental-data/app/fr/normandy/dieppe/overview"}]},
  },

  'evian-les-bains': {
    ...ville({
      "ville": "Évian-les-Bains",
      "usage": "<strong>Résidence secondaire : autorisation temporaire de changement d'usage</strong>, instaurée par la commune en 2019. D'après une étude juridique, elle dure 3 ans, se renouvelle sur demande et n'impose pas de compensation. Un numéro d'enregistrement est aussi demandé. Lisez le règlement en vigueur sur le site de la Ville avant de déposer votre dossier.",
      "pics": [
        "Fin juin et début juillet : les Rencontres Musicales d'Évian (du 24 juin au 5 juillet en 2026)",
        "Juillet : l'Amundi Evian Championship de golf (du 9 au 12 juillet en 2026)",
        "Juillet et août : le lac et les plages",
        "Hiver : les skieurs qui logent au bord du lac, et les séjours professionnels"
      ],
      "menage": [
        "<strong>Clientèle exigeante :</strong> vitres, joints et robinetterie sont regardés de près. Prévoyez une vraie liste de contrôle.",
        "<strong>Eau du lac :</strong> maillots et serviettes mouillés : un étendoir et un second jeu de serviettes évitent les plaintes.",
        "<strong>Semaine du golf :</strong> tout est complet. Réservez vos passages dès que les dates sont connues."
      ],
      "photo": [
        "<strong>La vue sur le lac :</strong> tôt le matin, l'eau est calme et la lumière douce.",
        "<strong>Le balcon :</strong> même petit, il vend le séjour : une table, deux chaises, le lac derrière.",
        "<strong>Le trajet du bateau :</strong> citez le temps à pied jusqu'à l'embarcadère, en légende."
      ],
      "sources": [
        {
          "label": "Ville d'Évian-les-Bains : hébergements de tourisme",
          "url": "https://ville-evian.fr/fr/ma-ville/commerces-et-acteurs-economiques/hebergements-de-tourisme"
        },
        {
          "label": "Cabinet Paul Duvaux : changement d'usage, les règles par ville",
          "url": "https://www.paulduvaux.com/documentations/location-meublee-et-parahotellerie/item/611-changement-d-usage-et-numero-d-enregistrement-des-meubles-de-tourisme"
        }
      ],
      "evSources": [
        {
          "label": "Haute-Savoie Mont-Blanc Tourisme : les Rencontres Musicales",
          "url": "https://hautesavoiemontblanc-tourisme.com/offres/rencontres-musicales-devian-evian-les-bains-fr-6184005/"
        },
        {
          "label": "JDS : l'Amundi Evian Championship 2026",
          "url": "https://www.jds.fr/sports/amundi-evian-championship-2026-1557476_A"
        }
      ]
    }),
    verifie: "décembre 2026",
    marche: {"releve":"décembre 2026","sources":[{"label":"AirDNA : marché de la location courte durée, Évian-les-Bains (annonces, occupation, prix moyen)","url":"https://www.airdna.co/vacation-rental-data/app/fr/auvergne-rhone-alpes/evian-les-bains/overview"}]},
  },

  angouleme: {
    ...ville({
      "ville": "Angoulême",
      "usage": "<strong>Résidence secondaire ou logement dédié : déclaration à la Ville avant de louer</strong>, avec un numéro d'enregistrement remis après examen du dossier, d'après la page de la mairie. Je n'ai pas trouvé de règle sur le changement d'usage : posez la question au service urbanisme et gardez sa réponse par écrit.",
      "pics": [
        "Fin janvier : Angoulême Bande Dessinée (du 28 au 31 janvier en 2027)",
        "Fin août : le Festival du Film Francophone (du 24 au 29 août en 2026)",
        "Mi-septembre : le Circuit des Remparts (du 18 au 20 septembre en 2026)",
        "En semaine : les déplacements professionnels et les écoles de l'image"
      ],
      "menage": [
        "<strong>Semaines de festival :</strong> trois ou quatre locations d'affilée. Réservez votre équipe plusieurs mois avant.",
        "<strong>Ville haute :</strong> rues étroites et stationnement rare : indiquez à l'équipe où se garer.",
        "<strong>Le reste de l'année :</strong> avec moins d'une nuit sur deux louée, préférez un tarif au passage à un forfait mensuel."
      ],
      "photo": [
        "<strong>La pierre et les remparts :</strong> une façade claire ou une vue sur la vallée font une belle ouverture.",
        "<strong>Un clin d'œil à la bande dessinée :</strong> une planche au mur suffit. Pas besoin d'un décor complet.",
        "<strong>Couchages :</strong> pendant les festivals, on vient à plusieurs : montrez chaque lit."
      ],
      "sources": [
        {
          "label": "Ville d'Angoulême : meublés de tourisme et chambres d'hôtes",
          "url": "https://www.angouleme.fr/espace-pro/meuble-de-tourisme-et-chambres-dhotes/"
        },
        {
          "label": "GrandAngoulême : portail de déclaration",
          "url": "https://grandangouleme.taxesejour.fr/portail/homepage-declaloc"
        }
      ],
      "evSources": [
        {
          "label": "Angoulême Bande Dessinée : site officiel",
          "url": "https://www.angouleme-bandedessinee.com/"
        },
        {
          "label": "L'Argus : le Circuit des Remparts 2026",
          "url": "https://www.largus.fr/actualite-automobile/dates-prix-et-programme-de-la-54e-edition-du-circuit-des-remparts-dangouleme-2216437.html"
        }
      ]
    }),
    verifie: "décembre 2026",
    marche: {"releve":"décembre 2026","sources":[{"label":"AirDNA : marché de la location courte durée, Angoulême (annonces, occupation, prix moyen)","url":"https://www.airdna.co/vacation-rental-data/app/fr/new-aquitaine/angouleme/overview"}]},
  },

  niort: {
    ...ville({
      "ville": "Niort",
      "usage": "<strong>Résidence secondaire ou logement dédié : déclaration préalable en mairie</strong> avant de louer. L'office de tourisme rappelle que cette démarche vaut pour tous les meublés, classés ou non. Je n'ai pas trouvé de règle propre à Niort sur le changement d'usage : demandez à la mairie si une autorisation est exigée, puis gardez sa réponse par écrit.",
      "pics": [
        "En semaine, toute l'année : les déplacements des assurances et des mutuelles",
        "Début mars : le festival du polar Regards Noirs (du 5 au 7 mars en 2026)",
        "Juillet et août : les Jeudis niortais et le Marais poitevin",
        "Ponts de mai : les promenades en barque dans le marais"
      ],
      "menage": [
        "<strong>Rotation du vendredi :</strong> les professionnels partent, les familles arrivent. Prévoyez l'équipe en milieu de journée.",
        "<strong>Séjours répétés :</strong> un même client peut revenir chaque semaine : la régularité compte plus que tout.",
        "<strong>Retour du marais :</strong> boue et vélos l'été. Un paillasson solide et un coin pour les roues."
      ],
      "photo": [
        "<strong>Un vrai bureau :</strong> table, lampe et prise : c'est ce que cherche votre premier public.",
        "<strong>Le donjon ou la Sèvre :</strong> une image d'ambiance suffit à situer la ville.",
        "<strong>Le parking :</strong> montrez-le s'il existe : beaucoup viennent en voiture."
      ],
      "sources": [
        {
          "label": "Niort Marais poitevin Tourisme : la déclaration en mairie",
          "url": "https://www.niortmaraispoitevin.com/espace-pro/actualites-infos-metiers/la-declaration-en-mairie/"
        },
        {
          "label": "Niort Agglo : la taxe de séjour",
          "url": "https://www.niortagglo.fr/investir-entreprendre/taxe-de-sejour/index.html"
        }
      ],
      "evSources": [
        {
          "label": "Ville de Niort : le magazine municipal (Regards Noirs)",
          "url": "https://cdn.vivre-a-niort.com/fileadmin/ville/archives/VAN/2026/NDD_FEVRIER2026_V5BAT-pageApage.pdf"
        }
      ]
    }),
    verifie: "décembre 2026",
    marche: {"releve":"décembre 2026","sources":[{"label":"AirDNA : marché de la location courte durée, Niort (annonces, occupation, prix moyen)","url":"https://www.airdna.co/vacation-rental-data/app/fr/new-aquitaine/niort/overview"}]},
  },

  cherbourg: {
    ...ville({
      "ville": "Cherbourg",
      "usage": "<strong>Autorisation de changement d'usage obligatoire depuis le 4 janvier 2026</strong> pour une résidence secondaire, ou une résidence principale louée plus de 120 jours par an. Elle dure 3 ans et chaque propriétaire n'a droit qu'à un seul meublé de tourisme, avec une exception pour les baux étudiants. Un numéro d'enregistrement est obligatoire pour tous, à demander sur DéclaLoc.",
      "faqPlafond": "À Cherbourg-en-Cotentin, une résidence principale louée <strong>120 jours par an ou moins</strong> n'a pas besoin de l'autorisation de changement d'usage, d'après la Ville. Le numéro d'enregistrement reste obligatoire. Au-delà de 120 jours, il faut l'autorisation.",
      "pics": [
        "Fin juillet 2027 : l'arrivée de la Rolex Fastnet Race (annoncée du 22 au 30 juillet)",
        "Juillet et août : la Hague, le Val de Saire et les plages",
        "En semaine, toute l'année : les missions dans l'industrie et les chantiers navals",
        "Toute l'année : les nuits d'étape avant un ferry"
      ],
      "menage": [
        "<strong>Arrivées tardives :</strong> les ferries n'attendent pas. Une boîte à clés et un ménage fini tôt évitent les tensions.",
        "<strong>Missions de plusieurs semaines :</strong> proposez un passage régulier, avec change du linge.",
        "<strong>Vent et pluie :</strong> entrée, vitres et rebords de fenêtre à reprendre à chaque fois."
      ],
      "photo": [
        "<strong>La rade ou le port :</strong> si on les voit, c'est votre première image.",
        "<strong>Confort de travail :</strong> lit fait, bureau et cuisine équipée : c'est ce que regarde un salarié en mission.",
        "<strong>Lumière du large :</strong> profitez d'une éclaircie, elle dure rarement longtemps."
      ],
      "sources": [
        {
          "label": "Ville de Cherbourg-en-Cotentin : réglementation des locations de courte durée",
          "url": "https://www.cherbourg.fr/au-quotidien/se-loger/reglementation-des-locations-de-courte-duree/"
        },
        {
          "label": "Tendance Ouest : la mairie durcit les règles",
          "url": "https://www.tendanceouest.com/actualite-435220-cherbourg-airbnb-la-mairie-durcit-les-regles-sur-les-meubles-touristiques"
        }
      ],
      "evSources": [
        {
          "label": "Figaro Nautisme : la Rolex Fastnet Race 2027",
          "url": "https://figaronautisme.meteoconsult.fr/actus-nautisme-courses/2026-09-25/92635-rolex-fastnet-race-2027-cherbourg-se-prepare-au-retour-de-la-plus-grande-course-au-large-du-monde"
        }
      ]
    }),
    verifie: "décembre 2026",
    marche: {"releve":"décembre 2026","sources":[{"label":"AirDNA : marché de la location courte durée, Cherbourg (annonces, occupation, prix moyen)","url":"https://www.airdna.co/vacation-rental-data/app/fr/normandy/cherbourg-octeville/overview"}]},
  },

  macon: {
    ...ville({
      "ville": "Mâcon",
      "usage": "<strong>Résidence secondaire ou logement dédié : déclaration préalable en mairie</strong> avant de louer. L'agglomération peut vous fournir le formulaire prérempli quand vous déclarez la taxe de séjour. Je n'ai pas trouvé de règle propre à Mâcon sur le changement d'usage : demandez à la mairie si une autorisation est exigée, puis gardez sa réponse par écrit.",
      "pics": [
        "De fin juin à fin août : le festival gratuit L'Été Frappé (du 24 juin au 30 août en 2026)",
        "Avril : le Concours des Grands Vins de France (du 17 au 19 avril en 2026)",
        "Juillet et août : les nuits d'étape sur la route du Sud",
        "Septembre et octobre : les vendanges et les week-ends dans les vignes"
      ],
      "menage": [
        "<strong>Nuits d'étape :</strong> arrivée tard, départ tôt. Un ménage court et bien rodé fait la différence.",
        "<strong>Une nuit, un ménage :</strong> calculez votre prix pour couvrir ce passage, ou demandez deux nuits l'été.",
        "<strong>Quais de Saône :</strong> humidité au rez-de-chaussée : aérez et surveillez les joints."
      ],
      "photo": [
        "<strong>La Saône et le pont Saint-Laurent :</strong> la vue la plus connue de la ville, belle en fin de journée.",
        "<strong>Le parking :</strong> pour une étape, c'est la première question. Montrez-le.",
        "<strong>Les vignes :</strong> une image des coteaux donne envie de rester une nuit de plus."
      ],
      "sources": [
        {
          "label": "Mâconnais-Beaujolais Agglomération : la taxe de séjour",
          "url": "https://www.mb-agglo.com/se-cultiver-et-bouger/le-tourisme/taxe-de-sejour/"
        },
        {
          "label": "Ministère de l'Économie : les meublés de tourisme",
          "url": "https://www.entreprises.gouv.fr/fr/tourisme/conseils-strategie/meubles-de-tourisme"
        }
      ],
      "evSources": [
        {
          "label": "Festivals en France : L'Été Frappé",
          "url": "https://www.festivalenfrance.com/festival/ete-frappe"
        },
        {
          "label": "EventsEye : le Concours des Grands Vins de France",
          "url": "https://www.eventseye.com/printable/p-concours-des-grands-vins-de-france-a-macon-4234-1.html"
        }
      ]
    }),
    verifie: "décembre 2026",
    marche: {"releve":"décembre 2026","sources":[{"label":"AirDNA : marché de la location courte durée, Mâcon (annonces, occupation, prix moyen)","url":"https://www.airdna.co/vacation-rental-data/app/fr/burgundy-franche-comta"}]},
  },

  bourges: {
    ...ville({
      "ville": "Bourges",
      "usage": "<strong>Résidence secondaire ou logement dédié : déclaration à la Ville avant de louer</strong>, possible en ligne. La mairie annonce le passage au numéro d'enregistrement national, délivré par un service en ligne unique. Je n'ai pas trouvé de règle sur le changement d'usage à Bourges : demandez à la mairie et gardez sa réponse par écrit.",
      "pics": [
        "Avril : le Printemps de Bourges (du 20 au 25 avril en 2027)",
        "2028 : Bourges, capitale européenne de la culture",
        "Juillet et août : la cathédrale, les marais et le vieux centre",
        "En semaine : les déplacements professionnels, dont ceux de l'industrie de défense"
      ],
      "menage": [
        "<strong>Semaine du Printemps :</strong> rotations serrées et voyageurs couche-tard. Bloquez l'équipe dès l'annonce des dates.",
        "<strong>Maisons à pans de bois :</strong> poutres et recoins prennent la poussière : prévoyez un grand ménage chaque trimestre.",
        "<strong>Séjours de semaine :</strong> des clients réguliers, qui remarquent la moindre baisse de soin."
      ],
      "photo": [
        "<strong>Les poutres et la pierre :</strong> laissez-les respirer : peu de meubles, une lumière douce.",
        "<strong>La cathédrale :</strong> si on la voit de la fenêtre, c'est votre première image.",
        "<strong>Avant 2028 :</strong> refaites vos photos en 2027, avant que la concurrence ne s'y mette."
      ],
      "sources": [
        {
          "label": "Ville de Bourges : déclaration de meublé de tourisme",
          "url": "https://www.ville-bourges.fr/site/mes-demarches-en-ligne_declaration-de-meuble-de-tourisme"
        }
      ],
      "evSources": [
        {
          "label": "Sortir à Paris : le Printemps de Bourges 2027",
          "url": "https://www.sortiraparis.com/en/getaways-from-paris/northwest/articles/67700-printemps-de-bourges-2027-rise-of-the-northstar-novelists-and-the-rest-of-the-lineup"
        }
      ]
    }),
    verifie: "décembre 2026",
    marche: {"releve":"décembre 2026","sources":[{"label":"AirDNA : marché de la location courte durée, Bourges (annonces, occupation, prix moyen)","url":"https://www.airdna.co/vacation-rental-data/app/fr/centre-val-de-loire/bourges/overview"}]},
  },

  besancon: {
    ...ville({
      ville: 'Besançon',
      usage: "<strong>Résidence secondaire ou logement dédié : déclaration en mairie</strong> avant de louer, avec la démarche en ligne du Grand Besançon. Demandez en mairie si une autorisation de changement d'usage est aussi exigée : depuis la loi Le Meur, toute commune peut l'instaurer.",
      pics: [
        "Septembre : festival international de musique (du 11 au 20 septembre en 2026)",
        "De fin novembre au 24 décembre : marché de Noël, promenade Granvelle (du 27 novembre au 24 décembre en 2026)",
        "Printemps et été : la citadelle de Vauban, classée à l'UNESCO, et les séjours à vélo le long du Doubs",
        "Toute l'année : déplacements professionnels, université et CHU, une demande régulière en semaine",
      ],
      menage: [
        "<strong>Centre ancien :</strong> dans la Boucle, beaucoup d'immeubles sans ascenseur. Comptez le temps du portage du linge dans le tarif.",
        "<strong>Clientèle pro en semaine :</strong> séjours courts du lundi au vendredi, rotations tôt le matin ou en fin de journée.",
        "<strong>Voyageurs à vélo :</strong> prévoyez un coin pour les vélos et les chaussures mouillées, l'entrée se salit vite.",
      ],
      photo: [
        "<strong>Ce qui fait cliquer :</strong> une vue sur la citadelle, les quais du Doubs, une façade ou un escalier en pierre.",
        "<strong>Clientèle pro :</strong> un bureau bien éclairé, le Wi-Fi et la distance à la gare ou au CHU en légende.",
        "<strong>Timing :</strong> faites les photos en été, quand les collines sont vertes, pour être prêt avant le festival de septembre et Noël.",
      ],
      sources: [
        { label: 'Grand Besançon : déclarer en mairie un meublé de tourisme', url: 'https://www.grandbesancon.fr/demarche-administrative/declarer-en-mairie-un-meuble-de-tourisme/' },
      ],
      evSources: [
        { label: 'Festival international de musique de Besançon 2026 : dates', url: 'https://onivapp.com/blog/festival-musique-besancon' },
        { label: 'Marchés de Noël à Besançon 2026', url: 'https://www.evous.fr/besancon/noel/marches-noel-besancon/' },
      ],
    }),
    verifie: 'décembre 2026',
    marche: {
      releve: 'décembre 2026',
      sources: [
        { label: 'AirDNA : marché de la location courte durée à Besançon (annonces, occupation, prix moyen)', url: 'https://www.airdna.co/vacation-rental-data/app/fr/burgundy-franche-comta/besancon/overview' },
      ],
    },
  },

  toulon: {
    ...ville({
      ville: 'Toulon',
      usage: "<strong>Résidence secondaire ou logement dédié : déclaration préalable obligatoire</strong>, en ligne sur declaloc.fr d'après la Ville de Toulon. Demandez en mairie si une autorisation de changement d'usage est aussi exigée : depuis la loi Le Meur, toute commune peut l'instaurer.",
      pics: [
        "Juillet et août : plages du Mourillon et départs en ferry pour la Corse",
        "Juillet : Le Son by Toulon, une série de concerts (prochaine édition annoncée en juillet 2027)",
        "De fin novembre à début janvier : marché de Noël (du 27 novembre 2026 au 3 janvier 2027)",
        "Toute l'année : la base navale et les entreprises, une demande régulière en semaine",
      ],
      menage: [
        "<strong>Sable et sel :</strong> au Mourillon, l'été, prévoyez l'aspirateur à chaque rotation et le rinçage de la terrasse.",
        "<strong>Ferries pour la Corse :</strong> des arrivées tardives et des départs très tôt, souvent pour une seule nuit. Une boîte à clés et des créneaux souples évitent les trous.",
        "<strong>Clientèle pro hors saison :</strong> des séjours réguliers en semaine, l'occasion de proposer un contrat à l'année.",
      ],
      photo: [
        "<strong>Ce qui fait cliquer :</strong> la vue sur la rade ou sur le mont Faron, la terrasse, la lumière du Sud.",
        "<strong>Lumière forte :</strong> l'été, shootez tôt le matin ou en fin de journée pour garder la vue visible derrière les fenêtres.",
        "<strong>Accès :</strong> distance à la plage, au port et à la gare en légende de la photo de couverture.",
      ],
      sources: [
        { label: 'Ville de Toulon : déclaration des meublés de tourisme et chambres d’hôtes', url: 'https://demarches.toulon.fr/infos_demarches/declarations-de-meubles-de-tourisme-et-chambres-dhotes-en-ligne/' },
        { label: 'Métropole Toulon Provence Méditerranée : déclarer votre activité de location', url: 'https://metropoletpm.fr/demarches/declarer-votre-activite-de-location-de-meubles-de-tourisme-et-chambres-dhotes' },
      ],
      evSources: [
        { label: 'Marché de Noël de Toulon 2026 : dates', url: 'https://onivapp.com/blog/marche-de-noel-toulon-2026' },
        { label: 'Le Son by Toulon', url: 'https://www.jds.fr/toulon/manifestations/festival/le-son-by-toulon-1489088_A' },
      ],
    }),
    verifie: 'décembre 2026',
    marche: {
      releve: 'décembre 2026',
      sources: [
        { label: 'AirDNA : marché de la location courte durée à Toulon (annonces, occupation, prix moyen)', url: 'https://www.airdna.co/vacation-rental-data/app/fr/provence-alpes-cote-d-azur/toulon/overview' },
      ],
    },
  },

  'saint-etienne': {
    ...ville({
      ville: 'Saint-Étienne',
      usage: "<strong>Résidence secondaire ou logement dédié : déclaration préalable</strong> auprès de la Ville avant toute mise en location. Demandez en mairie si une autorisation de changement d'usage est aussi exigée : depuis la loi Le Meur, toute commune peut l'instaurer.",
      pics: [
        "Printemps 2027 : Biennale internationale design (du 26 avril au 30 mai 2027, dates à confirmer)",
        "D'août à mai : les matchs au stade Geoffroy-Guichard, avec des nuits demandées les veilles et soirs de match",
        "Toute l'année : déplacements professionnels, université et CHU, une demande régulière en semaine",
        "Aux beaux jours : le parc naturel régional du Pilat, aux portes de la ville",
      ],
      menage: [
        "<strong>Semaine pro, week-end de match :</strong> les départs du vendredi matin et les arrivées du soir se suivent. Réservez vos créneaux d'après le calendrier du stade.",
        "<strong>Petits prix, petits budgets :</strong> le prix moyen de la nuit est bas, le tarif du ménage pèse lourd. Proposez un forfait clair par type de logement.",
        "<strong>Biennale du design :</strong> cinq semaines de demande plus forte au printemps des années impaires, à préparer dès le début de l'année.",
      ],
      photo: [
        "<strong>Ce qui fait cliquer :</strong> une touche design, un ancien atelier, un balcon sur une place arborée.",
        "<strong>Clientèle pro :</strong> un bureau, le Wi-Fi et le parking dans les légendes, avec la distance à la gare de Châteaucreux.",
        "<strong>Timing :</strong> refaites vos photos avant avril 2027 pour être prêt pour la Biennale.",
      ],
      sources: [
        { label: 'Saint-Étienne Métropole : déclarer un meublé de tourisme et la taxe de séjour', url: 'https://stetiennemetropole.taxesejour.fr/portail/homepage-declaloc' },
        { label: 'Ville de Saint-Étienne : gestion touristique', url: 'https://www.saint-etienne.fr/gestion-touristique' },
      ],
      evSources: [
        { label: 'France.fr : Biennale internationale design Saint-Étienne 2027', url: 'https://www.france.fr/fr/evenement/biennale-design-saint-etienne/' },
      ],
    }),
    verifie: 'décembre 2026',
    marche: {
      releve: 'décembre 2026',
      sources: [
        { label: 'AirDNA : marché de la location courte durée à Saint-Étienne (annonces, occupation, prix moyen)', url: 'https://www.airdna.co/vacation-rental-data/app/fr/auvergne-rhone-alpes/saint-etienne/overview' },
      ],
    },
  },

  mulhouse: {
    ...ville({
      ville: 'Mulhouse',
      usage: "<strong>Résidence secondaire ou logement dédié : déclaration en mairie</strong> avant de louer, en ligne sur Service-Public ou avec le formulaire Cerfa 14004*04. Demandez en mairie si une autorisation de changement d'usage est aussi exigée : depuis la loi Le Meur, toute commune peut l'instaurer.",
      pics: [
        "De fin novembre à fin décembre : marché de Noël, place de la Réunion (du 20 novembre au 27 décembre en 2026)",
        "Vacances scolaires : la Cité de l'Automobile, la Cité du Train et le parc zoologique, une clientèle de familles",
        "Toute l'année : l'EuroAirport et les entreprises de la région de Bâle, des séjours courts en semaine",
      ],
      menage: [
        "<strong>Voyageurs de l'EuroAirport :</strong> des nuits uniques, des arrivées tardives, des départs avant l'aube. Des ménages fréquents et rapides.",
        "<strong>Marché de Noël :</strong> plus d'un mois de forte demande et un centre piéton. Calez vos créneaux dès octobre.",
        "<strong>Clientèle pro :</strong> des séjours d'une à deux semaines, avec un ménage au milieu du séjour à proposer.",
      ],
      photo: [
        "<strong>Ce qui fait cliquer :</strong> une vue sur la place de la Réunion, une façade colorée, des poutres apparentes.",
        "<strong>Clientèle de passage :</strong> montrez le parking, le bureau et la literie, avec la distance à la gare et à l'aéroport en légende.",
        "<strong>Timing :</strong> faites les photos avant novembre pour que l'annonce soit prête pour le marché de Noël.",
      ],
      sources: [
        { label: 'Ville de Mulhouse : meublé de tourisme', url: 'https://www.mulhouse.fr/mes-demarches/proprietaire-locataire/meuble-de-tourisme/' },
      ],
      evSources: [
        { label: 'Marché de Noël de Mulhouse 2026 : dates', url: 'https://onivapp.com/blog/marche-de-noel-mulhouse-2026' },
      ],
    }),
    verifie: 'décembre 2026',
    marche: {
      releve: 'décembre 2026',
      sources: [
        { label: 'AirDNA : marché de la location courte durée à Mulhouse (annonces, occupation, prix moyen)', url: 'https://www.airdna.co/vacation-rental-data/app/fr/grand-est/mulhouse/overview' },
      ],
    },
  },

  narbonne: {
    ...ville({
      ville: 'Narbonne',
      usage: "<strong>Résidence secondaire ou logement dédié : déclaration en mairie</strong> avant toute mise en location, avec le formulaire de la Ville de Narbonne. Demandez en mairie si une autorisation de changement d'usage est aussi exigée : depuis la loi Le Meur, toute commune peut l'instaurer.",
      pics: [
        "De juin à septembre : Narbonne-Plage et les plages de l'Aude, la haute saison",
        "Août : Barques en scène, concerts au bord du canal de la Robine (du 20 au 22 août en 2026)",
        "Printemps et automne : les Halles, les domaines viticoles de la Clape et l'abbaye de Fontfroide",
        "Toute l'année : le musée Narbo Via et la cathédrale Saint-Just, des séjours courts en ville",
      ],
      menage: [
        "<strong>Deux marchés en un :</strong> la ville tourne toute l'année en courts séjours, Narbonne-Plage à la semaine l'été. Un planning par secteur évite les allers-retours.",
        "<strong>Samedis d'août :</strong> à la plage, les départs et les arrivées tombent le même jour. Réservez votre équipe avant l'été.",
        "<strong>Vent et sable :</strong> terrasses, rebords et baies vitrées à inclure dans la prestation.",
      ],
      photo: [
        "<strong>Ce qui fait cliquer :</strong> le canal de la Robine et la cathédrale en ville, la terrasse et la mer à Narbonne-Plage.",
        "<strong>Le vent :</strong> choisissez une journée calme pour les extérieurs, parasols et voilages compris.",
        "<strong>Timing :</strong> faites les photos au printemps, avant la saison et avant que les plages se remplissent.",
      ],
      sources: [
        { label: 'Ville de Narbonne : déclaration de meublé de tourisme (formulaire)', url: 'https://narbonne.fr/sites/default/files/declartion_meuble_np_-_v3.pdf' },
        { label: 'Ville de Narbonne : taxe de séjour', url: 'https://www.narbonne.fr/taxe-sejour' },
      ],
      evSources: [
        { label: 'Agenda de Narbonne : Barques en scène 2026', url: 'https://www.fest.fr/agenda/aude/narbonne' },
      ],
    }),
    verifie: 'décembre 2026',
    marche: {
      releve: 'décembre 2026',
      sources: [
        { label: 'AirDNA : marché de la location courte durée à Narbonne (annonces, occupation, prix moyen)', url: 'https://www.airdna.co/vacation-rental-data/app/fr/occitania/narbonne/overview' },
      ],
    },
  },

  amiens: {
    ...ville({
      ville: 'Amiens',
      pics: [
        "Marché de Noël : du 20 novembre au 30 décembre 2026, plus de 100 chalets dans le centre-ville",
        "Fin novembre à fin décembre : Chroma, la cathédrale Notre-Dame mise en couleurs chaque soir, gratuit",
        "Toute l'année : déplacements professionnels (CHU Amiens-Picardie, entreprises), une demande régulière en semaine",
        "Septembre : rentrée universitaire, les familles et étudiants cherchent un logement temporaire",
      ],
      menage: [
        "<strong>Décembre chargé :</strong> le marché de Noël et Chroma remplissent la ville pendant six semaines. Calez vos créneaux de ménage dès octobre.",
        "<strong>Clientèle pro en semaine :</strong> séjours courts du lundi au vendredi, rotations tôt le matin ou le soir.",
        "<strong>Maisons amiénoises :</strong> beaucoup de maisons de ville en brique sur plusieurs niveaux, prévoyez le temps des escaliers et du linge.",
      ],
      photo: [
        "<strong>Ce qui fait cliquer :</strong> une vue sur la cathédrale ou sur les canaux de Saint-Leu, les briques et les poutres d'une maison amiénoise.",
        "<strong>Lumière du Nord :</strong> ciel souvent couvert, shootez en milieu de journée et allumez toutes les lampes pour une ambiance chaleureuse.",
        "<strong>Timing :</strong> faites les photos avant novembre pour que l'annonce soit prête pour le marché de Noël.",
      ],
      evSources: [
        { label: 'Marché de Noël d’Amiens 2026 : dates et programme', url: 'https://onivapp.com/blog/marche-de-noel-amiens-2026' },
        { label: 'Noël à Amiens : Chroma et animations', url: 'https://www.evous.fr/picardie/amiens/noel/' },
      ],
    }),
    verifie: 'novembre 2026',
    marche: {
      releve: 'novembre 2026',
      sources: [
        { label: 'AirDNA : marché de la location courte durée à Amiens (annonces, occupation, prix moyen)', url: 'https://www.airdna.co/vacation-rental-data/app/fr/hauts-de-france/amiens/overview' },
      ],
    },
  },

  meaux: {
    ...ville({
      ville: 'Meaux',
      taxe: "Logement non classé : <strong>3 % du prix HT de la nuitée par personne</strong>, plafonné à 4,30 €, tarifs votés par la Communauté d'agglomération du Pays de Meaux (délibération du 14/06/2024). S'y ajoutent les taxes additionnelles départementale (10 %), du Grand Paris (15 %) et d'Île-de-France Mobilités (200 %) : le voyageur paie 9,75 % du prix HT par personne, et 13,98 € au plus par nuit.",
      faqTaxe: "Pour un meublé non classé, la taxe de séjour votée à Meaux est de <strong>3 % du prix HT de la nuitée par personne, plafonnée à 4,30 €</strong>. Avec les taxes additionnelles (départementale 10 %, Grand Paris 15 %, Île-de-France Mobilités 200 %), le voyageur paie 9,75 % du prix HT, et 13,98 € au plus par personne et par nuit. Airbnb la collecte en général pour vous ; en réservation directe, vous la collectez et la reversez à la collectivité de Meaux.",
      pics: [
        "Toute l'année : Disneyland Paris à une vingtaine de kilomètres, des familles qui cherchent un logement autour du parc, surtout pendant les vacances scolaires",
        "De fin mai à début juillet : « Meaux remonte le temps », des week-ends d'animations historiques dans la ville (du 30 mai au 4 juillet en 2026)",
        "Décembre : Meaux & Merveilles, les animations de Noël et le marché de Noël du centre-ville",
        "Toute l'année : le Musée de la Grande Guerre, et en semaine les déplacements professionnels vers Paris et Marne-la-Vallée",
      ],
      menage: [
        "<strong>Familles de Disneyland Paris :</strong> séjours de deux à quatre nuits, plusieurs lits, beaucoup de linge. Prévoyez un double jeu de draps et de serviettes par logement.",
        "<strong>Vacances scolaires chargées :</strong> les arrivées suivent le calendrier des vacances, de la France et des pays voisins. Calez vos créneaux plusieurs semaines avant.",
        "<strong>Clientèle pro en semaine :</strong> séjours courts du lundi au vendredi, rotations tôt le matin ou le soir.",
      ],
      photo: [
        "<strong>Ce qui fait cliquer :</strong> la cathédrale Saint-Étienne et la cité épiscopale, les bords de la Marne, un jardin pour les familles.",
        "<strong>Familles :</strong> montrez clairement le nombre de couchages, les lits d'enfant, le parking et la distance jusqu'au parc en légende.",
        "<strong>Accès :</strong> la gare et le train vers Paris-Est en légende de la photo de couverture.",
      ],
      evSources: [
        { label: 'Festival en France : Meaux remonte le temps, dates 2026', url: 'https://www.festivalenfrance.com/festival/spectacle-historique-de-meaux' },
        { label: 'Sortir à Paris : marchés de Noël en Seine-et-Marne (Meaux & Merveilles)', url: 'https://www.sortiraparis.com/actualites/noel-et-fetes/guides/321108-les-marches-de-noel-2025-en-seine-et-marne-77-dates-et-programme' },
        { label: 'Service-Public : taxe additionnelle de 200 % en Île-de-France depuis 2024', url: 'https://www.service-public.fr/particuliers/actualites/A17102' },
      ],
    }),
    verifie: 'novembre 2026',
    marche: {
      releve: 'novembre 2026',
      sources: [
        { label: 'AirDNA : marché de la location courte durée à Meaux (annonces, occupation, prix moyen)', url: 'https://www.airdna.co/vacation-rental-data/app/fr/ile-de-france/meaux/overview' },
        { label: 'GuestFavorites : taux d’occupation Airbnb à Meaux', url: 'https://www.guestfavorites.com/airbnb-occupancy-rates-in-meaux-france' },
      ],
    },
  },

  roanne: {
    ...ville({
      ville: 'Roanne',
      pics: [
        "Été : Roanne Plage au bord de la Loire, de début juillet à fin août",
        "Juillet et août : festival des Monts de la Madeleine, autour de Roanne",
        "Toute l'année : déplacements professionnels et congrès, une demande régulière en semaine",
        "Octobre : Roanne Open Table, la gastronomie roannaise dans les restaurants",
      ],
      menage: [
        "<strong>Clientèle pro en semaine :</strong> séjours courts du lundi au vendredi. Des rotations régulières, à caler tôt le matin ou le soir.",
        "<strong>Familles l'été :</strong> séjours plus longs, plus de linge. Prévoyez un double jeu de draps et de serviettes.",
        "<strong>Maisons de la Côte Roannaise :</strong> jardins, terrasses et extérieurs à inclure dans l'offre.",
      ],
      photo: [
        "<strong>Ce qui fait cliquer :</strong> la Loire et le port, les quais, la vue sur les vignes de la Côte Roannaise pour les logements en dehors de la ville.",
        "<strong>Clientèle pro :</strong> un bureau ou une table de travail bien éclairée, le Wi-Fi et le parking dans les légendes.",
        "<strong>Accès :</strong> distance à la gare et au centre en légende de la photo de couverture.",
      ],
      evSources: [{ label: 'Roannais Tourisme : grands événements', url: 'https://www.roannais-tourisme.com/en/agenda/grands-evenements/' }],
    }),
    verifie: 'octobre 2026',
    marche: {
      releve: 'octobre 2026',
      sources: [
        { label: 'AirDNA : marché de la location courte durée à Roanne (annonces, occupation, prix)', url: 'https://www.airdna.co/vacation-rental-data/app/fr/auvergne-rhone-alpes/roanne/overview' },
        { label: 'GuestFavorites : taux d’occupation Airbnb à Roanne', url: 'https://www.guestfavorites.com/airbnb-occupancy-rates-in-roanne-france' },
      ],
    },
  },
}
