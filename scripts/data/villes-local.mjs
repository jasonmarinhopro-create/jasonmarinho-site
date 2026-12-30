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
    plafond: "<strong>Résidence principale : 120 nuits par an maximum depuis le 1er septembre 2026</strong> (le plafond de 90 nuits du début 2026 a été relevé par le conseil municipal en juin).",
    usage: "<strong>Résidence secondaire ou logement dédié : autorisation de changement d'usage</strong>, limitée par un quota annuel dans quatre secteurs depuis septembre 2026 (Vieux Nice, Riquier et Port, centre-ville, ouest). Les dossiers avec compensation sont hors quota.",
    faqPlafond: "Depuis le 1er septembre 2026, une résidence principale à Nice peut être louée en meublé de tourisme <strong>120 nuits par an maximum</strong>. Pour une résidence secondaire, il faut une autorisation de changement d'usage, soumise à un quota annuel dans quatre secteurs de la ville.",
    pics: [
      "Carnaval de Nice, chaque année en février",
      "Été : saison balnéaire de juin à septembre",
      "Congrès et salons au palais Acropolis toute l'année",
    ],
    menage: [
      "<strong>Clients réguliers :</strong> avec 120 nuits pour les résidences principales, la demande stable vient des logements autorisés toute l'année, souvent gérés par des conciergeries. Ce sont les contrats à viser.",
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
    plafond: "<strong>Résidence principale : 90 jours par an maximum</strong>, au lieu de 120, depuis le vote du conseil municipal du 4 décembre 2026.",
    usage: "<strong>Résidence secondaire : autorisation de changement d'usage préalable</strong>. Un particulier peut l'obtenir sans compensation pour un seul logement (4 ans, renouvelable une fois).",
    faqPlafond: "À Nantes, une résidence principale peut être louée en meublé de tourisme <strong>90 jours par an maximum</strong> : le conseil municipal a abaissé le plafond de 120 jours le 4 décembre 2026. Pour une résidence secondaire, une autorisation de changement d'usage est nécessaire avant de louer.",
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
    usage: "<strong>Résidence secondaire : autorisation de changement d'usage</strong> à demander à la Ville de Rennes avant de louer. Une seule par foyer fiscal, pour 4 ans, et pas pour une SCI.",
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

  morzine: {
    ...ville({
      "ville": "Morzine",
      "usage": "<strong>Résidence secondaire ou logement dédié : déclaration préalable en mairie</strong> avant de louer. Côté taxe de séjour, la mairie demande une déclaration chaque mois, même sans location. Je n'ai pas trouvé de règle propre à Morzine sur le changement d'usage : demandez à la mairie si une autorisation est exigée, puis gardez sa réponse par écrit.",
      "pics": [
        "De mi-décembre à début avril : la saison de ski (du 19 décembre 2026 au 4 avril 2027 côté Pléney, dates provisoires)",
        "Mi-mars : le festival Rock The Pistes (du 14 au 20 mars en 2027)",
        "Vacances de février : les semaines les plus demandées",
        "Juillet et août : VTT, randonnée et fraîcheur"
      ],
      "menage": [
        "<strong>Grands chalets :</strong> beaucoup de couchages et de salles de bains. Comptez une équipe de plusieurs personnes, pas un passage seul.",
        "<strong>Tout change le même jour :</strong> l'hiver, la station tourne à la semaine. Réservez vos créneaux avant l'ouverture des pistes.",
        "<strong>Boue ou neige :</strong> chaussures de ski l'hiver, vélos l'été : l'entrée et le local à matériel se nettoient à chaque départ."
      ],
      "photo": [
        "<strong>Le salon et la cheminée :</strong> un groupe choisit d'abord la pièce où il sera réuni le soir.",
        "<strong>Une série par saison :</strong> le même balcon sous la neige, puis au vert : vous vendez les deux moitiés de l'année.",
        "<strong>Le temps à pied jusqu'aux remontées :</strong> écrivez-le en légende, c'est la première question des skieurs."
      ],
      "sources": [
        {
          "label": "Mairie de Morzine-Avoriaz : la taxe de séjour",
          "url": "https://www.morzine.fr/index.php/component/k2/item/1009-payer-ses-taxes-de-sejour-en-ligne-c-est-bienot-possible"
        },
        {
          "label": "Ministère de l'Économie : les meublés de tourisme",
          "url": "https://www.entreprises.gouv.fr/fr/tourisme/conseils-strategie/meubles-de-tourisme"
        }
      ],
      "evSources": [
        {
          "label": "Office de tourisme de Morzine-Avoriaz : dossier hiver 2027",
          "url": "https://en.morzine-avoriaz.com/app/uploads/2026/08/dp-hiver-2027-gb-web.pdf"
        },
        {
          "label": "Haute-Savoie Mont-Blanc Tourisme : Rock The Pistes",
          "url": "https://hautesavoiemontblanc-tourisme.com/en/offers/rock-the-pistes-festival-morzine-en-6140445/"
        }
      ]
    }),
    verifie: "décembre 2026",
    marche: {"releve":"décembre 2026","sources":[{"label":"AirDNA : marché de la location courte durée, Morzine (annonces, occupation, prix moyen)","url":"https://www.airdna.co/vacation-rental-data/app/fr/auvergne-rhone-alpes/morzine/overview"}]},
  },

  'la-teste-de-buch': {
    ...ville({
      "ville": "La Teste-de-Buch",
      "usage": "<strong>Numéro d'enregistrement obligatoire pour tous depuis le 1er mai 2024</strong>, résidence principale comprise. <strong>Pour une résidence secondaire ou un meublé loué par un particulier, il faut aussi une autorisation temporaire de changement d'usage</strong>, à demander en ligne une fois le numéro obtenu. D'après la Ville, les biens loués par une société ne sont pas concernés par cette seconde démarche. Vérifiez sa durée auprès du service urbanisme.",
      "pics": [
        "Fin juillet : les Fêtes du port (le 30 juillet en 2026)",
        "Juillet et août : la Dune du Pilat et les plages océanes",
        "Mi-septembre : le festival de cirque Teste à Têtes (du 11 au 13 septembre en 2026)",
        "Ponts de mai et juin : les week-ends des Bordelais"
      ],
      "menage": [
        "<strong>Le sable de la dune :</strong> il arrive dans les chaussures et les sacs. Une douche ou un robinet dehors change tout.",
        "<strong>Circulation d'été :</strong> les routes vers la dune et les plages bouchonnent. Laissez de la marge entre deux logements.",
        "<strong>Aiguilles de pin :</strong> terrasses et gouttières à reprendre souvent dans les quartiers de forêt."
      ],
      "photo": [
        "<strong>Le dehors d'abord :</strong> terrasse, pins ou jardin : c'est ce que l'on vient louer ici.",
        "<strong>Les distances :</strong> dune, port, plage : donnez-les en minutes, la commune est très étendue.",
        "<strong>Fin de journée :</strong> la lumière rasante sous les pins est la plus belle de l'annonce."
      ],
      "sources": [
        {
          "label": "Ville de La Teste-de-Buch : locations de courte durée",
          "url": "https://www.latestedebuch.fr/locations-de-courte-duree/"
        },
        {
          "label": "Office de tourisme : l'espace loueurs",
          "url": "https://tourisme-latestedebuch.com/espace-pro/"
        }
      ],
      "evSources": [
        {
          "label": "Unidivers : les Fêtes du port 2026",
          "url": "https://unidivers.fr/event/fetes-du-port-de-la-teste-de-buch-2026-la-teste-de-buch-gironde-2026-07-30/"
        },
        {
          "label": "Festivals en France : Teste à Têtes",
          "url": "https://www.festivalenfrance.com/en/festival/teste-a-tetes-festival"
        }
      ]
    }),
    verifie: "décembre 2026",
    marche: {"releve":"décembre 2026","sources":[{"label":"AirDNA : marché de la location courte durée, La Teste-de-Buch (annonces, occupation, prix moyen)","url":"https://www.airdna.co/vacation-rental-data/app/fr/new-aquitaine/la-teste-de-buch/overview"}]},
  },

  'brive-la-gaillarde': {
    ...ville({
      "ville": "Brive-la-Gaillarde",
      "usage": "<strong>Résidence secondaire ou logement dédié : déclaration préalable en mairie</strong> avant de louer. L'agglomération propose de faire cette déclaration en ligne, sur le portail de la taxe de séjour. Je n'ai pas trouvé de règle propre à Brive sur le changement d'usage : demandez à la mairie si une autorisation est exigée, puis gardez sa réponse par écrit.",
      "pics": [
        "Début novembre : la Foire du livre (du 6 au 8 novembre en 2026)",
        "Mi-juillet : le Lovely Brive Festival (du 16 au 19 juillet en 2026)",
        "Juillet et août : les étapes vers le Lot et le Périgord",
        "Week-ends de match : les supporters de rugby"
      ],
      "menage": [
        "<strong>Étapes d'une nuit :</strong> arrivée en soirée, départ le matin. Préparez un ménage court et une boîte à clés.",
        "<strong>Week-end de la Foire du livre :</strong> la ville est pleine en novembre. Bloquez l'équipe dès l'annonce des dates.",
        "<strong>Maisons de pierre :</strong> murs épais et caves fraîches : aérez, surtout au rez-de-chaussée."
      ],
      "photo": [
        "<strong>La pierre blonde :</strong> photographiez-la en fin de journée, quand elle prend sa couleur.",
        "<strong>Le parking :</strong> beaucoup de voyageurs arrivent par l'autoroute : montrez où ils se garent.",
        "<strong>La table :</strong> on vient aussi pour les halles. Une cuisine claire et une table dressée parlent d'elles-mêmes."
      ],
      "sources": [
        {
          "label": "Agglomération du Bassin de Brive : portail de déclaration",
          "url": "https://agglobrive.taxesejour.fr/portail/homepage-declaloc"
        },
        {
          "label": "Ministère de l'Économie : les meublés de tourisme",
          "url": "https://www.entreprises.gouv.fr/fr/tourisme/conseils-strategie/meubles-de-tourisme"
        }
      ],
      "evSources": [
        {
          "label": "Brive Tourisme : la Foire du livre",
          "url": "https://www.brive-tourisme.com/en/agenda-2/major-events/brive-book-fair/"
        },
        {
          "label": "Festivals en France : Lovely Brive Festival",
          "url": "https://www.festivalenfrance.com/festival/lovely-brive-festival"
        }
      ]
    }),
    verifie: "décembre 2026",
    marche: {"releve":"décembre 2026","sources":[{"label":"AirDNA : marché de la location courte durée, Brive-la-Gaillarde (annonces, occupation, prix moyen)","url":"https://www.airdna.co/vacation-rental-data/app/fr/new-aquitaine/brive-la-gaillarde/overview"}]},
  },

  epinal: {
    ...ville({
      "ville": "Épinal",
      "usage": "<strong>Résidence secondaire ou logement dédié : déclaration préalable en mairie</strong> avant de louer. D'après le portail de l'agglomération, le numéro d'enregistrement ne s'applique pas encore ici, et la déclaration vaut aussi pour une résidence principale. Je n'ai pas trouvé de règle propre à Épinal sur le changement d'usage : demandez à la mairie si une autorisation est exigée, puis gardez sa réponse par écrit.",
      "pics": [
        "Fin mai : Les Imaginales, le festival de l'imaginaire (du 28 au 31 mai en 2026)",
        "Mi-juin : Rues et Cies, le festival des arts de la rue (du 12 au 14 juin en 2026)",
        "Juillet et août : la Moselle, la voie verte et les Vosges",
        "En semaine : les déplacements professionnels et les écoles"
      ],
      "menage": [
        "<strong>Deux festivals en trois semaines :</strong> fin mai et mi-juin, les rotations s'enchaînent. Prévenez l'équipe au début du printemps.",
        "<strong>Retours de forêt :</strong> boue, vélos et chaussures de marche : un bac et un tapis à l'entrée suffisent souvent.",
        "<strong>Peu de concurrence :</strong> avec moins de 300 annonces, une propreté régulière se remarque vite dans les avis."
      ],
      "photo": [
        "<strong>La Moselle ou le château :</strong> si l'un des deux se voit de la fenêtre, ouvrez l'annonce avec.",
        "<strong>Une image d'Épinal au mur :</strong> un clin d'œil local, simple, qui donne du caractère.",
        "<strong>L'hiver aussi :</strong> une lampe allumée et un plaid : la ville se visite aussi quand il fait froid."
      ],
      "sources": [
        {
          "label": "Agglomération d'Épinal : portail de déclaration",
          "url": "https://aggloepinal.taxesejour.fr/portail/homepage-declaloc"
        },
        {
          "label": "Ministère de l'Économie : les meublés de tourisme",
          "url": "https://www.entreprises.gouv.fr/fr/tourisme/conseils-strategie/meubles-de-tourisme"
        }
      ],
      "evSources": [
        {
          "label": "Ville d'Épinal : le programme des Imaginales 2026",
          "url": "https://www.epinal.fr/wp-content/uploads/2026/05/programme-imaginales-2026-bd-planche.pdf"
        },
        {
          "label": "Ville d'Épinal : le guide de Rues et Cies 2026",
          "url": "https://www.epinal.fr/wp-content/uploads/2026/05/rues-cies-2026-guide-du-festivalier.pdf"
        }
      ]
    }),
    verifie: "décembre 2026",
    marche: {"releve":"décembre 2026","sources":[{"label":"AirDNA : marché de la location courte durée, Épinal (annonces, occupation, prix moyen)","url":"https://www.airdna.co/vacation-rental-data/app/fr/grand-est/epinal/overview"}]},
  },

  'saint-brieuc': {
    ...ville({
      "ville": "Saint-Brieuc",
      "usage": "<strong>Résidence secondaire ou logement dédié : déclaration préalable en mairie</strong> avant de louer. L'office de tourisme demande le formulaire Cerfa et un numéro SIRET pour la taxe de séjour. Je n'ai pas trouvé de règle propre à Saint-Brieuc sur le changement d'usage : demandez à la mairie si une autorisation est exigée, puis gardez sa réponse par écrit.",
      "pics": [
        "Pentecôte : le festival Art Rock (du 14 au 16 mai en 2027)",
        "Juillet et août : la baie, les plages et le GR 34",
        "En semaine, toute l'année : les missions et les déplacements professionnels",
        "Ponts de mai : les premiers week-ends à la mer"
      ],
      "menage": [
        "<strong>Voyageurs de semaine :</strong> départ tôt, arrivée le soir : le ménage se fait en journée, sans pression.",
        "<strong>Week-end d'Art Rock :</strong> le centre est complet et bruyant tard. Prévoyez un passage le lundi de Pentecôte.",
        "<strong>Retours de plage :</strong> sable et serviettes l'été : gardez un jeu de linge d'avance."
      ],
      "photo": [
        "<strong>Lit et bureau :</strong> le voyageur de semaine regarde ces deux images avant toutes les autres.",
        "<strong>Le port du Légué ou la baie :</strong> une photo d'ambiance rappelle que la mer est tout près.",
        "<strong>Une éclaircie :</strong> attendez-la, elle change la couleur des façades et de la pièce."
      ],
      "sources": [
        {
          "label": "Office de tourisme de la Baie de Saint-Brieuc : fiche sur les meublés, 2026",
          "url": "https://www.baiedesaintbrieuc.com/app/uploads/2026/06/fc-loi-le-meur-echaniz.pdf"
        },
        {
          "label": "Baie de Saint-Brieuc : le guide de la taxe de séjour 2026",
          "url": "https://www.baiedesaintbrieuc.com/app/uploads/2026/01/guidepratique-taxedesejour2026-web.pdf"
        }
      ],
      "evSources": [
        {
          "label": "JDS : le Festival Art Rock 2027",
          "url": "https://www.jds.fr/saint-brieuc/manifestations/festival/festival-art-rock-2027-1598540_A"
        }
      ]
    }),
    verifie: "décembre 2026",
    marche: {"releve":"décembre 2026","sources":[{"label":"AirDNA : marché de la location courte durée, Saint-Brieuc (annonces, occupation, prix moyen)","url":"https://www.airdna.co/vacation-rental-data/app/fr/brittany/saint-brieuc/overview"}]},
  },

  uzes: {
    ...ville({
      "ville": "Uzès",
      "usage": "<strong>Résidence secondaire ou logement dédié : déclaration préalable en mairie</strong> avant de louer. D'après le portail du Pays d'Uzès, le numéro d'enregistrement ne s'applique pas encore ici. Je n'ai pas trouvé de règle propre à Uzès sur le changement d'usage : demandez à la mairie si une autorisation est exigée, puis gardez sa réponse par écrit.",
      "pics": [
        "Janvier : le week-end de la truffe (les 16 et 17 janvier en 2027)",
        "Juillet : les Nuits musicales (du 18 au 29 juillet en 2026)",
        "De mai à septembre : le Pont du Gard et les séjours avec piscine",
        "Samedi matin, toute l'année : le grand marché de la place aux Herbes"
      ],
      "menage": [
        "<strong>Piscine et terrasse :</strong> elles demandent un passage à part. Faites-le chiffrer séparément du ménage.",
        "<strong>Samedi de marché :</strong> le centre est difficile d'accès le matin. Calez les ménages en conséquence.",
        "<strong>Pierre et poussière :</strong> murs anciens et chemins secs : les sols sont à reprendre à fond l'été."
      ],
      "photo": [
        "<strong>La pierre au soleil bas :</strong> tôt le matin ou en fin de journée. À midi, elle devient blanche et plate.",
        "<strong>La piscine :</strong> si vous en avez une, c'est votre première image.",
        "<strong>Voûtes et poutres :</strong> une photo large, puis un détail : le caractère se vend mieux que la décoration."
      ],
      "sources": [
        {
          "label": "Pays d'Uzès : portail de déclaration",
          "url": "https://ccpaysduzes.taxesejour.fr/portail/homepage-declaloc"
        },
        {
          "label": "Ministère de l'Économie : les meublés de tourisme",
          "url": "https://www.entreprises.gouv.fr/fr/tourisme/conseils-strategie/meubles-de-tourisme"
        }
      ],
      "evSources": [
        {
          "label": "Gard Tourisme : la Journée de la truffe",
          "url": "https://www.tourismegard.com/fr/fiche/fete-et-manifestation/journee-de-la-truffe-week-end-truffe-uzes_TFO5972247/"
        },
        {
          "label": "Occitanie Tourisme : les Nuits musicales d'Uzès",
          "url": "https://www.tourisme-occitanie.com/fr/fiche/fete-et-manifestation/nuits-musicales-d-uzes-uzes_TFOFMALAR0300026275/"
        }
      ]
    }),
    verifie: "décembre 2026",
    marche: {"releve":"décembre 2026","sources":[{"label":"AirDNA : marché de la location courte durée, Uzès (annonces, occupation, prix moyen)","url":"https://www.airdna.co/vacation-rental-data/app/fr/occitania/uzes/overview"}]},
  },

  fecamp: {
    ...ville({
      "ville": "Fécamp",
      "usage": "<strong>Résidence secondaire ou logement dédié : déclaration préalable en mairie</strong> avant de louer. La déclaration peut se faire en ligne, sur le portail de l'agglomération. Je n'ai pas trouvé de règle propre à Fécamp sur le changement d'usage : demandez à la mairie si une autorisation est exigée, puis gardez sa réponse par écrit.",
      "pics": [
        "Fin novembre : la Fête du hareng et de la coquille Saint-Jacques (les 28 et 29 novembre en 2026)",
        "Juillet et août : la plage, le port et les falaises",
        "Ponts de mai et week-ends de printemps : les Parisiens et les Rouennais",
        "Toute l'année : les visiteurs d'Étretat qui cherchent plus calme"
      ],
      "menage": [
        "<strong>Départs du dimanche :</strong> les séjours de deux nuits dominent. Il faut une équipe qui travaille ce jour-là.",
        "<strong>Vitres et sel :</strong> face à la mer, elles se ternissent en quelques jours.",
        "<strong>Humidité d'automne :</strong> aérez longtemps et surveillez les joints, surtout dans les petites maisons de pêcheurs."
      ],
      "photo": [
        "<strong>Falaise, port ou phare :</strong> si vous en voyez un, commencez l'annonce par lui.",
        "<strong>Un intérieur chaud :</strong> plaid, lampe et table mise : on vient aussi en novembre.",
        "<strong>La distance à Étretat :</strong> notez-la en minutes de voiture, beaucoup de voyageurs font les deux."
      ],
      "sources": [
        {
          "label": "Fécamp Caux Littoral : portail de déclaration",
          "url": "https://fecamptourisme.taxesejour.fr/portail/homepage-declaloc"
        },
        {
          "label": "Ministère de l'Économie : les meublés de tourisme",
          "url": "https://www.entreprises.gouv.fr/fr/tourisme/conseils-strategie/meubles-de-tourisme"
        }
      ],
      "evSources": [
        {
          "label": "JDS : la Fête du hareng et de la coquille Saint-Jacques",
          "url": "https://www.jds.fr/fecamp/activite-experience/visites/ouverture-de-la-boucane-du-grand-quai-1354114_A"
        }
      ]
    }),
    verifie: "décembre 2026",
    marche: {"releve":"décembre 2026","sources":[{"label":"AirDNA : marché de la location courte durée, Fécamp (annonces, occupation, prix moyen)","url":"https://www.airdna.co/vacation-rental-data/app/fr/normandy/fecamp/overview"}]},
  },

  propriano: {
    ...ville({
      "ville": "Propriano",
      "usage": "<strong>Résidence secondaire : autorisation de changement d'usage exigée dès la première nuit</strong>, d'après le règlement municipal voté le 15 novembre 2024. Elle est délivrée par le maire, dure deux ans, reste personnelle et se redemande ensuite. Le règlement s'applique à toute la commune. Les meublés se déclarent aussi en ligne, avec un numéro d'enregistrement.",
      "faqPlafond": "D'après le règlement municipal de Propriano, une résidence principale peut être louée <strong>jusqu'à 120 nuits par an</strong> sans autorisation de changement d'usage. Au-delà, ou pour une résidence secondaire, il faut l'autorisation.",
      "pics": [
        "Début juin : la Saint-Érasme, fête des marins (les 1er et 2 juin en 2026)",
        "Fin août : l'escale de la régate Corsica Classic (le 25 août en 2026, programme prévisionnel)",
        "Juillet et août : la pleine saison, plages et port",
        "Mai, juin et septembre : la mer douce et les randonneurs"
      ],
      "menage": [
        "<strong>Arrivées de ferry :</strong> parfois très tôt. Proposez une consigne à bagages pendant que l'équipe termine.",
        "<strong>Sable et chaleur :</strong> douche extérieure et climatisation à nettoyer régulièrement tout l'été.",
        "<strong>Équipes rares en août :</strong> réservez dès l'hiver, et gardez un second contact pour les remplacements."
      ],
      "photo": [
        "<strong>Le golfe :</strong> tôt le matin, avant la brume de chaleur.",
        "<strong>La terrasse :</strong> une table prête pour le soir : c'est là que se passent les vacances.",
        "<strong>La clim et le parking :</strong> montrez-les, ils décident souvent d'une réservation en août."
      ],
      "sources": [
        {
          "label": "Mairie de Propriano : règlement sur le changement d'usage, 15 novembre 2024",
          "url": "https://www.mairie-propriano.com/attachment/2667029/"
        }
      ],
      "evSources": [
        {
          "label": "Festivals en France : la fête de la Saint-Érasme",
          "url": "https://www.festivalenfrance.com/festival/fete-de-la-saint-erasme-de-propriano"
        },
        {
          "label": "Festivals en France : Corsica Classic",
          "url": "https://www.festivalenfrance.com/festival/corsica-classic-propriano"
        }
      ]
    }),
    verifie: "décembre 2026",
    marche: {"releve":"décembre 2026","sources":[{"label":"AirDNA : marché de la location courte durée, Propriano (annonces, occupation, prix moyen)","url":"https://www.airdna.co/vacation-rental-data/app/fr/corsica"}]},
  },

  'saint-germain-en-laye': {
    ...ville({
      "ville": "Saint-Germain-en-Laye",
      "usage": "<strong>Résidence secondaire ou logement dédié : déclaration préalable en mairie</strong> avant de louer. D'après la Ville voisine de Sartrouville, ni le changement d'usage ni le numéro d'enregistrement ne sont exigés dans les communes de l'agglomération. Ces règles peuvent changer : demandez à la mairie et gardez sa réponse par écrit.",
      "pics": [
        "De fin juin à mi-août : la Fête des Loges, en forêt (du 26 juin au 16 août en 2026)",
        "Avril à octobre : le château, la terrasse et les visites à Paris",
        "En semaine : les missions dans les entreprises de l'ouest parisien",
        "Vacances scolaires : les familles qui rendent visite aux élèves du lycée international"
      ],
      "menage": [
        "<strong>Séjours longs :</strong> salariés et familles restent une semaine ou plus. Proposez un passage en cours de séjour.",
        "<strong>Stationnement payant :</strong> donnez à l'équipe un badge, une place ou une adresse où se garer.",
        "<strong>Immeubles bourgeois :</strong> parquets et moulures demandent les bons produits. Écrivez-les noir sur blanc."
      ],
      "photo": [
        "<strong>Le calme et la lumière :</strong> c'est ce que l'on vient chercher ici plutôt qu'à Paris.",
        "<strong>Le RER en minutes :</strong> écrivez le temps à pied jusqu'à la gare, puis jusqu'à Paris.",
        "<strong>Un coin pour les enfants :</strong> beaucoup de familles : montrez le lit d'appoint ou la chaise haute."
      ],
      "sources": [
        {
          "label": "Ville de Sartrouville : guide pour ouvrir un meublé de tourisme (agglomération)",
          "url": "https://www.sartrouville.fr/actualite/guide-pratique-pour-ouvrir-un-meuble-de-tourisme/"
        },
        {
          "label": "Ministère de l'Économie : les meublés de tourisme",
          "url": "https://www.entreprises.gouv.fr/fr/tourisme/conseils-strategie/meubles-de-tourisme"
        }
      ],
      "evSources": [
        {
          "label": "Sortir à Paris : la Fête des Loges 2026",
          "url": "https://www.sortiraparis.com/en/what-to-visit-in-paris/walks/articles/41910-fete-des-loges-2026-dates-program-and-attractions-in-yvelines"
        }
      ]
    }),
    verifie: "décembre 2026",
    marche: {"releve":"décembre 2026","sources":[{"label":"AirDNA : marché de la location courte durée, Saint-Germain-en-Laye (annonces, occupation, prix moyen)","url":"https://www.airdna.co/vacation-rental-data/app/fr/ile-de-france/saint-germain-en-laye/overview"}]},
  },

  montelimar: {
    ...ville({
      "ville": "Montélimar",
      "usage": "<strong>Résidence secondaire ou logement dédié : déclaration préalable en mairie</strong> avant de louer. Elle peut se faire en ligne, sur le portail de l'agglomération. Je n'ai pas trouvé de règle propre à Montélimar sur le changement d'usage : demandez à la mairie si une autorisation est exigée, puis gardez sa réponse par écrit.",
      "pics": [
        "Mi-juillet : Montélimar Couleur Lavande (les 11 et 12 juillet en 2026)",
        "Juillet et août : les nuits d'étape sur la route du Sud",
        "En semaine, toute l'année : les missions industrielles dans la vallée du Rhône",
        "Mai, juin et septembre : la Drôme provençale et l'Ardèche"
      ],
      "menage": [
        "<strong>Une nuit, puis la route :</strong> arrivée tard, départ tôt. Un ménage court et bien rodé fait la différence.",
        "<strong>Le mistral :</strong> poussière et feuilles rentrent partout : vérifiez terrasse, volets et rebords de fenêtre.",
        "<strong>Samedis de grands départs :</strong> la circulation est chargée. Laissez du temps entre deux logements."
      ],
      "photo": [
        "<strong>Parking et climatisation :</strong> ce sont les deux images qui décident d'une étape en août.",
        "<strong>Une touche de Provence :</strong> un bouquet de lavande ou une façade claire suffisent à donner le ton.",
        "<strong>La chambre :</strong> après des heures de route, c'est elle que l'on regarde en premier."
      ],
      "sources": [
        {
          "label": "Montélimar Agglomération : portail de déclaration",
          "url": "https://montelimaragglomeration.taxesejour.fr/portail/homepage-declaloc"
        },
        {
          "label": "Ministère de l'Économie : les meublés de tourisme",
          "url": "https://www.entreprises.gouv.fr/fr/tourisme/conseils-strategie/meubles-de-tourisme"
        }
      ],
      "evSources": [
        {
          "label": "Ville de Montélimar : le programme de l'été 2026",
          "url": "https://www.montelimar.fr/wp-content/uploads/2026/05/programme-evenements-ete-2026.pdf"
        }
      ]
    }),
    verifie: "décembre 2026",
    marche: {"releve":"décembre 2026","sources":[{"label":"AirDNA : marché de la location courte durée, Montélimar (annonces, occupation, prix moyen)","url":"https://www.airdna.co/vacation-rental-data/app/fr/auvergne-rhone-alpes/montelimar/overview"}]},
  },

  bayeux: {
    ...ville({
      "ville": "Bayeux",
      "usage": "<strong>Résidence secondaire : autorisation de changement d'usage obligatoire avant toute location.</strong> D'après le règlement municipal, elle est temporaire (4 ans) et personnelle. La nouvelle version s'applique depuis juin 2025. Un numéro d'enregistrement est aussi demandé pour tous les meublés, à la place de l'ancien formulaire papier.",
      "faqPlafond": "À Bayeux, une résidence principale louée <strong>120 jours par an ou moins</strong> n'a pas besoin de l'autorisation de changement d'usage, d'après Bayeux Intercom. Au-delà, elle devient obligatoire.",
      "pics": [
        "Début juin : les commémorations du Débarquement",
        "Octobre 2027 : la réouverture annoncée du musée de la Tapisserie",
        "De mai à septembre : les visiteurs des plages, dont beaucoup d'étrangers",
        "Ponts de printemps : les séjours en famille autour de l'histoire"
      ],
      "menage": [
        "<strong>Voyageurs étrangers :</strong> une consigne affichée en français et en anglais évite beaucoup de messages.",
        "<strong>Séjours courts, arrivées tardives :</strong> on visite toute la journée. Une boîte à clés et un ménage fini à 15 h suffisent.",
        "<strong>Avant octobre 2027 :</strong> faites un grand ménage de fond à l'été : la réouverture du musée peut remplir l'automne."
      ],
      "photo": [
        "<strong>La cathédrale :</strong> si une fenêtre la montre, commencez par elle, à la tombée du jour.",
        "<strong>Les plages en minutes :</strong> écrivez le temps de route jusqu'à Arromanches et Omaha Beach.",
        "<strong>Un coin pour préparer ses visites :</strong> une table, une carte, une lampe : l'image parle à votre public."
      ],
      "sources": [
        {
          "label": "Bayeux Intercom : les meublés de tourisme",
          "url": "https://www.bayeux-intercom.fr/tourisme/hebergements-touristiques/meubles-de-tourisme/"
        },
        {
          "label": "Ville de Bayeux : règlement sur le changement d'usage, 2025",
          "url": "https://bayeux-intercom.fr/fileadmin/Documents/global/PDF/pdf/Tourisme/25_Pj_regime_changement_usage_bayeux.pdf"
        }
      ],
      "evSources": [
        {
          "label": "Musées de Bayeux : le nouveau musée de la Tapisserie",
          "url": "https://www.bayeuxmuseum.com/en/the-bayeux-tapestry/over-the-centuries/a-new-museum-by-2027/"
        }
      ]
    }),
    verifie: "décembre 2026",
    marche: {"releve":"décembre 2026","sources":[{"label":"AirDNA : marché de la location courte durée, Bayeux (annonces, occupation, prix moyen)","url":"https://www.airdna.co/vacation-rental-data/app/fr/normandy/bayeux/overview"}]},
  },

  calais: {
    ...ville({
      "ville": "Calais",
      "usage": "<strong>Résidence secondaire ou logement dédié : déclaration préalable en mairie</strong> avant de louer. Grand Calais permet de faire cette déclaration en ligne et précise qu'elle ne délivre pas de numéro d'enregistrement. Je n'ai pas trouvé de règle propre à Calais sur le changement d'usage : demandez à la mairie si une autorisation est exigée, puis gardez sa réponse par écrit.",
      "pics": [
        "Toute l'année : les nuits d'étape avant le tunnel ou le ferry",
        "Toute l'année : les sorties du Dragon de Calais",
        "Fin novembre à début janvier : les fêtes de Noël (du 28 novembre 2026 au 3 janvier 2027)",
        "Juillet et août : la plage et la Côte d'Opale"
      ],
      "menage": [
        "<strong>Arrivées à toute heure :</strong> tunnel et ferry ne s'arrêtent pas. Une boîte à clés est presque obligatoire.",
        "<strong>Une nuit seulement :</strong> votre prix doit couvrir le ménage complet. Sinon, demandez deux nuits l'été.",
        "<strong>Vent et sable :</strong> entrée et balcon à reprendre à chaque passage en bord de mer."
      ],
      "photo": [
        "<strong>Le parking sûr :</strong> voiture chargée, coffre de toit : c'est la première image à montrer ici.",
        "<strong>Un lit impeccable :</strong> on vient dormir avant de repartir. La chambre passe avant le salon.",
        "<strong>Le front de mer :</strong> une photo d'ambiance donne envie de rester un jour de plus."
      ],
      "sources": [
        {
          "label": "Grand Calais : meublés de tourisme et taxe de séjour",
          "url": "https://www.grandcalais.fr/annuaires/demarche/detail/meubles-de-tourisme-et-taxe-de-sejour"
        },
        {
          "label": "Ministère de l'Économie : les meublés de tourisme",
          "url": "https://www.entreprises.gouv.fr/fr/tourisme/conseils-strategie/meubles-de-tourisme"
        }
      ],
      "evSources": [
        {
          "label": "Festivals en France : le Dragon de Calais",
          "url": "https://www.festivalenfrance.com/festival/le-dragon-de-calais"
        },
        {
          "label": "JDS : l'agenda des manifestations de Calais",
          "url": "https://www.jds.fr/calais/agenda/manifestations-fetes-festivals-137_B"
        }
      ]
    }),
    verifie: "décembre 2026",
    marche: {"releve":"décembre 2026","sources":[{"label":"AirDNA : marché de la location courte durée, Calais (annonces, occupation, prix moyen)","url":"https://www.airdna.co/vacation-rental-data/app/fr/hauts-de-france/calais/overview"}]},
  },

  tignes: {
    ...ville({
      "ville": "Tignes",
      "usage": "<strong>Résidence secondaire ou logement dédié : déclaration préalable en mairie</strong> avant de louer. Je n'ai pas trouvé de règle propre à Tignes sur le changement d'usage : demandez à la mairie si une autorisation est exigée, puis gardez sa réponse par écrit.",
      "pics": [
        "De fin novembre à début mai : la saison de ski (du 21 novembre 2026 au 2 mai 2027)",
        "Mars : les Championnats du monde de para ski alpin (annoncés du 7 au 19 mars en 2027)",
        "Vacances de février : les semaines les plus chères",
        "Juillet et août : lac, VTT et randonnée"
      ],
      "menage": [
        "<strong>Cinq mois sans pause :</strong> la saison est longue. Prévoyez un grand ménage au milieu, pas seulement au printemps.",
        "<strong>Studios à beaucoup de couchages :</strong> le linge prend plus de temps que le sol. Comptez les jeux de draps avant l'hiver.",
        "<strong>Neige à l'entrée :</strong> bac, tapis et local à skis : trois points à contrôler à chaque départ."
      ],
      "photo": [
        "<strong>La vue sur le lac ou les pistes :</strong> par temps clair, le matin : c'est elle qui vend l'altitude.",
        "<strong>Skis aux pieds ou navette :</strong> dites la vérité sur la distance. Une mauvaise surprise se paie dans les avis.",
        "<strong>Le rangement :</strong> montrez où vont les valises et les chaussures : en studio, cela compte."
      ],
      "sources": [
        {
          "label": "Ministère de l'Économie : les meublés de tourisme",
          "url": "https://www.entreprises.gouv.fr/fr/tourisme/conseils-strategie/meubles-de-tourisme"
        }
      ],
      "evSources": [
        {
          "label": "Skiinfo : la saison de ski à Tignes, du 21 novembre au 2 mai",
          "url": "https://www.skiinfo.fr/news/tignes-une-saison-de-ski-intense-du-21-novembre-au-2-mai/"
        },
        {
          "label": "Guide Ski : l'hiver 2026-2027 à Tignes",
          "url": "https://guide-ski.fr/stations-de-ski-france/tignes-station-ski-guide/"
        }
      ]
    }),
    verifie: "décembre 2026",
    marche: {"releve":"décembre 2026","sources":[{"label":"AirDNA : marché de la location courte durée, Tignes (annonces, occupation, prix moyen)","url":"https://www.airdna.co/vacation-rental-data/app/fr/auvergne-rhone-alpes"}]},
  },

  auxerre: {
    ...ville({
      "ville": "Auxerre",
      "usage": "<strong>Résidence secondaire ou logement dédié : déclaration préalable en mairie</strong> avant de louer. Je n'ai pas trouvé de règle propre à Auxerre sur le changement d'usage : demandez à la mairie si une autorisation est exigée, puis gardez sa réponse par écrit.",
      "pics": [
        "Juillet et août : Garçon, la note !, des concerts gratuits en soirée (du 1er juillet au 31 août en 2026)",
        "Fin mai : Fleurs de Vigne, la fête des vins (les 30 et 31 mai en 2026)",
        "Week-ends de match : les supporters de l'AJ Auxerre",
        "De mai à septembre : le vélo et les bateaux sur le canal du Nivernais"
      ],
      "menage": [
        "<strong>Cyclistes et plaisanciers :</strong> vélos, sacoches et linge mouillé : prévoyez un coin et un étendoir.",
        "<strong>Soirs de concert :</strong> l'été, on rentre tard. Un départ à 11 h évite les tensions.",
        "<strong>Vieilles maisons :</strong> poutres et tomettes demandent un passage plus long que le carrelage."
      ],
      "photo": [
        "<strong>Les quais et l'abbaye :</strong> la vue depuis le pont, en fin de journée, est la plus belle de la ville.",
        "<strong>Les pans de bois :</strong> une photo large, puis un détail de poutre.",
        "<strong>Vignes de Chablis :</strong> une image d'ambiance suggère une nuit de plus."
      ],
      "sources": [
        {
          "label": "Ministère de l'Économie : les meublés de tourisme",
          "url": "https://www.entreprises.gouv.fr/fr/tourisme/conseils-strategie/meubles-de-tourisme"
        }
      ],
      "evSources": [
        {
          "label": "Office de tourisme de l'Auxerrois : Fleurs de Vigne 2026",
          "url": "https://www.ot-auxerre.fr/app/uploads/auxerrois/2026/04/CP-fleurs-de-vigne-2026.pdf"
        },
        {
          "label": "Festivals en France : Garçon, la note !",
          "url": "https://www.festivalenfrance.com/festival/garcon-la-note-auxerre"
        }
      ]
    }),
    verifie: "décembre 2026",
    marche: {"releve":"décembre 2026","sources":[{"label":"AirDNA : marché de la location courte durée, Auxerre (annonces, occupation, prix moyen)","url":"https://www.airdna.co/vacation-rental-data/app/fr/burgundy-franche-comta/auxerre/supply"}]},
  },

  'villeneuve-loubet': {
    ...ville({
      "ville": "Villeneuve-Loubet",
      "usage": "<strong>Résidence secondaire : autorisation de changement d'usage</strong>, d'après la fiche 2025 de l'office de tourisme. La même fiche la demande aussi pour une résidence principale louée plus de 90 jours par an. Les sources ne sont pas d'accord sur le numéro d'enregistrement : l'office de tourisme le demande, le portail de la commune dit qu'il ne s'applique pas encore. Posez la question à la mairie avant de publier votre annonce.",
      "faqPlafond": "D'après la fiche 2025 de l'office de tourisme de Villeneuve-Loubet, une résidence principale louée <strong>plus de 90 jours par an</strong> doit obtenir une autorisation de changement d'usage. Vérifiez cette limite auprès de la mairie avant de fixer votre calendrier.",
      "pics": [
        "Mi-juillet : la Fête de la Marina (du 17 au 19 juillet en 2026)",
        "Fin juillet : les Soirées gourmandes et musicales au village (les 24 et 25 juillet en 2026)",
        "Fin janvier : la Journée de la truffe (le 24 janvier en 2027)",
        "En semaine : les déplacements vers Sophia Antipolis et Nice"
      ],
      "menage": [
        "<strong>Grandes résidences :</strong> badges, étages et longs couloirs : donnez à l'équipe un plan et un jeu de clés complet.",
        "<strong>Balcons de bord de mer :</strong> sel et vent marin : baies et garde-corps à reprendre chaque semaine l'été.",
        "<strong>Galets et maillots :</strong> peu de sable ici, mais du linge mouillé : un étendoir évite les serviettes sur les chaises."
      ],
      "photo": [
        "<strong>Le balcon et la mer :</strong> la première image, sans hésiter, si l'on voit l'eau.",
        "<strong>Piscine de la résidence :</strong> montrez-la avec ses horaires en légende, pour éviter les déceptions.",
        "<strong>Le temps jusqu'à Nice :</strong> train ou voiture : écrivez-le, beaucoup de voyageurs visitent toute la côte."
      ],
      "sources": [
        {
          "label": "Office de tourisme de Villeneuve-Loubet : la réglementation d'un meublé, 2025",
          "url": "https://www.villeneuve-tourisme.com/fileadmin/user_upload/pdf_png/R%C3%A9glementation_d_un_Meubl%C3%A9_de_Tourisme_2025.pdf"
        },
        {
          "label": "Commune de Villeneuve-Loubet : portail de déclaration",
          "url": "https://villeneuveloubet.taxesejour.fr/portail/homepage-declaloc"
        }
      ],
      "evSources": [
        {
          "label": "Provence-Alpes-Côte d'Azur Tourisme : la Fête de la Marina",
          "url": "https://provence-alpes-cotedazur.com/que-faire/sortir/toutes-les-sorties/fete-de-la-marina-villeneuve-loubet-fr-6467600/"
        },
        {
          "label": "Côte d'Azur France : les Soirées gourmandes et musicales",
          "url": "https://cotedazurfrance.fr/offres/soirees-gourmandes-musicales-villeneuve-loubet-fr-3681149/"
        },
        {
          "label": "Côte d'Azur France : la Journée de la truffe",
          "url": "https://cotedazurfrance.fr/offres/journee-de-la-truffe-2021-villeneuve-loubet-fr-2988306/"
        }
      ]
    }),
    verifie: "décembre 2026",
    marche: {"releve":"décembre 2026","sources":[{"label":"AirDNA : marché de la location courte durée, Villeneuve-Loubet (annonces, occupation, prix moyen)","url":"https://www.airdna.co/vacation-rental-data/app/fr/provence-alpes-cote-d-azur/villeneuve-loubet/revenue"}]},
  },

  belfort: {
    ...ville({
      "ville": "Belfort",
      "usage": "<strong>Résidence secondaire ou logement dédié : déclaration préalable en mairie</strong> avant de louer. Le Grand Belfort demande le formulaire Cerfa, à déposer dans la mairie du logement. Je n'ai pas trouvé de règle propre à Belfort sur le changement d'usage : demandez à la mairie si une autorisation est exigée, puis gardez sa réponse par écrit.",
      "pics": [
        "Début juillet : les Eurockéennes (du 2 au 5 juillet en 2027)",
        "Mi-mai : le FIMU, festival de musique universitaire (annoncé du 13 au 16 mai en 2027)",
        "En semaine, toute l'année : les missions dans l'industrie et l'énergie",
        "Juillet et août : la citadelle et le Ballon d'Alsace"
      ],
      "menage": [
        "<strong>Clients de semaine :</strong> ils reviennent souvent. La régularité du ménage compte plus que la décoration.",
        "<strong>Semaine des Eurockéennes :</strong> boue, tentes et retours tardifs : prévoyez un passage plus long le lundi.",
        "<strong>Prix bas, ménage court :</strong> visez des séjours de trois nuits ou plus pour amortir chaque passage."
      ],
      "photo": [
        "<strong>Bureau et wifi :</strong> montrez-les en deuxième image, juste après le salon.",
        "<strong>Le Lion ou la citadelle :</strong> une photo d'ambiance situe la ville en un coup d'œil.",
        "<strong>Une cuisine complète :</strong> en mission, on cuisine le soir : ouvrez un placard sur la photo."
      ],
      "sources": [
        {
          "label": "Grand Belfort : créer un hébergement touristique",
          "url": "https://grandbelfort.fr/tourisme-patrimoine/hebergements-touristiques.html"
        },
        {
          "label": "Ministère de l'Économie : les meublés de tourisme",
          "url": "https://www.entreprises.gouv.fr/fr/tourisme/conseils-strategie/meubles-de-tourisme"
        }
      ],
      "evSources": [
        {
          "label": "Sortir à Paris : les dates des Eurockéennes 2027",
          "url": "https://www.sortiraparis.com/lt/isvyka-is-paryziaus/siaures-rytai/articles/50509-eurockeennes-de-belfort-stai-2027-metu-festivalio-datos"
        },
        {
          "label": "FestApp : les festivals de l'été 2027",
          "url": "https://festapp.io/fr/blog/festivals-ete-2027-dates-confirmees"
        }
      ]
    }),
    verifie: "décembre 2026",
    marche: {"releve":"décembre 2026","sources":[{"label":"AirDNA : marché de la location courte durée, Belfort (annonces, occupation, prix moyen)","url":"https://www.airdna.co/vacation-rental-data/app/fr/burgundy-franche-comta"}]},
  },

  valenciennes: {
    ...ville({
      "ville": "Valenciennes",
      "usage": "<strong>Résidence secondaire ou logement dédié : déclaration préalable en mairie</strong> avant de louer. Je n'ai pas trouvé de règle propre à Valenciennes sur le changement d'usage : demandez à la mairie si une autorisation est exigée, puis gardez sa réponse par écrit.",
      "pics": [
        "En semaine, toute l'année : les missions dans le ferroviaire et l'automobile",
        "De fin novembre à Noël : le marché de Noël, place d'Armes",
        "Rentrée et examens : les étudiants et leurs familles",
        "Printemps et été : les week-ends entre Lille et la Belgique"
      ],
      "menage": [
        "<strong>Séjours longs :</strong> plus de la moitié des annonces demandent 30 nuits ou plus. Proposez un passage chaque semaine ou tous les quinze jours.",
        "<strong>États des lieux :</strong> après un mois, faites des photos avant et après le ménage.",
        "<strong>Immeubles de brique :</strong> escaliers raides et caves humides : signalez-les à l'équipe."
      ],
      "photo": [
        "<strong>Un vrai chez-soi :</strong> rangements, machine à laver, table : c'est ce que regarde un locataire au mois.",
        "<strong>Lumière du Nord :</strong> ouvrez les rideaux, allumez les lampes, et évitez les jours de pluie.",
        "<strong>Le tram :</strong> donnez le temps à pied jusqu'à l'arrêt, en légende."
      ],
      "sources": [
        {
          "label": "Ministère de l'Économie : les meublés de tourisme",
          "url": "https://www.entreprises.gouv.fr/fr/tourisme/conseils-strategie/meubles-de-tourisme"
        }
      ],
      "evSources": [
        {
          "label": "Festivals en France : le marché de Noël de Valenciennes",
          "url": "https://www.festivalenfrance.com/festival/marche-de-noel-de-valenciennes"
        }
      ]
    }),
    verifie: "décembre 2026",
    marche: {"releve":"décembre 2026","sources":[{"label":"AirDNA : marché de la location courte durée, Valenciennes (annonces, occupation, prix moyen)","url":"https://www.airdna.co/vacation-rental-data/app/fr/hauts-de-france/valenciennes/overview"}]},
  },

  orange: {
    ...ville({
      "ville": "Orange",
      "usage": "<strong>Résidence secondaire ou logement dédié : déclaration préalable en mairie</strong> avant de louer. Je n'ai pas trouvé de règle propre à Orange sur le changement d'usage : demandez à la mairie si une autorisation est exigée, puis gardez sa réponse par écrit.",
      "pics": [
        "De juin à juillet : les Chorégies, au Théâtre antique (dates de 2027 à confirmer)",
        "Juillet et août : piscines, lavande et festival d'Avignon tout près",
        "Septembre : les vendanges et une chaleur plus douce",
        "Toute l'année : les étapes sur la route du Sud"
      ],
      "menage": [
        "<strong>Mas avec piscine :</strong> bassin, terrasse et salon d'été demandent leur propre créneau.",
        "<strong>Soirs d'opéra :</strong> on rentre après minuit. Évitez les départs à 10 h pendant les Chorégies.",
        "<strong>Poussière et mistral :</strong> terrasses et rebords à balayer avant chaque arrivée."
      ],
      "photo": [
        "<strong>La piscine à l'ombre :</strong> tôt le matin, sans reflet dur sur l'eau.",
        "<strong>Pierre et platanes :</strong> une table dehors, sous les arbres : c'est la Provence que l'on vient chercher.",
        "<strong>Le théâtre à pied :</strong> si c'est vrai, écrivez-le en première légende."
      ],
      "sources": [
        {
          "label": "Ministère de l'Économie : les meublés de tourisme",
          "url": "https://www.entreprises.gouv.fr/fr/tourisme/conseils-strategie/meubles-de-tourisme"
        }
      ],
      "evSources": [
        {
          "label": "France.fr : les festivals de musique de l'été",
          "url": "https://www.france.fr/fr/actualite/liste/festivals-musique-ete"
        },
        {
          "label": "Festivals en France : les Chorégies d'Orange",
          "url": "https://www.festivalenfrance.com/festival/choregies-dorange"
        }
      ]
    }),
    verifie: "décembre 2026",
    marche: {"releve":"décembre 2026","sources":[{"label":"AirDNA : marché de la location courte durée, Orange (annonces, occupation, prix moyen)","url":"https://www.airdna.co/vacation-rental-data/app/fr/provence-alpes-cote-d-azur/orange/overview"}]},
  },

  'chalons-en-champagne': {
    ...ville({
      "ville": "Châlons-en-Champagne",
      "usage": "<strong>Résidence secondaire ou logement dédié : déclaration préalable en mairie</strong> avant de louer. Une liste publiée en 2024 cite Châlons parmi les villes qui délivrent un numéro d'enregistrement : vérifiez-le en même temps. Je n'ai pas trouvé de règle propre à Châlons sur le changement d'usage : demandez à la mairie si une autorisation est exigée, puis gardez sa réponse par écrit.",
      "pics": [
        "Fin août et début septembre : la Foire de Châlons et ses concerts (du 28 août au 7 septembre en 2026)",
        "Début juin : le festival Furies, cirque et arts de la rue (du 2 au 6 juin en 2026)",
        "Septembre : les vendanges de Champagne",
        "En semaine : les administrations, les écoles et les entreprises"
      ],
      "menage": [
        "<strong>Onze jours de Foire :</strong> tout est plein, y compris les équipes de ménage. Réservez avant l'été.",
        "<strong>Vendangeurs :</strong> chaussures terreuses et douches longues : prévoyez du linge et un tapis solide.",
        "<strong>Longs séjours :</strong> beaucoup d'annonces se louent au mois. Un passage régulier garde le logement propre."
      ],
      "photo": [
        "<strong>Le canal et les pans de bois :</strong> la ville surprend : une image d'ambiance le montre tout de suite.",
        "<strong>Calme et espace :</strong> photographiez large, depuis la porte de chaque pièce.",
        "<strong>Une étape champagne :</strong> deux coupes sur une table, sans marque, suffisent à donner le ton."
      ],
      "sources": [
        {
          "label": "Ministère de l'Économie : les meublés de tourisme",
          "url": "https://www.entreprises.gouv.fr/fr/tourisme/conseils-strategie/meubles-de-tourisme"
        }
      ],
      "evSources": [
        {
          "label": "Office de tourisme de Châlons : la Foire en Scène",
          "url": "https://www.chalons-tourisme.com/agenda/festival-foire-en-scene-fmacha051v501cml"
        },
        {
          "label": "Festivals en France : le festival Furies",
          "url": "https://festivalenfrance.com/festival/festival-furies"
        }
      ]
    }),
    verifie: "décembre 2026",
    marche: {"releve":"décembre 2026","sources":[{"label":"AirDNA : marché de la location courte durée, Châlons-en-Champagne (annonces, occupation, prix moyen)","url":"https://www.airdna.co/vacation-rental-data/app/fr/grand-est/chalons-en-champagne/overview"}]},
  },

  'charleville-mezieres': {
    ...ville({
      "ville": "Charleville-Mézières",
      "usage": "<strong>Résidence secondaire ou logement dédié : déclaration préalable en mairie</strong> avant de louer. Je n'ai pas trouvé de règle propre à Charleville-Mézières sur le changement d'usage : demandez à la mairie si une autorisation est exigée, puis gardez sa réponse par écrit.",
      "pics": [
        "Août : le Cabaret Vert (du 19 au 22 août en 2027)",
        "Septembre 2027 : le Festival mondial des théâtres de marionnettes (du 17 au 26 septembre)",
        "De mai à septembre : la Meuse à vélo et les Ardennes",
        "En semaine : les missions et les déplacements professionnels"
      ],
      "menage": [
        "<strong>Deux festivals en un mois :</strong> entre mi-août et fin septembre 2027, bloquez votre équipe pour toute la période.",
        "<strong>Cyclistes de la Meuse :</strong> un local pour les vélos et un chiffon à disposition évitent les traces dans l'entrée.",
        "<strong>Le reste de l'année :</strong> moins d'une nuit sur deux est louée. Payez au passage, pas au forfait."
      ],
      "photo": [
        "<strong>La place Ducale :</strong> si vous y êtes, c'est votre première image. Sinon, écrivez le temps à pied.",
        "<strong>Couchages en nombre :</strong> les festivaliers viennent en groupe : montrez chaque lit, ouvert et fait.",
        "<strong>Une touche de théâtre :</strong> une marionnette ou une affiche au mur suffit à raconter la ville."
      ],
      "sources": [
        {
          "label": "Ardennes Tourisme : créer un meublé de tourisme",
          "url": "https://www.ardennes.com/app/uploads/2022/06/les-meubles-de-tourisme.pdf"
        },
        {
          "label": "Ministère de l'Économie : les meublés de tourisme",
          "url": "https://www.entreprises.gouv.fr/fr/tourisme/conseils-strategie/meubles-de-tourisme"
        }
      ],
      "evSources": [
        {
          "label": "Festival mondial des théâtres de marionnettes : l'édition 2027",
          "url": "https://marionnette.com/?p=13140"
        },
        {
          "label": "Sortir à Paris : le Cabaret Vert 2027",
          "url": "https://www.sortiraparis.com/en/getaways-from-paris/northeast/articles/50649-cabaret-vert-2027-electric-callboy-lola-young-orelsan-and-mosimann-among-the-latest-lineup-additions"
        }
      ]
    }),
    verifie: "décembre 2026",
    marche: {"releve":"décembre 2026","sources":[{"label":"AirDNA : marché de la location courte durée, Charleville-Mézières (annonces, occupation, prix moyen)","url":"https://www.airdna.co/vacation-rental-data/app/fr/grand-est/charleville-mezieres/overview"}]},
  },

  'saint-gervais-les-bains': {
    ...ville({
      "ville": "Saint-Gervais-les-Bains",
      "usage": "<strong>Résidence secondaire ou logement dédié : déclaration préalable en mairie</strong> avant de louer. Une note d'agence immobilière de 2025 classe la commune parmi celles où la déclaration suffit, ce que la mairie doit vous confirmer. Je n'ai pas trouvé de règle propre à Saint-Gervais-les-Bains sur le changement d'usage : demandez à la mairie si une autorisation est exigée, puis gardez sa réponse par écrit.",
      "pics": [
        "De mi-décembre à début avril : la saison de ski (jusqu'au 4 avril en 2027, selon l'enneigement)",
        "Mi-février : le Festival d'hiver de la Fondation Gautier Capuçon (annoncé du 16 au 18 février en 2027)",
        "Mi-juillet : la Montée du Nid d'Aigle (le 17 juillet en 2027)",
        "De juin à septembre : le Tramway du Mont-Blanc, la randonnée et les thermes"
      ],
      "menage": [
        "<strong>Neige et bois :</strong> parquet et escaliers en bois n'aiment pas les chaussures mouillées : bac et tapis à l'entrée.",
        "<strong>Curistes :</strong> ils restent plus longtemps. Proposez un ménage au milieu du séjour.",
        "<strong>Routes d'hiver :</strong> laissez de la marge à l'équipe les samedis de neige, surtout en hauteur."
      ],
      "photo": [
        "<strong>Le Mont-Blanc :</strong> si on le voit, c'est la première photo, tôt le matin.",
        "<strong>Le chemin jusqu'aux pistes :</strong> à pied, navette ou voiture : écrivez-le clairement.",
        "<strong>L'été aussi :</strong> ajoutez une image de terrasse ou d'alpage pour remplir juillet."
      ],
      "sources": [
        {
          "label": "Mont-Blanc Immobilier : les nouveautés sur les meublés de tourisme, 2025",
          "url": "https://www.mont-blanc-immobilier.fr/medias/cms/wysi/Nouveaut%C3%A9s%20Location%20meubl%C3%A9s%20de%20tourisme.pdf"
        },
        {
          "label": "Ministère de l'Économie : les meublés de tourisme",
          "url": "https://www.entreprises.gouv.fr/fr/tourisme/conseils-strategie/meubles-de-tourisme"
        }
      ],
      "evSources": [
        {
          "label": "Savoie Mont Blanc : la Montée du Nid d'Aigle 2027",
          "url": "https://hautesavoiemontblanc-tourisme.com/offres/la-montee-du-nid-daigle-40e-edition-saint-gervais-les-bains-fr-5869814/"
        },
        {
          "label": "Savoie Mont Blanc : le Festival d'hiver de la Fondation Gautier Capuçon",
          "url": "https://hautesavoiemontblanc-tourisme.com/offres/festival-dhiver-fondation-gautier-capucon-saint-gervais-les-bains-fr-6157218/"
        },
        {
          "label": "Guide Ski : l'hiver 2026-2027 à Saint-Gervais",
          "url": "https://guide-ski.fr/stations-de-ski-france/saint-gervais-hiver/"
        }
      ]
    }),
    verifie: "décembre 2026",
    marche: {"releve":"décembre 2026","sources":[{"label":"AirDNA : marché de la location courte durée, Saint-Gervais-les-Bains (annonces, occupation, prix moyen)","url":"https://www.airdna.co/vacation-rental-data/app/fr/auvergne-rhone-alpes/saint-gervais-les-bains/overview"}]},
  },

  'mandelieu-la-napoule': {
    ...ville({
      "ville": "Mandelieu-la-Napoule",
      "usage": "<strong>Résidence secondaire : autorisation de changement d'usage dès la première nuit.</strong> D'après la mairie, elle est temporaire et au nom du propriétaire. Un numéro d'enregistrement à 13 caractères est aussi demandé, à afficher dans l'annonce. Vérifiez que votre règlement de copropriété permet la location touristique avant de déposer le dossier.",
      "pics": [
        "Mi-février : la Fête du Mimosa (du 10 au 14 février en 2027)",
        "Mai : le Festival de Cannes, à quelques kilomètres",
        "Toute l'année : les salons et congrès de Cannes",
        "Juillet et août : les plages et les ports"
      ],
      "menage": [
        "<strong>Semaines de congrès :</strong> arrivées tardives, départs à l'aube : une boîte à clés est indispensable.",
        "<strong>Sel et sable :</strong> baies vitrées et balcons à reprendre à chaque passage en bord de mer.",
        "<strong>Linge de plage :</strong> prévoyez un étendoir et des serviettes à part, sinon les vôtres iront à la mer."
      ],
      "photo": [
        "<strong>Le balcon et le port :</strong> en fin de journée, avec les bateaux : c'est l'image attendue.",
        "<strong>Un bureau pour les congressistes :</strong> table, prise et wifi visibles : ils réservent des semaines entières.",
        "<strong>Le temps jusqu'à Cannes :</strong> en train et en voiture, écrit dans la légende."
      ],
      "sources": [
        {
          "label": "Mairie de Mandelieu-la-Napoule : le changement d'usage",
          "url": "https://www.mandelieu.fr/19367-changement-d-usage.htm"
        },
        {
          "label": "Mairie de Mandelieu-la-Napoule : la déclaration des meublés",
          "url": "https://www.mandelieu.fr/19370-declaration-des-meubles-de-tourisme.htm"
        }
      ],
      "evSources": [
        {
          "label": "Côte d'Azur France : la Fête du Mimosa 2027",
          "url": "https://cotedazurfrance.fr/offres/fete-du-mimosa-2027-le-mimosa-entre-en-jeu-mandelieu-la-napoule-fr-2830647/"
        }
      ]
    }),
    verifie: "décembre 2026",
    marche: {"releve":"décembre 2026","sources":[{"label":"AirDNA : marché de la location courte durée, Mandelieu-la-Napoule (annonces, occupation, prix moyen)","url":"https://www.airdna.co/vacation-rental-data/app/fr/provence-alpes-cote-d-azur/mandelieu-la-napoule/overview"}]},
  },

  'sanary-sur-mer': {
    ...ville({
      "ville": "Sanary-sur-Mer",
      "usage": "<strong>Changement d'usage et numéro d'enregistrement, tous les deux en vigueur à Sanary.</strong> D'après l'office de tourisme, ils sont obligatoires avant même de demander le classement en étoiles, et la demande se fait sur declaloc.fr. Un diagnostic énergétique est aussi exigé pour un logement nouvellement proposé et soumis à cette autorisation. Vérifiez auprès de la mairie le cas de votre résidence principale.",
      "pics": [
        "Début mai : Just'Rosé, le festival des vins (du 8 au 10 mai en 2026)",
        "Juillet et août : les fêtes du port et les feux d'artifice",
        "Toute l'année : le marché, qui remplit le centre le mercredi matin",
        "Septembre : la mer encore chaude et des séjours plus calmes"
      ],
      "menage": [
        "<strong>Le mercredi, jour de marché :</strong> le centre est difficile en voiture. Évitez d'y prévoir un grand ménage le matin.",
        "<strong>Familles l'été :</strong> sable, jouets et lits d'appoint : comptez une demi-heure de plus.",
        "<strong>Fermeture d'hiver :</strong> aérez et passez une fois par mois : l'humidité de mer s'installe vite."
      ],
      "photo": [
        "<strong>Les pointus du port :</strong> une photo d'ambiance des barques en bois situe la ville tout de suite.",
        "<strong>La terrasse à l'ombre :</strong> montrez-la avec la table mise, le matin.",
        "<strong>Le stationnement :</strong> une place privée en été vaut une vraie photo."
      ],
      "sources": [
        {
          "label": "Office de tourisme de Sanary : dossier de classement 2026, avec les démarches obligatoires",
          "url": "https://www.sanary-tourisme.com/cote-dazur/uploads/2026/01/2026-DOSSIER-DE-CLASSEMENT-SANARY-TOURISME-WEB.pdf"
        },
        {
          "label": "Ministère de l'Économie : les meublés de tourisme",
          "url": "https://www.entreprises.gouv.fr/fr/tourisme/conseils-strategie/meubles-de-tourisme"
        }
      ],
      "evSources": [
        {
          "label": "Office de tourisme de Sanary : Just'Rosé 2026",
          "url": "https://www.sanary-tourisme.com/en/im-here/agenda/all-events/7648408_justrose-2026"
        },
        {
          "label": "Fréquence Sud : l'été à Sanary",
          "url": "https://www.frequence-sud.fr/art-62521-l_ete_a_sanary__sanary-sur-mer"
        }
      ]
    }),
    verifie: "décembre 2026",
    marche: {"releve":"décembre 2026","sources":[{"label":"AirDNA : marché de la location courte durée, Sanary-sur-Mer (annonces, occupation, prix moyen)","url":"https://www.airdna.co/vacation-rental-data/app/fr/provence-alpes-cote-d-azur/sanary-sur-mer/overview"}]},
  },

  amboise: {
    ...ville({
      "ville": "Amboise",
      "usage": "<strong>Résidence secondaire ou logement dédié : déclaration préalable en mairie</strong> avant de louer. Je n'ai pas trouvé de règle propre à Amboise sur le changement d'usage : demandez à la mairie si une autorisation est exigée, puis gardez sa réponse par écrit.",
      "pics": [
        "De mi-juillet à août : les soirées au Clos Lucé (du 16 au 18 juillet en 2026 pour les Nocturnes théâtrales)",
        "Fin novembre à début janvier : les Fééries de Noël au Clos Lucé (du 28 novembre 2026 au 3 janvier 2027)",
        "D'avril à octobre : les châteaux et la Loire à Vélo",
        "Ponts de printemps : les week-ends en couple"
      ],
      "menage": [
        "<strong>Une ou deux nuits :</strong> on enchaîne les châteaux. Votre prix doit couvrir un ménage à chaque départ.",
        "<strong>Cyclistes :</strong> un abri fermé et un chiffon pour les vélos évitent les traces dans l'entrée.",
        "<strong>Tuffeau et maisons troglodytes :</strong> la pierre claire marque et garde l'humidité : aérez, et pas de produit acide."
      ],
      "photo": [
        "<strong>La vue sur le château ou la Loire :</strong> en fin de journée, depuis la fenêtre si possible.",
        "<strong>La pierre :</strong> une lumière de côté fait ressortir le tuffeau.",
        "<strong>Le garage à vélos :</strong> une photo simple, mais elle décide beaucoup de réservations."
      ],
      "sources": [
        {
          "label": "Ville d'Amboise : règlement de la taxe de séjour",
          "url": "https://www.ville-amboise.fr/fileadmin/www.ville-amboise.fr/MEDIA/Mairie/Reglement_de_la_taxe_de_sejour.pdf"
        },
        {
          "label": "Ministère de l'Économie : les meublés de tourisme",
          "url": "https://www.entreprises.gouv.fr/fr/tourisme/conseils-strategie/meubles-de-tourisme"
        }
      ],
      "evSources": [
        {
          "label": "Touraine Val de Loire : les Fééries de Noël à Amboise",
          "url": "https://www.tourainevaldeloire.com/en/agenda/all-the-diary/feeries-de-noel-amboise-en-5258966/"
        },
        {
          "label": "Touraine Val de Loire : les Nocturnes théâtrales",
          "url": "https://www.tourainevaldeloire.com/en/agenda/all-the-diary/nocturnes-theatrales-amboise-en-5460573"
        }
      ]
    }),
    verifie: "décembre 2026",
    marche: {"releve":"décembre 2026","sources":[{"label":"AirDNA : marché de la location courte durée, Amboise (annonces, occupation, prix moyen)","url":"https://www.airdna.co/vacation-rental-data/app/fr/centre-val-de-loire/amboise/overview"}]},
  },

  'la-clusaz': {
    ...ville({
      "ville": "La Clusaz",
      "usage": "<strong>Résidence secondaire ou logement dédié : déclaration préalable en mairie</strong> avant de louer. La mairie demande de déclarer chaque meublé sur declaloc.fr. D'après sa lettre aux hébergeurs de 2025, le récépissé sert de numéro d'enregistrement. Je n'ai pas trouvé de règle propre à La Clusaz sur le changement d'usage : demandez à la mairie si une autorisation est exigée, puis gardez sa réponse par écrit.",
      "pics": [
        "De mi-décembre à fin avril : la saison de ski (du 12 décembre 2026 au 25 avril 2027 pour le secteur le plus tardif)",
        "Fin janvier : la Nocturne des Fondus aux Confins (le 29 janvier en 2027)",
        "Mi-avril : le Défi Foly, sur le lac des Confins (le 18 avril en 2027)",
        "Juillet et août : randonnée, vélo et fraîcheur d'altitude"
      ],
      "menage": [
        "<strong>Grands chalets :</strong> plusieurs salles de bains et beaucoup de lits : prévoyez deux personnes, pas une seule plus longtemps.",
        "<strong>Cuir, bois et peaux :</strong> donnez à l'équipe la liste des produits autorisés, matière par matière.",
        "<strong>Spa et sauna :</strong> contrôle de l'eau et nettoyage à noter à chaque départ."
      ],
      "photo": [
        "<strong>Le chalet sous la neige :</strong> à la tombée du jour, lumières allumées : c'est l'image qui justifie le prix.",
        "<strong>La grande table :</strong> on vient en groupe. Montrez-la dressée pour le bon nombre.",
        "<strong>Une série d'été :</strong> refaites la terrasse et la vue en juillet, sans neige."
      ],
      "sources": [
        {
          "label": "Mairie de La Clusaz : la taxe de séjour et la déclaration des meublés",
          "url": "https://www.laclusaz.org/taxe-de-sejour-meubles/"
        },
        {
          "label": "Mairie de La Clusaz : lettre d'information aux hébergeurs, 2025",
          "url": "https://www.laclusaz.org/wp-content/uploads/2025/05/Lettre-dinformation-aux-hebergeurs.pdf"
        },
        {
          "label": "Ministère de l'Économie : les meublés de tourisme",
          "url": "https://www.entreprises.gouv.fr/fr/tourisme/conseils-strategie/meubles-de-tourisme"
        }
      ],
      "evSources": [
        {
          "label": "La Clusaz : l'ouverture du domaine skiable",
          "url": "https://www.laclusaz.com/ski/ski-alpin/ouverture-domaine-skiable/"
        },
        {
          "label": "Savoie Mont Blanc : la Nocturne des Fondus 2027",
          "url": "https://hautesavoiemontblanc-tourisme.com/en/offers/la-nocturne-des-fondus-la-clusaz-en-6803226/"
        }
      ]
    }),
    verifie: "décembre 2026",
    marche: {"releve":"décembre 2026","sources":[{"label":"AirDNA : marché de la location courte durée, La Clusaz (annonces, occupation, prix moyen)","url":"https://www.airdna.co/vacation-rental-data/app/fr/auvergne-rhone-alpes/la-clusaz/overview"}]},
  },

  'les-gets': {
    ...ville({
      "ville": "Les Gets",
      "usage": "<strong>Résidence secondaire ou logement dédié : déclaration préalable en mairie</strong> avant de louer. Je n'ai pas trouvé de règle propre à Les Gets sur le changement d'usage : demandez à la mairie si une autorisation est exigée, puis gardez sa réponse par écrit.",
      "pics": [
        "De mi-décembre à mi-avril : la saison de ski (du 12 décembre 2026 au 11 avril 2027)",
        "Mi-juin : une manche de la Coupe du monde de VTT (annoncée du 18 au 20 juin en 2027)",
        "Fin août : les épreuves de VTT des Championnats du monde de cyclisme (annoncées du 26 au 28 août en 2027)",
        "Juillet et août : le Bike Park et le lac"
      ],
      "menage": [
        "<strong>VTT et boue :</strong> un point d'eau dehors et un local fermé protègent tout le logement.",
        "<strong>Fin août 2027 :</strong> les Championnats du monde vont remplir la vallée. Réservez l'équipe dès maintenant.",
        "<strong>Samedis d'hiver :</strong> tout le monde change le même jour. Un départ à 10 h laisse le temps de bien faire."
      ],
      "photo": [
        "<strong>Le local à skis et à vélos :</strong> montrez-le ouvert et rangé : il sert aux deux saisons.",
        "<strong>Le chalet depuis dehors :</strong> avec les géraniums l'été ou la neige l'hiver.",
        "<strong>Les chambres des enfants :</strong> la clientèle est familiale : lits superposés et barrières bien visibles."
      ],
      "sources": [
        {
          "label": "Ministère de l'Économie : les meublés de tourisme",
          "url": "https://www.entreprises.gouv.fr/fr/tourisme/conseils-strategie/meubles-de-tourisme"
        }
      ],
      "evSources": [
        {
          "label": "Les Gets : les Championnats du monde de cyclisme 2027",
          "url": "https://www.lesgets.com/en/?p=63331"
        },
        {
          "label": "Vojo : le calendrier de la Coupe du monde de VTT 2027",
          "url": "https://www.vojomag.com/news/coupe-du-monde-vtt-2027-le-calendrier-xc-et-dh-devoile/"
        },
        {
          "label": "Les Gets : les dates d'ouverture de l'hiver",
          "url": "https://pass.lesgets.com/en/la-station/ouvertures-horaires-hiver"
        }
      ]
    }),
    verifie: "décembre 2026",
    marche: {"releve":"décembre 2026","sources":[{"label":"AirDNA : marché de la location courte durée, Les Gets (annonces, occupation, prix moyen)","url":"https://www.airdna.co/vacation-rental-data/app/fr/auvergne-rhone-alpes/les-gets/overview"}]},
  },

  serris: {
    ...ville({
      "ville": "Serris",
      "usage": "<strong>Tout logement qui n'est pas votre résidence principale : autorisation de changement d'usage.</strong> D'après Val d'Europe Agglomération, elle dure un an, se renouvelle, et se limite à un meublé par personne et par commune pour un particulier. Pour une société, la règle change selon la zone, avec une compensation dans certains secteurs. La demande se fait sur declaloc.fr.",
      "faqPlafond": "À Serris, une résidence principale peut être louée <strong>120 nuitées par an</strong> sans autorisation de changement d'usage, d'après Val d'Europe Agglomération. Au-delà, elle devient nécessaire.",
      "pics": [
        "Toute l'année : Disneyland Paris, avec des pointes à chaque vacances scolaires",
        "Avril : les 35 ans du parc (le 12 avril en 2027)",
        "Octobre : Halloween au parc",
        "De mi-novembre à début janvier : la saison de Noël"
      ],
      "menage": [
        "<strong>Rotations très serrées :</strong> sept nuits sur dix sont louées. Une équipe avec un remplaçant n'est pas un luxe.",
        "<strong>Retours après le feu d'artifice :</strong> on rentre tard et on repart tôt : arrivée autonome et consignes courtes.",
        "<strong>Familles nombreuses :</strong> lit bébé, chaise haute et draps d'appoint à vérifier à chaque passage."
      ],
      "photo": [
        "<strong>Les couchages :</strong> une photo par lit, avec le nombre en légende : c'est le premier tri des familles.",
        "<strong>Le trajet jusqu'au parc :</strong> en bus, à pied ou en RER, avec le temps réel.",
        "<strong>Un décor sobre :</strong> évitez les personnages Disney sur vos images : ils sont protégés."
      ],
      "sources": [
        {
          "label": "Val d'Europe Agglomération : la réglementation des meublés de tourisme",
          "url": "https://www.valdeuropeagglo.fr/reglementation-des-meubles-de-tourisme-a-val-deurope/"
        },
        {
          "label": "Val d'Europe Agglomération : la foire aux questions",
          "url": "https://www.valdeuropeagglo.fr/foire-aux-questions-2/"
        },
        {
          "label": "Ville de Serris : les meublés de tourisme",
          "url": "https://www.serris.fr/actualites-109/meubles-de-tourisme-2571.html?cHash=9a72be24aa3f7c36c5e552a22364f31b"
        }
      ],
      "evSources": [
        {
          "label": "Sortir à Paris : Disneyland Paris en 2026, saisons et nouveautés",
          "url": "https://www.sortiraparis.com/arts-culture/balades/articles/218661-covid-disneyland-paris-rouvre-ses-portes-mi-juin"
        }
      ]
    }),
    verifie: "décembre 2026",
    marche: {"releve":"décembre 2026","sources":[{"label":"AirDNA : marché de la location courte durée, Serris (annonces, occupation, prix moyen)","url":"https://www.airdna.co/vacation-rental-data/app/fr/ile-de-france/serris/overview"}]},
  },

  'saint-denis': {
    ...ville({
      "ville": "Saint-Denis",
      "usage": "<strong>Résidence secondaire : autorisation de changement d'usage.</strong> D'après Actu-Juridique, elle s'applique dans toutes les communes de Seine-Saint-Denis, et une compensation peut être exigée. La ville traite ces demandes avec ses démarches d'urbanisme. Je n'ai pas trouvé son règlement détaillé : demandez-le avant d'acheter ou de publier.",
      "pics": [
        "Avril et mai : les grands concerts du Stade de France (U2 les 5, 8 et 9 mai en 2027)",
        "Février et mars : les matchs de rugby du XV de France",
        "Toute l'année : la basilique et les séjours à Paris",
        "En semaine : les salons et les entreprises de La Plaine"
      ],
      "menage": [
        "<strong>Soirs de concert :</strong> arrivée l'après-midi, retour à minuit : arrivée autonome et consigne de calme affichée.",
        "<strong>Une seule nuit :</strong> fixez un prix qui couvre le ménage complet les soirs de stade.",
        "<strong>Immeubles habités :</strong> rappelez les horaires de bruit : les voisins sont votre premier risque."
      ],
      "photo": [
        "<strong>Le plan du métro :</strong> une image simple avec le temps jusqu'au stade et jusqu'au centre de Paris.",
        "<strong>Une entrée rassurante :</strong> porte, hall et éclairage : montrez-les, beaucoup de voyageurs se posent la question.",
        "<strong>Un lit soigné :</strong> après un concert, c'est lui qu'on attend."
      ],
      "sources": [
        {
          "label": "Actu-Juridique : la location saisonnière en Seine-Saint-Denis",
          "url": "https://www.actu-juridique.fr/civil/marche-et-reglementation-de-la-location-saisonniere-en-seine-saint-denis-etat-des-lieux/"
        },
        {
          "label": "Ville de Saint-Denis : les démarches d'urbanisme",
          "url": "https://ville-saint-denis.fr/demarches-durbanisme"
        }
      ],
      "evSources": [
        {
          "label": "Infoconcert : les concerts au Stade de France",
          "url": "https://www.infoconcert.com/salle/stade-de-france-8531/concerts"
        }
      ]
    }),
    verifie: "décembre 2026",
    marche: {"releve":"décembre 2026","sources":[{"label":"AirDNA : marché de la location courte durée, Saint-Denis (annonces, occupation, prix moyen)","url":"https://www.airdna.co/vacation-rental-data/app/fr/ile-de-france"}]},
  },

  'l-ile-d-yeu': {
    ...ville({
      "ville": "L'Île-d'Yeu",
      "usage": "<strong>Résidence secondaire : autorisation obligatoire, avec un quota.</strong> D'après la mairie, depuis le 1er janvier 2026, un seul meublé est permis par foyer fiscal, l'autorisation dure 3 ans et ne se transmet pas. Le total est limité à 13 % des logements de l'île, avec une liste d'attente. Un diagnostic énergétique classé de A à E est exigé. Un numéro d'enregistrement est aussi demandé.",
      "faqPlafond": "À l'Île-d'Yeu, une résidence principale louée <strong>120 jours par an ou moins</strong> n'a pas besoin de l'autorisation, d'après la mairie. Au-delà, elle suit les mêmes règles qu'un meublé.",
      "pics": [
        "Début août : le festival Viens dans mon Île (les 3, 5 et 7 août en 2026)",
        "Mi-juin : le Trail de l'Île d'Yeu (annoncé les 19 et 20 juin en 2027)",
        "Juillet et août : les semaines en famille, réservées très tôt",
        "Mai et septembre : le vélo et la côte sauvage au calme"
      ],
      "menage": [
        "<strong>Tout dépend du bateau :</strong> calez les horaires d'arrivée et de départ sur les traversées, pas sur 11 h et 16 h.",
        "<strong>Le linge :</strong> prévoyez un jeu d'avance sur l'île : un retard de livraison peut coûter un séjour.",
        "<strong>Sable et vélos :</strong> une douche dehors et un rangement pour les vélos font gagner du temps à chaque passage."
      ],
      "photo": [
        "<strong>Les murs blancs et les volets :</strong> la façade en plein soleil dit tout de suite où l'on est.",
        "<strong>Les vélos :</strong> montrez-les s'ils sont fournis : sur l'île, c'est un vrai argument.",
        "<strong>La distance au port :</strong> en minutes à pied et à vélo, car on arrive sans voiture."
      ],
      "sources": [
        {
          "label": "Mairie de l'Île d'Yeu : les locations touristiques",
          "url": "https://mairie.ile-yeu.fr/locations-touristiques/"
        },
        {
          "label": "Mairie de l'Île d'Yeu : foire aux questions sur le changement d'usage",
          "url": "https://mairie.ile-yeu.fr/wp-content/uploads/2025/03/FAQ_Changement-dusage.pdf"
        }
      ],
      "evSources": [
        {
          "label": "Festivals en France : Viens dans mon Île",
          "url": "https://www.festivalenfrance.com/festival/viens-dans-mon-ile"
        },
        {
          "label": "Miles Republic : le Trail de l'Île d'Yeu",
          "url": "https://fr.milesrepublic.com/event/trail-de-lile-dyeu-1705"
        }
      ]
    }),
    verifie: "décembre 2026",
    marche: {"releve":"décembre 2026","sources":[{"label":"AirDNA : marché de la location courte durée, L'Île-d'Yeu (annonces, occupation, prix moyen)","url":"https://www.airdna.co/vacation-rental-data/app/fr/pays-de-la-loire"}]},
  },

  'le-lavandou': {
    ...ville({
      "ville": "Le Lavandou",
      "usage": "<strong>Résidence secondaire : demande de changement d'usage à faire à la mairie</strong>, d'après le portail de la commune. La déclaration en ligne sur declaloc.fr donne aussi un numéro. Le numéro national d'enregistrement n'était pas encore en service : vérifiez auprès de la mairie lequel afficher dans l'annonce.",
      "pics": [
        "Mi-mars : le Corso fleuri (le 14 mars en 2027)",
        "Juillet et août : les plages et les bateaux vers les îles d'Hyères",
        "Mai, juin et septembre : les couples et les marcheurs du littoral",
        "Ponts de printemps : les premiers week-ends de plage"
      ],
      "menage": [
        "<strong>Sable à chaque départ :</strong> douche, siphons et canapé d'abord : c'est là qu'il se cache.",
        "<strong>Le samedi d'été :</strong> la route du bord de mer est saturée. Faites partir l'équipe avant 10 h.",
        "<strong>Terrasses et barbecues :</strong> ajoutez-les à la liste de contrôle, ils sont souvent oubliés."
      ],
      "photo": [
        "<strong>La plage la plus proche :</strong> donnez son nom et le temps à pied : il y en a douze, le voyageur compare.",
        "<strong>La terrasse avant midi :</strong> la lumière est douce et la mer bien bleue.",
        "<strong>La place de parking :</strong> une vraie photo : en août, elle vaut une chambre de plus."
      ],
      "sources": [
        {
          "label": "Commune du Lavandou : déclarer un meublé de tourisme",
          "url": "https://lelavandou.taxesejour.fr/portail/homepage-declaloc"
        },
        {
          "label": "Ville du Lavandou : la taxe de séjour",
          "url": "https://le-lavandou.fr/taxes-de-sejour/"
        }
      ],
      "evSources": [
        {
          "label": "Office de tourisme du Lavandou : le Corso fleuri",
          "url": "https://www.ot-lelavandou.fr/agenda-fetes-animations-lelavandou/corso-fleuri/"
        }
      ]
    }),
    verifie: "décembre 2026",
    marche: {"releve":"décembre 2026","sources":[{"label":"AirDNA : marché de la location courte durée, Le Lavandou (annonces, occupation, prix moyen)","url":"https://www.airdna.co/vacation-rental-data/app/fr/provence-alpes-cote-d-azur/le-lavandou/overview"}]},
  },

  'la-grande-motte': {
    ...ville({
      "ville": "La Grande-Motte",
      "usage": "<strong>Déclaration en mairie obligatoire, y compris pour une résidence principale</strong>, d'après le portail de la commune, à faire sur Déclaloc. Le même portail conseille de contacter la mairie pour savoir comment demander un changement d'usage. Il indique aussi que le numéro national d'enregistrement ne s'applique pas encore : revérifiez avant de publier.",
      "pics": [
        "Fin avril : le Salon international du multicoque (du 21 au 25 avril en 2027)",
        "14 juillet et 15 août : les feux d'artifice en musique (dates de 2026)",
        "Juillet et août : la plage et le port",
        "Toute l'année : les week-ends de Montpellier et de Nîmes"
      ],
      "menage": [
        "<strong>Studios cabine :</strong> peu de surface, beaucoup de couchages : le linge prend plus de temps que le sol.",
        "<strong>Grandes copropriétés :</strong> badge, étage, local à vélos : donnez un plan d'accès à l'équipe.",
        "<strong>Vent et sable :</strong> la loggia se remplit vite. Balayez-la avant l'intérieur."
      ],
      "photo": [
        "<strong>L'architecture :</strong> une façade de pyramide sous un ciel bleu : l'image que personne d'autre n'a.",
        "<strong>Le coin cabine :</strong> montrez comment on y dort, sinon les questions arrivent.",
        "<strong>La loggia :</strong> table mise et vue, le matin ou en fin de journée."
      ],
      "sources": [
        {
          "label": "Commune de La Grande-Motte : déclarer un meublé de tourisme",
          "url": "https://lagrandemotte.taxesejour.fr/portail/homepage-declaloc"
        },
        {
          "label": "Office de tourisme : la taxe de séjour",
          "url": "https://www.lagrandemotte.com/taxe-de-sejour/"
        }
      ],
      "evSources": [
        {
          "label": "Figaro Nautisme : le Salon du multicoque et ses dates 2027",
          "url": "https://figaronautisme.meteoconsult.fr/actus-nautisme-bateaux/2026-07-16/90521-international-multihull-show-2026-une-edition-record-qui-change-dechelle"
        },
        {
          "label": "Festivals en France : les feux d'artifice de La Grande-Motte",
          "url": "https://www.festivalenfrance.com/en/festival/les-nuits-dor-de-la-grande-motte"
        }
      ]
    }),
    verifie: "décembre 2026",
    marche: {"releve":"décembre 2026","sources":[{"label":"AirDNA : marché de la location courte durée, La Grande-Motte (annonces, occupation, prix moyen)","url":"https://www.airdna.co/vacation-rental-data/app/fr/occitania/la-grande-motte/overview"}]},
  },

  'canet-en-roussillon': {
    ...ville({
      "ville": "Canet-en-Roussillon",
      "usage": "<strong>Résidence secondaire ou logement dédié : déclaration préalable en mairie</strong> avant de louer. Je n'ai pas trouvé de règle propre à Canet-en-Roussillon sur le changement d'usage : demandez à la mairie si une autorisation est exigée, puis gardez sa réponse par écrit.",
      "pics": [
        "De fin juillet à mi-août : le festival Sun & Sea (du 28 juillet au 12 août en 2026)",
        "Mi-août : la fête de la mer et des pêcheurs",
        "31 décembre : la soirée et le feu d'artifice du Nouvel An",
        "De mai à septembre : la plage et l'étang"
      ],
      "menage": [
        "<strong>Tramontane :</strong> le vent pousse le sable sous les portes. Un bas de porte neuf évite une heure de ménage.",
        "<strong>Trois mille annonces :</strong> la propreté fait la note, et la note fait la différence.",
        "<strong>Fin de saison :</strong> prévoyez un grand passage en octobre, avec matelas et climatisation."
      ],
      "photo": [
        "<strong>La mer ou le Canigou :</strong> si vous voyez l'un des deux, c'est la première photo.",
        "<strong>La climatisation :</strong> une image et un mot en légende : l'été, elle est cherchée.",
        "<strong>Le port le soir :</strong> une photo d'ambiance rassure ceux qui veulent sortir à pied."
      ],
      "sources": [
        {
          "label": "Ministère de l'Économie : les meublés de tourisme",
          "url": "https://www.entreprises.gouv.fr/fr/tourisme/conseils-strategie/meubles-de-tourisme"
        }
      ],
      "evSources": [
        {
          "label": "Unidivers : la fête de la mer et des pêcheurs",
          "url": "https://unidivers.fr/event/fete-de-la-mer-des-pecheurs-et-feu-dartifice-canet-en-roussillon-pyrenees-orientales-2026-08-14/"
        },
        {
          "label": "Pyrénées-Orientales Tourisme : la soirée du 31 décembre",
          "url": "https://www.tourisme-pyreneesorientales.com/agenda/soiree-du-31-decembre-grand-feu-dartifice-canet-en-roussillon-fr-6631893/"
        },
        {
          "label": "Fest : l'agenda de Canet-en-Roussillon",
          "url": "https://www.fest.fr/agenda/pyrenees-orientales/canet-en-roussillon/fetes-animations-et-soirees?ordre=date"
        }
      ]
    }),
    verifie: "décembre 2026",
    marche: {"releve":"décembre 2026","sources":[{"label":"AirDNA : marché de la location courte durée, Canet-en-Roussillon (annonces, occupation, prix moyen)","url":"https://www.airdna.co/vacation-rental-data/app/fr/occitania/canet-en-roussillon/overview"}]},
  },

  cauterets: {
    ...ville({
      "ville": "Cauterets",
      "usage": "<strong>Numéro d'enregistrement obligatoire pour toutes les locations touristiques.</strong> C'est une décision du conseil municipal, d'après le guide des propriétaires 2025 de Cauterets. Il s'obtient en déclarant le logement à la mairie ou sur Déclaloc. Je n'ai pas trouvé de règle claire sur le changement d'usage d'une résidence secondaire : posez la question à la mairie.",
      "pics": [
        "De début décembre à mi-avril : la saison de ski (jusqu'au 18 avril en 2027, selon l'enneigement)",
        "De décembre à mars : le ski de fond au Pont d'Espagne",
        "Juillet et août : les cascades, les lacs et la randonnée",
        "Du printemps à l'automne : les cures thermales"
      ],
      "menage": [
        "<strong>Curistes, trois semaines :</strong> proposez un passage chaque semaine, avec le linge : c'est un vrai plus.",
        "<strong>Chaussures de marche :</strong> un bac et une brosse à l'entrée sauvent le parquet.",
        "<strong>Immeubles anciens :</strong> escaliers, hauts plafonds, moulures : le temps au mètre carré est plus long."
      ],
      "photo": [
        "<strong>Les façades anciennes :</strong> si votre immeuble en a une, elle mérite la deuxième photo.",
        "<strong>La vue sur les sommets :</strong> tôt le matin, avant les nuages.",
        "<strong>Le séchoir à chaussures :</strong> une petite image, qui parle aux skieurs comme aux marcheurs."
      ],
      "sources": [
        {
          "label": "Cauterets : le guide des propriétaires 2025",
          "url": "https://cauterets.com/app/uploads/2025/01/Guide-des-propri%C3%A9taires-2025.pdf"
        },
        {
          "label": "Ministère de l'Économie : les meublés de tourisme",
          "url": "https://www.entreprises.gouv.fr/fr/tourisme/conseils-strategie/meubles-de-tourisme"
        }
      ],
      "evSources": [
        {
          "label": "Guide Ski : l'hiver 2026-2027 à Cauterets",
          "url": "https://guide-ski.fr/stations-de-ski-france/cauterets-hiver/"
        }
      ]
    }),
    verifie: "décembre 2026",
    marche: {"releve":"décembre 2026","sources":[{"label":"AirDNA : marché de la location courte durée, Cauterets (annonces, occupation, prix moyen)","url":"https://www.airdna.co/vacation-rental-data/app/fr/occitania/cauterets/overview"}]},
  },

  compiegne: {
    ...ville({
      "ville": "Compiègne",
      "usage": "<strong>Résidence secondaire ou logement dédié : déclaration préalable en mairie</strong> avant de louer. Je n'ai pas trouvé de règle propre à Compiègne sur le changement d'usage : demandez à la mairie si une autorisation est exigée, puis gardez sa réponse par écrit.",
      "pics": [
        "Avril : le départ de Paris-Roubaix (prévu le 11 avril en 2027, la date pourrait changer)",
        "De fin novembre à début janvier : les fêtes de Noël (du 21 novembre 2026 au 3 janvier 2027)",
        "Début octobre : le Festival de la broderie (du 8 au 10 octobre en 2027)",
        "En semaine : l'université de technologie et les entreprises"
      ],
      "menage": [
        "<strong>Étudiants et stagiaires :</strong> des séjours de plusieurs semaines : prévoyez un ménage au milieu.",
        "<strong>Retour de forêt :</strong> boue l'hiver, aiguilles l'été : un tapis épais et un balai à l'entrée.",
        "<strong>Veille de Paris-Roubaix :</strong> vélos dans le logement presque sûrs : protégez le sol."
      ],
      "photo": [
        "<strong>Le palais ou l'hôtel de ville :</strong> une image de la ville suffit, en troisième position.",
        "<strong>Un vrai bureau :</strong> lampe et chaise correcte : c'est ce que regardent les stagiaires.",
        "<strong>Le garage à vélos :</strong> utile pour la forêt comme pour la course."
      ],
      "sources": [
        {
          "label": "Ministère de l'Économie : les meublés de tourisme",
          "url": "https://www.entreprises.gouv.fr/fr/tourisme/conseils-strategie/meubles-de-tourisme"
        }
      ],
      "evSources": [
        {
          "label": "La Gazette France : Noël 2026 à Compiègne",
          "url": "https://www.lagazettefrance.fr/article/noel-2026-compiegne-propose-des-animations-et-lance-son-marche-d-artisans"
        },
        {
          "label": "Tour Magazin : la date de Paris-Roubaix 2027",
          "url": "https://www.tour-magazin.de/fr/professionnel-cyclisme/actualites/risque-de-chevauchement-de-dates-paris-roubaix-2027-sera-t-elle-reportee/"
        },
        {
          "label": "Evous : l'agenda de Compiègne",
          "url": "https://www.evous.fr/oise/compiegne/Que-faire-a-Compiegne-agenda/"
        }
      ]
    }),
    verifie: "décembre 2026",
    marche: {"releve":"décembre 2026","sources":[{"label":"AirDNA : marché de la location courte durée, Compiègne (annonces, occupation, prix moyen)","url":"https://www.airdna.co/vacation-rental-data/app/fr/hauts-de-france/compiegne/overview"}]},
  },

  mimizan: {
    ...ville({
      "ville": "Mimizan",
      "usage": "<strong>Résidence secondaire ou logement dédié : déclaration préalable en mairie</strong> avant de louer. Je n'ai pas trouvé de règle propre à Mimizan sur le changement d'usage : demandez à la mairie si une autorisation est exigée, puis gardez sa réponse par écrit.",
      "pics": [
        "1er mai : la Fête de la mer à Mimizan-Plage",
        "Mi-mai : le festival Mimiz'Arts (du 8 au 17 mai en 2026)",
        "Fin août : les Fêtes de Mimizan (autour du 20 août en 2026)",
        "Juillet et août : l'océan, le lac et les pistes cyclables"
      ],
      "menage": [
        "<strong>Sable et aiguilles de pin :</strong> balayez dehors avant dedans, sinon tout revient.",
        "<strong>Matériel de surf :</strong> une douche extérieure et un râtelier protègent la salle de bains.",
        "<strong>Maisons fermées l'hiver :</strong> aérez une fois par mois : l'humidité s'installe vite près de l'océan."
      ],
      "photo": [
        "<strong>Océan ou lac :</strong> dites lequel est à pied et donnez les minutes.",
        "<strong>Le jardin sous les pins :</strong> hamac, table, ombre : c'est l'image des vacances ici.",
        "<strong>Les vélos :</strong> s'ils sont fournis, montrez-les : tout se fait à vélo."
      ],
      "sources": [
        {
          "label": "Ministère de l'Économie : les meublés de tourisme",
          "url": "https://www.entreprises.gouv.fr/fr/tourisme/conseils-strategie/meubles-de-tourisme"
        }
      ],
      "evSources": [
        {
          "label": "Office de tourisme de Mimizan : la Fête de la mer",
          "url": "https://www.mimizan-tourisme.com/en/offers/fete-de-la-mer-mimizan-plage-mimizan-en-5410724"
        },
        {
          "label": "Office de tourisme de Mimizan : les Fêtes de Mimizan",
          "url": "https://www.mimizan-tourisme.com/en/agenda/les-fetes-de-mimizan/"
        },
        {
          "label": "Office de tourisme de Mimizan : Mimiz'Arts 2026",
          "url": "https://www.mimizan-tourisme.com/en/offers/festival-mimizarts-2026-mimizan-plage-mimizan-en-6299957"
        }
      ]
    }),
    verifie: "décembre 2026",
    marche: {"releve":"décembre 2026","sources":[{"label":"AirDNA : marché de la location courte durée, Mimizan (annonces, occupation, prix moyen)","url":"https://www.airdna.co/vacation-rental-data/app/fr/new-aquitaine"}]},
  },

  'saint-quay-portrieux': {
    ...ville({
      "ville": "Saint-Quay-Portrieux",
      "usage": "<strong>Résidence secondaire ou logement dédié : déclaration préalable en mairie</strong> avant de louer. Je n'ai pas trouvé de règle propre à Saint-Quay-Portrieux sur le changement d'usage : demandez à la mairie si une autorisation est exigée, puis gardez sa réponse par écrit.",
      "pics": [
        "Avril : la Fête de la coquille Saint-Jacques, qui change de port chaque année dans la baie",
        "D'octobre à avril : la saison de pêche à la coquille",
        "Juillet et août : les plages et la piscine d'eau de mer",
        "De mai à septembre : le sentier des douaniers et la plaisance"
      ],
      "menage": [
        "<strong>Marées :</strong> on rentre avec du sable mouillé à toute heure : prévoyez seau et tapis dehors.",
        "<strong>Maisons de famille :</strong> vaisselle et linge dépareillés à compter à chaque départ.",
        "<strong>Hors saison :</strong> un passage par mois et un chauffage léger évitent les mauvaises odeurs."
      ],
      "photo": [
        "<strong>La mer à marée haute :</strong> regardez l'horaire avant de sortir l'appareil : l'image change tout.",
        "<strong>Le chemin jusqu'à la plage :</strong> une photo et les minutes à pied.",
        "<strong>La table de fruits de mer :</strong> une mise en scène simple, qui parle du lieu."
      ],
      "sources": [
        {
          "label": "Ministère de l'Économie : les meublés de tourisme",
          "url": "https://www.entreprises.gouv.fr/fr/tourisme/conseils-strategie/meubles-de-tourisme"
        }
      ],
      "evSources": [
        {
          "label": "Tourisme Bretagne : la Fête de la coquille Saint-Jacques",
          "url": "https://www.tourismebretagne.com/selon-mes-envies/culture-et-patrimoine/les-grands-evenements/fete-de-la-coquille-saint-jacques/"
        }
      ]
    }),
    verifie: "décembre 2026",
    marche: {"releve":"décembre 2026","sources":[{"label":"AirDNA : marché de la location courte durée, Saint-Quay-Portrieux (annonces, occupation, prix moyen)","url":"https://www.airdna.co/vacation-rental-data/app/fr/brittany/saint-quay-portrieux/overview"}]},
  },

  lens: {
    ...ville({
      "ville": "Lens",
      "usage": "<strong>Résidence secondaire ou logement dédié : déclaration préalable en mairie</strong> avant de louer. Je n'ai pas trouvé de règle propre à Lens sur le changement d'usage : demandez à la mairie si une autorisation est exigée, puis gardez sa réponse par écrit.",
      "pics": [
        "D'août à mai : les matchs du RC Lens au stade Bollaert",
        "Toute l'année : le Louvre-Lens (exposition Trop mignon ! jusqu'à mi-janvier 2027)",
        "Printemps et automne : les lieux de mémoire de Vimy et de Lorette",
        "En semaine : les chantiers et les déplacements professionnels"
      ],
      "menage": [
        "<strong>Lendemain de match :</strong> arrivée le samedi, départ le dimanche : prévoyez une équipe ce jour-là.",
        "<strong>Groupes d'amis :</strong> canapé-lit et matelas d'appoint à contrôler, avec des draps en plus.",
        "<strong>Une nuit sur deux louée :</strong> payez au passage. Un forfait mensuel coûterait trop cher ici."
      ],
      "photo": [
        "<strong>Le stade ou le musée à pied :</strong> écrivez les minutes pour les deux.",
        "<strong>La brique et les terrils :</strong> une photo de la maison ou de la vue raconte la région.",
        "<strong>Les couchages :</strong> les supporters viennent à plusieurs : une image par lit."
      ],
      "sources": [
        {
          "label": "Ministère de l'Économie : les meublés de tourisme",
          "url": "https://www.entreprises.gouv.fr/fr/tourisme/conseils-strategie/meubles-de-tourisme"
        }
      ],
      "evSources": [
        {
          "label": "Louvre-Lens : les expositions temporaires",
          "url": "https://www.louvrelens.fr/en/the-temporary-exhibitions/"
        },
        {
          "label": "La Gazette France : l'exposition sur l'art du bonheur",
          "url": "https://www.lagazettefrance.fr/evenements/l-art-du-bonheur-s-expose-au-louvre-lens"
        }
      ]
    }),
    verifie: "décembre 2026",
    marche: {"releve":"décembre 2026","sources":[{"label":"AirDNA : marché de la location courte durée, Lens (annonces, occupation, prix moyen)","url":"https://www.airdna.co/vacation-rental-data/app/fr/hauts-de-france/lens/overview"}]},
  },

  'saint-paul-de-vence': {
    ...ville({
      "ville": "Saint-Paul-de-Vence",
      "usage": "<strong>Numéro d'enregistrement obligatoire avant de publier une annonce</strong>, d'après Airbnb, qui cite Saint-Paul-de-Vence parmi les communes concernées. Selon le ministère, cette règle va avec une procédure de changement d'usage. Demandez à la mairie si votre résidence secondaire a besoin de l'autorisation avant de la louer.",
      "pics": [
        "De décembre à mi-juin : les expositions de la Fondation Maeght (du 5 décembre 2026 au 13 juin 2027)",
        "Mai : le Festival de Cannes et le Grand Prix de Monaco, à moins d'une heure",
        "De juin à septembre : les villas avec piscine",
        "Toute l'année : les visiteurs des galeries"
      ],
      "menage": [
        "<strong>Villas avec piscine :</strong> ménage, jardin et bassin : trois métiers, un seul planning à tenir.",
        "<strong>Ruelles sans voiture :</strong> dans le village, le linge se porte à pied. Prévoyez des sacs légers.",
        "<strong>Clientèle exigeante :</strong> une visite de contrôle avant chaque arrivée se justifie à ce prix."
      ],
      "photo": [
        "<strong>La pierre et la lumière :</strong> le matin, avant les visiteurs, les ruelles sont vides.",
        "<strong>La piscine et l'horizon :</strong> une vue large, puis une photo au ras de l'eau.",
        "<strong>Les détails :</strong> linge, céramique, tableau : le voyageur achète un goût, pas une surface."
      ],
      "sources": [
        {
          "label": "Airbnb : l'enregistrement dans 11 villes de la région",
          "url": "https://news.airbnb.com/fr/airbnb-met-en-place-lenregistrement-dans-11-villes-de-la-region-paca/"
        },
        {
          "label": "Ministère de l'Économie : les meublés de tourisme",
          "url": "https://www.entreprises.gouv.fr/fr/tourisme/conseils-strategie/meubles-de-tourisme"
        }
      ],
      "evSources": [
        {
          "label": "Côte d'Azur France : l'exposition André Malraux à la Fondation Maeght",
          "url": "https://cotedazurfrance.fr/offres/exposition-andre-malraux-lart-et-lamitie-saint-paul-de-vence-fr-6873950/"
        },
        {
          "label": "Côte d'Azur France : l'exposition Marco Del Re",
          "url": "https://cotedazurfrance.fr/offres/exposition-marco-del-re-les-fresques-de-la-salle-pleyel-saint-paul-de-vence-fr-6873957/"
        }
      ]
    }),
    verifie: "décembre 2026",
    marche: {"releve":"décembre 2026","sources":[{"label":"AirDNA : marché de la location courte durée, Saint-Paul-de-Vence (annonces, occupation, prix moyen)","url":"https://www.airdna.co/vacation-rental-data/app/fr/provence-alpes-cote-d-azur"}]},
  },

  chessy: {
    ...ville({
      "ville": "Chessy",
      "usage": "<strong>Tout logement qui n'est pas votre résidence principale : autorisation de changement d'usage.</strong> D'après Val d'Europe Agglomération, elle dure un an, se renouvelle, et se limite à une par demandeur et par commune pour un particulier. Pour une société, une compensation est exigée dans certaines zones. Le numéro d'enregistrement est une démarche séparée, qui ne vaut pas autorisation.",
      "faqPlafond": "À Chessy, une résidence principale louée <strong>moins de 120 jours par an</strong> n'a pas besoin de l'autorisation de changement d'usage, d'après Val d'Europe Agglomération. Au-delà, elle est requise.",
      "pics": [
        "Toute l'année : les deux parcs Disney, avec des pointes aux vacances scolaires",
        "12 avril : les 35 ans de Disneyland Paris en 2027",
        "Octobre et décembre : Halloween et Noël aux parcs",
        "Ponts de mai et week-ends : les familles d'Île-de-France et de Belgique"
      ],
      "menage": [
        "<strong>Arrivées par le TGV :</strong> beaucoup viennent sans voiture, avec des bagages : une arrivée anticipée se vend bien.",
        "<strong>Départs groupés le dimanche :</strong> plusieurs logements le même jour : réservez deux équipes.",
        "<strong>Petits oublis :</strong> doudous et chargeurs : une boîte à objets trouvés évite dix messages."
      ],
      "photo": [
        "<strong>Les minutes à pied :</strong> jusqu'à l'entrée des parcs, vérifiées par vous : c'est votre meilleur argument.",
        "<strong>La cuisine :</strong> les repas au parc coûtent cher. Montrez de quoi préparer un vrai dîner.",
        "<strong>La chambre des enfants :</strong> gaie, mais sans personnage Disney : ils sont protégés."
      ],
      "sources": [
        {
          "label": "Commune de Chessy : les meublés de tourisme",
          "url": "https://www.chessy77.fr/tourisme-et-loisirs/les-meubles-de-tourisme/"
        },
        {
          "label": "Val d'Europe Agglomération : la foire aux questions",
          "url": "https://www.valdeuropeagglo.fr/foire-aux-questions-2/"
        },
        {
          "label": "Val d'Europe Agglomération : la règle pour les sociétés",
          "url": "https://www.valdeuropeagglo.fr/je-suis-une-personne-morale-societes/"
        }
      ],
      "evSources": [
        {
          "label": "Sortir à Paris : Disneyland Paris en 2026, saisons et nouveautés",
          "url": "https://www.sortiraparis.com/arts-culture/balades/articles/218661-covid-disneyland-paris-rouvre-ses-portes-mi-juin"
        }
      ]
    }),
    verifie: "décembre 2026",
    marche: {"releve":"décembre 2026","sources":[{"label":"AirDNA : marché de la location courte durée, Chessy (annonces, occupation, prix moyen)","url":"https://www.airdna.co/vacation-rental-data/app/fr/ile-de-france/chessy/overview"}]},
  },

  grimaud: {
    ...ville({
      "ville": "Grimaud",
      "usage": "<strong>Déclaration et changement d'usage se demandent ensemble</strong>, sur la plateforme Déclaloc de la commune. La mairie délivre un numéro de 13 caractères à afficher sur chaque annonce. Une résidence principale louée pour de courts séjours est dispensée d'autorisation, d'après l'office de tourisme.",
      "pics": [
        "Début mai : l'Euro Festival Harley-Davidson (du 6 au 9 mai en 2027)",
        "15 août : le feu d'artifice de Port Grimaud",
        "Mi-août : la fête du village (du 15 au 17 août en 2026)",
        "De juin à septembre : le golfe de Saint-Tropez"
      ],
      "menage": [
        "<strong>Maisons sur l'eau :</strong> à Port Grimaud, le sel attaque vitres et poignées : rinçage à chaque passage.",
        "<strong>Terrasse et ponton :</strong> comptez-les comme une pièce, ils prennent autant de temps.",
        "<strong>Route du golfe :</strong> en juillet, prévoyez l'équipe à pied d'œuvre avant 9 h."
      ],
      "photo": [
        "<strong>Le canal depuis le séjour :</strong> à Port Grimaud, c'est l'image qui fait réserver.",
        "<strong>Les ruelles fleuries :</strong> au village, une photo de la rue vaut une longue description.",
        "<strong>L'amarrage :</strong> si une place de bateau est comprise, montrez-la et donnez sa taille."
      ],
      "sources": [
        {
          "label": "Office de tourisme de Grimaud : enregistrer son meublé",
          "url": "https://www.grimaud-provence.com/espace-pro/espace-hebergeurs/enregistrer-son-meuble-de-tourisme/"
        }
      ],
      "evSources": [
        {
          "label": "Côte d'Azur France : l'Euro Festival Harley-Davidson",
          "url": "https://cotedazurfrance.fr/offres/euro-festival-harley-davidson-a-grimaud-grimaud-fr-4988255/"
        },
        {
          "label": "Côte d'Azur France : le feu d'artifice du 15 août",
          "url": "https://cotedazurfrance.fr/offres/feu-dartifice-du-15-aout-a-grimaud-grimaud-fr-3286054/"
        },
        {
          "label": "Côte d'Azur France : la fête du village",
          "url": "https://cotedazurfrance.fr/offres/la-fete-du-village-de-grimaud-grimaud-fr-2992732/"
        }
      ]
    }),
    verifie: "décembre 2026",
    marche: {"releve":"décembre 2026","sources":[{"label":"AirDNA : marché de la location courte durée, Grimaud (annonces, occupation, prix moyen)","url":"https://www.airdna.co/vacation-rental-data/app/fr/provence-alpes-cote-d-azur/grimaud/overview"}]},
  },

  'le-grau-du-roi': {
    ...ville({
      "ville": "Le Grau-du-Roi",
      "usage": "<strong>Déclaration à faire en ligne sur declaloc.fr</strong>, d'après la ville, qui attribue alors un numéro au logement. Le portail de la taxe de séjour indique de contacter la mairie pour demander un changement d'usage. Il précisait aussi que le futur numéro national n'était pas encore en service : vérifiez avant de publier.",
      "pics": [
        "Fin mars : les Nautiques de Port-Camargue (du 26 au 29 mars en 2027)",
        "Mi-juin : la fête de la Saint-Pierre et des pêcheurs",
        "Mi-septembre : la fête votive et ses courses camarguaises (du 11 au 20 septembre en 2026)",
        "Juillet et août : la plage de l'Espiguette"
      ],
      "menage": [
        "<strong>Sable fin de l'Espiguette :</strong> aspirez aussi les valises et les placards d'entrée, il est partout.",
        "<strong>Moustiques de Camargue :</strong> vérifiez les moustiquaires à chaque passage : une déchirure, un mauvais avis.",
        "<strong>Marinas à étages :</strong> escaliers étroits : prévoyez du linge en petits sacs."
      ],
      "photo": [
        "<strong>La terrasse sur la marina :</strong> en fin de journée, quand les bateaux rentrent.",
        "<strong>Le port de pêche :</strong> une image du canal et des chalutiers donne le ton.",
        "<strong>Les moustiquaires :</strong> une petite photo : ceux qui connaissent la Camargue comprendront."
      ],
      "sources": [
        {
          "label": "Commune du Grau-du-Roi : déclarer un meublé de tourisme",
          "url": "https://legrauduroi.taxesejour.fr/portail/homepage-declaloc"
        },
        {
          "label": "Ville du Grau-du-Roi : vos démarches",
          "url": "https://ville-legrauduroi.fr/la-mairie/vos-demarches/"
        }
      ],
      "evSources": [
        {
          "label": "JDS : les Nautiques de Port-Camargue 2027",
          "url": "https://www.jds.fr/le-grau-du-roi/foires-et-salons/foires/nautiques-de-port-camargue-2027-1507167_A"
        },
        {
          "label": "Objectif Gard : la Saint-Pierre, une fête de tradition",
          "url": "https://www.objectifgard.com/actualites/grau-du-roi-la-saint-pierre-une-fete-de-tradition-de-mer-et-de-memoire-165498.php"
        },
        {
          "label": "Tourisme Gard : la fête votive",
          "url": "https://www.tourismegard.com/fr/fiche/fete-et-manifestation/fete-votive-du-grau-du-roi-le-grau-du-roi_TFO6774797"
        }
      ]
    }),
    verifie: "décembre 2026",
    marche: {"releve":"décembre 2026","sources":[{"label":"AirDNA : marché de la location courte durée, Le Grau-du-Roi (annonces, occupation, prix moyen)","url":"https://www.airdna.co/vacation-rental-data/app/fr/occitania/le-grau-du-roi/overview"}]},
  },

  'bormes-les-mimosas': {
    ...ville({
      "ville": "Bormes-les-Mimosas",
      "usage": "<strong>Changement d'usage : appelez la mairie avant de louer une résidence secondaire.</strong> Le portail de la commune renvoie vers elle, et cite aussi le téléservice Déclaloc. Le numéro national d'enregistrement n'y est pas encore en service : il est annoncé pour le premier trimestre 2027.",
      "pics": [
        "Fin février : le corso du mimosa (les 20 et 21 février en 2027)",
        "Février et mars : la route du mimosa",
        "De juin à septembre : les plages du cap Bénat et de Cabasson",
        "Automne : les randonneurs et les amateurs de vin"
      ],
      "menage": [
        "<strong>Pollen de mimosa :</strong> en février, il jaunit terrasses et rebords : un coup de jet avant chaque arrivée.",
        "<strong>Village en escaliers :</strong> pas d'accès voiture partout. Montrez à l'équipe où se garer.",
        "<strong>Villas isolées :</strong> une seconde clé chez un voisin évite bien des allers-retours."
      ],
      "photo": [
        "<strong>Le mimosa en fleur :</strong> photographiez-le une fois en février, l'image sert toute l'année.",
        "<strong>Les îles au loin :</strong> par temps clair après le vent, la vue est à son mieux.",
        "<strong>L'accès à pied :</strong> montrez les marches : mieux vaut le dire avant."
      ],
      "sources": [
        {
          "label": "Commune de Bormes-les-Mimosas : déclarer un meublé de tourisme",
          "url": "https://bormeslesmimosas.taxesejour.fr/portail/homepage-declaloc"
        }
      ],
      "evSources": [
        {
          "label": "Côte d'Azur France : le corso fleuri de Bormes-les-Mimosas",
          "url": "https://cotedazurfrance.fr/offres/corso-fleuri-bormes-les-mimosas-fr-4450309/"
        }
      ]
    }),
    verifie: "décembre 2026",
    marche: {"releve":"décembre 2026","sources":[{"label":"AirDNA : marché de la location courte durée, Bormes-les-Mimosas (annonces, occupation, prix moyen)","url":"https://www.airdna.co/vacation-rental-data/app/fr/provence-alpes-cote-d-azur/bormes-les-mimosas/overview"}]},
  },

  'roquebrune-cap-martin': {
    ...ville({
      "ville": "Roquebrune-Cap-Martin",
      "usage": "<strong>Résidence secondaire : demande de changement d'usage à faire à la mairie</strong>, d'après le portail de la commune. Airbnb cite aussi Roquebrune-Cap-Martin parmi les villes où un numéro est exigé avant de publier. Demandez à la mairie les conditions exactes et le diagnostic énergétique à fournir.",
      "pics": [
        "Début avril : le Rolex Monte-Carlo Masters (du 3 au 11 avril en 2027)",
        "Début juin : le Grand Prix de Monaco (du 3 au 6 juin en 2027)",
        "Février et mars : la saison des citrons à Menton",
        "De mai à octobre : la plage et le sentier du littoral"
      ],
      "menage": [
        "<strong>Grand Prix et tennis :</strong> trois nuits minimum, puis tout le monde part le même matin.",
        "<strong>Voyageurs d'affaires :</strong> chemises, fer et cintres : contrôlez-les comme la vaisselle.",
        "<strong>Immeubles avec gardien :</strong> prévenez-le des passages, l'équipe entrera sans attendre."
      ],
      "photo": [
        "<strong>Monaco à combien de minutes :</strong> en train et à pied par le littoral, écrivez les deux.",
        "<strong>Le balcon sur la mer :</strong> le matin, le soleil se lève face à la côte italienne.",
        "<strong>La climatisation et le parking :</strong> deux images simples, deux questions en moins."
      ],
      "sources": [
        {
          "label": "Commune de Roquebrune-Cap-Martin : se déclarer",
          "url": "https://roquebrunecapmartin.taxesejour.fr/se-declarer"
        },
        {
          "label": "Airbnb : l'enregistrement dans 11 villes de la région",
          "url": "https://news.airbnb.com/fr/airbnb-met-en-place-lenregistrement-dans-11-villes-de-la-region-paca/"
        }
      ],
      "evSources": [
        {
          "label": "Côte d'Azur France : le Rolex Monte-Carlo Masters",
          "url": "https://cotedazurfrance.fr/offres/rolex-monte-carlo-masters-monaco-fr-2979081/"
        },
        {
          "label": "Monte-Carlo SBM : le programme du Grand Prix 2027",
          "url": "https://www.montecarlosbm.com/en/editorial/schedule-monaco-grand-prix-2027"
        }
      ]
    }),
    verifie: "décembre 2026",
    marche: {"releve":"décembre 2026","sources":[{"label":"AirDNA : marché de la location courte durée, Roquebrune-Cap-Martin (annonces, occupation, prix moyen)","url":"https://www.airdna.co/vacation-rental-data/app/fr/provence-alpes-cote-d-azur/roquebrune-cap-martin/overview"}]},
  },

  'la-seyne-sur-mer': {
    ...ville({
      "ville": "La Seyne-sur-Mer",
      "usage": "<strong>Déclaration en mairie obligatoire, à refaire à chaque changement.</strong> La ville rappelle que l'oublier expose à des sanctions. Je n'ai pas trouvé de règle locale sur le changement d'usage : posez la question à la mairie avant de louer une résidence secondaire.",
      "pics": [
        "De mi-juillet à fin août : les feux d'artifice du mercredi aux Sablettes (en 2026)",
        "Fin juillet : la Kermesse Festival au parc de la Navale (du 31 juillet au 2 août en 2026)",
        "26 août : la fête de la Libération",
        "Toute l'année : la base navale et les entreprises de la rade"
      ],
      "menage": [
        "<strong>Mercredis d'été :</strong> feu d'artifice le soir, arrivée tardive : laissez un accès autonome bien propre.",
        "<strong>Locations au mois :</strong> pour les salariés de la rade, un passage toutes les deux semaines suffit.",
        "<strong>Embruns aux Sablettes :</strong> les vitres côté mer se refont à chaque départ."
      ],
      "photo": [
        "<strong>La plage et les Deux Frères :</strong> ces deux rochers sont l'image du coin.",
        "<strong>Le bateau pour Toulon :</strong> dites à combien de minutes est l'embarcadère.",
        "<strong>Le bureau et la place de parking :</strong> pour les séjours de travail, ce sont les deux photos utiles."
      ],
      "sources": [
        {
          "label": "Ville de La Seyne-sur-Mer : l'économie touristique",
          "url": "https://www.la-seyne.fr/mairie/economie-emploi/actualite-economique/"
        },
        {
          "label": "Ministère de l'Économie : les meublés de tourisme",
          "url": "https://www.entreprises.gouv.fr/fr/tourisme/conseils-strategie/meubles-de-tourisme"
        }
      ],
      "evSources": [
        {
          "label": "Fréquence Sud : les feux d'artifice des Sablettes",
          "url": "https://www.frequence-sud.fr/art-91613-feux_d_artifice_aux_sablettes_la_seyne-sur-mer"
        },
        {
          "label": "Provence Méditerranée : la Kermesse Festival 2026",
          "url": "https://www.provencemed.com/en/agenda/la-kermesse-festival-2026/"
        }
      ]
    }),
    verifie: "décembre 2026",
    marche: {"releve":"décembre 2026","sources":[{"label":"AirDNA : marché de la location courte durée, La Seyne-sur-Mer (annonces, occupation, prix moyen)","url":"https://www.airdna.co/vacation-rental-data/app/fr/provence-alpes-cote-d-azur/la-seyne-sur-mer/overview"}]},
  },

  'chalon-sur-saone': {
    ...ville({
      "ville": "Chalon-sur-Saône",
      "usage": "<strong>Déclaration en mairie obligatoire, avec le formulaire Cerfa n° 14004.</strong> D'après le guide 2024 de l'office de tourisme, le numéro d'enregistrement n'était pas en place dans le Grand Chalon. Ce guide date : confirmez auprès de la mairie, surtout pour une résidence secondaire.",
      "pics": [
        "Fin juillet : le festival Chalon dans la rue (du 22 au 25 juillet en 2027)",
        "De mai à octobre : la Voie Verte et les caves de la Côte chalonnaise",
        "Été : les étapes d'une nuit sur la route du Sud",
        "En semaine : les industries et les chantiers"
      ],
      "menage": [
        "<strong>Étapes d'une nuit :</strong> visez une remise en état en moins d'une heure, avec un kit de linge prêt.",
        "<strong>Festival de rue :</strong> quatre nuits pleines, des voyageurs qui rentrent tard : prévoyez des doubles de clés.",
        "<strong>Quais de Saône :</strong> après une crue, contrôlez caves et locaux à vélos."
      ],
      "photo": [
        "<strong>Une ville de photographes :</strong> Niépce est né ici. Des images soignées sont la moindre des choses.",
        "<strong>Le stationnement :</strong> pour une étape sur l'autoroute, c'est la première photo utile.",
        "<strong>Le local à vélos :</strong> la Voie Verte part de la région : montrez où les ranger."
      ],
      "sources": [
        {
          "label": "Office de tourisme de Chalon : hébergeurs et réglementation",
          "url": "https://www.achalon.com/homepage-tourisme/espace-professionnel/hebergeurs-et-reglementation/"
        },
        {
          "label": "Office de tourisme de Chalon : le guide pratique 2024",
          "url": "https://www.achalon.com/app/uploads/chalon-sur-saone/2024/05/Plaquettes-Taxe-de-sejour-et-Creation-dhebergements-touristiques-2024.pdf"
        }
      ],
      "evSources": [
        {
          "label": "Artcena : Chalon dans la rue 2027",
          "url": "https://www.artcena.fr/fil-vie-pro/participez-au-off-de-chalon-dans-la-rue-2027"
        }
      ]
    }),
    verifie: "décembre 2026",
    marche: {"releve":"décembre 2026","sources":[{"label":"AirDNA : marché de la location courte durée, Chalon-sur-Saône (annonces, occupation, prix moyen)","url":"https://www.airdna.co/vacation-rental-data/app/fr/burgundy-franche-comta/chalon-sur-saone/overview"}]},
  },

  beauvais: {
    ...ville({
      "ville": "Beauvais",
      "usage": "<strong>Simple déclaration en mairie, avec le formulaire Cerfa n° 14004.</strong> C'est la règle donnée par l'office de tourisme pour l'agglomération du Beauvaisis. Le portail de l'agglomération conseille de contacter la mairie pour le changement d'usage, et indiquait que le numéro d'enregistrement ne s'appliquait pas encore.",
      "pics": [
        "Toute l'année : les vols tôt le matin et tard le soir",
        "Fin juin : les Fêtes Jeanne Hachette (les 27 et 28 juin en 2026)",
        "Décembre : les Féeries de Noël (du 4 décembre 2026 au 3 janvier 2027)",
        "En semaine : les entreprises et les écoles"
      ],
      "menage": [
        "<strong>Départs à 4 h du matin :</strong> l'équipe peut passer dès 8 h : vendez l'arrivée anticipée.",
        "<strong>Nuits uniques :</strong> payez au passage et gardez trois parures par lit.",
        "<strong>Bagages partout :</strong> murs et plinthes s'abîment vite : un feutre de retouche au placard."
      ],
      "photo": [
        "<strong>L'aéroport en minutes :</strong> en voiture et en bus, écrits dès la deuxième photo.",
        "<strong>La boîte à clés :</strong> une image claire, car on arrive souvent de nuit.",
        "<strong>La cathédrale :</strong> une seule photo suffit à donner envie de rester un jour de plus."
      ],
      "sources": [
        {
          "label": "Office de tourisme de Beauvais : classement et déclaration",
          "url": "https://www.visitbeauvais.fr/espace-pro/valoriser-votre-activite/classement-des-hebergements-touristiques/"
        },
        {
          "label": "Agglomération du Beauvaisis : déclarer un meublé de tourisme",
          "url": "https://beauvaisis.taxesejour.fr/portail/homepage-declaloc"
        }
      ],
      "evSources": [
        {
          "label": "Festivals en France : les Fêtes Jeanne Hachette",
          "url": "https://www.festivalenfrance.com/festival/fetes-jeanne-hachette"
        },
        {
          "label": "Festivals en France : les Féeries de Noël de Beauvais",
          "url": "https://www.festivalenfrance.com/festival/les-feeries-de-noel-de-beauvais"
        }
      ]
    }),
    verifie: "décembre 2026",
    marche: {"releve":"décembre 2026","sources":[{"label":"AirDNA : marché de la location courte durée, Beauvais (annonces, occupation, prix moyen)","url":"https://www.airdna.co/vacation-rental-data/app/fr/hauts-de-france/beauvais/overview"}]},
  },

  courbevoie: {
    ...ville({
      "ville": "Courbevoie",
      "usage": "<strong>Résidence secondaire : autorisation de changement d'usage, avec compensation.</strong> Sans compensation, elle n'est pas accordée, d'après la ville : il faut transformer en logement un local équivalent dans la commune. Après la déclaration en ligne, un numéro d'enregistrement arrive par e-mail. Les règles ont été révisées en juin 2026 : lisez la page de la ville avant tout projet.",
      "faqPlafond": "La ville de Courbevoie indiquait une limite de <strong>120 jours par an</strong> pour une résidence principale, sans autorisation de changement d'usage. Cette page date de 2024 et la loi permet désormais de descendre à 90 jours : vérifiez le plafond auprès de la ville.",
      "pics": [
        "De février à décembre : les concerts de l'Arena de La Défense (Céline Dion en mai 2027, Olivia Rodrigo les 23 et 24 avril)",
        "En semaine : les entreprises de La Défense",
        "Printemps et automne : les salons parisiens",
        "Été : les visiteurs de Paris qui cherchent plus calme"
      ],
      "menage": [
        "<strong>Départs du vendredi :</strong> les voyageurs d'affaires libèrent tôt : enchaînez avec le week-end.",
        "<strong>Tours et badges :</strong> ascenseurs, parking, gardien : écrivez la marche à suivre une fois pour toutes.",
        "<strong>Soirs de concert :</strong> retour vers minuit : une arrivée autonome évite d'attendre."
      ],
      "photo": [
        "<strong>Le bureau et l'écran :</strong> première photo utile pour un séjour de travail.",
        "<strong>La vue depuis l'étage :</strong> de nuit, les tours éclairées font la différence.",
        "<strong>Le métro et le tram :</strong> nommez la station et les minutes à pied."
      ],
      "sources": [
        {
          "label": "Ville de Courbevoie : déclarer son meublé de tourisme",
          "url": "https://www.ville-courbevoie.fr/1795/declarer-son-meuble-de-tourisme.htm"
        },
        {
          "label": "Ville de Courbevoie : le changement d'usage",
          "url": "https://www.ville-courbevoie.fr/2470/cadre-de-vie/urbanisme-et-habitat/changement-d-usage.htm"
        }
      ],
      "evSources": [
        {
          "label": "Sortir à Paris : les prochains concerts de l'Arena",
          "url": "https://www.sortiraparis.com/scenes/concert-musique/guides/289864-paris-la-defense-arena-prochains-concerts-a-ne-pas-manquer"
        }
      ]
    }),
    verifie: "décembre 2026",
    marche: {"releve":"décembre 2026","sources":[{"label":"AirDNA : marché de la location courte durée, Courbevoie (annonces, occupation, prix moyen)","url":"https://www.airdna.co/vacation-rental-data/app/fr/ile-de-france/courbevoie/overview"}]},
  },

  saintes: {
    ...ville({
      "ville": "Saintes",
      "usage": "<strong>Changement d'usage d'une résidence secondaire : à demander à la mairie</strong>, d'après le portail de l'agglomération. La déclaration se fait en ligne et le récépissé arrive aussitôt. Le portail annonçait le numéro national d'enregistrement pour la fin de 2026 : vérifiez s'il s'applique avant de publier.",
      "pics": [
        "Mi-juillet : le Festival de Saintes à l'Abbaye aux Dames (du 11 au 18 juillet en 2026)",
        "De mai à septembre : les croisières et le vélo le long de la Charente",
        "Juillet et août : les vacanciers qui rayonnent vers Royan et Cognac",
        "En semaine : l'hôpital et les entreprises"
      ],
      "menage": [
        "<strong>Pierre blanche :</strong> murs et sols tendres : pas de vinaigre ni d'anticalcaire dessus.",
        "<strong>Vélos de la Flow Vélo :</strong> un point d'eau et un chiffon dehors protègent l'entrée.",
        "<strong>Semaine du festival :</strong> musiciens et public restent plusieurs nuits : prévoyez du linge au milieu."
      ],
      "photo": [
        "<strong>La pierre au soleil :</strong> façade ou mur intérieur, elle ressort en fin d'après-midi.",
        "<strong>L'arc de Germanicus à pied :</strong> donnez les minutes, c'est le repère de tous.",
        "<strong>Le garage à vélos :</strong> les cyclistes le cherchent avant la chambre."
      ],
      "sources": [
        {
          "label": "Agglomération de Saintes : déclarer un meublé de tourisme",
          "url": "https://agglosaintes.taxesejour.fr/portail/homepage-declaloc"
        }
      ],
      "evSources": [
        {
          "label": "Festivals en France : le Festival de Saintes",
          "url": "https://www.festivalenfrance.com/festival/festival-de-saintes-abbaye-aux-dames"
        }
      ]
    }),
    verifie: "décembre 2026",
    marche: {"releve":"décembre 2026","sources":[{"label":"AirDNA : marché de la location courte durée, Saintes (annonces, occupation, prix moyen)","url":"https://www.airdna.co/vacation-rental-data/app/fr/new-aquitaine/saintes/overview"}]},
  },

  'saint-gilles-croix-de-vie': {
    ...ville({
      "ville": "Saint-Gilles-Croix-de-Vie",
      "usage": "<strong>Déclaration en mairie pour tout logement qui n'est pas votre résidence principale.</strong> La ville annonçait en avril 2026 un enregistrement en ligne pour tous les loueurs, avec un numéro à afficher. Le calendrier national a été repoussé depuis : vérifiez auprès de la mairie ce qui s'applique. Je n'ai pas trouvé de règle locale sur le changement d'usage.",
      "pics": [
        "Mi-mai : le festival Saint Jazz sur Vie (les 14 et 15 mai annoncés en 2027)",
        "Fin juillet : la Fête de la Sardine (le 26 juillet en 2026)",
        "Juillet et août : la grande plage et le port",
        "D'avril à octobre : les cyclistes de la Vélodyssée"
      ],
      "menage": [
        "<strong>Odeur de sardines grillées :</strong> aérez et lavez la hotte et la plancha à chaque départ.",
        "<strong>Sable de la grande plage :</strong> un tuyau dehors et un tapis épais dedans.",
        "<strong>Maisons de vacances familiales :</strong> huit personnes, huit serviettes : comptez avant de partir."
      ],
      "photo": [
        "<strong>Le port et les bateaux :</strong> le matin, quand la pêche rentre.",
        "<strong>La grande table :</strong> les familles viennent nombreuses, montrez que tout le monde y tient.",
        "<strong>L'abri à vélos :</strong> la Vélodyssée passe ici, c'est un vrai argument."
      ],
      "sources": [
        {
          "label": "Ville de Saint-Gilles-Croix-de-Vie : le magazine d'avril 2026",
          "url": "https://www.saintgillescroixdevie.fr/medias/2026/04/Mag-SGXV_N47_BD.pdf"
        },
        {
          "label": "Ministère de l'Économie : les meublés de tourisme",
          "url": "https://www.entreprises.gouv.fr/fr/tourisme/conseils-strategie/meubles-de-tourisme"
        }
      ],
      "evSources": [
        {
          "label": "En Pays de la Loire : le festival Saint Jazz sur Vie",
          "url": "https://www.enpaysdelaloire.com/fetes-et-manifestations/festival-saint-jazz-sur-vie-conserverie-saint-gilles-croix-de-vie"
        },
        {
          "label": "Festivals en France : la Fête de la Sardine",
          "url": "https://www.festivalenfrance.com/festival/f-ete-de-la-sardine-saint-gilles-croix-de-vie"
        }
      ]
    }),
    verifie: "décembre 2026",
    marche: {"releve":"décembre 2026","sources":[{"label":"AirDNA : marché de la location courte durée, Saint-Gilles-Croix-de-Vie (annonces, occupation, prix moyen)","url":"https://www.airdna.co/vacation-rental-data/app/fr/pays-de-la-loire/saint-gilles-croix-de-vie/overview"}]},
  },

  'roquebrune-sur-argens': {
    ...ville({
      "ville": "Roquebrune-sur-Argens",
      "usage": "<strong>Déclaration sur Déclaloc, avec un numéro de 13 caractères</strong> à afficher sur l'annonce, d'après l'office de tourisme. La demande de changement d'usage se fait au même endroit, mais le portail de la taxe de séjour conseille d'appeler d'abord la mairie. Faites-le avant de publier.",
      "pics": [
        "13 juillet : le feu d'artifice des Issambres (à la plage de San Peire en 2026)",
        "15 août : bal et feu d'artifice",
        "Fin juin : la fête de la Saint-Jean au village",
        "De juin à septembre : les plages des Issambres"
      ],
      "menage": [
        "<strong>Piscine et terrasse :</strong> l'équipe les contrôle à chaque départ, et un pisciniste garde le traitement.",
        "<strong>Terre rouge :</strong> elle tache les joints et les paillassons. Un tapis dehors, un autre dedans.",
        "<strong>Grandes villas :</strong> à quatre chambres, comptez deux personnes et un second jeu de linge."
      ],
      "photo": [
        "<strong>Le rocher en fond :</strong> il rougit en fin de journée : c'est le moment pour la terrasse.",
        "<strong>La distance à la mer :</strong> le village et Les Issambres sont éloignés, écrivez le temps en voiture.",
        "<strong>La piscine :</strong> photographiez-la vide de jouets, avec la clôture ou l'alarme visible."
      ],
      "sources": [
        {
          "label": "Office de tourisme de Roquebrune-sur-Argens : le classement et la déclaration",
          "url": "https://www.roquebrunesurargens-tourisme.fr/classement-de-meubles/"
        },
        {
          "label": "Commune de Roquebrune-sur-Argens : déclarer un meublé de tourisme",
          "url": "https://roquebrunesurargens.taxesejour.fr/portail/homepage-declaloc"
        }
      ],
      "evSources": [
        {
          "label": "Côte d'Azur France : la fête nationale aux Issambres",
          "url": "https://cotedazurfrance.fr/offres/fete-nationale-aux-issambres-les-issambres-roquebrune-sur-argens-fr-3263091/"
        },
        {
          "label": "Côte d'Azur France : les festivités du 15 août",
          "url": "https://cotedazurfrance.fr/offres/festivites-du-15-aout-roquebrune-sur-argens-fr-3633708/"
        },
        {
          "label": "Côte d'Azur France : la fête de la Saint-Jean",
          "url": "https://cotedazurfrance.fr/offres/fete-de-la-saint-jean-roquebrune-sur-argens-fr-3681044/"
        }
      ]
    }),
    verifie: "décembre 2026",
    marche: {"releve":"décembre 2026","sources":[{"label":"AirDNA : marché de la location courte durée, Roquebrune-sur-Argens (annonces, occupation, prix moyen)","url":"https://www.airdna.co/vacation-rental-data/app/fr/provence-alpes-cote-d-azur/roquebrune-sur-argens/overview"}]},
  },

  'six-fours-les-plages': {
    ...ville({
      "ville": "Six-Fours-les-Plages",
      "usage": "<strong>Résidence secondaire ou logement dédié : déclaration préalable en mairie</strong> avant de louer. Le portail de la métropole de Toulon indique qu'un numéro est exigé dans les communes qui l'ont choisi, sans préciser si Six-Fours en fait partie. Je n'ai pas trouvé de règle propre à Six-Fours-les-Plages sur le changement d'usage : demandez à la mairie si une autorisation est exigée, puis gardez sa réponse par écrit.",
      "pics": [
        "Mi-août : la grande sardinade du Brusc (le 11 août en 2026)",
        "15 août : la fête de la mer",
        "Juillet et août : cinéma en plein air et balètis au Brusc",
        "Toute l'année : les sports de vent à Bonnegrâce"
      ],
      "menage": [
        "<strong>Sable et embruns :</strong> par grand vent, le balcon est à refaire même si personne ne l'a utilisé.",
        "<strong>Matériel de plage :</strong> rincez planches et chaises, puis comptez-les : elles partent vite.",
        "<strong>Résidences avec digicode :</strong> testez le code avant l'arrivée, il change parfois sans prévenir."
      ],
      "photo": [
        "<strong>Le port du Brusc :</strong> tôt le matin, avec les barques, avant la foule.",
        "<strong>Le rangement des planches :</strong> un local ou un crochet solide décide un amateur de planche.",
        "<strong>Le mistral :</strong> photographiez un jour de vent : le ciel est net, les îles aussi."
      ],
      "sources": [
        {
          "label": "Métropole Toulon Provence Méditerranée : la taxe de séjour et les meublés",
          "url": "https://tpm.taxesejour.fr/"
        },
        {
          "label": "Ministère de l'Économie : les meublés de tourisme",
          "url": "https://www.entreprises.gouv.fr/fr/tourisme/conseils-strategie/meubles-de-tourisme"
        }
      ],
      "evSources": [
        {
          "label": "Ville de Six-Fours : l'agenda de l'été 2026",
          "url": "https://www.ville-six-fours.fr/wp-content/uploads/2026/07/agenda-de-lete-2026.pdf"
        },
        {
          "label": "Provence-Alpes-Côte d'Azur : la fête de la mer",
          "url": "https://provence-alpes-cotedazur.com/en/things-to-do/events/all-events/fete-de-la-mer-six-fours-les-plages-en-6596582/"
        }
      ]
    }),
    verifie: "décembre 2026",
    marche: {"releve":"décembre 2026","sources":[{"label":"AirDNA : marché de la location courte durée, Six-Fours-les-Plages (annonces, occupation, prix moyen)","url":"https://www.airdna.co/vacation-rental-data/app/fr/provence-alpes-cote-d-azur/six-fours-les-plages/seasonality"}]},
  },

  martigues: {
    ...ville({
      "ville": "Martigues",
      "usage": "<strong>Déclaration en ligne auprès de la ville, qui attribue un numéro</strong> à afficher sur les annonces, selon l'office de tourisme. Pour louer autre chose que votre résidence principale, demandez à la mairie si un changement d'usage est nécessaire : le portail de la commune renvoie vers elle.",
      "pics": [
        "Fin juin : la fête de la mer et de la Saint-Pierre (les 27 et 28 juin en 2026)",
        "Fin juillet : le Summer Festiv'Halle (du 24 au 26 juillet en 2026)",
        "De juin à septembre : les plages de Carro et de La Couronne",
        "Toute l'année : les missions sur les sites industriels"
      ],
      "menage": [
        "<strong>Équipes en mission :</strong> ménage de fin de semaine et linge changé chaque semaine, à prévoir dans le prix.",
        "<strong>Vêtements de travail :</strong> une machine et un séchoir évitent les taches sur les fauteuils.",
        "<strong>Côte et centre :</strong> vingt minutes les séparent : regroupez les passages par secteur."
      ],
      "photo": [
        "<strong>Le Miroir aux oiseaux :</strong> si vous êtes sur L'Île, cette photo dit tout.",
        "<strong>Le parking pour fourgon :</strong> montrez la place et sa longueur, les équipes la cherchent.",
        "<strong>Mer ou étang :</strong> précisez ce que l'on voit de la fenêtre, la confusion est fréquente."
      ],
      "sources": [
        {
          "label": "Office de tourisme de Martigues : se déclarer",
          "url": "https://www.martigues-tourisme.com/se-declarer-classement-meubles.html"
        },
        {
          "label": "Commune de Martigues : se déclarer",
          "url": "https://martigues.taxesejour.fr/se-declarer"
        }
      ],
      "evSources": [
        {
          "label": "Provence-Alpes-Côte d'Azur : la fête de la mer et de la Saint-Pierre",
          "url": "https://provence-alpes-cotedazur.com/en/things-to-do/events/all-events/fete-de-la-mer-et-de-la-saint-pierre-martigues-en-2882203/"
        },
        {
          "label": "Provence-Alpes-Côte d'Azur : le Summer Festiv'Halle",
          "url": "https://provence-alpes-cotedazur.com/en/things-to-do/events/all-events/martigues-summer-festivhalle-martigues-en-2862731/"
        }
      ]
    }),
    verifie: "décembre 2026",
    marche: {"releve":"décembre 2026","sources":[{"label":"AirDNA : marché de la location courte durée, Martigues (annonces, occupation, prix moyen)","url":"https://www.airdna.co/vacation-rental-data/app/fr/provence-alpes-cote-d-azur/martigues/overview"}]},
  },

  nevers: {
    ...ville({
      "ville": "Nevers",
      "usage": "<strong>Changement d'usage : la demande se fait auprès de la mairie</strong>, d'après le portail de Nevers Agglomération. Le futur numéro national n'y était pas encore en service. Une résidence secondaire se déclare de toute façon en mairie avant la première location.",
      "pics": [
        "Début avril : l'Ultimate Cup Moto à Magny-Cours (du 2 au 4 avril en 2027, à confirmer)",
        "Début septembre : le mondial Superbike à Magny-Cours (du 3 au 5 septembre en 2027, calendrier provisoire)",
        "Fin septembre : le championnat de France Superbike (du 30 septembre au 3 octobre en 2027)",
        "Novembre : le D'Jazz Nevers Festival"
      ],
      "menage": [
        "<strong>Week-ends de course :</strong> arrivées tardives le jeudi, départs groupés le dimanche soir.",
        "<strong>Cyclistes de la Loire :</strong> un seau, un chiffon et un coin pour les vélos sauvent vos serviettes.",
        "<strong>Pèlerins :</strong> ils viennent pour sainte Bernadette, souvent en groupe : préparez des lits simples."
      ],
      "photo": [
        "<strong>Le garage :</strong> motards et cyclistes le demandent, photographiez la porte et l'intérieur.",
        "<strong>La Loire et la cathédrale :</strong> depuis le pont, en fin de journée.",
        "<strong>Un détail de faïence :</strong> une assiette de Nevers au mur ancre le logement dans la ville."
      ],
      "sources": [
        {
          "label": "Nevers Agglomération : déclarer un meublé de tourisme",
          "url": "https://neversagglo.taxesejour.fr/portail/homepage-declaloc"
        }
      ],
      "evSources": [
        {
          "label": "RTR Sports : le calendrier Superbike 2027",
          "url": "https://rtrsports.com/fr/blog/calendrier-wsbk-2027/"
        },
        {
          "label": "Le Repaire des Motards : le championnat de France Superbike 2027",
          "url": "https://www.lerepairedesmotards.com/actualites/2026/fsbk-championnat-france-superbike-calendrier-2027.php"
        },
        {
          "label": "Motors Actu : l'Ultimate Cup Moto 2027",
          "url": "https://motorsactu.com/ultimate-cup-moto-calendrier-2027-cinq-manches-navarra-dijon/?amp=1"
        }
      ]
    }),
    verifie: "décembre 2026",
    marche: {"releve":"décembre 2026","sources":[{"label":"AirDNA : marché de la location courte durée, Nevers (annonces, occupation, prix moyen)","url":"https://www.airdna.co/vacation-rental-data/app/fr/burgundy-franche-comta/nevers/overview"}]},
  },

  'levallois-perret': {
    ...ville({
      "ville": "Levallois-Perret",
      "usage": "<strong>Résidence secondaire : autorisation de changement d'usage à obtenir avant de louer</strong>, d'après le règlement publié par la ville, commun à plusieurs villes des Hauts-de-Seine. Demandez au service urbanisme si une compensation est exigée pour votre logement, et lisez le règlement de copropriété.",
      "pics": [
        "De mi-mai à début juin : Roland-Garros (tableau principal du 23 mai au 6 juin en 2027)",
        "Mi-juin : VivaTech, porte de Versailles (du 16 au 19 juin en 2027)",
        "De septembre à juin : les déplacements professionnels",
        "Décembre : les fêtes à Paris"
      ],
      "menage": [
        "<strong>Arrivées après 20 h :</strong> boîte à clés ou serrure à code, testée par l'équipe à chaque passage.",
        "<strong>Studios :</strong> un passage court, mais un contrôle strict : dans 25 m², tout se voit.",
        "<strong>Immeubles calmes :</strong> pas d'aspirateur tôt le matin, les voisins préviennent vite le syndic."
      ],
      "photo": [
        "<strong>Le bureau :</strong> avec une vraie chaise et une prise à côté, c'est la photo du voyageur d'affaires.",
        "<strong>La station de métro :</strong> écrivez son nom et le temps à pied, plutôt que « proche de Paris ».",
        "<strong>Le lit :</strong> photographiez-le de face, lumière du jour, sans grand angle."
      ],
      "sources": [
        {
          "label": "Ville de Levallois : le règlement du changement d'usage",
          "url": "https://www.ville-levallois.fr/wp-content/uploads/2024/04/Reglement_d_usage.pdf"
        },
        {
          "label": "Actu-Juridique : la location saisonnière dans les Hauts-de-Seine",
          "url": "https://www.actu-juridique.fr/administratif/droit-public-economique/la-regulation-de-loffre-de-location-saisonniere-dans-les-hauts-de-seine/"
        }
      ],
      "evSources": [
        {
          "label": "LTA : le calendrier de Roland-Garros 2027",
          "url": "https://www.lta.org.uk/fan-zone/grand-slam/roland-garros/news/2027/what-is-the-schedule/"
        },
        {
          "label": "TPE Actu : les dates de VivaTech 2027",
          "url": "https://tpeactu.fr/2026/11/26/vivatech-2027-dates-programme-inscriptions/"
        }
      ]
    }),
    verifie: "décembre 2026",
    marche: {"releve":"décembre 2026","sources":[{"label":"AirDNA : marché de la location courte durée, Levallois-Perret (annonces, occupation, prix moyen)","url":"https://www.airdna.co/vacation-rental-data/app/fr/ile-de-france/levallois-perret/overview"}]},
  },

  'saint-quentin': {
    ...ville({
      "ville": "Saint-Quentin",
      "usage": "<strong>Résidence secondaire ou logement dédié : déclaration préalable en mairie</strong> avant de louer. Je n'ai pas trouvé de règle propre à Saint-Quentin sur le changement d'usage : demandez à la mairie si une autorisation est exigée, puis gardez sa réponse par écrit.",
      "pics": [
        "Décembre : le village de Noël (du 28 novembre au 27 décembre en 2026)",
        "Début septembre : le festival de la bière (du 4 au 7 septembre en 2026)",
        "Juillet et août : la plage d'Isle",
        "Toute l'année : les missions et les étapes d'autoroute"
      ],
      "menage": [
        "<strong>Petits prix :</strong> une nuit seule ne paie pas le ménage : fixez deux nuits minimum.",
        "<strong>Étapes d'une nuit :</strong> gardez deux jeux de linge prêts, l'enchaînement est rapide.",
        "<strong>Maisons de brique :</strong> aérez les caves et rez-de-chaussée, l'humidité remonte l'hiver."
      ],
      "photo": [
        "<strong>L'Art déco :</strong> un vitrail, une rampe ou une mosaïque : photographiez-les, c'est votre différence.",
        "<strong>Le stationnement :</strong> montrez la rue ou la cour, les voyageurs arrivent en voiture.",
        "<strong>Le coin repas :</strong> dressé simplement, il parle aux équipes qui restent la semaine."
      ],
      "sources": [
        {
          "label": "Communauté d'agglomération du Saint-Quentinois : la taxe de séjour",
          "url": "https://saintquentinois.taxesejour.fr/"
        },
        {
          "label": "Ministère de l'Économie : les meublés de tourisme",
          "url": "https://www.entreprises.gouv.fr/fr/tourisme/conseils-strategie/meubles-de-tourisme"
        }
      ],
      "evSources": [
        {
          "label": "JDS : le village de Noël de Saint-Quentin",
          "url": "https://www.jds.fr/saint-quentin/agenda/5-idees-sympa-pour-ce-week-end-de-noel-a-saint-quentin-du-25-au-27-decembre-2026-1908510_A"
        },
        {
          "label": "France Voyage : le festival de la bière",
          "url": "https://www.france-voyage.com/events/fontaine-les-clercs-commune-5717.htm"
        },
        {
          "label": "France Voyage : la plage d'Isle",
          "url": "https://www.france-voyage.com/events/ly-fontaine-commune-6341.htm"
        }
      ]
    }),
    verifie: "décembre 2026",
    marche: {"releve":"décembre 2026","sources":[{"label":"AirDNA : marché de la location courte durée, Saint-Quentin (annonces, occupation, prix moyen)","url":"https://www.airdna.co/vacation-rental-data/app/fr/hauts-de-france/saint-quentin/overview"}]},
  },

  'saint-cyr-sur-mer': {
    ...ville({
      "ville": "Saint-Cyr-sur-Mer",
      "usage": "<strong>Déclaration en ligne sur le portail de la commune, avec un récépissé immédiat.</strong> Pour un logement qui n'est pas votre résidence principale, le portail demande de voir avec la mairie pour le changement d'usage. Le numéro national y est annoncé pour le premier trimestre 2027.",
      "pics": [
        "15 août : la fête des Lecques, bénédiction de la mer et feu d'artifice",
        "Juillet et août : le marché nocturne des Lecques",
        "Août : les Musicales dans les vignes",
        "Septembre : les vendanges autour de Bandol"
      ],
      "menage": [
        "<strong>Plage de sable :</strong> une douche dehors ou un robinet à l'entrée soulage tout le ménage.",
        "<strong>Familles :</strong> lit bébé et chaise haute se lavent à chaque départ, pas une fois sur deux.",
        "<strong>Samedis d'août :</strong> la route des Lecques sature, faites partir l'équipe tôt."
      ],
      "photo": [
        "<strong>La baie depuis la terrasse :</strong> le matin, l'eau est lisse et la lumière douce.",
        "<strong>Le trajet à pied :</strong> une photo du chemin vers la plage rassure les familles.",
        "<strong>Les vignes :</strong> si vous êtes côté campagne, elles remplacent la mer sans tricher."
      ],
      "sources": [
        {
          "label": "Commune de Saint-Cyr-sur-Mer : se déclarer",
          "url": "https://saintcyrsurmer.taxesejour.fr/se-declarer"
        },
        {
          "label": "Office de tourisme : classer son meublé",
          "url": "https://www.saintcyrsurmer.com/espace-pro/classer-son-meuble-de-tourisme/"
        }
      ],
      "evSources": [
        {
          "label": "Provence-Alpes-Côte d'Azur : la fête des Lecques",
          "url": "https://provence-alpes-cotedazur.com/en/things-to-do/events/all-events/fete-des-lecques-assumption-saint-cyr-sur-mer-en-3232086/"
        },
        {
          "label": "Provence-Alpes-Côte d'Azur : le marché nocturne",
          "url": "https://provence-alpes-cotedazur.com/en/things-to-do/events/all-events/les-lecques-night-market-saint-cyr-sur-mer-en-6398081/"
        }
      ]
    }),
    verifie: "décembre 2026",
    marche: {"releve":"décembre 2026","sources":[{"label":"AirDNA : marché de la location courte durée, Saint-Cyr-sur-Mer (annonces, occupation, prix moyen)","url":"https://www.airdna.co/vacation-rental-data/app/fr/provence-alpes-cote-d-azur/saint-cyr-sur-mer/overview"}]},
  },

  'alpe-d-huez': {
    ...ville({
      "ville": "L'Alpe d'Huez",
      "usage": "<strong>Résidence secondaire ou logement dédié : déclaration préalable en mairie</strong> avant de louer. Je n'ai pas trouvé de règle propre à la commune d'Huez, dont dépend la station, sur le changement d'usage : demandez à la mairie si une autorisation est exigée, puis gardez sa réponse par écrit.",
      "pics": [
        "De décembre à avril : la saison de ski (du 5 décembre 2026 au 25 avril 2027, selon la neige)",
        "Fin mars : Tomorrowland Winter (du 20 au 27 mars en 2027)",
        "Fin juin : la Marmotte (le 27 juin en 2027)",
        "Fin juillet : le triathlon (du 25 au 29 juillet en 2027)"
      ],
      "menage": [
        "<strong>Samedi de rotation :</strong> tout le monde part et arrive ce jour-là. Réservez l'équipe pour la saison entière.",
        "<strong>Casier à skis :</strong> videz-le et séchez-le, il sent vite le renfermé.",
        "<strong>Cyclistes :</strong> l'été, un chiffon et un seau réservés aux vélos protègent vos serviettes."
      ],
      "photo": [
        "<strong>Une série par saison :</strong> changez la première photo en mai et en novembre.",
        "<strong>Skis aux pieds ou pas :</strong> écrivez la distance exacte aux pistes, en mètres.",
        "<strong>Le balcon plein sud :</strong> prenez-le avec le soleil : ici, c'est un vrai argument."
      ],
      "sources": [
        {
          "label": "Ministère de l'Économie : les meublés de tourisme",
          "url": "https://www.entreprises.gouv.fr/fr/tourisme/conseils-strategie/meubles-de-tourisme"
        }
      ],
      "evSources": [
        {
          "label": "Alpe d'Huez : tous les événements",
          "url": "https://www.alpedhuez.com/en/agenda/all-our-events/"
        },
        {
          "label": "Alpe d'Huez : les dates du forfait saison",
          "url": "https://skipass.alpedhuez.com/hiver/en/season-pass/"
        }
      ]
    }),
    verifie: "décembre 2026",
    marche: {"releve":"décembre 2026","sources":[{"label":"AirDNA : marché de la location courte durée, L'Alpe d'Huez (annonces, occupation, prix moyen)","url":"https://www.airdna.co/vacation-rental-data/app/fr/auvergne-rhone-alpes/huez/overview"}]},
  },

  dole: {
    ...ville({
      "ville": "Dole",
      "usage": "<strong>Résidence secondaire ou logement dédié : déclaration préalable en mairie</strong> avant de louer. Je n'ai pas trouvé de règle propre à Dole sur le changement d'usage : demandez à la mairie si une autorisation est exigée, puis gardez sa réponse par écrit.",
      "pics": [
        "Mi-mai : Cirque et Fanfares, à la Pentecôte (les 15 et 16 mai en 2027)",
        "Juillet : la fête de l'eau au port",
        "Fin septembre : le week-end gourmand du Chat perché (du 25 au 27 septembre en 2026)",
        "De mai à septembre : les cyclistes le long du Doubs"
      ],
      "menage": [
        "<strong>Maisons du canal :</strong> murs épais et humides : aérez et laissez un déshumidificateur l'hiver.",
        "<strong>Week-end gourmand :</strong> trois jours pleins, prévoyez le ménage le lundi matin.",
        "<strong>Escaliers en pierre :</strong> glissants une fois lavés : essuyez-les avant l'arrivée."
      ],
      "photo": [
        "<strong>Le canal des Tanneurs :</strong> si vous êtes à côté, faites-en la deuxième image.",
        "<strong>La collégiale :</strong> depuis une fenêtre ou un toit, elle signe la ville.",
        "<strong>Le local à vélos :</strong> une photo suffit à convaincre un cycliste."
      ],
      "sources": [
        {
          "label": "Ministère de l'Économie : les meublés de tourisme",
          "url": "https://www.entreprises.gouv.fr/fr/tourisme/conseils-strategie/meubles-de-tourisme"
        }
      ],
      "evSources": [
        {
          "label": "JDS : Cirque et Fanfares à Dole",
          "url": "https://www.jds.fr/dole/agenda/manifestations-fetes-festivals-137_B"
        },
        {
          "label": "Jura Tourisme : le week-end gourmand du Chat perché",
          "url": "https://www.jura-tourism.com/agenda/week-end-gourmand-du-chat-perche/"
        }
      ]
    }),
    verifie: "décembre 2026",
    marche: {"releve":"décembre 2026","sources":[{"label":"AirDNA : marché de la location courte durée, Dole (annonces, occupation, prix moyen)","url":"https://www.airdna.co/vacation-rental-data/app/fr/burgundy-franche-comta"}]},
  },

  laruns: {
    ...ville({
      "ville": "Laruns",
      "usage": "<strong>Changement d'usage : la commune demande de se renseigner auprès de la mairie</strong> pour un logement qui n'est pas votre résidence principale. Son portail précisait que le futur numéro national n'était pas encore en service. La déclaration en mairie reste à faire avant de louer.",
      "pics": [
        "Début octobre : la foire au fromage (les 3 et 4 octobre en 2026)",
        "De décembre à mars : le ski à Artouste (à partir du 19 décembre en 2026, selon la neige)",
        "De mai à septembre : la randonnée et les cols à vélo",
        "Été : le petit train d'Artouste"
      ],
      "menage": [
        "<strong>Chaussures de marche :</strong> un banc, un bac et un tapis à l'entrée : le reste du logement reste propre.",
        "<strong>Poêle à bois :</strong> videz les cendres à chaque départ et laissez de quoi allumer un feu.",
        "<strong>Vallée étroite :</strong> par temps de neige, prévoyez une équipe qui habite sur place."
      ],
      "photo": [
        "<strong>Les montagnes à la fenêtre :</strong> le matin, avant que les nuages ne montent.",
        "<strong>Le séchoir à chaussures :</strong> un détail, mais un randonneur le remarque.",
        "<strong>Les temps de route :</strong> Artouste, le Pourtalet, l'Aubisque : trois durées exactes suffisent."
      ],
      "sources": [
        {
          "label": "Commune de Laruns : déclarer un meublé de tourisme",
          "url": "https://laruns.taxesejour.fr/portail/homepage-declaloc"
        }
      ],
      "evSources": [
        {
          "label": "Béarn Pyrénées Tourisme : la foire au fromage",
          "url": "https://www.tourisme64.com/sur-place/agenda/laruns/FMAAQU064FS00OSD-foire-au-fromage/"
        },
        {
          "label": "Skiinfo : les dates d'ouverture dans les Pyrénées-Atlantiques",
          "url": "https://www.skiinfo.fr/pyrenees-atlantique/dates-ouverture-stations"
        }
      ]
    }),
    verifie: "décembre 2026",
    marche: {"releve":"décembre 2026","sources":[{"label":"AirDNA : marché de la location courte durée, Laruns (annonces, occupation, prix moyen)","url":"https://www.airdna.co/vacation-rental-data/app/fr/new-aquitaine/laruns/overview"}]},
  },

  orleans: {
    ...ville({
      "ville": "Orléans",
      "usage": "<strong>Déclaration en ligne auprès de la mairie, avec une pièce d'identité</strong>, pour un logement situé à Orléans. La métropole la demande pour une résidence secondaire ou un logement loué plus de 120 jours. Je n'ai pas trouvé de règlement local sur le changement d'usage : posez la question à la mairie avant de louer.",
      "pics": [
        "De fin avril à début mai : les Fêtes de Jeanne d'Arc (du 29 avril au 10 mai en 2026)",
        "Septembre : le Festival de Loire, une année sur deux (13e édition en 2027, dates à venir)",
        "Toute l'année : les missions et formations",
        "Printemps et été : la Loire à vélo"
      ],
      "menage": [
        "<strong>Enchaînements serrés :</strong> beaucoup de séjours d'une nuit : gardez deux jeux de linge par lit.",
        "<strong>Immeubles anciens :</strong> escaliers étroits près de la rue de Bourgogne, stockez le linge sur place.",
        "<strong>Fêtes de Jeanne d'Arc :</strong> réservez l'équipe avant avril et vérifiez les rues fermées."
      ],
      "photo": [
        "<strong>Les poutres et la pierre :</strong> dans le centre ancien, une photo de détail fait la différence.",
        "<strong>Le temps jusqu'à la gare :</strong> précisez Orléans-Centre ou Les Aubrais, les deux existent.",
        "<strong>Le coin bureau :</strong> une table dégagée et une bonne lampe, pour les séjours de semaine."
      ],
      "sources": [
        {
          "label": "Orléans Métropole : la taxe de séjour et la déclaration",
          "url": "https://www.orleans-metropole.fr/tourisme/taxe-de-sejour"
        },
        {
          "label": "Mairie d'Orléans : déclarer un meublé de tourisme en ligne",
          "url": "https://teleservices.moncompte.orleans-metropole.fr/affaires-generales/meuble-de-tourisme/"
        }
      ],
      "evSources": [
        {
          "label": "Festivals en France : les Fêtes de Jeanne d'Arc",
          "url": "https://www.festivalenfrance.com/festival/fetes-johanniques-fetes-de-jeanne-darc-dorleans"
        },
        {
          "label": "Ville d'Orléans : l'appel à projets du Festival de Loire 2027",
          "url": "https://www.orleans.fr/fileadmin/orleans/MEDIA/presse/CP_-_FDL_2027_-_appel_a_projet-2.pdf"
        }
      ]
    }),
    verifie: "décembre 2026",
    marche: {"releve":"décembre 2026","sources":[{"label":"AirDNA : marché de la location courte durée, Orléans (annonces, occupation, prix moyen)","url":"https://www.airdna.co/vacation-rental-data/app/fr/centre-val-de-loire/orleans/overview"}]},
  },

  'cavalaire-sur-mer': {
    ...ville({
      "ville": "Cavalaire-sur-Mer",
      "usage": "<strong>Déclaration sur Déclaloc, première étape selon la commune</strong>, avant toute location. Pour un logement qui n'est pas votre résidence principale, le portail de la taxe de séjour renvoie vers la mairie au sujet du changement d'usage : appelez-la avant de publier l'annonce.",
      "pics": [
        "Mi-février : le corso du Mimosa (les 13 et 14 février en 2027)",
        "14 juillet : le feu d'artifice",
        "De fin juillet à fin août : le festival des Tragos, en plein air (du 27 juillet au 30 août en 2026)",
        "15 août : concert et feu d'artifice sur la baie"
      ],
      "menage": [
        "<strong>Sable :</strong> un pied de douche dehors et un aspirateur puissant, sinon les siphons se bouchent.",
        "<strong>Samedis d'été :</strong> la route du littoral sature : l'équipe doit habiter Cavalaire ou La Croix-Valmer.",
        "<strong>Réouverture de février :</strong> passez une semaine avant le corso pour aérer et relancer le chauffage."
      ],
      "photo": [
        "<strong>La baie depuis le balcon :</strong> le matin, avant la brume de chaleur.",
        "<strong>La marche jusqu'à la plage :</strong> donnez les minutes avec une poussette, pas à vol d'oiseau.",
        "<strong>Le parking :</strong> une place privée se photographie, elle vaut cher en août."
      ],
      "sources": [
        {
          "label": "Ville de Cavalaire : la taxe de séjour et la déclaration",
          "url": "https://www.cavalaire.fr/taxe-de-sejour"
        },
        {
          "label": "Commune de Cavalaire-sur-Mer : Déclaloc",
          "url": "https://cavalaire.taxesejour.fr/portail/homepage-declaloc"
        }
      ],
      "evSources": [
        {
          "label": "Côte d'Azur France : le corso du Mimosa",
          "url": "https://cotedazurfrance.fr/offres/corso-du-mimosa-cavalaire-sur-mer-fr-2905179/"
        },
        {
          "label": "Côte d'Azur France : le festival des Tragos",
          "url": "https://cotedazurfrance.fr/offres/festival-des-tragos-cavalaire-sur-mer-fr-2996760"
        },
        {
          "label": "Côte d'Azur France : la soirée du 15 août",
          "url": "https://cotedazurfrance.fr/offres/15-aout-soiree-dj-la-fievre-des-annees-80-90-et-2000-et-feu-dartifice-cavalaire-sur-mer-fr-5563002/"
        }
      ]
    }),
    verifie: "décembre 2026",
    marche: {"releve":"décembre 2026","sources":[{"label":"AirDNA : marché de la location courte durée, Cavalaire-sur-Mer (annonces, occupation, prix moyen)","url":"https://www.airdna.co/vacation-rental-data/app/fr/provence-alpes-cote-d-azur/cavalaire-sur-mer/overview"}]},
  },

  'villefranche-sur-mer': {
    ...ville({
      "ville": "Villefranche-sur-Mer",
      "usage": "<strong>Résidence secondaire : autorisation de changement d'usage à obtenir avant de louer</strong>, d'après le règlement propre à la commune, en vigueur depuis le 1er juillet 2024. Toutes les locations touristiques, résidence principale comprise, se déclarent en mairie et portent un numéro d'enregistrement. Le guide de la ville détaille les démarches.",
      "pics": [
        "Mi-février : le combat naval fleuri (le 15 février en 2027, selon la météo)",
        "Février : le carnaval de Nice, à quelques minutes en train",
        "D'avril à octobre : la plage des Marinières",
        "Mai : le festival de Cannes et le Grand Prix de Monaco"
      ],
      "menage": [
        "<strong>Escaliers de la vieille ville :</strong> pas de voiture devant la porte : prévoyez du linge léger et du temps de portage.",
        "<strong>Voyageurs étrangers :</strong> un guide en anglais près de la machine évite les appels le soir.",
        "<strong>Air marin :</strong> essuyez robinets et garde-corps à chaque passage, le sel les attaque."
      ],
      "photo": [
        "<strong>La rade :</strong> le matin, quand le soleil éclaire les façades et le cap Ferrat.",
        "<strong>Le nombre de marches :</strong> écrivez-le : une valise de vingt kilos change tout.",
        "<strong>La gare :</strong> Nice et Monaco sans voiture, dites-le dès les premières lignes."
      ],
      "sources": [
        {
          "label": "Ville de Villefranche-sur-Mer : le guide du propriétaire de meublé 2026",
          "url": "https://villefranche-sur-mer.fr/wp-content/uploads/2026/02/2026-compressed-Guide-du-Proprietaire-de-Meubles-de-Tourisme-Commune-de-VSM.pdf"
        },
        {
          "label": "Ville de Villefranche-sur-Mer : le règlement du changement d'usage",
          "url": "https://www.villefranche-sur-mer.fr/wp-content/uploads/2025/06/Reglement-des-changements-dusage-Villefranche-sur-mer.pdf"
        }
      ],
      "evSources": [
        {
          "label": "Côte d'Azur France : le combat naval fleuri",
          "url": "https://cotedazurfrance.fr/offres/combat-naval-fleuri-villefranche-sur-mer-fr-3840892/"
        }
      ]
    }),
    verifie: "décembre 2026",
    marche: {"releve":"décembre 2026","sources":[{"label":"AirDNA : marché de la location courte durée, Villefranche-sur-Mer (annonces, occupation, prix moyen)","url":"https://www.airdna.co/vacation-rental-data/app/fr/provence-alpes-cote-d-azur/villefranche-sur-mer/overview"}]},
  },

  arras: {
    ...ville({
      "ville": "Arras",
      "usage": "<strong>Déclaration préalable en mairie avant de louer</strong>, rappelée par la communauté urbaine d'Arras sur son portail de taxe de séjour. Le futur numéro national y est annoncé pour début 2027. Je n'ai pas trouvé de règle locale sur le changement d'usage : demandez à la mairie et gardez sa réponse par écrit.",
      "pics": [
        "De fin novembre à fin décembre : la Ville de Noël (à partir du 27 novembre en 2026)",
        "Début juillet : le Main Square Festival (du 2 au 4 juillet en 2027)",
        "Avril et novembre : les visites de mémoire, Vimy et la carrière Wellington",
        "Toute l'année : les marchés sur les places"
      ],
      "menage": [
        "<strong>Marché de Noël :</strong> cinq semaines pleines : fixez l'équipe et le linge dès octobre.",
        "<strong>Festival à la Citadelle :</strong> boue et arrivées en pleine nuit, prévoyez une heure de ménage en plus.",
        "<strong>Maisons à étages :</strong> hautes et étroites, un aspirateur par niveau fait gagner du temps."
      ],
      "photo": [
        "<strong>Le beffroi ou les places :</strong> si une fenêtre les montre, ouvrez l'annonce avec elle.",
        "<strong>Décembre :</strong> une photo prise pendant les illuminations sert chaque hiver.",
        "<strong>La gare à pied :</strong> comptez les minutes : beaucoup viennent en train."
      ],
      "sources": [
        {
          "label": "Communauté urbaine d'Arras : déclarer un meublé de tourisme",
          "url": "https://cuarras.taxesejour.fr/portail/homepage-declaloc"
        }
      ],
      "evSources": [
        {
          "label": "Sortir à Paris : le Main Square Festival 2027",
          "url": "https://www.sortiraparis.com/en/getaways-from-paris/northeast/articles/50212-main-square-festival-muse-to-headline-the-2027-edition"
        },
        {
          "label": "Oniva : la Ville de Noël d'Arras 2026",
          "url": "https://onivapp.com/blog/marche-de-noel-arras-2026"
        }
      ]
    }),
    verifie: "décembre 2026",
    marche: {"releve":"décembre 2026","sources":[{"label":"AirDNA : marché de la location courte durée, Arras (annonces, occupation, prix moyen)","url":"https://www.airdna.co/vacation-rental-data/app/fr/hauts-de-france"}]},
  },

  'la-tranche-sur-mer': {
    ...ville({
      "ville": "La Tranche-sur-Mer",
      "usage": "<strong>Déclaration obligatoire avant de louer, en ligne sur le portail de la commune</strong> : la mairie donne les identifiants et vous remet un récépissé. À partir du 1er janvier 2027, elle collecte la taxe de séjour toute l'année et plus seulement en saison. Demandez-lui aussi si un changement d'usage est nécessaire.",
      "pics": [
        "14 juillet et début août : les grands vide-greniers (les 14 juillet et 1er août en 2027)",
        "De juin à septembre : la plage et les familles",
        "Printemps et automne : le vent, pour la planche et le kite",
        "Avril : les vacances de printemps"
      ],
      "menage": [
        "<strong>Sable partout :</strong> douche extérieure, tapis épais et housses lavables sur les canapés.",
        "<strong>Départs du samedi :</strong> presque tout le monde part le même jour : proposez aussi le dimanche.",
        "<strong>Maisons fermées l'hiver :</strong> aérez, contrôlez l'eau chaude et les joints avant avril."
      ],
      "photo": [
        "<strong>La terrasse dressée :</strong> table, parasol et barbecue : c'est là que vivent les familles.",
        "<strong>Le garage à planches :</strong> montrez la place pour les voiles et les vélos.",
        "<strong>Les couchages enfants :</strong> photographiez les lits superposés et leur barrière."
      ],
      "sources": [
        {
          "label": "Ville de La Tranche-sur-Mer : la taxe de séjour et la déclaration",
          "url": "https://www.latranchesurmer.fr/taxe-de-sejour/"
        }
      ],
      "evSources": [
        {
          "label": "Vide-greniers.org : le vide-greniers du 14 juillet 2027",
          "url": "https://vide-greniers.org/evenement/834937"
        },
        {
          "label": "Office de tourisme de La Tranche-sur-Mer : l'agenda",
          "url": "https://www.latranchesurmer-tourisme.fr/que-faire/agenda"
        }
      ]
    }),
    verifie: "décembre 2026",
    marche: {"releve":"décembre 2026","sources":[{"label":"AirDNA : marché de la location courte durée, La Tranche-sur-Mer (annonces, occupation, prix moyen)","url":"https://www.airdna.co/vacation-rental-data/app/fr/pays-de-la-loire/la-tranche-sur-mer/overview"}]},
  },

  vars: {
    ...ville({
      "ville": "Vars",
      "usage": "<strong>Résidence secondaire ou logement dédié : déclaration préalable en mairie</strong> avant de louer. La mairie de Vars tient aussi son propre portail pour la taxe de séjour. Je n'ai pas trouvé de règle propre à Vars sur le changement d'usage : demandez à la mairie si une autorisation est exigée, puis gardez sa réponse par écrit.",
      "pics": [
        "De début décembre à mi-avril : le ski (du 5 décembre 2026 au 11 avril 2027, selon la neige)",
        "Février : les vacances scolaires",
        "Mars : les Speed Masters, le ski le plus rapide du monde",
        "Avril : le Vars Spring Festival"
      ],
      "menage": [
        "<strong>Samedi de rotation :</strong> tout change le même jour : réservez l'équipe avant l'ouverture de la station.",
        "<strong>Kitchenettes :</strong> fondue et raclette laissent des traces, vérifiez l'appareil et la hotte.",
        "<strong>Petites surfaces :</strong> six couchages dans 30 m² : comptez couettes et oreillers à chaque départ."
      ],
      "photo": [
        "<strong>Le casier à skis :</strong> une photo, avec son numéro et sa clé.",
        "<strong>Les pistes vues du balcon :</strong> par ciel bleu, après une chute de neige.",
        "<strong>La distance aux remontées :</strong> en minutes, chaussures aux pieds."
      ],
      "sources": [
        {
          "label": "Mairie de Vars : le portail de la taxe de séjour",
          "url": "https://vars.taxesejour.fr/"
        },
        {
          "label": "Ministère de l'Économie : les meublés de tourisme",
          "url": "https://www.entreprises.gouv.fr/fr/tourisme/conseils-strategie/meubles-de-tourisme"
        }
      ],
      "evSources": [
        {
          "label": "Envie de Queyras : la saison 2026-2027 à Vars",
          "url": "https://www.envie-de-queyras.com/agenda/ouverture-station-vars-hiver-2026-2027/"
        }
      ]
    }),
    verifie: "décembre 2026",
    marche: {"releve":"décembre 2026","sources":[{"label":"AirDNA : marché de la location courte durée, Vars (annonces, occupation, prix moyen)","url":"https://www.airdna.co/vacation-rental-data/app/fr/provence-alpes-cote-d-azur/vars/overview"}]},
  },

  'la-croix-valmer': {
    ...ville({
      "ville": "La Croix-Valmer",
      "usage": "<strong>Déclaration sur Déclaloc ou par formulaire en mairie</strong>, avant de louer. Le portail de la commune demande de passer par la mairie pour le changement d'usage. Il indique que le numéro national n'est pas encore appliqué, mais Airbnb a déjà cité la commune parmi celles qui en exigent un : faites-vous confirmer la règle.",
      "pics": [
        "Fin juin : le festival des Anches d'Azur (du 26 au 28 juin en 2026)",
        "Juillet et août : les soirées dans les domaines viticoles",
        "De mai à octobre : le sentier du cap Lardier",
        "Septembre : les vendanges et une mer encore chaude"
      ],
      "menage": [
        "<strong>Villas à piscine :</strong> équipe, pisciniste et jardinier : un planning commun évite qu'ils se gênent.",
        "<strong>Attentes élevées :</strong> à ce prix, lits repassés, savon neuf et contrôle photo à chaque arrivée.",
        "<strong>Pins et poussière :</strong> terrasses à souffler le matin même, pas la veille."
      ],
      "photo": [
        "<strong>La piscine au lever du jour :</strong> sans ombre dure, avec les collines derrière.",
        "<strong>Une série par saison :</strong> les vignes de septembre font vendre l'arrière-saison.",
        "<strong>Le plan des chambres :</strong> dites qui dort où, les groupes le demandent toujours."
      ],
      "sources": [
        {
          "label": "Commune de La Croix-Valmer : Déclaloc",
          "url": "https://lacroixvalmer.taxesejour.fr/portail/homepage-declaloc"
        },
        {
          "label": "Airbnb : l'enregistrement dans cinq villes de la région",
          "url": "https://news.airbnb.com/fr/airbnb-lance-lenregistrement-dans-5-nouvelles-villes-de-la-region-paca"
        }
      ],
      "evSources": [
        {
          "label": "Golfe de Saint-Tropez : le festival des Anches d'Azur",
          "url": "https://www.golfe-saint-tropez-information.com/fr/animation/distractions-et-loisirs/la-croix-valmer/29eme-festival-des-anches-d-azur-6827312"
        },
        {
          "label": "Provence-Alpes-Côte d'Azur : les Estivales du Domaine de la Croix",
          "url": "https://provence-alpes-cotedazur.com/en/things-to-do/events/all-events/les-estivales-at-domaine-de-la-croix-la-croix-valmer-en-5050044/"
        }
      ]
    }),
    verifie: "décembre 2026",
    marche: {"releve":"décembre 2026","sources":[{"label":"AirDNA : marché de la location courte durée, La Croix-Valmer (annonces, occupation, prix moyen)","url":"https://www.airdna.co/vacation-rental-data/app/fr/provence-alpes-cote-d-azur/la-croix-valmer/overview"}]},
  },

  apt: {
    ...ville({
      "ville": "Apt",
      "usage": "<strong>Déclaration en mairie obligatoire</strong>, rappelée par la communauté de communes du Pays d'Apt Luberon, à refaire si les informations changent. Une résidence principale se loue 120 jours par an au plus. Pour une résidence secondaire, demandez à la mairie si un changement d'usage est exigé : je n'ai pas trouvé de règle propre à Apt.",
      "pics": [
        "Chaque samedi matin : le grand marché",
        "Août : le festival de quatuors du Luberon",
        "De mai à septembre : les ocres de Rustrel et de Roussillon",
        "Décembre : les marchés de Noël"
      ],
      "menage": [
        "<strong>Poussière d'ocre :</strong> elle tache serviettes et draps clairs : un tapis dehors et du linge foncé pour les chaussures.",
        "<strong>Arrivées du samedi :</strong> le marché bloque le centre le matin, fixez l'arrivée à partir de 16 h.",
        "<strong>Mas isolés :</strong> regroupez piscine, jardin et ménage, chaque trajet compte."
      ],
      "photo": [
        "<strong>La lumière du soir :</strong> la pierre et les volets prennent leur vraie couleur.",
        "<strong>La table sous l'arbre :</strong> dressée simplement, elle raconte le séjour.",
        "<strong>Les villages autour :</strong> donnez trois temps de route : Roussillon, Bonnieux, Gordes."
      ],
      "sources": [
        {
          "label": "Pays d'Apt Luberon : les questions sur la taxe de séjour et la déclaration",
          "url": "https://taxedesejour.paysapt-luberon.fr/foire-aux-questions"
        }
      ],
      "evSources": [
        {
          "label": "Provence Guide : le marché d'Apt",
          "url": "https://www.provenceguide.com/fetes-et-manifestations/luberon/marche-dapt/provence-781517-1.html"
        },
        {
          "label": "Ville d'Apt : l'agenda de l'été 2026",
          "url": "https://www.apt.fr/wp-content/uploads/2026/07/Agenda-ete-Calameo-site-ville.pdf"
        }
      ]
    }),
    verifie: "décembre 2026",
    marche: {"releve":"décembre 2026","sources":[{"label":"AirDNA : marché de la location courte durée, Apt (annonces, occupation, prix moyen)","url":"https://www.airdna.co/vacation-rental-data/app/fr/provence-alpes-cote-d-azur/apt/overview"}]},
  },

  colomiers: {
    ...ville({
      "ville": "Colomiers",
      "usage": "<strong>Résidence secondaire ou logement dédié : déclaration préalable en mairie</strong> avant de louer. Le règlement trouvé sur le site de Toulouse Métropole parle de la ville de Toulouse. Je n'ai pas trouvé de règle propre à Colomiers sur le changement d'usage : demandez à la mairie si une autorisation est exigée, puis gardez sa réponse par écrit.",
      "pics": [
        "Du lundi au vendredi : les missions dans l'aéronautique",
        "Novembre : le Festival BD (du 20 au 22 novembre en 2026)",
        "De septembre à juin : stages et formations",
        "Saison de rugby : les matchs de l'US Colomiers"
      ],
      "menage": [
        "<strong>Longs séjours :</strong> proposez un passage par semaine avec linge propre, c'est un vrai plus.",
        "<strong>Appartements récents :</strong> rapides à faire, mais contrôlez la clim et ses filtres.",
        "<strong>Départs du vendredi :</strong> l'équipe passe le week-end, le logement est prêt le lundi."
      ],
      "photo": [
        "<strong>Le bureau et le wifi :</strong> montrez la table et écrivez le débit mesuré.",
        "<strong>La cuisine équipée :</strong> four, lave-linge et rangements : on y vit plusieurs semaines.",
        "<strong>La place de parking :</strong> photographiée, avec la hauteur si elle est en sous-sol."
      ],
      "sources": [
        {
          "label": "Ministère de l'Économie : les meublés de tourisme",
          "url": "https://www.entreprises.gouv.fr/fr/tourisme/conseils-strategie/meubles-de-tourisme"
        },
        {
          "label": "Toulouse Métropole : louer un meublé pour de courtes durées",
          "url": "https://metropole.toulouse.fr/demarches/louer-un-local-meuble-pour-du-tourisme-ou-de-courtes-durees"
        }
      ],
      "evSources": [
        {
          "label": "Toulouse Métropole : le Festival BD de Colomiers",
          "url": "https://metropole.toulouse.fr/agenda/festival-bd-colomiers"
        }
      ]
    }),
    verifie: "décembre 2026",
    marche: {"releve":"décembre 2026","sources":[{"label":"AirDNA : marché de la location courte durée, Colomiers (annonces, occupation, prix moyen)","url":"https://www.airdna.co/vacation-rental-data/app/fr/occitania/colomiers/overview"}]},
  },

  'saint-laurent-du-var': {
    ...ville({
      "ville": "Saint-Laurent-du-Var",
      "usage": "<strong>Résidence secondaire ou logement dédié : déclaration préalable en mairie</strong> avant de louer. Les règles de Nice, sa voisine, ne valent pas automatiquement ici. Je n'ai pas trouvé de règle propre à Saint-Laurent-du-Var sur le changement d'usage : demandez à la mairie si une autorisation est exigée, puis gardez sa réponse par écrit.",
      "pics": [
        "10 août : la fête de la Saint-Laurent",
        "Veille du 14 juillet : le feu d'artifice (le 13 juillet en 2026)",
        "Février : le carnaval de Nice",
        "Décembre : les fêtes de Noël et leur feu d'artifice (le 19 décembre en 2026)"
      ],
      "menage": [
        "<strong>Vols tôt et tard :</strong> l'aéroport est à côté : serrure à code et ménage calé sur les horaires.",
        "<strong>Résidences du port :</strong> badges et codes à compter à chaque départ, un badge perdu se paie.",
        "<strong>Longue saison :</strong> peu de creux dans l'année, prévoyez un remplaçant pour les congés de l'équipe."
      ],
      "photo": [
        "<strong>Le trajet jusqu'à l'aéroport :</strong> en minutes et en moyen de transport, c'est votre meilleur argument.",
        "<strong>Le double vitrage :</strong> avions et route : montrez les fenêtres et parlez du bruit franchement.",
        "<strong>La promenade du bord de mer :</strong> en fin de journée, avec le port."
      ],
      "sources": [
        {
          "label": "Ministère de l'Économie : les meublés de tourisme",
          "url": "https://www.entreprises.gouv.fr/fr/tourisme/conseils-strategie/meubles-de-tourisme"
        },
        {
          "label": "Métropole Nice Côte d'Azur : louer un meublé touristique à Nice",
          "url": "https://www.nicecotedazur.org/services/logement/autorisations-de-changements-dusage/logements-en-meubles-touristiques/particuliers/"
        }
      ],
      "evSources": [
        {
          "label": "Côte d'Azur France : la fête de la Saint-Laurent",
          "url": "https://cotedazurfrance.fr/offres/fete-de-la-saint-laurent-2026-saint-laurent-du-var-fr-6407045/"
        },
        {
          "label": "Côte d'Azur France : le prélude à la fête nationale",
          "url": "https://cotedazurfrance.fr/offres/prelude-a-la-fete-nationale-2026-saint-laurent-du-var-fr-6407095/"
        }
      ]
    }),
    verifie: "décembre 2026",
    marche: {"releve":"décembre 2026","sources":[{"label":"AirDNA : marché de la location courte durée, Saint-Laurent-du-Var (annonces, occupation, prix moyen)","url":"https://www.airdna.co/vacation-rental-data/app/fr/provence-alpes-cote-d-azur/saint-laurent-du-var/overview"}]},
  },

  bonifacio: {
    ...ville({
      "ville": "Bonifacio",
      "usage": "<strong>Résidence secondaire : autorisation de changement d'usage à obtenir avant de louer</strong>, depuis le 31 mars 2025. Elle est nominative et valable deux ans, puis se redemande. La commune annonce deux mois d'instruction à partir du dossier complet. Tous les meublés, résidence principale comprise, demandent aussi un numéro d'enregistrement.",
      "pics": [
        "Jeudi et Vendredi saints : les processions des confréries (les 2 et 3 avril en 2026)",
        "Début juillet : Festi Lumi, le festival des lumières (du 2 au 4 juillet en 2026)",
        "Juillet et août : les plages et les sorties aux îles Lavezzi",
        "Mai, juin et septembre : la clientèle étrangère et les randonneurs"
      ],
      "menage": [
        "<strong>Ville haute :</strong> rues étroites et escaliers raides : prévoyez un sac de linge par personne, pas un chariot.",
        "<strong>Vent et sel :</strong> vitres et volets se salissent vite face aux bouches de Bonifacio, comptez-les dans le forfait.",
        "<strong>Eau :</strong> en plein été, une fuite coûte cher : contrôle des robinets à chaque passage."
      ],
      "photo": [
        "<strong>La vue sur les falaises :</strong> en fin de journée, quand le calcaire prend la couleur du soleil.",
        "<strong>Les escaliers :</strong> une photo de la montée évite les mauvaises surprises avec une poussette.",
        "<strong>Le stationnement :</strong> dites où laisser la voiture, c'est la première question en saison."
      ],
      "sources": [
        {
          "label": "Bonifacio : la réglementation des meublés depuis le 31 mars 2025",
          "url": "https://bonifacio.fr/espace-pro/pour-les-hebergeurs/une-nouvelle-reglementation-a-partir-du-31-mars-2025/"
        },
        {
          "label": "Commune de Bonifacio : déclarer son meublé en ligne",
          "url": "https://bonifacio.declaloc.fr/"
        }
      ],
      "evSources": [
        {
          "label": "Visit Corsica : la Semaine sainte à Bonifacio",
          "url": "https://www.visit-corsica.com/en/Mon-sejour/Manifestations/Toutes-les-manifestations/HOLY-WEEK-IN-BONIFACIO"
        },
        {
          "label": "Festivals en France : Festi Lumi",
          "url": "https://www.festivalenfrance.com/festival/festi-lumi"
        }
      ]
    }),
    verifie: "décembre 2026",
    marche: {"releve":"décembre 2026","sources":[{"label":"AirDNA : marché de la location courte durée, Bonifacio (annonces, occupation, prix moyen)","url":"https://www.airdna.co/vacation-rental-data/app/fr/corsica/bonifacio/overview"}]},
  },

  'saint-florent': {
    ...ville({
      "ville": "Saint-Florent",
      "usage": "<strong>Résidence secondaire ou logement dédié : déclaration préalable en mairie</strong> avant de louer. Je n'ai pas trouvé de règle propre à Saint-Florent sur le changement d'usage : demandez à la mairie si une autorisation est exigée, puis gardez sa réponse par écrit.",
      "pics": [
        "Mars : la Course des vins de Patrimonio (le 22 mars en 2026)",
        "Fin juillet : les Nuits de la Guitare, à Patrimonio (du 20 au 27 juillet en 2026)",
        "Juillet et août : les navettes vers les plages des Agriates",
        "Septembre : l'arrière-saison, encore chaude"
      ],
      "menage": [
        "<strong>Retour de plage :</strong> le sable fin des Agriates se glisse partout : aspirateur avant serpillière.",
        "<strong>Saison courte :</strong> réservez votre équipe au printemps, tout le monde cherche en juin.",
        "<strong>Maison fermée l'hiver :</strong> une visite par mois pour aérer et surveiller l'humidité."
      ],
      "photo": [
        "<strong>Le golfe :</strong> depuis la terrasse, avec un premier plan de table dressée.",
        "<strong>La distance au port :</strong> en minutes à pied : c'est de là que partent les bateaux.",
        "<strong>L'extérieur :</strong> ombre, table et douche dehors, on y vit tout l'été."
      ],
      "sources": [
        {
          "label": "Ministère de l'Économie : les meublés de tourisme",
          "url": "https://www.entreprises.gouv.fr/fr/tourisme/conseils-strategie/meubles-de-tourisme"
        }
      ],
      "evSources": [
        {
          "label": "Office de tourisme de Saint-Florent : la Course des vins",
          "url": "https://www.corsica-saintflorent.com/en/agenda/course-des-vins-de-patrimonio/"
        },
        {
          "label": "Office de tourisme de Saint-Florent : les Nuits de la Guitare",
          "url": "https://www.corsica-saintflorent.com/en/agenda/nuits-de-la-guitare-patrimonio/"
        }
      ]
    }),
    verifie: "décembre 2026",
    marche: {"releve":"décembre 2026","sources":[{"label":"AirDNA : marché de la location courte durée, Saint-Florent (annonces, occupation, prix moyen)","url":"https://www.airdna.co/vacation-rental-data/app/fr/corsica"}]},
  },

  'ile-rousse': {
    ...ville({
      "ville": "L'Île-Rousse",
      "usage": "<strong>Résidence secondaire ou logement dédié : déclaration préalable en mairie</strong> avant de louer. Vérifiez aussi la taxe de séjour auprès de l'intercommunalité. Je n'ai pas trouvé de règle propre à L'Île-Rousse sur le changement d'usage : demandez à la mairie si une autorisation est exigée, puis gardez sa réponse par écrit.",
      "pics": [
        "Fin août : la journée impériale (le 26 août en 2026)",
        "Septembre : la pétanque place Paoli, avec le Masters et l'International Le Paoli",
        "Début octobre : la foire de L'Île-Rousse",
        "Autour du 8 décembre : les fêtes de l'Immaculée Conception"
      ],
      "menage": [
        "<strong>Arrivées par ferry :</strong> très tôt ou très tard : une boîte à clés et un ménage terminé la veille.",
        "<strong>Plage au pied des immeubles :</strong> prévoyez un tapis épais à l'entrée et un seau pour les pieds.",
        "<strong>Petits logements :</strong> beaucoup de studios : une seule personne suffit si le linge est prêt."
      ],
      "photo": [
        "<strong>La plage depuis la fenêtre :</strong> ouvrez les volets et cadrez l'eau, pas le parking.",
        "<strong>La marche depuis le port :</strong> minutes à pied avec une valise, pour ceux qui arrivent sans voiture.",
        "<strong>Le petit train :</strong> la gare relie Calvi et les plages : citez-la dans la légende."
      ],
      "sources": [
        {
          "label": "Ministère de l'Économie : les meublés de tourisme",
          "url": "https://www.entreprises.gouv.fr/fr/tourisme/conseils-strategie/meubles-de-tourisme"
        }
      ],
      "evSources": [
        {
          "label": "Visit Corsica : la foire de L'Île-Rousse",
          "url": "https://www.visit-corsica.com/fr/Mon-sejour/Manifestations/Toutes-les-manifestations/FOIRE-DE-L-ILE-ROUSSE"
        },
        {
          "label": "Visit Corsica : la journée impériale",
          "url": "https://www.visit-corsica.com/fr/Mon-sejour/Manifestations/Toutes-les-manifestations/IMPERIALE-L-ILE-ROUSSE"
        },
        {
          "label": "Visit Corsica : l'International Le Paoli",
          "url": "https://www.visit-corsica.com/fr/Mon-sejour/Manifestations/Toutes-les-manifestations/INTERNATIONAL-DE-PETANQUE-LE-PAOLI"
        }
      ]
    }),
    verifie: "décembre 2026",
    marche: {"releve":"décembre 2026","sources":[{"label":"AirDNA : marché de la location courte durée, L'Île-Rousse (annonces, occupation, prix moyen)","url":"https://www.airdna.co/vacation-rental-data/app/fr/corsica"}]},
  },

  corte: {
    ...ville({
      "ville": "Corte",
      "usage": "<strong>Résidence secondaire ou logement dédié : déclaration préalable en mairie</strong> avant de louer. Je n'ai pas trouvé de règle propre à Corte sur le changement d'usage : demandez à la mairie si une autorisation est exigée, puis gardez sa réponse par écrit.",
      "pics": [
        "Juillet : le Restonica Trail (du 9 au 11 juillet en 2026)",
        "L'été : les gorges de la Restonica, le Tavignano et les étapes du GR20",
        "Septembre : la rentrée de l'Université de Corse",
        "Décembre : l'Urban Trail di Corti (le 9 décembre en 2026)"
      ],
      "menage": [
        "<strong>Chaussures de marche :</strong> un banc, un tapis et un bac à l'entrée sauvent les sols.",
        "<strong>Séjours d'une ou deux nuits :</strong> les randonneurs repartent tôt : enchaînez dès dix heures.",
        "<strong>Hiver froid :</strong> contrôlez le chauffage et l'isolation des tuyaux, Corte est en montagne."
      ],
      "photo": [
        "<strong>La citadelle :</strong> depuis la fenêtre ou la terrasse, c'est l'image que tout le monde reconnaît.",
        "<strong>Le rangement des sacs :</strong> montrez où poser le matériel de randonnée.",
        "<strong>La salle de bain :</strong> une vraie douche chaude se vend, après une étape du GR20."
      ],
      "sources": [
        {
          "label": "Ministère de l'Économie : les meublés de tourisme",
          "url": "https://www.entreprises.gouv.fr/fr/tourisme/conseils-strategie/meubles-de-tourisme"
        }
      ],
      "evSources": [
        {
          "label": "Visit Corsica : le Restonica Trail 2026",
          "url": "https://www.visit-corsica.com/fr/La-destination-Corse/Inspirations-corses/Inspirations-sport-et-nature/Restonica-Trail-by-UTMB-2026-dans-les-entrailles-de-la-montagne-corse"
        },
        {
          "label": "Visit Corsica : le Corti Urban Trail",
          "url": "https://www.visit-corsica.com/en/Mon-sejour/Manifestations/Toutes-les-manifestations/CORTI-URBAN-TRAIL"
        }
      ]
    }),
    verifie: "décembre 2026",
    marche: {"releve":"décembre 2026","sources":[{"label":"AirDNA : marché de la location courte durée, Corte (annonces, occupation, prix moyen)","url":"https://www.airdna.co/vacation-rental-data/app/fr/corsica/corte/overview"}]},
  },

  gordes: {
    ...ville({
      "ville": "Gordes",
      "usage": "<strong>Résidence secondaire ou logement dédié : déclaration préalable en mairie</strong> avant de louer. Les règles d'Avignon ne s'appliquent pas ici. Je n'ai pas trouvé de règle propre à Gordes sur le changement d'usage : demandez à la mairie si une autorisation est exigée, puis gardez sa réponse par écrit.",
      "pics": [
        "Toute l'année : le marché, le mardi matin",
        "De fin juin à mi-juillet : la lavande, selon la météo",
        "Début août : les Soirées d'été, au théâtre des Terrasses (du 3 au 10 août en 2026)",
        "Décembre : le marché de Noël (les 19 et 20 décembre en 2026)"
      ],
      "menage": [
        "<strong>Grandes maisons :</strong> une équipe de deux ou trois, et une liste pièce par pièce.",
        "<strong>Piscine et terrasses :</strong> le pisciniste et le ménage le même jour, dans cet ordre.",
        "<strong>Pierre naturelle :</strong> pas de vinaigre ni de détartrant sur le calcaire, il marque."
      ],
      "photo": [
        "<strong>La pierre au soleil :</strong> tôt le matin ou tard le soir, jamais à midi.",
        "<strong>La piscine :</strong> avec le paysage derrière, c'est la première photo de l'annonce.",
        "<strong>Les chambres :</strong> montrez-les toutes : à ce prix, on compte les lits et les salles de bain."
      ],
      "sources": [
        {
          "label": "Ministère de l'Économie : les meublés de tourisme",
          "url": "https://www.entreprises.gouv.fr/fr/tourisme/conseils-strategie/meubles-de-tourisme"
        }
      ],
      "evSources": [
        {
          "label": "Destination Luberon : le marché de Gordes",
          "url": "https://luberon.fr/tourisme/marches/marches-forains/annu+marche-de-gordes+1935.html"
        },
        {
          "label": "Destination Luberon : les Soirées d'été de Gordes",
          "url": "https://luberon.fr/tourisme/evenements/festivals/annu+les-soirees-d-ete-de-gordes+1992.html"
        },
        {
          "label": "Vaucluse Provence : le marché de Noël",
          "url": "https://www.provenceguide.com/fetes-et-manifestations/gordes/marche-de-noel-de-gordes/provence-8067798-1.html"
        }
      ]
    }),
    verifie: "décembre 2026",
    marche: {"releve":"décembre 2026","sources":[{"label":"AirDNA : marché de la location courte durée, Gordes (annonces, occupation, prix moyen)","url":"https://www.airdna.co/vacation-rental-data/app/fr/provence-alpes-cote-d-azur/gordes/overview"}]},
  },

  mougins: {
    ...ville({
      "ville": "Mougins",
      "usage": "<strong>Résidence secondaire ou logement dédié : déclaration préalable en mairie</strong> avant de louer. Le règlement de Cannes, sa voisine, ne vaut pas automatiquement ici. Je n'ai pas trouvé de règle propre à Mougins sur le changement d'usage : demandez à la mairie si une autorisation est exigée, puis gardez sa réponse par écrit.",
      "pics": [
        "De février à novembre : Mougins Monumental, des sculptures dans le village (du 7 février au 1er novembre en 2026)",
        "Mai : le Festival de Cannes, à quelques kilomètres",
        "Début juillet : le Mougins Motors Festival (les 4 et 5 juillet en 2026)",
        "Septembre : Les Étoiles de Mougins, la fête de la gastronomie (les 12 et 13 septembre en 2026)"
      ],
      "menage": [
        "<strong>Villas :</strong> deux passages : un pour l'intérieur, un pour la terrasse et la cuisine d'été.",
        "<strong>Semaines de congrès :</strong> bloquez l'équipe dès que les dates du Palais de Cannes sont connues.",
        "<strong>Linge haut de gamme :</strong> une blanchisserie avec livraison évite les draps froissés."
      ],
      "photo": [
        "<strong>Le jardin et la piscine :</strong> en début de matinée, sans tuyau ni bâche dans le cadre.",
        "<strong>Le trajet jusqu'au Palais :</strong> en minutes, hors bouchons et avec, pour les congressistes.",
        "<strong>Les espaces de travail :</strong> bureau et connexion en photo, pour les séjours professionnels."
      ],
      "sources": [
        {
          "label": "Ministère de l'Économie : les meublés de tourisme",
          "url": "https://www.entreprises.gouv.fr/fr/tourisme/conseils-strategie/meubles-de-tourisme"
        }
      ],
      "evSources": [
        {
          "label": "Côte d'Azur France : Mougins Monumental",
          "url": "https://cotedazurfrance.fr/offres/mougins-monumental-mougins-fr-6247286/"
        },
        {
          "label": "Côte d'Azur France : le Mougins Motors Festival",
          "url": "https://cotedazurfrance.fr/offres/mougins-motors-festival-mougins-fr-6390847/"
        },
        {
          "label": "Festivals en France : Les Étoiles de Mougins",
          "url": "https://www.festivalenfrance.com/festival/les-etoiles-de-mougins"
        }
      ]
    }),
    verifie: "décembre 2026",
    marche: {"releve":"décembre 2026","sources":[{"label":"AirDNA : marché de la location courte durée, Mougins (annonces, occupation, prix moyen)","url":"https://www.airdna.co/vacation-rental-data/app/fr/provence-alpes-cote-d-azur/mougins/overview"}]},
  },

  beausoleil: {
    ...ville({
      "ville": "Beausoleil",
      "usage": "<strong>Résidence secondaire ou logement dédié : déclaration préalable en mairie</strong> avant de louer. Les règles de Nice et de Menton ne valent pas automatiquement ici. Je n'ai pas trouvé de règle propre à Beausoleil sur le changement d'usage : demandez à la mairie si une autorisation est exigée, puis gardez sa réponse par écrit.",
      "pics": [
        "Avril : le tournoi de tennis de Monte-Carlo (du 3 au 11 avril en 2027)",
        "Début juin : le Grand Prix de Monaco (du 3 au 6 juin en 2027)",
        "De mi-juin à fin août : Beausoleil fête l'été (du 14 juin au 27 août en 2026)",
        "Octobre : le festival Les Héros de la Télé (du 14 au 18 octobre en 2026)"
      ],
      "menage": [
        "<strong>Semaine du Grand Prix :</strong> réservez l'équipe des mois avant : rues fermées et accès compliqués.",
        "<strong>Ville en pente :</strong> escaliers publics et immeubles sans parking, gardez du linge sur place.",
        "<strong>Petites surfaces :</strong> beaucoup de deux-pièces : un passage bien réglé tient en deux heures."
      ],
      "photo": [
        "<strong>La vue sur Monaco :</strong> au crépuscule, quand les lumières du port s'allument.",
        "<strong>Le chemin vers Monte-Carlo :</strong> photographiez l'escalier ou l'ascenseur public le plus proche.",
        "<strong>La frontière :</strong> précisez que le logement est en France, à Beausoleil, pour éviter les malentendus."
      ],
      "sources": [
        {
          "label": "Ministère de l'Économie : les meublés de tourisme",
          "url": "https://www.entreprises.gouv.fr/fr/tourisme/conseils-strategie/meubles-de-tourisme"
        }
      ],
      "evSources": [
        {
          "label": "Côte d'Azur France : le Grand Prix de Monaco 2027",
          "url": "https://cotedazurfrance.fr/offres/82e-formula-1-grand-prix-de-monaco-monaco-fr-2979069"
        },
        {
          "label": "Côte d'Azur France : le tournoi de Monte-Carlo 2027",
          "url": "https://cotedazurfrance.fr/offres/rolex-monte-carlo-masters-monaco-fr-2979081/"
        },
        {
          "label": "Menton Riviera et Merveilles : Beausoleil fête l'été",
          "url": "https://www.menton-riviera-merveilles.fr/offres/beausoleil-fete-lete-2026-beausoleil-fr-6564089/"
        },
        {
          "label": "Menton Riviera et Merveilles : Les Héros de la Télé",
          "url": "https://www.menton-riviera-merveilles.fr/offres/14eme-festival-les-heros-de-la-tele-beausoleil-fr-3052565/"
        }
      ]
    }),
    verifie: "décembre 2026",
    marche: {"releve":"décembre 2026","sources":[{"label":"AirDNA : marché de la location courte durée, Beausoleil (annonces, occupation, prix moyen)","url":"https://www.airdna.co/vacation-rental-data/app/fr/provence-alpes-cote-d-azur/beausoleil/overview"}]},
  },

  'le-barcares': {
    ...ville({
      "ville": "Le Barcarès",
      "usage": "<strong>Résidence secondaire ou logement dédié : déclaration préalable en mairie</strong> avant de louer. Je n'ai pas trouvé de règle propre au Barcarès sur le changement d'usage : demandez à la mairie si une autorisation est exigée, puis gardez sa réponse par écrit.",
      "pics": [
        "Juillet : Les Déferlantes (du 9 au 11 juillet en 2027)",
        "Juillet : l'Electrobeach, sur la plage",
        "De fin novembre à début janvier : le Village de Noël (du 20 novembre 2026 au 10 janvier 2027)",
        "Au printemps et à l'automne : le vent, pour le kitesurf et la voile"
      ],
      "menage": [
        "<strong>Samedis d'été :</strong> des dizaines de départs dans la même résidence : fixez un créneau d'ascenseur.",
        "<strong>Festivals :</strong> caution, règles de bruit et passage renforcé le lendemain.",
        "<strong>Tramontane :</strong> rentrez les coussins et videz les balcons entre deux séjours."
      ],
      "photo": [
        "<strong>Le balcon :</strong> mer ou étang, dites lequel et montrez-le sans zoom.",
        "<strong>Les couchages :</strong> banquette, cabine, lits superposés : une photo de chaque.",
        "<strong>La résidence :</strong> parking, piscine et ses dates d'ouverture."
      ],
      "sources": [
        {
          "label": "Ministère de l'Économie : les meublés de tourisme",
          "url": "https://www.entreprises.gouv.fr/fr/tourisme/conseils-strategie/meubles-de-tourisme"
        }
      ],
      "evSources": [
        {
          "label": "Sortir à Paris : les dates des Déferlantes 2027",
          "url": "https://www.sortiraparis.com/en/getaways-from-paris/southwest/articles/50320-les-deferlantes-sud-de-france-2027-edition-dates-unveiled"
        },
        {
          "label": "Tourisme Pyrénées-Orientales : le Village de Noël",
          "url": "https://www.tourisme-pyreneesorientales.com/agenda/village-de-noel-le-barcares-fr-6851211/"
        }
      ]
    }),
    verifie: "décembre 2026",
    marche: {"releve":"décembre 2026","sources":[{"label":"AirDNA : marché de la location courte durée, Le Barcarès (annonces, occupation, prix moyen)","url":"https://www.airdna.co/vacation-rental-data/app/fr/occitania/le-barcares/overview"}]},
  },

  sallanches: {
    ...ville({
      "ville": "Sallanches",
      "usage": "<strong>Résidence secondaire ou logement dédié : déclaration préalable en mairie</strong> avant de louer. Plusieurs communes voisines ont adopté leurs propres règles, elles ne valent pas ici. Je n'ai pas trouvé de règle propre à Sallanches sur le changement d'usage : demandez à la mairie si une autorisation est exigée, puis gardez sa réponse par écrit.",
      "pics": [
        "Toute l'année : le marché, le samedi matin",
        "L'hiver : le ski à Combloux, Megève et Saint-Gervais",
        "Fin août et début septembre 2027 : les Championnats du monde de cyclisme (course élite hommes le 29 août)",
        "Fin octobre : la Foire froide (les 25 et 26 octobre en 2025)"
      ],
      "menage": [
        "<strong>Neige et sel :</strong> bac à chaussures à l'entrée et serpillière systématique en hiver.",
        "<strong>Mondiaux de 2027 :</strong> réservez l'équipe tôt : la course ferme des routes autour de la ville.",
        "<strong>Skieurs du week-end :</strong> départs le dimanche soir, prévoyez un créneau en soirée ou le lundi."
      ],
      "photo": [
        "<strong>Le Mont-Blanc :</strong> un matin dégagé, cadré par la fenêtre du salon.",
        "<strong>Les temps de route :</strong> Megève, Chamonix, Saint-Gervais : trois durées en légende.",
        "<strong>Le local à skis et vélos :</strong> une photo du rangement fermé rassure, été comme hiver."
      ],
      "sources": [
        {
          "label": "Ministère de l'Économie : les meublés de tourisme",
          "url": "https://www.entreprises.gouv.fr/fr/tourisme/conseils-strategie/meubles-de-tourisme"
        }
      ],
      "evSources": [
        {
          "label": "Haute-Savoie Mont Blanc : le marché de Sallanches",
          "url": "https://hautesavoiemontblanc-tourisme.com/offres/marche-de-sallanches-sallanches-fr-5867162/"
        },
        {
          "label": "Haute-Savoie Mont Blanc : la course élite hommes de 2027",
          "url": "https://hautesavoiemontblanc-tourisme.com/offres/route-course-en-ligne-elite-hommes-sallanches-championnats-du-monde-de-cyclisme-uci-2027-haute-savoie-mont-blanc-sallanches-fr-6727445/"
        },
        {
          "label": "Ville de Sallanches : la Foire froide 2025",
          "url": "https://www.sallanchesmontblanc.com/sites/default/files/25-10_CP-SALLANCHES_FOIRE%20FROIDE.pdf"
        }
      ]
    }),
    verifie: "décembre 2026",
    marche: {"releve":"décembre 2026","sources":[{"label":"AirDNA : marché de la location courte durée, Sallanches (annonces, occupation, prix moyen)","url":"https://www.airdna.co/vacation-rental-data/app/fr/auvergne-rhone-alpes/sallanches/overview"}]},
  },

  modane: {
    ...ville({
      "ville": "Modane",
      "usage": "<strong>Résidence secondaire ou logement dédié : déclaration préalable en mairie</strong> avant de louer. Je n'ai pas trouvé de règle propre à Modane sur le changement d'usage : demandez à la mairie si une autorisation est exigée, puis gardez sa réponse par écrit.",
      "pics": [
        "De mi-décembre à début avril : la saison de ski à Valfréjus (dès le 19 décembre pour l'hiver 2026-2027)",
        "Janvier : La Grande Odyssée en Haute Maurienne (du 15 au 17 janvier en 2027)",
        "Toute l'année : le marché, le jeudi matin",
        "L'été : les randonnées en Vanoise"
      ],
      "menage": [
        "<strong>Deux adresses :</strong> Modane en bas, Valfréjus en haut : comptez la montée dans la tournée.",
        "<strong>Samedis de ski :</strong> tous les départs le même jour, il faut une équipe déjà en station.",
        "<strong>Nuits d'étape :</strong> en ville, des arrivées tardives et des départs tôt pour l'Italie."
      ],
      "photo": [
        "<strong>Station ou vallée :</strong> dites-le dès le titre, c'est la première déception possible.",
        "<strong>La distance aux pistes :</strong> en mètres et en minutes, chaussures aux pieds.",
        "<strong>Le balcon :</strong> photo de jour avec la neige, une autre en été."
      ],
      "sources": [
        {
          "label": "Ministère de l'Économie : les meublés de tourisme",
          "url": "https://www.entreprises.gouv.fr/fr/tourisme/conseils-strategie/meubles-de-tourisme"
        }
      ],
      "evSources": [
        {
          "label": "Guide Ski : l'hiver 2026-2027 à Valfréjus",
          "url": "https://guide-ski.fr/valfrejus-hiver/"
        },
        {
          "label": "JDS : La Grande Odyssée en Haute Maurienne Vanoise",
          "url": "https://www.jds.fr/sports/23eme-edition-de-la-grande-odyssee-royal-canin-en-haute-maurienne-vanoise-1911701_A"
        },
        {
          "label": "Haute Maurienne Vanoise : le marché de Modane",
          "url": "https://www.haute-maurienne-vanoise.com/en/festival-and-event/annual-weekly-market-modane/"
        }
      ]
    }),
    verifie: "décembre 2026",
    marche: {"releve":"décembre 2026","sources":[{"label":"AirDNA : marché de la location courte durée, Modane (annonces, occupation, prix moyen)","url":"https://www.airdna.co/vacation-rental-data/app/fr/auvergne-rhone-alpes/modane/overview"}]},
  },

  courchevel: {
    ...ville({
      "ville": "Courchevel",
      "usage": "<strong>Résidence secondaire ou logement dédié : déclaration préalable en mairie</strong> avant de louer. Je n'ai pas trouvé de règle propre à Courchevel sur le changement d'usage : demandez à la mairie si une autorisation est exigée, puis gardez sa réponse par écrit.",
      "pics": [
        "Du 4 décembre 2026 au 18 avril 2027 : la saison de ski annoncée",
        "Du 14 au 16 janvier 2027 : une étape de la Coupe du monde de ski-alpinisme",
        "Février : le festival d'art pyrotechnique, village par village",
        "Début avril : le festival de théâtre Les 3 Coups (du 5 au 7 avril en 2027)"
      ],
      "menage": [
        "<strong>Samedis de chassé-croisé :</strong> tous les chalets se libèrent le même jour : bloquez votre équipe avant l'hiver.",
        "<strong>Village par village :</strong> du Praz à 1850, la route monte et la neige ralentit : regroupez les ménages.",
        "<strong>Exigence élevée :</strong> à ce prix de nuit, un état des lieux en photos après chaque passage."
      ],
      "photo": [
        "<strong>Le nom du village :</strong> 1850, Moriond, Village ou Le Praz : la légende doit le dire, le voyageur compare.",
        "<strong>Les pistes :</strong> montrez la distance réelle jusqu'à la remontée, chaussures aux pieds.",
        "<strong>Le salon au crépuscule :</strong> cheminée allumée et neige dehors, c'est la photo qui fait réserver."
      ],
      "sources": [
        {
          "label": "Ministère de l'Économie : les meublés de tourisme",
          "url": "https://www.entreprises.gouv.fr/fr/tourisme/conseils-strategie/meubles-de-tourisme"
        }
      ],
      "evSources": [
        {
          "label": "Les 3 Vallées : les temps forts de l'hiver",
          "url": "https://press.les3vallees.com/en/guide/highlights-and-events"
        },
        {
          "label": "Courchevel Tourisme : le festival d'art pyrotechnique",
          "url": "https://courchevel.com/en/festival-pyrotechnique-de-courchevel/"
        }
      ]
    }),
    verifie: "décembre 2026",
    marche: {"releve":"décembre 2026","sources":[{"label":"AirDNA : marché de la location courte durée, Courchevel (annonces, occupation, prix moyen)","url":"https://www.airdna.co/vacation-rental-data/app/fr/auvergne-rhone-alpes/saint-bon-tarentaise/overview"}]},
  },

  'val-d-isere': {
    ...ville({
      "ville": "Val-d'Isère",
      "usage": "<strong>Résidence secondaire ou logement dédié : déclaration préalable en mairie</strong> avant de louer. Je n'ai pas trouvé de règle propre à Val-d'Isère sur le changement d'usage : demandez à la mairie si une autorisation est exigée, puis gardez sa réponse par écrit.",
      "pics": [
        "Du 28 novembre 2026 au 2 mai 2027 : la saison d'hiver annoncée",
        "Mi-décembre : le Critérium de la Première Neige, Coupe du monde de ski (les 12 et 13 décembre en 2026)",
        "Avril : le festival de films Aventure et Découverte (du 13 au 16 avril en 2026)",
        "Juillet et août : la saison d'été, plus courte"
      ],
      "menage": [
        "<strong>Saison longue :</strong> cinq mois sans pause : prévoyez un remplaçant pour votre équipe.",
        "<strong>Neige à l'entrée :</strong> tapis, bac à chaussures et serpillière à chaque départ.",
        "<strong>Accès en hiver :</strong> la route peut être chargée les samedis : le linge doit déjà être sur place."
      ],
      "photo": [
        "<strong>Le local à skis :</strong> photographiez-le, avec les sèche-chaussures s'il y en a.",
        "<strong>La vue sur Bellevarde ou Solaise :</strong> par temps clair, le matin.",
        "<strong>Légendes en anglais :</strong> une partie de vos voyageurs ne lit pas le français."
      ],
      "sources": [
        {
          "label": "Ministère de l'Économie : les meublés de tourisme",
          "url": "https://www.entreprises.gouv.fr/fr/tourisme/conseils-strategie/meubles-de-tourisme"
        }
      ],
      "evSources": [
        {
          "label": "Guide Ski : le Critérium de la Première Neige",
          "url": "https://guide-ski.fr/?p=9972"
        },
        {
          "label": "Val d'Isère Tourisme : le festival Aventure et Découverte",
          "url": "https://www.valdisere.com/en/events-entertainment-calendar/27th-international-festival-of-adventure-and-discovery-films-val-disere-en-4383642"
        }
      ]
    }),
    verifie: "décembre 2026",
    marche: {"releve":"décembre 2026","sources":[{"label":"AirDNA : marché de la location courte durée, Val-d'Isère (annonces, occupation, prix moyen)","url":"https://www.airdna.co/vacation-rental-data/app/fr/auvergne-rhone-alpes/val-d-isere/overview"}]},
  },

  'la-plagne': {
    ...ville({
      "ville": "La Plagne",
      "usage": "<strong>Résidence secondaire ou logement dédié : déclaration préalable en mairie</strong> avant de louer. Je n'ai pas trouvé de règle propre à La Plagne Tarentaise sur le changement d'usage : demandez à la mairie si une autorisation est exigée, puis gardez sa réponse par écrit.",
      "pics": [
        "Du 12 décembre 2026 au 24 avril 2027 : la saison d'hiver annoncée",
        "Février : les vacances scolaires, la période la plus pleine",
        "Fin juillet : le trail de la 6000D (du 30 juillet au 1er août en 2026)",
        "L'été : le vélo, la randonnée et la piste de bobsleigh"
      ],
      "menage": [
        "<strong>Petits studios :</strong> une personne en vient à bout si le linge arrive plié par logement.",
        "<strong>Même jour pour tous :</strong> les départs tombent le samedi : deux équipes valent mieux qu'une.",
        "<strong>Sites éloignés :</strong> Montchavin et Belle Plagne ne se font pas dans la même matinée."
      ],
      "photo": [
        "<strong>Le couchage :</strong> montrez le lit déplié, dans un studio c'est la première question.",
        "<strong>Le site exact :</strong> Plagne Centre, Belle Plagne ou Montchavin : écrivez-le.",
        "<strong>Le balcon :</strong> une photo l'hiver, une autre l'été, pour vendre les deux saisons."
      ],
      "sources": [
        {
          "label": "Ministère de l'Économie : les meublés de tourisme",
          "url": "https://www.entreprises.gouv.fr/fr/tourisme/conseils-strategie/meubles-de-tourisme"
        }
      ],
      "evSources": [
        {
          "label": "France.fr : les dates d'ouverture des stations des Alpes",
          "url": "https://www.france.fr/it/articolo/dates-ouverture-stations-ski-alpes/"
        },
        {
          "label": "ITRA : la 6000D 2026",
          "url": "https://itra.run/Races/RaceDetails/La6000D/2026/110751"
        }
      ]
    }),
    verifie: "décembre 2026",
    marche: {"releve":"décembre 2026","sources":[{"label":"AirDNA : marché de la location courte durée, La Plagne (annonces, occupation, prix moyen)","url":"https://www.airdna.co/vacation-rental-data/app/fr/auvergne-rhone-alpes/macot-la-plagne/overview"}]},
  },

  chatel: {
    ...ville({
      "ville": "Châtel",
      "usage": "<strong>Résidence secondaire ou logement dédié : déclaration préalable en mairie</strong> avant de louer. La règle peut venir de la commune ou de l'intercommunalité. Je n'ai pas trouvé de règle propre à Châtel sur le changement d'usage : demandez à la mairie si une autorisation est exigée, puis gardez sa réponse par écrit.",
      "pics": [
        "Mars : le festival Rock the Pistes, avec des concerts à Plaine Dranse (du 15 au 21 mars en 2026)",
        "L'été : le VTT et la randonnée dans les Portes du Soleil",
        "Fin août : la Belle Dimanche, la fête des alpages (le 23 août en 2026)",
        "Vacances de Noël et de février : les semaines les plus demandées"
      ],
      "menage": [
        "<strong>Boue de VTT :</strong> un point d'eau dehors et un local à vélos sauvent les sols l'été.",
        "<strong>Chalets en bois :</strong> aspirateur doux et produit neutre, le bois brut marque vite.",
        "<strong>Deux saisons :</strong> vérifiez le poêle à l'automne et la terrasse au printemps."
      ],
      "photo": [
        "<strong>Le chalet entier :</strong> de l'extérieur, sous la neige puis fleuri l'été.",
        "<strong>Le local skis et vélos :</strong> il décide les sportifs, montrez-le propre et rangé.",
        "<strong>La navette :</strong> la distance à l'arrêt mérite une légende, elle évite la voiture."
      ],
      "sources": [
        {
          "label": "Ministère de l'Économie : les meublés de tourisme",
          "url": "https://www.entreprises.gouv.fr/fr/tourisme/conseils-strategie/meubles-de-tourisme"
        }
      ],
      "evSources": [
        {
          "label": "Châtel Tourisme : la Belle Dimanche",
          "url": "https://www.chatel.com/en/entertainment-and-events/la-belle-dimanche-the-mountain-pastures-festival-48th-edition-chatel"
        },
        {
          "label": "Portes du Soleil : Rock the Pistes",
          "url": "https://www.portesdusoleil.com/offres/festival-rock-the-pistes-chatel-fr-3902309"
        }
      ]
    }),
    verifie: "décembre 2026",
    marche: {"releve":"décembre 2026","sources":[{"label":"AirDNA : marché de la location courte durée, Châtel (annonces, occupation, prix moyen)","url":"https://www.airdna.co/vacation-rental-data/app/fr/auvergne-rhone-alpes/chatel/overview"}]},
  },

  'les-contamines-montjoie': {
    ...ville({
      "ville": "Les Contamines-Montjoie",
      "usage": "<strong>Autorisation de changement d'usage délivrée par le maire</strong> : la commune a voté un règlement le 27 mars 2025, modifié le 17 juin 2026, avec un zonage. Pour un particulier, l'autorisation est temporaire. Lisez le règlement en vigueur et demandez à la mairie ce qui s'applique à votre adresse avant de publier l'annonce.",
      "pics": [
        "Fin juillet : la Fête au village (le 26 juillet en 2026)",
        "Fin août : le passage de l'UTMB (départ le 28 août en 2026)",
        "Du 19 au 21 décembre 2026 : le marché de Noël",
        "Le 23 janvier 2027 : une étape du circuit national de biathlon"
      ],
      "menage": [
        "<strong>Randonneurs d'une nuit :</strong> l'été, des départs à l'aube : le ménage peut commencer tôt.",
        "<strong>Chaussures et bâtons :</strong> un coin à l'entrée, sinon la terre monte jusqu'aux chambres.",
        "<strong>Hiver à la semaine :</strong> samedi chargé, équipe à réserver dès l'automne."
      ],
      "photo": [
        "<strong>L'entrée du chalet :</strong> photographiez l'accès sous la neige et l'été, il rassure ceux qui arrivent de nuit.",
        "<strong>La vue :</strong> les Dômes de Miage ou le val, le matin quand l'air est clair.",
        "<strong>Le séchage :</strong> montrez où faire sécher vestes et chaussures."
      ],
      "sources": [
        {
          "label": "Mairie des Contamines-Montjoie : le règlement des meublés en vigueur (PDF)",
          "url": "https://www.mairie-lescontamines.com/media/nouveau-reglement-en-vigueur-19.06.26.pdf"
        },
        {
          "label": "Mairie des Contamines-Montjoie : les zones du règlement (PDF)",
          "url": "https://www.mairie-lescontamines.com/media/zonages-reglement-lmt.pdf"
        },
        {
          "label": "Ministère de l'Économie : les meublés de tourisme",
          "url": "https://www.entreprises.gouv.fr/fr/tourisme/conseils-strategie/meubles-de-tourisme"
        }
      ],
      "evSources": [
        {
          "label": "Haute-Savoie Mont-Blanc : la Fête au village",
          "url": "https://hautesavoiemontblanc-tourisme.com/offres/fete-au-village-les-contamines-montjoie-fr-5867672/"
        },
        {
          "label": "Haute-Savoie Tourisme : l'agenda des Contamines-Montjoie",
          "url": "https://www.haute-savoie-tourisme.org/villes/les-contamines-montjoie/evenements"
        }
      ]
    }),
    verifie: "décembre 2026",
    marche: {"releve":"décembre 2026","sources":[{"label":"AirDNA : marché de la location courte durée, Les Contamines-Montjoie (annonces, occupation, prix moyen)","url":"https://www.airdna.co/vacation-rental-data/app/fr/auvergne-rhone-alpes/les-contamines-montjoie/overview"}]},
  },

  cancale: {
    ...ville({
      "ville": "Cancale",
      "usage": "<strong>Résidence secondaire ou logement dédié : déclaration préalable en mairie</strong> avant de louer. À savoir aussi : depuis août 2025, le plan local d'urbanisme réserve certaines constructions neuves à la résidence principale, dans des secteurs précis. Je n'ai pas trouvé de règle propre à Cancale sur le changement d'usage : demandez à la mairie si une autorisation est exigée, puis gardez sa réponse par écrit.",
      "pics": [
        "Toute l'année : le marché aux huîtres, au port",
        "L'été : le marché du jeudi soir (du 9 juillet au 10 septembre en 2026)",
        "Fin septembre : les Bordées de Cancale, chants de marins (du 25 au 27 septembre en 2026)",
        "Grandes marées : la pêche à pied"
      ],
      "menage": [
        "<strong>Retour de pêche à pied :</strong> bottes, seaux et sable : un robinet dehors change tout.",
        "<strong>Odeur de coquillages :</strong> sortez la poubelle à chaque départ, même en semaine.",
        "<strong>Week-ends courts :</strong> deux nuits le plus souvent : comptez le linge en double."
      ],
      "photo": [
        "<strong>La baie :</strong> à marée haute, sinon la photo montre surtout la vase.",
        "<strong>La marche jusqu'à la Houle :</strong> en minutes, et dites si ça remonte.",
        "<strong>La table :</strong> dressée pour un plateau d'huîtres, simple et vraie."
      ],
      "sources": [
        {
          "label": "Weka : Cancale et la servitude de résidence principale (août 2025)",
          "url": "https://www.weka.fr/actualite/?p=203279"
        },
        {
          "label": "Ministère de l'Économie : les meublés de tourisme",
          "url": "https://www.entreprises.gouv.fr/fr/tourisme/conseils-strategie/meubles-de-tourisme"
        }
      ],
      "evSources": [
        {
          "label": "Festivals en France : les Bordées de Cancale",
          "url": "https://www.festivalenfrance.com/festival/les-bordees-de-cancale"
        },
        {
          "label": "Tourisme Bretagne : le marché aux huîtres",
          "url": "https://www.tourismebretagne.com/preparer-mon-sejour/agenda/marche-aux-huitres-cancale-fr-2056174/"
        },
        {
          "label": "Tourisme Bretagne : le marché d'été",
          "url": "https://www.tourismebretagne.com/preparer-mon-sejour/agenda/marche-dete-a-cancale-cancale-fr-6661398/"
        }
      ]
    }),
    verifie: "décembre 2026",
    marche: {"releve":"décembre 2026","sources":[{"label":"AirDNA : marché de la location courte durée, Cancale (annonces, occupation, prix moyen)","url":"https://www.airdna.co/vacation-rental-data/app/fr/default/cancale/overview"}]},
  },

  ares: {
    ...ville({
      "ville": "Arès",
      "usage": "<strong>Résidence secondaire ou logement dédié : déclaration préalable en mairie</strong> avant de louer. Arès figurait en mai 2024 dans la liste d'Airbnb des communes où un numéro d'enregistrement est obligatoire. Je n'ai pas pu lire de règlement communal sur le changement d'usage : demandez à la mairie si une autorisation est exigée, puis gardez sa réponse par écrit.",
      "pics": [
        "Mi-août : la Fête de l'huître, sur l'esplanade Dartiguelongue (du 13 au 16 août en 2026)",
        "Juillet et août : les familles, le plus souvent à la semaine",
        "L'été : les balades au port ostréicole",
        "Printemps et septembre : le vélo autour du bassin"
      ],
      "menage": [
        "<strong>Sable et aiguilles de pin :</strong> aspirateur dehors aussi : terrasse et entrée avant le salon.",
        "<strong>Grandes maisons :</strong> plusieurs lits à refaire, venez à deux les samedis d'été.",
        "<strong>Vélos :</strong> un abri fermé évite de les retrouver dans le couloir."
      ],
      "photo": [
        "<strong>L'extérieur :</strong> table, ombre et jardin : on y vit tout l'été.",
        "<strong>Le bassin à vélo :</strong> donnez les minutes jusqu'au port et à la plage.",
        "<strong>L'état de la marée :</strong> pour toute photo du bassin, choisissez la marée haute."
      ],
      "sources": [
        {
          "label": "Airbnb : les communes avec enregistrement obligatoire (mai 2024, PDF)",
          "url": "https://news.airbnb.com/wp-content/uploads/sites/4/2024/06/Liste-des-communes-avec-enregistrement-obligatoire-sur-Airbnb-France-Mai-2024.pdf"
        },
        {
          "label": "Ministère de l'Économie : les meublés de tourisme",
          "url": "https://www.entreprises.gouv.fr/fr/tourisme/conseils-strategie/meubles-de-tourisme"
        }
      ],
      "evSources": [
        {
          "label": "Festivals en France : la Fête de l'huître d'Arès",
          "url": "https://www.festivalenfrance.com/festival/fete-de-lhuitre-dares"
        },
        {
          "label": "JDS : l'agenda d'Arès",
          "url": "https://www.jds.fr/bordeaux/ares-17789_V/agenda/"
        }
      ]
    }),
    verifie: "décembre 2026",
    marche: {"releve":"décembre 2026","sources":[{"label":"AirDNA : marché de la location courte durée, Arès (annonces, occupation, prix moyen)","url":"https://www.airdna.co/vacation-rental-data/app/fr/new-aquitaine/ares/overview"}]},
  },

  lorgues: {
    ...ville({
      "ville": "Lorgues",
      "usage": "<strong>Résidence secondaire ou logement dédié : déclaration préalable en mairie</strong> avant de louer. Je n'ai pas trouvé de règle propre à Lorgues sur le changement d'usage : demandez à la mairie si une autorisation est exigée, puis gardez sa réponse par écrit.",
      "pics": [
        "Toute l'année : le grand marché, le mardi matin",
        "L'été : les Nuitées artisanales, certains mercredis soir",
        "Début août : la Fête de la Provence (le 2 août en 2026)",
        "Mi-septembre : la fête de la Saint-Ferréol (du 18 au 20 septembre en 2026)"
      ],
      "menage": [
        "<strong>Piscine :</strong> qui contrôle l'eau entre deux séjours ? Écrivez-le noir sur blanc.",
        "<strong>Mardi matin :</strong> le centre est plein : évitez d'y prévoir un ménage à dix heures.",
        "<strong>Grandes villas :</strong> comptez une demi-journée à deux, linge de piscine compris."
      ],
      "photo": [
        "<strong>La piscine :</strong> le matin, sans bouée ni serviette, avec la vue derrière.",
        "<strong>L'ombre :</strong> montrez la terrasse couverte, l'été on y passe la journée.",
        "<strong>Le chemin d'accès :</strong> s'il est étroit ou en terre, une photo évite un appel le soir."
      ],
      "sources": [
        {
          "label": "Ministère de l'Économie : les meublés de tourisme",
          "url": "https://www.entreprises.gouv.fr/fr/tourisme/conseils-strategie/meubles-de-tourisme"
        }
      ],
      "evSources": [
        {
          "label": "Château de Berne : le grand marché du mardi",
          "url": "https://www.chateauberne.com/en/?p=10999"
        },
        {
          "label": "Fréquence Sud : la fête de la Saint-Ferréol",
          "url": "https://www.frequence-sud.fr/art-100476-fete_foraine__feu_d_artifice_et_bal___la_fete_votive_de_la_saint_ferreol_revient_ce_week-end_a_lorgues_lorgues"
        },
        {
          "label": "Fréquence Sud : la Fête de la Provence",
          "url": "https://www.frequence-sud.fr/art-111252-fete_de_la_provence_a_lorgues_le_2_aout__gardians__roussataio__marche_provencal_et_100_musiciens_en_centre-ville_lorgues"
        }
      ]
    }),
    verifie: "décembre 2026",
    marche: {"releve":"décembre 2026","sources":[{"label":"AirDNA : marché de la location courte durée, Lorgues (annonces, occupation, prix moyen)","url":"https://www.airdna.co/vacation-rental-data/app/fr/provence-alpes-cote-d-azur/lorgues/overview"}]},
  },

  zonza: {
    ...ville({
      "ville": "Zonza",
      "usage": "<strong>Résidence secondaire ou logement dédié : déclaration préalable en mairie</strong> avant de louer. Les règles de Porto-Vecchio, commune voisine, ne s'appliquent pas ici. Je n'ai pas trouvé de règle propre à Zonza sur le changement d'usage : demandez à la mairie si une autorisation est exigée, puis gardez sa réponse par écrit.",
      "pics": [
        "Août : la fête patronale (du 17 au 19 août en 2026)",
        "Le 21 août 2026 : le Mondial de l'Alta Rocca des boules carrées",
        "Mai, juin et septembre : la randonnée à Bavella",
        "Décembre : le marché de Noël (du 11 au 13 décembre en 2026)"
      ],
      "menage": [
        "<strong>Mer ou montagne :</strong> de Pinarello au village, la route est longue : pas deux ménages enchaînés.",
        "<strong>Sable et poussière :</strong> un tuyau d'arrosage et un tapis dehors, côté plage comme côté sentier.",
        "<strong>Hors saison :</strong> une visite par mois, l'hiver est humide en altitude."
      ],
      "photo": [
        "<strong>La localisation :</strong> village, Sainte-Lucie ou Pinarello : écrivez-le dans le titre.",
        "<strong>Les aiguilles de Bavella :</strong> si vous les voyez, c'est votre première photo.",
        "<strong>Le temps de route :</strong> en minutes jusqu'à la plage, les virages compris."
      ],
      "sources": [
        {
          "label": "Ministère de l'Économie : les meublés de tourisme",
          "url": "https://www.entreprises.gouv.fr/fr/tourisme/conseils-strategie/meubles-de-tourisme"
        }
      ],
      "evSources": [
        {
          "label": "Porto-Vecchio Tourisme : le Mondial des boules carrées",
          "url": "https://www.portovecchio-tourisme.corsica/agenda/mondial-de-lalta-rocca-des-boules-carrees-a-zonza/"
        },
        {
          "label": "Porto-Vecchio Tourisme : le marché de Noël de Zonza",
          "url": "https://www.portovecchio-tourisme.corsica/agenda/marche-de-noel-de-zonza/"
        },
        {
          "label": "Festivals en France : les fêtes de Corse-du-Sud",
          "url": "https://www.festivalenfrance.com/festivals/corse-du-sud/2"
        }
      ]
    }),
    verifie: "décembre 2026",
    marche: {"releve":"décembre 2026","sources":[{"label":"AirDNA : marché de la location courte durée, Zonza (annonces, occupation, prix moyen)","url":"https://www.airdna.co/vacation-rental-data/app/fr/corsica"}]},
  },

  chatellerault: {
    ...ville({
      "ville": "Châtellerault",
      "usage": "<strong>Résidence secondaire ou logement dédié : déclaration préalable en mairie</strong> avant de louer. Je n'ai pas trouvé de règle propre à Châtellerault sur le changement d'usage : demandez à la mairie si une autorisation est exigée, puis gardez sa réponse par écrit.",
      "pics": [
        "Début juin : le festival Jazzellerault (du 4 au 12 juin en 2026)",
        "L'été : les expositions de la Manu, l'ancienne manufacture d'armes",
        "Septembre : les Journées du patrimoine",
        "Toute l'année : les missions en entreprise, du lundi au jeudi"
      ],
      "menage": [
        "<strong>Séjours de semaine :</strong> beaucoup d'arrivées tardives le lundi : une boîte à clés est presque obligatoire.",
        "<strong>Petit prix de nuit :</strong> gardez un forfait simple, un studio doit se faire en une heure.",
        "<strong>Bleus de travail :</strong> un lave-linge et un étendoir font revenir les équipes."
      ],
      "photo": [
        "<strong>Le bureau :</strong> une table, une prise et le wifi : montrez-les dans la même photo.",
        "<strong>Le stationnement :</strong> une photo de la place, surtout pour un utilitaire.",
        "<strong>Le pont Henri-IV :</strong> une vue de la ville suffit, vos voyageurs viennent d'abord pour dormir."
      ],
      "sources": [
        {
          "label": "Ministère de l'Économie : les meublés de tourisme",
          "url": "https://www.entreprises.gouv.fr/fr/tourisme/conseils-strategie/meubles-de-tourisme"
        }
      ],
      "evSources": [
        {
          "label": "Festivals en France : Jazzellerault",
          "url": "https://www.festivalenfrance.com/festival/festival-jazzellerault"
        },
        {
          "label": "Tourisme Châtellerault : foires et marchés",
          "url": "https://www.tourisme-chatellerault.fr/en/profiter/agenda/foires-et-marches/"
        }
      ]
    }),
    verifie: "décembre 2026",
    marche: {"releve":"décembre 2026","sources":[{"label":"AirDNA : marché de la location courte durée, Châtellerault (annonces, occupation, prix moyen)","url":"https://www.airdna.co/vacation-rental-data/app/fr/new-aquitaine/chatellerault/overview"}]},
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
