// Quartiers et secteurs des villes, pour les pages photographe-lcd- et
// menage-lcd- (scripts/inject-quartiers-villes.mjs). Audit SEO, lot D,
// 19/11/2026 : donner à chaque page un contenu propre à sa ville.
// Par ville : `quartiers` (3 ou 4 [nom, logements et ambiance]), `photo`
// (ce que la ville change pour un shooting), `menage` (ce qu'elle change pour
// un turnover). Faits descriptifs seulement : aucun chiffre, aucune règle
// (les règles et la taxe sont dans villes-local.mjs, avec leurs sources).
// Ordre : villes des clients d'abord (19/11/2026), puis les autres.

export const QUARTIERS = {
  paris: {
    quartiers: [
      ['Le Marais et le centre', "Immeubles anciens, poutres et cours intérieures, beaucoup de studios et de deux-pièces, souvent sans ascenseur."],
      ['Rive gauche', "Saint-Germain, le Quartier latin, le 7e : appartements haussmanniens, moulures et parquet, vues possibles sur les toits ou la tour Eiffel."],
      ['Montmartre et le nord-est', "Rues en pente et escaliers, ateliers d'artistes et appartements plus simples, une clientèle de couples et de jeunes voyageurs."],
      ["L'ouest parisien", "15e, 16e et 17e : grands appartements familiaux dans des immeubles calmes, plus souvent avec ascenseur et balcon."],
    ],
    photo: "À Paris, les surfaces sont petites et la concurrence énorme : la photo doit vendre le cachet (moulures, parquet, poutres) et ce qu'on voit par la fenêtre. Une vue sur les toits ou un monument se met en couverture.",
    menage: "À Paris, le temps d'accès pèse autant que le ménage : étages sans ascenseur, stationnement rare, linge à porter. Une équipe qui regroupe ses logements par arrondissement tient mieux les horaires entre deux voyageurs.",
  },
  lyon: {
    quartiers: [
      ["Presqu'île", "Entre Rhône et Saône, immeubles haussmanniens et appartements de standing, au cœur des commerces et de Bellecour."],
      ['Vieux-Lyon', "Immeubles Renaissance, traboules, pierres apparentes et plafonds à la française au pied de Fourvière, dans des rues piétonnes."],
      ['Croix-Rousse', "Anciens ateliers de canuts : très hauts plafonds, grandes fenêtres et poutres. Les pentes sont raides et les escaliers nombreux."],
      ['Part-Dieu et Confluence', "Quartiers d'affaires et immeubles récents, près de la gare et des bureaux : la clientèle pro de la semaine."],
    ],
    photo: "À Lyon, chaque quartier a sa signature : la pierre du Vieux-Lyon, les plafonds des canuts, la vue sur Fourvière ou les quais. La mettre en couverture distingue l'annonce des appartements récents, nombreux autour de la Part-Dieu.",
    menage: "À Lyon, les turnovers se jouent dans des rues piétonnes (Vieux-Lyon), sur des pentes à escaliers (Croix-Rousse) et sur des séjours d'affaires en semaine (Part-Dieu). Regrouper les logements par quartier évite de traverser la ville entre deux créneaux.",
  },
  annecy: {
    quartiers: [
      ['Vieille ville', "Maisons anciennes le long du Thiou et des canaux, rues piétonnes, petits appartements au cachet fort."],
      ['Bords du lac', "Résidences avec balcon et vue sur l'eau ou les montagnes, les plus demandées de l'été."],
      ['Rive est du lac', "Veyrier-du-Lac, Talloires : maisons et appartements plus calmes, souvent avec un extérieur et une vue."],
      ['Annecy-le-Vieux et les hauteurs', "Quartiers résidentiels, logements plus grands avec parking, une clientèle de familles."],
    ],
    photo: "À Annecy, l'annonce se vend sur la vue et la distance au lac. Un appartement de la vieille ville joue le cachet des canaux, une maison des hauteurs joue l'espace, le jardin et la vue dégagée.",
    menage: "À Annecy, la vieille ville impose des accès à pied et des parkings payants, et les rives du lac des trajets plus longs l'été. Une équipe qui tourne sur un seul secteur le samedi tient mieux son planning.",
  },
  bordeaux: {
    quartiers: [
      ['Saint-Pierre et Saint-Michel', "Le vieux Bordeaux : immeubles en pierre blonde, appartements anciens, rues étroites et souvent piétonnes."],
      ['Les Chartrons', "Anciens chais et maisons de négociants, lofts et appartements rénovés, une ambiance de village près des quais."],
      ["Triangle d'or et Quinconces", "Immeubles classiques du XVIIIe siècle, grands appartements de standing en plein centre."],
      ['La Bastide et les Bassins à flot', "Rive droite et nouveaux quartiers : immeubles récents, balcons, vue sur la Garonne ou sur les bassins."],
    ],
    photo: "À Bordeaux, la pierre blonde, les parquets et les hauts plafonds font la marque des appartements du centre ; une vue sur les quais ou la Garonne se met en couverture. Les logements neufs des Bassins à flot se vendent sur la terrasse et la lumière.",
    menage: "À Bordeaux, le centre historique est en bonne partie piéton et le stationnement difficile : le temps d'accès et le transport du linge comptent dans le tarif. Les quartiers neufs, avec parking et ascenseur, se traitent plus vite.",
  },
  roanne: {
    quartiers: [
      ['Centre-ville', "Appartements en immeubles anciens autour de l'hôtel de ville et des rues commerçantes, à pied de la gare."],
      ['Le port et les bords de Loire', "Logements près du port de plaisance et des quais, au calme."],
      ['Riorges, Mably, Le Coteau', "Communes voisines : maisons avec jardin et appartements plus récents, avec parking."],
      ['La Côte Roannaise', "Villages et maisons au milieu des vignes, gîtes et grands logements pour les familles et les groupes."],
    ],
    photo: "À Roanne, la clientèle pro cherche le pratique, les familles l'espace : un appartement du centre se vend sur la gare à pied et le bureau, une maison de la Côte Roannaise sur le jardin, la terrasse et la vue sur les vignes.",
    menage: "À Roanne, les rotations de la semaine viennent des déplacements pros, en centre-ville et près de la gare. L'été, les maisons de la Côte Roannaise demandent plus de temps : extérieurs, linge des familles et route entre deux villages.",
  },
  'les-sables-d-olonne': {
    quartiers: [
      ['Le remblai et la Grande Plage', "Appartements face à la mer dans des résidences avec balcon : les plus demandés et les plus chers."],
      ['La Chaume', "L'ancien quartier des pêcheurs, face au port : petites maisons et ruelles."],
      ['Port Olona et le centre', "Appartements près du port de plaisance et des commerces, pratiques toute l'année."],
      ["Château-d'Olonne et Olonne-sur-Mer", "Maisons avec jardin, plus au calme, près des plages et de la forêt d'Olonne."],
    ],
    photo: "Aux Sables-d'Olonne, la vue et la distance à la plage font l'annonce : balcon face au remblai, vue sur le port depuis La Chaume. Pour une maison des Olonnes, montrer le jardin et le chemin jusqu'à la mer.",
    menage: "Aux Sables-d'Olonne, l'été se joue le samedi, entre les résidences du remblai (ascenseurs et parkings saturés) et les maisons des Olonnes (jardin, terrasse, plus de linge). Regrouper les logements par secteur limite la route ce jour-là.",
  },
  nantes: {
    quartiers: [
      ['Bouffay et le centre', "Le quartier médiéval et piéton autour du château des ducs de Bretagne : appartements anciens et petites surfaces."],
      ['Graslin et Commerce', "Immeubles des XVIIIe et XIXe siècles, appartements de standing, hauts plafonds et parquet."],
      ['Île de Nantes', "Un quartier en reconversion : immeubles neufs et lofts, près des Machines de l'île."],
      ['Quartier de la gare', "Appartements pratiques à pied du TGV, pour la clientèle pro et les séjours courts."],
    ],
    photo: "À Nantes, deux styles s'opposent : l'ancien du Bouffay et de Graslin (pierre, parquet, moulures) et le neuf de l'île de Nantes (lumière, balcon, vue sur la Loire). La photo de couverture doit dire tout de suite lequel.",
    menage: "À Nantes, le Bouffay est piéton et se traite à pied ; l'île de Nantes et le quartier de la gare, plus récents, vont plus vite. La clientèle pro crée des rotations en semaine, pas seulement le week-end.",
  },
  lille: {
    quartiers: [
      ['Vieux-Lille', "Maisons et immeubles flamands en brique, rues pavées, appartements de caractère, souvent en étage."],
      ["Centre et Grand'Place", "Immeubles anciens et appartements près des commerces, de l'opéra et de la Vieille Bourse."],
      ['Euralille et les gares', "Le quartier d'affaires entre Lille-Flandres et Lille-Europe : appartements récents pour la clientèle pro et les voyageurs de passage."],
      ['Wazemmes et Vauban', "Quartiers vivants, maisons de ville en brique et appartements, près du marché de Wazemmes et de la Citadelle."],
    ],
    photo: "À Lille, la brique, les poutres et les rues pavées du Vieux-Lille font des couvertures fortes. Les appartements près des gares se vendent sur l'accès en train vers Paris, Bruxelles et Londres, à écrire en légende.",
    menage: "À Lille, les turnovers suivent deux rythmes : la semaine pour la clientèle pro près des gares, les week-ends et la Braderie pour le tourisme. Le Vieux-Lille, pavé et dense, se fait à pied.",
  },
  'le-mans': {
    quartiers: [
      ['La Cité Plantagenêt', "La vieille ville médiévale : maisons à colombages, ruelles pavées, logements de caractère."],
      ['Centre et gare', "Appartements pratiques à pied de la gare, pour les voyageurs d'affaires et les séjours courts."],
      ['Le sud, vers le circuit', "Maisons et logements proches du circuit des 24 Heures, pris d'assaut pendant les courses."],
    ],
    photo: "Au Mans, la Cité Plantagenêt donne des photos à part : colombages, pierre et ruelles. Pour un logement proche du circuit, la distance aux 24 Heures et le parking se mettent en légende de la couverture.",
    menage: "Au Mans, l'année se joue sur quelques semaines : les 24 Heures et les grandes courses remplissent tout en même temps, avec des séjours de groupe et beaucoup de linge. L'équipe se réserve des mois à l'avance.",
  },
  toulouse: {
    quartiers: [
      ['Capitole et Carmes', "Le cœur historique en brique rose : appartements anciens, poutres, hauts plafonds, rues piétonnes."],
      ['Saint-Cyprien', "Sur la rive gauche, un quartier vivant face à la Garonne : appartements anciens et vue sur les quais."],
      ['Matabiau et Compans-Caffarelli', "Près de la gare et du quartier d'affaires : appartements récents pour la clientèle pro."],
      ["Blagnac et l'ouest", "Autour de l'aéroport et de l'aéronautique : logements récents avec parking, séjours de travail en semaine."],
    ],
    photo: "À Toulouse, la brique rose et les poutres du centre font les plus belles couvertures ; une vue sur la Garonne ou le Capitole se place en tête. Près de l'aéroport, la clientèle de l'aéronautique cherche le bureau, le parking et le calme.",
    menage: "À Toulouse, la clientèle pro de l'aéronautique crée des séjours en semaine, côté Blagnac et gare ; le centre, piéton et sans stationnement, demande plus de temps d'accès.",
  },
  tours: {
    quartiers: [
      ['Vieux-Tours et place Plumereau', "Maisons à pans de bois et ruelles, appartements anciens au cœur de la vie du soir."],
      ['La cathédrale et le centre', "Immeubles en tuffeau, appartements bourgeois, au calme près de la cathédrale Saint-Gatien."],
      ['La gare et les Prébendes', "Quartier résidentiel près de la gare et du jardin des Prébendes, pratique pour les séjours courts."],
      ['Les bords de Loire', "Appartements avec vue sur le fleuve, point de départ vers les châteaux."],
    ],
    photo: "À Tours, le tuffeau blanc, les pans de bois et la Loire font l'identité des logements. Beaucoup de voyageurs viennent pour les châteaux : la distance aux châteaux et à la gare se met en légende.",
    menage: "À Tours, le Vieux-Tours est piéton et animé tard : prévoir l'accès et le bruit de la place Plumereau dans les consignes. Les séjours courts des visiteurs des châteaux rapprochent les rotations au printemps et en été.",
  },
  cannes: {
    quartiers: [
      ['La Croisette', "Résidences et appartements face à la mer, entre le Palais des Festivals et la pointe, les plus demandés pendant les salons."],
      ['Le Suquet', "La vieille ville sur la colline : ruelles en pente, maisons anciennes et vue sur la baie."],
      ["Centre et rue d'Antibes", "Appartements bourgeois à quelques rues de la mer, à pied du Palais."],
      ['La Californie et Super-Cannes', "Les hauteurs : villas et grands appartements avec terrasse et vue dégagée sur la mer."],
    ],
    photo: "À Cannes, la clientèle des salons et du Festival veut voir un logement de standing et la distance au Palais ; celle de l'été veut la mer. Une terrasse avec vue sur la baie se met en couverture, la marche jusqu'au Palais en légende.",
    menage: "À Cannes, les salons enchaînent des séjours courts d'une clientèle pro très exigeante, avec des arrivées en milieu de semaine. Le centre et la Croisette sont saturés pendant les événements : prévoir l'accès et le stationnement dans le planning.",
  },
  strasbourg: {
    quartiers: [
      ['La Grande Île', "Le centre historique classé par l'Unesco, autour de la cathédrale : immeubles anciens, poutres, petites surfaces."],
      ['La Petite France', "Maisons à colombages au bord de l'Ill et ruelles pavées : les logements les plus photographiés."],
      ['La Neustadt', "Le quartier allemand de la fin du XIXe siècle : grands appartements, hauts plafonds, larges avenues."],
      ['Le quartier européen', "Près du Parlement européen et du Conseil de l'Europe : appartements récents pour la clientèle des institutions."],
    ],
    photo: "À Strasbourg, les colombages et la cathédrale font la couverture idéale. En décembre, les voyageurs du marché de Noël cherchent l'ambiance (poutres, plaid, lumières chaudes) et la distance à pied jusqu'aux marchés.",
    menage: "À Strasbourg, décembre concentre les rotations du marché de Noël, et les sessions du Parlement européen remplissent la semaine côté quartier européen. La Grande Île est piétonne : prévoir les accès et le portage du linge.",
  },
  nice: {
    quartiers: [
      ['Le Vieux-Nice', "Ruelles étroites, immeubles anciens aux façades colorées, appartements souvent en étage sans ascenseur."],
      ['La Promenade des Anglais', "Résidences face à la mer, balcons et vue sur la baie des Anges."],
      ['Le port', "Quartier vivant autour du port Lympia, immeubles à l'italienne et appartements rénovés."],
      ['Cimiez et les collines', "Hauteurs résidentielles : villas, grands appartements bourgeois et jardins, plus au calme."],
    ],
    photo: "À Nice, la mer et les façades colorées font la couverture. Un appartement du Vieux-Nice se vend sur le cachet et l'emplacement, une résidence de la Promenade sur le balcon et la vue sur la baie des Anges.",
    menage: "À Nice, le Vieux-Nice est piéton et souvent sans ascenseur, la Promenade et le port sont saturés l'été. Une équipe qui regroupe ses logements par quartier tient mieux les arrivées du samedi et les séjours courts du Carnaval.",
  },
  marseille: {
    quartiers: [
      ['Le Vieux-Port et le Panier', "Le cœur historique : immeubles anciens, ruelles en pente du Panier, vue sur le port."],
      ['La Corniche et les Catalans', "Appartements et maisons face à la mer, vue sur les îles du Frioul."],
      ['Endoume et le Roucas-Blanc', "Quartiers résidentiels sur les hauteurs : maisons, terrasses et vues sur la rade."],
      ['Les Goudes et les calanques', "Au sud, cabanons et maisons de pêcheurs au bord des calanques, isolés et très recherchés l'été."],
    ],
    photo: "À Marseille, la mer et la lumière font tout : une terrasse avec vue sur la rade ou sur le Vieux-Port se met en couverture. Un logement du Panier se vend sur son caractère et la marche jusqu'au port.",
    menage: "À Marseille, les distances sont longues entre le centre, la Corniche et les quartiers sud, et le stationnement difficile : regrouper les logements par secteur et compter le temps de route. L'été, les logements près de la mer demandent plus de soin aux sols et aux douches.",
  },
  montpellier: {
    quartiers: [
      ["L'Écusson", "Le centre historique piéton : hôtels particuliers, immeubles anciens, appartements aux hauts plafonds."],
      ['Antigone', "Immeubles néoclassiques des années 1980, appartements pratiques entre le centre et le Lez."],
      ['Port Marianne', "Quartier récent au bord du Lez : immeubles contemporains, balcons, parkings."],
      ['Les Beaux-Arts et Boutonnet', "Quartiers résidentiels près du centre, maisons de ville et appartements, prisés des familles et des étudiants."],
    ],
    photo: "À Montpellier, la pierre blonde de l'Écusson et l'architecture moderne de Port Marianne donnent deux annonces très différentes ; la proximité du tram et des plages se met en légende.",
    menage: "À Montpellier, l'Écusson est piéton et le stationnement rare : l'accès se fait à pied avec le linge. Port Marianne et Antigone, avec parking et ascenseur, se traitent plus vite. Hors été, la clientèle pro et étudiante remplit la semaine.",
  },
  rennes: {
    quartiers: [
      ['Le centre historique', "Maisons à pans de bois autour de la place Sainte-Anne et du Parlement de Bretagne, appartements de caractère."],
      ['Le Thabor et Saint-Hélier', "Quartiers résidentiels bourgeois près du parc du Thabor, grands appartements et maisons."],
      ['La gare et EuroRennes', "Le quartier d'affaires en renouvellement autour de la gare : appartements récents pour la clientèle pro."],
    ],
    photo: "À Rennes, les pans de bois du centre et le parc du Thabor donnent des photos à part. Près de la gare, la clientèle pro cherche le bureau, le wifi et l'accès au TGV, à écrire en légende.",
    menage: "À Rennes, la clientèle pro et étudiante remplit la semaine, et les grands événements comme les Transmusicales de décembre concentrent les rotations. Le centre historique est en grande partie piéton.",
  },
  bayonne: {
    quartiers: [
      ['Le Grand Bayonne', "Autour de la cathédrale : immeubles anciens à colombages et volets colorés, rues piétonnes."],
      ['Le Petit Bayonne', "Entre la Nive et l'Adour, le quartier animé des quais et du Musée basque, appartements anciens."],
      ['Saint-Esprit', "Sur la rive droite de l'Adour, autour de la gare : appartements pratiques, quartier en rénovation."],
    ],
    photo: "À Bayonne, les façades à colombages et les volets rouges ou verts au bord de la Nive font la couverture. Pendant les Fêtes de Bayonne, les voyageurs cherchent la proximité du centre : à écrire en légende.",
    menage: "À Bayonne, les Fêtes de juillet remplissent tout en même temps, avec des groupes et beaucoup de linge ; le reste de l'année, la clientèle va et vient vers la côte. Les deux quartiers historiques sont piétons par endroits.",
  },
  biarritz: {
    quartiers: [
      ['La Grande Plage et le centre', "Appartements de standing face à l'océan, près du casino et de l'hôtel du Palais."],
      ['Le Port des Pêcheurs', "Petites maisons et appartements au-dessus du port et du Rocher de la Vierge, vues sur l'océan."],
      ['La Côte des Basques', "Au pied des falaises, le spot de surf : appartements avec vue, clientèle sportive."],
      ['Les quartiers résidentiels', "Villas basques et maisons avec jardin, plus au calme, à quelques minutes des plages."],
    ],
    photo: "À Biarritz, l'océan fait la couverture : vue sur la Grande Plage, la Côte des Basques ou le Rocher de la Vierge. Une villa basque se vend sur son architecture (colombages, volets) et son jardin.",
    menage: "À Biarritz, l'été et les grands week-ends saturent le centre et le stationnement. Les surfeurs rapportent du sable et des combinaisons mouillées : prévoir les sols, les douches et un coin de séchage dans chaque prestation.",
  },
  arcachon: {
    quartiers: [
      ["La Ville d'Hiver", "Villas du XIXe siècle dans les pins, maisons de caractère avec jardin, sur les hauteurs."],
      ["La Ville d'Été", "Le front de mer et le centre : appartements près de la plage, de la jetée Thiers et des commerces."],
      ['Le Moulleau', "Quartier village au sud, près des plages et de la dune du Pilat : maisons et petites résidences."],
    ],
    photo: "À Arcachon, une villa de la Ville d'Hiver se vend sur son architecture et ses pins, un appartement de la Ville d'Été sur la plage à pied. La lumière du bassin en fin de journée fait de très belles photos extérieures.",
    menage: "À Arcachon, la saison est courte et dense, avec des arrivées le samedi en juillet et août. Les villas de la Ville d'Hiver demandent du temps (jardins, terrasses, grands volumes de linge), et le sable s'invite dans chaque logement l'été.",
  },
  'la-rochelle': {
    quartiers: [
      ['Le Vieux-Port et le centre', "Arcades, hôtels particuliers et immeubles anciens autour des tours du Vieux-Port, rues piétonnes."],
      ['Les Minimes', "Le quartier du port de plaisance et de l'université : résidences récentes, balcons, vue sur les bateaux."],
      ['Saint-Nicolas et le Gabut', "Quartier vivant près de la gare et de l'Aquarium : maisons de ville et logements colorés du Gabut."],
    ],
    photo: "À La Rochelle, les tours du Vieux-Port et les arcades font la couverture ; aux Minimes, c'est la vue sur le port de plaisance. La marche jusqu'au Vieux-Port et la proximité de l'île de Ré se mettent en légende.",
    menage: "À La Rochelle, l'été et les Francofolies concentrent les rotations. Le centre historique est en partie piéton et le stationnement difficile ; les résidences des Minimes, avec parking, se traitent plus vite.",
  },
  colmar: {
    quartiers: [
      ['La Petite Venise', "Maisons à colombages colorées au bord de la Lauch : le quartier le plus photographié."],
      ['La vieille ville', "Autour de la collégiale Saint-Martin et du quartier des Tanneurs : immeubles anciens, appartements de caractère."],
      ['Les villages de la route des vins', "Eguisheim, Kaysersberg, Riquewihr : gîtes et maisons pour les familles, à quelques kilomètres."],
    ],
    photo: "À Colmar, les colombages et les canaux de la Petite Venise font la couverture. En décembre, les voyageurs des marchés de Noël cherchent l'ambiance : poutres, lumières chaudes, vue sur les maisons illuminées.",
    menage: "À Colmar, décembre concentre la demande avec les marchés de Noël, puis l'été sur la route des vins. La vieille ville est piétonne et saturée en fin d'année : prévoir l'accès et le stationnement.",
  },
  menton: {
    quartiers: [
      ['La vieille ville', "Ruelles en escaliers et façades ocre autour de la basilique Saint-Michel, vue sur la mer."],
      ['Garavan', "Quartier résidentiel près de la frontière italienne : villas, jardins et vue sur la baie."],
      ['Le front de mer et le centre', "Résidences et appartements le long de la promenade du Soleil, près des plages."],
    ],
    photo: "À Menton, les façades ocre de la vieille ville et la mer font la couverture. La douceur de l'hiver attire une clientèle de séjours longs, qui regarde la terrasse, le soleil et le calme.",
    menage: "À Menton, la Fête du Citron de février concentre les rotations d'hiver, la plage celles de l'été. La vieille ville est en escaliers : prévoir le portage du linge et du matériel.",
  },
  avignon: {
    quartiers: [
      ['Intra-muros', "Dans les remparts : hôtels particuliers, maisons anciennes et appartements autour du palais des Papes, rues étroites."],
      ['La rue des Teinturiers', "Rue pavée au bord de la Sorgue, roues à aubes et platanes, logements de caractère."],
      ['Hors des remparts et Villeneuve', "Maisons avec jardin et parking hors des murs ; de l'autre côté du Rhône, Villeneuve-lès-Avignon offre la vue sur le palais."],
    ],
    photo: "À Avignon, la pierre, les poutres et une vue sur le palais des Papes ou les remparts font la couverture. Hors des remparts, le jardin et le temps de marche jusqu'au centre se mettent en légende.",
    menage: "À Avignon, le Festival de juillet remplit tout en même temps, souvent pour plusieurs nuits d'affilée. Intra-muros, les rues sont étroites et le stationnement presque impossible : l'accès se fait à pied avec le linge.",
  },
  'aix-en-provence': {
    quartiers: [
      ['Le centre historique', "Hôtels particuliers, fontaines et immeubles en pierre autour du cours Mirabeau, appartements aux plafonds hauts."],
      ['Le quartier Mazarin', "Rues droites du XVIIe siècle au sud du cours Mirabeau : appartements bourgeois, au calme."],
      ['Les environs et la campagne aixoise', "Mas, bastides et maisons avec piscine dans la campagne, vers la Sainte-Victoire."],
    ],
    photo: "À Aix-en-Provence, la pierre blonde, les volets et les fontaines du centre font la couverture ; un mas de la campagne se vend sur la piscine, le jardin et la vue sur la Sainte-Victoire.",
    menage: "À Aix-en-Provence, le centre est piéton et le stationnement difficile, la campagne demande de la route et l'entretien des extérieurs. Le Festival d'art lyrique de juillet concentre les rotations d'été.",
  },
  ajaccio: {
    quartiers: [
      ['La vieille ville', "Autour de la citadelle et de la maison Bonaparte : immeubles anciens aux façades colorées, appartements en étage."],
      ['Le centre et le cours Napoléon', "Appartements des immeubles du XIXe siècle, près du port et du marché."],
      ['La route des Sanguinaires', "Résidences et villas face à la mer jusqu'aux îles Sanguinaires, plages et couchers de soleil."],
    ],
    photo: "À Ajaccio, la mer fait la couverture : vue sur le golfe ou sur les îles Sanguinaires au coucher du soleil. En vieille ville, le cachet des façades et la proximité du port se mettent en légende.",
    menage: "À Ajaccio, la saison est courte et dense, avec des arrivées qui suivent les bateaux et les avions. La route des Sanguinaires est longue et chargée l'été : regrouper les logements par secteur.",
  },
  meaux: {
    quartiers: [
      ['La cité épiscopale et le centre', "Autour de la cathédrale Saint-Étienne et des remparts : appartements anciens, rues commerçantes, tout à pied."],
      ['Les bords de Marne et le Marché', "De part et d'autre de la Marne : immeubles et maisons de ville près des quais et du marché."],
      ['La gare', "Appartements récents et anciens autour de la gare, pratiques pour la clientèle qui travaille à Paris."],
      ['Les quartiers résidentiels', "Maisons avec jardin et parking sur les hauteurs et en périphérie, recherchées par les familles en route vers Disneyland Paris."],
    ],
    photo: "À Meaux, la cathédrale et la cité épiscopale font les plus belles couvertures. Pour une maison familiale, le jardin, les couchages et la route vers Disneyland Paris se mettent en avant.",
    menage: "À Meaux, les familles de Disneyland Paris remplissent les vacances scolaires et les week-ends, la clientèle pro la semaine. Les maisons de périphérie demandent plus de linge et l'entretien des extérieurs.",
  },
  'saint-raphael': {"quartiers":[["Le centre et le Veillat","Entre le vieux port, la basilique et la plage du Veillat : tout se fait à pied."],["Santa Lucia","Autour du grand port de plaisance : appartements avec vue sur la mer et les bateaux."],["Boulouris et Le Dramont","Quartiers résidentiels au bord des criques : villas et petites résidences dans les pins."],["Agay","Une baie abritée au pied de l'Esterel, prisée des familles et des plongeurs."]],"photo":"À Saint-Raphaël, la mer et les roches rouges de l'Esterel font la couverture. Au centre, indique la distance à la plage du Veillat ; à Agay et au Dramont, montre la crique la plus proche.","menage":"À Saint-Raphaël, les logements s'étirent le long de la côte, du centre jusqu'à Agay. L'été, le temps de trajet entre deux ménages compte autant que le ménage : précise bien le secteur."},
  frejus: {"quartiers":[["Le centre ancien","Autour de la cathédrale et de la place Formigé : ruelles, façades colorées, appartements de caractère."],["Fréjus-Plage","Le front de mer : appartements proches du sable et des restaurants."],["Port-Fréjus","Un port de plaisance entouré de résidences récentes, très demandé l'été."],["Saint-Aygulf","Au sud de la commune, entre plages, criques et étangs de Villepey : villas et résidences de vacances."]],"photo":"À Fréjus, la plage et le port font la couverture l'été ; dans le centre ancien, ce sont les façades colorées et les vieilles pierres. Écris en légende combien de minutes séparent le logement du sable.","menage":"À Fréjus, beaucoup de logements sont dans des résidences de vacances, avec badges, digicodes et parkings privés. Règle l'accès de l'équipe avant la saison, pas un samedi d'août."},
  hyeres: {"quartiers":[["La vieille ville","Ruelles médiévales au-dessus de la place Massillon : maisons étroites et appartements anciens."],["La presqu'île de Giens","Entre deux bras de sable : villas, criques et embarquement pour Porquerolles à la Tour Fondue."],["Le port et Hyères-Plage","Port de plaisance, plages et résidences, proches de l'aéroport."],["L'Almanarre","Une longue plage à l'ouest de la presqu'île, connue des amateurs de windsurf et de kitesurf."]],"photo":"À Hyères, le bleu de la presqu'île et des îles fait la couverture. Près de la Tour Fondue, indique la distance à l'embarcadère ; dans la vieille ville, montre les pierres et les ruelles fleuries.","menage":"À Hyères, un logement de la vieille ville et une villa de Giens ne se préparent pas pareil : escaliers et rues étroites d'un côté, sable et extérieurs de l'autre. Donne le quartier dès le premier message."},
  'cagnes-sur-mer': {"quartiers":[["Le Haut-de-Cagnes","Village médiéval perché autour du château Grimaldi : maisons anciennes et vues sur la mer."],["Le Cros-de-Cagnes","L'ancien village de pêcheurs, face à la mer : le secteur le plus demandé l'été."],["Le centre-ville","Commerces, marché et gare : pratique pour rayonner vers Nice et Antibes en train."],["Les Collettes","Quartier résidentiel autour du domaine Renoir et de ses oliviers."]],"photo":"À Cagnes-sur-Mer, choisis ton camp : la mer au Cros, ou les vieilles pierres et la vue au Haut-de-Cagnes. La première photo doit dire tout de suite lequel des deux.","menage":"À Cagnes-sur-Mer, le village du haut se rejoint à pied ou presque, alors que le Cros est facile d'accès hors saison. L'été, le stationnement en bord de mer se prévoit."},
  'le-havre': {"quartiers":[["Le centre reconstruit","Autour de l'hôtel de ville et de l'avenue Foch : les appartements Perret, clairs et spacieux."],["Saint-François","L'ancien quartier des pêcheurs, entre les bassins : restaurants et petits immeubles."],["La plage et Saint-Vincent","Près des cabanes et du front de mer, à la limite de Sainte-Adresse : le plus demandé l'été."],["Les Docks et la gare","Un quartier rénové, proche des trains et des équipements : pratique pour les séjours professionnels."]],"photo":"Au Havre, la lumière est ton meilleur atout : ouvre tout, photographie les grandes fenêtres et le béton clair de Perret. Près de la plage, indique le temps de marche jusqu'aux galets.","menage":"Au Havre, la semaine est professionnelle et le week-end touristique. Une équipe qui accepte le vendredi soir et le dimanche te fera gagner des réservations."},
  'aix-les-bains': {"quartiers":[["Le centre et les thermes","Autour du casino et de l'hôtel de ville : anciens palaces, commerces et appartements pour les curistes."],["Le Grand Port","Le bord du lac, avec ses quais, ses restaurants et ses bateaux : très demandé l'été."],["Le Sierroz et le petit port","Entre le centre et les plages : résidences et campings, une clientèle de familles."],["Les hauteurs","Vers le Revard : maisons avec vue sur le lac, au calme."]],"photo":"À Aix-les-Bains, le lac fait la couverture dès qu'on l'aperçoit. Au centre, joue la carte Belle Époque : hauts plafonds, parquet, balcon en fer forgé.","menage":"À Aix-les-Bains, un curiste reste trois semaines et un vacancier trois nuits. Prévois deux formules avec ton équipe : l'entretien chaque semaine et la remise en état rapide."},
  blois: {"quartiers":[["Le château et le centre","Rues piétonnes et escaliers au pied du château : appartements anciens, proches de tout."],["Le Puits-Châtel","Le vieux Blois, autour de la cathédrale : ruelles, maisons à pans de bois et cours."],["Vienne","Sur l'autre rive de la Loire : maisons de ville, belle vue sur les façades et accès direct aux vélos."],["La gare","À quelques minutes du château : pratique pour les voyageurs sans voiture."]],"photo":"À Blois, un bout de Loire, un toit d'ardoise ou une poutre suffit à raconter le séjour. Mets en légende la distance au château et à Chambord.","menage":"À Blois, le centre ancien est fait de rues piétonnes et d'escaliers. Vérifie où l'équipe peut se garer, et compte le portage du linge dans le temps."},
  'la-ciotat': {"quartiers":[["Le vieux port","Ruelles, terrasses et façades colorées face aux chantiers : petits appartements de caractère."],["Les plages","Autour de l'avenue de la plage : résidences proches du sable, pour les familles."],["Le Mugel et Figuerolles","Au pied du Bec de l'Aigle, à deux pas des calanques : peu de logements, très demandés."],["Saint-Jean et Fontsainte","À l'est, vers Les Lecques : quartiers résidentiels avec villas et petites plages."]],"photo":"À La Ciotat, le Bec de l'Aigle et les calanques font la couverture. Sur le vieux port, ouvre la fenêtre et cadre les bateaux ; près des plages, indique les minutes à pied.","menage":"À La Ciotat, l'été est familial et l'hiver est tenu par les équipes des chantiers navals. Une même équipe peut donc travailler toute l'année : c'est un bon argument pour négocier."},
  'valence-drome': {"quartiers":[["Le Vieux Valence","Autour de la cathédrale et de la Maison des Têtes : ruelles, places et appartements anciens."],["Le champ de Mars et les boulevards","Entre le kiosque Peynet et le parc Jouvet : grands immeubles clairs, proches de tout."],["La gare et Victor-Hugo","Pratique pour les trains et les séjours professionnels."],["Le plateau de Lautagne","Au sud, un pôle d'entreprises proche de l'autoroute : une clientèle en mission."]],"photo":"À Valence, une terrasse au soleil ou une vue sur les falaises de Crussol fait la différence. Pour les voyageurs d'étape, écris en légende la distance à l'autoroute et si le parking est fermé.","menage":"À Valence, l'été ressemble à un relais : beaucoup de voyageurs pour une seule nuit. Demande à l'équipe si elle peut passer tous les jours en juillet et en août."},
  'les-deux-alpes': {"quartiers":[["Le centre de la station","Le long de l'avenue de la Muzelle : commerces, remontées et la plupart des appartements."],["Les Crêtes et l'entrée de la station","Côté Mont-de-Lans : résidences au pied des pistes faciles, pour les familles."],["Le village et la Vallée Blanche","Côté Vénosc : chalets et résidences plus calmes, avec vue sur la Muzelle."],["Vénosc et Mont-de-Lans","Les villages d'origine : maisons de pierre, plus d'espace et une ambiance de montagne."]],"photo":"Aux Deux Alpes, la montagne fait la couverture : cadre la fenêtre ou le balcon avec les sommets. En deuxième photo, montre où l'on range les skis.","menage":"Aux Deux Alpes, presque tous les logements changent de voyageurs le samedi. Une équipe réservée à la dernière minute n'existe pas en février : cale la saison dès l'automne."},
  agde: {"quartiers":[["Le Cap d'Agde","La station et son port : résidences, commerces et plages, l'essentiel des locations."],["Le Grau d'Agde","L'embouchure de l'Hérault, avec ses quais et sa plage : une ambiance de village, très familiale."],["Le centre ancien","Maisons de basalte autour de la cathédrale Saint-Étienne : logements de caractère, plus calmes."],["La Tamarissière","Sur l'autre rive de l'Hérault : une pinède et une grande plage naturelle."]],"photo":"À Agde, précise tout de suite le secteur : le Cap, le Grau ou le centre ancien. Au Cap, la vue et la piscine font la couverture ; en ville, c'est la pierre noire et la fraîcheur des maisons.","menage":"Au Cap d'Agde, tout se joue le samedi en juillet et en août. Donne à l'équipe le nom de la résidence, le code et la place de parking : c'est là que se perd le temps."},
  'porto-vecchio': {"quartiers":[["La citadelle et la haute ville","Ruelles, restaurants et bastions au-dessus du golfe : appartements anciens, animés le soir."],["La marine","Autour du port de plaisance : appartements pratiques, à pied des bateaux et des commerces."],["Palombaggia","La côte sud, entre pins parasols et rochers rouges : villas très demandées."],["Santa Giulia","Une lagune aux eaux peu profondes : villas et résidences pour les familles."]],"photo":"À Porto-Vecchio, la piscine et la mer font la couverture, mais tout le monde les a. Montre aussi la terrasse au petit déjeuner et écris le temps de trajet jusqu'à la plage.","menage":"À Porto-Vecchio, les villas sont grandes et les routes chargées l'été. Réserve ton équipe avant mars et demande-lui qui s'occupe de la piscine et du jardin."},
  anglet: {"quartiers":[["La Chambre d'Amour","Le quartier des surfeurs, face à l'océan et au phare de Biarritz : très demandé toute l'année."],["Chiberta","Pins, golf et villas, à deux pas des plages : idéal pour les familles."],["Les Cinq Cantons","Le cœur de la ville, avec son marché et ses commerces : pratique et plus abordable."],["Blancpignon et la Barre","Au nord, vers l'embouchure de l'Adour : résidences proches de la forêt et des plages."]],"photo":"À Anglet, la lumière et la simplicité font tout : bois clair, blanc, une planche contre un mur. Si l'océan se voit, mets-le en couverture ; sinon, écris les minutes à pied.","menage":"À Anglet, le sable et l'humidité sont ton quotidien. Prévois avec l'équipe un vrai temps d'aération et un passage sur les joints au moins une fois par mois."},
  capbreton: {"quartiers":[["Le port","Face à Hossegor : résidences, restaurants et vente de poisson à quai."],["Le front de mer et la Savane","Appartements proches de l'estacade et des plages surveillées."],["Le centre-bourg","Autour de l'église et du marché : maisons landaises et commerces à pied."],["La Pointe","Au sud, entre dunes et forêt : plages plus sauvages et logements au calme."]],"photo":"À Capbreton, montre l'esprit landais : bois, volets colorés, pins et vélos. Près du port, cadre les bateaux ; ailleurs, indique le temps à vélo jusqu'à la plage.","menage":"À Capbreton, beaucoup de logements sont des maisons avec jardin. Mets-toi d'accord avec l'équipe sur ce qui est compris dehors : terrasse, barbecue, douche extérieure."},
  dunkerque: {"quartiers":[["Malo-les-Bains","La digue, la plage et les villas Belle Époque : le secteur le plus demandé."],["Le centre","Autour du beffroi et de la place Jean-Bart : commerces, gare et appartements reconstruits."],["La Citadelle et les bassins","Entre port de plaisance et musées : quartiers rénovés, proches de tout."],["Rosendaël","Maisons de ville à deux pas de Malo : plus d'espace et un quartier de familles."]],"photo":"À Dunkerque, la digue de Malo et ses villas racontent tout en une photo. Pour les équipes de chantier, montre plutôt le parking, les lits séparés et la cuisine.","menage":"À Dunkerque, ton année a deux visages : la mer le week-end, les chantiers en semaine. Pendant le carnaval, bloque ton équipe à l'avance et prévois une heure de plus."},
  'saint-nazaire': {"quartiers":[["Le centre-ville","Avenues reconstruites, commerces et gare : pratique pour les séjours professionnels."],["Le Petit Maroc et le port","Entre les bassins et l'estuaire, près de la base sous-marine : l'ambiance maritime."],["Le front de mer","Promenade, plages et belles maisons : le plus demandé l'été."],["Saint-Marc-sur-Mer","La plage de Monsieur Hulot, à l'ouest : maisons et criques, une clientèle de vacances."]],"photo":"À Saint-Nazaire, choisis ta clientèle : la mer pour l'été, le côté pratique pour les missions. Deux annonces bien faites valent mieux qu'une photo de couverture qui hésite.","menage":"À Saint-Nazaire, un logement peut être plein toute l'année grâce aux chantiers. Propose à l'équipe un passage fixe chaque semaine, plus simple qu'un ménage à chaque départ."},
  albi: {"quartiers":[["La cité épiscopale","Autour de la cathédrale et du palais de la Berbie : ruelles de brique, le plus demandé."],["Le Vieil Alby","Maisons à pans de bois, places et restaurants : des appartements de charme."],["La Madeleine","Sur la rive droite, avec la plus belle vue sur la ville : plus calme, à pied du centre."],["La gare et le quartier des Mines","Pratique pour les étudiants, les stages et les séjours professionnels."]],"photo":"À Albi, un mur de brique, une poutre ou un bout de cathédrale suffit à donner envie. Prends la photo en fin de journée, quand le rouge ressort.","menage":"À Albi, le centre ancien est piéton et les séjours sont courts. Cherche une équipe qui travaille déjà dans le quartier : elle sait où se garer et connaît les escaliers."},
  villeurbanne: {"quartiers":[["Les Gratte-Ciel","Le centre de Villeurbanne, architecture des années 1930, métro et commerces."],["Charpennes et Tonkin","Aux portes du parc de la Tête d'Or et de la Part-Dieu : le plus demandé."],["La Doua et Croix-Luizet","Le campus et ses laboratoires : étudiants, chercheurs et tramway."],["Grandclément et Cusset","Quartiers plus calmes à l'est, bien reliés à Lyon : des prix plus doux."]],"photo":"À Villeurbanne, l'emplacement se vend en minutes : métro, Part-Dieu, campus. Mets une belle pièce à vivre en couverture et le plan de transport dans la description.","menage":"À Villeurbanne, les équipes de Lyon se déplacent facilement. Compare le prix au passage et demande un créneau fixe entre 11 h et 16 h, le plus disputé de la semaine."},
  cholet: {"quartiers":[["Le centre et la place Travot","Commerces, restaurants et immeubles en pierre : tout se fait à pied."],["Les Halles et la gare","Pratique pour les séjours professionnels et les arrivées en train."],["Le parc de Moine","Au bord de la rivière : promenades et maisons au calme."],["Ribou","Autour du lac, au sud-est : nature, nautisme et logements pour les familles."]],"photo":"À Cholet, les familles cherchent de la place : montre les lits, la table et le jardin. Et mets la distance au Puy du Fou là où on la voit tout de suite.","menage":"À Cholet, pendant la saison du Puy du Fou, les logements familiaux tournent vite. Compte le nombre de lits plutôt que la surface pour fixer le tarif avec l'équipe."},
  biscarrosse: {"quartiers":[["Biscarrosse-Plage","Face à l'océan : résidences, villas et commerces de vacances, le plus demandé l'été."],["Le bourg","La vie toute l'année, avec marché et services : maisons plus abordables."],["Navarrosse et Ispe","Au bord du grand lac : plages calmes, bateaux et familles."],["Le lac Nord et Port Maguide","Nautisme et couchers de soleil : maisons dans les pins."]],"photo":"À Biscarrosse, dis tout de suite si tu es côté océan, côté lac ou au bourg. Une terrasse sous les pins en fin de journée fait une très belle couverture.","menage":"À Biscarrosse, la plage, le bourg et les lacs sont éloignés les uns des autres. Choisis une équipe qui travaille déjà dans ton secteur, surtout le samedi en été."},
  arles: {"quartiers":[["L'Hauture","La colline des arènes et du théâtre antique : ruelles, vues et logements de caractère."],["La Roquette","L'ancien quartier des bateliers, près du Rhône : petites maisons et ambiance de village."],["Le centre et la place du Forum","Cafés, musées et boutiques : le plus pratique sans voiture."],["Trinquetaille","Sur l'autre rive du Rhône : plus calme, avec un stationnement plus facile."]],"photo":"À Arles, tes voyageurs aiment l'image : soigne la lumière et évite le grand-angle qui déforme. Une fenêtre ouverte sur les toits suffit souvent en couverture.","menage":"À Arles, l'été se joue pendant les Rencontres. Demande à ton équipe ses disponibilités pour début juillet avant d'ouvrir ton calendrier."},
  'saint-remy-de-provence': {"quartiers":[["Le centre ancien","À l'intérieur des boulevards : placettes, galeries et maisons de village."],["Les boulevards","Cafés, platanes et marché : tout à pied, avec un peu plus d'animation."],["Vers Glanum et Saint-Paul de Mausole","Au sud, au pied des Alpilles : villas au calme et départs de randonnée."],["La plaine et les mas","Autour de la ville : grandes propriétés avec piscine et jardin."]],"photo":"À Saint-Rémy, tes voyageurs comparent de belles maisons entre elles. Montre l'ombre, la table dehors et la vue sur les Alpilles avant les chambres.","menage":"À Saint-Rémy, un mas demande souvent une équipe de deux ou trois personnes. Fais préciser dans le devis qui s'occupe du linge, de la piscine et des extérieurs."},
  'sainte-maxime': {"quartiers":[["Le centre et le port","Marché couvert, ruelles piétonnes et navettes vers Saint-Tropez : tout à pied."],["La Croisette","À l'ouest, face au golfe : villas et résidences proches de la plage."],["La Nartelle","À l'est, la grande plage de sable : très demandée par les familles."],["Les Issambres, juste à côté","Criques et villas en direction de Roquebrune : plus de calme, voiture utile."]],"photo":"À Sainte-Maxime, la vue sur le golfe est ton meilleur argument. Prends-la en fin de journée, quand Saint-Tropez s'éclaire en face.","menage":"À Sainte-Maxime, les samedis d'été sont pris très tôt. Réserve ton équipe en hiver et propose des arrivées en semaine si tu peux."},
  'thonon-les-bains': {"quartiers":[["Le port de Rives","Au bord du lac, relié au centre par le funiculaire : restaurants, bateaux et vue."],["Le centre-ville","Rues piétonnes, belvédère et commerces : pratique toute l'année."],["Ripaille et Vongy","Château, forêt et plages à l'est : idéal pour les familles."],["Les thermes et la Versoie","Près du parc thermal : apprécié des curistes, au calme."]],"photo":"À Thonon, mets le Léman en premier si tu le vois. Sinon, montre la terrasse et écris le temps à pied jusqu'au port ou au funiculaire.","menage":"À Thonon, tes voyageurs changent avec les saisons. Choisis une équipe capable de passer pour une seule nuit comme pour un ménage en cours de cure."},
  'bourg-saint-maurice': {"quartiers":[["Le bourg","Grande rue, gare et funiculaire : des prix plus doux et la vie toute l'année."],["Arc 1600","À l'arrivée du funiculaire : ambiance familiale, facile sans voiture."],["Arc 1800","La plus grande des stations : commerces, animations et beaucoup de studios."],["Arc 1950 et Arc 2000","En altitude, au pied des pistes : très demandées en plein hiver."]],"photo":"À Bourg-Saint-Maurice, dis dès la première légende si tu es au bourg ou en station. Le temps jusqu'au funiculaire ou aux pistes compte plus que la surface.","menage":"Aux Arcs, le samedi de février se prépare en septembre. Fixe avec l'équipe l'heure de départ des voyageurs et le nombre de logements qu'elle fait avant le tien."},
  gerardmer: {"quartiers":[["Le centre et le lac","Commerces, cinéma et promenade : le plus demandé pendant le festival."],["Les rives du lac","Appartements et villas avec vue : rares et vite réservés l'été."],["La Mauselaine","Près des pistes de ski : pratique en hiver pour les familles."],["Les Xettes et les hauteurs","Chalets isolés avec vue : pour les groupes et les amoureux de nature."]],"photo":"À Gérardmer, un chalet se loue sur l'ambiance : feu allumé, plaids, neige dehors. Garde aussi une série d'été avec le lac pour ne pas vendre une seule saison.","menage":"À Gérardmer, les chalets de groupe demandent une demi-journée. Fais chiffrer à part le bain nordique, les draps et l'évacuation des cendres."},
  tarbes: {"quartiers":[["Le centre et la place de Verdun","Commerces, restaurants et arrêts de bus : le plus pratique."],["Autour du jardin Massey","Belles maisons et immeubles calmes, à deux pas du centre."],["Le quartier du haras","Au cœur d'Equestria et des grands rendez-vous de l'été."],["La gare et l'Arsenal","Trains, bureaux et cinéma dans l'ancien site industriel : idéal pour les pros."]],"photo":"À Tarbes, montre que ton logement est pratique et bien tenu : lit fait, bureau, cuisine. Si les Pyrénées se voient de la fenêtre, c'est ta couverture.","menage":"À Tarbes, le prix de la nuit laisse peu de marge. Négocie un forfait avec une équipe qui travaille déjà dans ton quartier, contre des passages réguliers."},
  cassis: {"quartiers":[["Le port","Façades colorées et restaurants : la carte postale, animée tard l'été."],["Le Bestouan","Une plage de galets et des villas, sur le chemin des Calanques."],["La presqu'île de Port-Miou","À l'entrée des Calanques : au calme, avec une vue superbe."],["Les hauteurs et le vignoble","Maisons avec jardin et piscine : plus d'espace, voiture conseillée."]],"photo":"À Cassis, la vue fait le prix. Photographie-la au coucher du soleil, puis montre tout de suite où l'on se gare : c'est ce qui rassure.","menage":"À Cassis, l'accès est le vrai sujet. Laisse le linge et les produits dans un placard fermé, et choisis une équipe qui connaît les horaires de livraison du centre."},
  calvi: {"quartiers":[["La citadelle","Dans les remparts génois : appartements rares, avec vue et escaliers."],["La marine et le centre","Quais, terrasses et boutiques : tout à pied, plus de bruit l'été."],["La pinède","Le long de la plage : résidences recherchées par les familles."],["La route de la Revellata","À l'ouest, vers la pointe : villas au calme et couchers de soleil."]],"photo":"À Calvi, place la citadelle ou la baie en couverture si tu les vois. Sinon, montre la terrasse et le chemin jusqu'à la plage sous les pins.","menage":"À Calvi, les arrivées suivent les avions et les bateaux. Partage ton calendrier avec l'équipe et garde une marge quand un vol arrive tôt."},
  lacanau: {"quartiers":[["Lacanau-Océan","Front de mer, écoles de surf et commerces : le plus demandé."],["L'Ardilouse","Golf, pins et résidences avec piscine : idéal pour les familles."],["Le Moutchic et Carreyre","Au bord du lac : baignade calme, voile et couchers de soleil."],["Lacanau-Ville","Le bourg, avec marché et services : plus calme et moins cher."]],"photo":"À Lacanau, précise océan, lac ou bourg dès le titre. Une terrasse sous les pins avec deux planches contre le mur raconte tout le séjour.","menage":"À Lacanau, l'été tourne le samedi et le reste de l'année le dimanche soir. Mets les deux rythmes par écrit avec ton équipe."},
  'bagneres-de-luchon': {"quartiers":[["Les allées d'Étigny","L'avenue principale, entre cafés et thermes : tout se fait à pied."],["Le quartier des thermes","Près du parc des Quinconces : calme, et pratique pour les curistes."],["Le quartier du casino","Villas et immeubles anciens autour du parc, à quelques minutes du centre."],["Montauban-de-Luchon et Saint-Mamet","Les villages voisins : plus de place, un jardin et la vue sur la vallée."]],"photo":"À Luchon, ton voyageur veut voir la montagne et savoir où poser ses skis. Montre la vue, puis le rangement.","menage":"À Luchon, tu accueilles des skieurs l'hiver et des curistes à la belle saison. Préviens ton équipe : ce ne sont pas les mêmes durées, ni le même ménage."},
  bandol: {"quartiers":[["Le port et le centre","Marché, restaurants et plages à pied : le plus demandé, et le plus animé le soir."],["Renécros","Une crique abritée, à deux pas du port : idéale pour les familles."],["Le bord de mer vers Sanary","Le Lido et ses résidences, face à la plage."],["Les hauteurs","Villas et pins, vue dégagée : une voiture est utile."]],"photo":"À Bandol, la mer fait la première photo. Montre ensuite la terrasse, puis le trajet jusqu'à la plage.","menage":"À Bandol, l'été ne laisse aucun répit entre deux séjours. Garde un deuxième jeu de linge sur place et une équipe de secours pour août."},
  dinan: {"quartiers":[["L'intra-muros","Le cœur médiéval, entre la place des Merciers et la tour de l'Horloge : le plus demandé."],["Le port","Au bord de la Rance, en bas de la rue du Petit Fort : terrasses et balades au fil de l'eau."],["Léhon","Un village classé autour de son abbaye, à quinze minutes à pied par le chemin de halage."],["La gare et la périphérie","Moins de charme, mais un stationnement facile."]],"photo":"À Dinan, ton voyageur vient pour le décor. Mets une image de la rue ou des remparts dans tes cinq premières photos.","menage":"À Dinan, demande à ton équipe où elle peut se garer avant le premier ménage : dans les remparts, c'est souvent le vrai souci."},
  perigueux: {"quartiers":[["Le Puy Saint-Front","Le centre médiéval et Renaissance, autour de la cathédrale : le plus recherché."],["La Cité","Le quartier gallo-romain, avec la tour de Vésone et les arènes : calme et bien placé."],["Les bords de l'Isle","La voie verte et les quais : agréable à pied et à vélo."],["Le quartier de la gare","Pratique pour les séjours professionnels, à un quart d'heure à pied du centre."]],"photo":"À Périgueux, tu accueilles autant de touristes que de travailleurs. Montre la pierre et les poutres, mais aussi le bureau et le wifi.","menage":"À Périgueux, les séjours d'une ou deux nuits sont fréquents. Négocie un forfait court avec ton équipe plutôt qu'un tarif à l'heure."},
  dax: {"quartiers":[["Le centre et la Fontaine Chaude","Commerces, halles et thermes à pied : le choix évident pour les curistes."],["Les berges de l'Adour","Le parc et les promenades, avec plusieurs établissements thermaux à proximité."],["Le Sablar","Sur l'autre rive, du côté de la gare : des loyers plus doux."],["Saint-Paul-lès-Dax","La commune voisine, autour du lac de Christus : calme et stationnement facile."]],"photo":"À Dax, ton voyageur reste souvent trois semaines. Il veut voir la douche, la cuisine et l'ascenseur avant le salon.","menage":"À Dax, une cure dure trois semaines : prévois un ménage au milieu du séjour, c'est un vrai plus dans ton annonce."},
  vichy: {"quartiers":[["Le quartier thermal","Autour du parc des Sources et de l'opéra : le plus élégant, et le plus demandé."],["Le vieux Vichy","Près de l'église Saint-Blaise et du parc des Célestins : ruelles et petits immeubles."],["Le centre et la gare","Commerces et trains à pied : pratique sans voiture."],["Bellerive-sur-Allier","L'autre rive du lac : proche des équipements sportifs, avec un stationnement plus simple."]],"photo":"À Vichy, les moulures et les hauts plafonds sont ton meilleur argument. Garde l'appareil bien droit pour ne pas les déformer.","menage":"À Vichy, regarde le calendrier des compétitions avant d'ouvrir tes dates : ces week-ends, les bonnes équipes sont prises tôt."},
  fontainebleau: {"quartiers":[["Le centre et le château","Marché, restaurants et jardins à pied : le plus demandé des visiteurs."],["Les abords de l'INSEAD","En lisière de forêt : recherché par les étudiants et les intervenants."],["Avon et la gare","Le train pour Paris au pied du logement, avec des prix plus doux."],["Les villages de la forêt","Barbizon, Bourron-Marlotte ou Milly : gîtes et maisons pour les grimpeurs, voiture indispensable."]],"photo":"À Fontainebleau, choisis ton public : un bureau bien éclairé pour l'école, un coin rangement pour les grimpeurs. Les deux, c'est encore mieux.","menage":"À Fontainebleau, le sable de la forêt entre partout. Laisse un bon aspirateur et un paillasson sérieux dans le logement."},
  'boulogne-sur-mer': {"quartiers":[["La vieille ville","Dans les remparts, autour de la basilique et du château : le plus de charme."],["Le bord de mer et Nausicaá","La plage et l'aquarium à pied : le choix des familles."],["Le centre et le port","Commerces, marché aux poissons et restaurants : pratique pour une étape."],["Le Portel et Wimereux","Les stations voisines : plus balnéaires, à quelques minutes en voiture."]],"photo":"À Boulogne-sur-Mer, tu loues souvent à des familles. Montre les couchages un par un et la distance de la plage.","menage":"À Boulogne-sur-Mer, tu auras des étapes d'une nuit. Demande à ton équipe un forfait rotation rapide, sinon le ménage mange ta marge."},
  'boulogne-billancourt': {"quartiers":[["Le nord, vers le bois","Près de Roland-Garros et du Parc des Princes : résidentiel et calme."],["Marcel-Sembat et le centre","Commerces, marché et métro : le plus pratique en semaine."],["Le Trapèze et l'île Seguin","Immeubles récents, bureaux et La Seine Musicale, au bord de la Seine."],["Le Pont de Sèvres","Terminus de la ligne 9 et tramway à deux pas : des prix plus doux."]],"photo":"À Boulogne-Billancourt, ton voyageur compare avec Paris. Montre un logement net et un vrai bureau, et écris le temps de métro.","menage":"À Boulogne-Billancourt, laisse le matériel sur place et règle la question du gardien avant le premier ménage."},
  montreuil: {"quartiers":[["Le Bas-Montreuil","Près de la porte de Montreuil et de Robespierre : ateliers, cafés et métro. Le plus demandé."],["Croix de Chavaux et la mairie","Marché, cinéma, théâtre et commerces : le centre de la ville."],["Le quartier de Vincennes","En lisière sud, à deux pas du château et du bois : plus résidentiel."],["Le Haut-Montreuil","Maisons, jardins et murs à pêches : plus calme, plus loin du métro."]],"photo":"À Montreuil, montre ce que Paris n'a pas à ce prix : la verrière, le jardin ou le volume. Et écris le temps de métro.","menage":"À Montreuil, les séjours s'enchaînent vite. Prévois une équipe de secours avant d'ouvrir tout ton calendrier."},
  royan: {"quartiers":[["Le front de mer et le marché","Plage, commerces et marché couvert à pied : le plus demandé l'été."],["Pontaillac","La plage des surfeurs et ses villas Belle Époque : très recherché."],["Le Parc","Villas anciennes sous les arbres, près de la Grande Conche : calme et familial."],["Vaux-sur-Mer et Saint-Georges-de-Didonne","Les stations voisines : plus de place et une ambiance plus tranquille."]],"photo":"À Royan, ton voyageur veut savoir quelle plage est la sienne. Montre-la, puis écris le temps à pied.","menage":"À Royan, le sable et le sel font la moitié du travail. Prévois un tuyau dehors et un ménage des vitres régulier."},
  briancon: {"quartiers":[["La cité Vauban","Les remparts et la grande rue en pente : beaucoup de charme, peu de stationnement."],["Sainte-Catherine","La ville basse, avec la gare, les commerces et la télécabine du Prorel."],["Le Prorel et le pied des pistes","Résidences récentes, skis aux pieds ou presque."],["Puy-Saint-Pierre et Villar-Saint-Pancrace","Les villages au-dessus : vue, calme et voiture nécessaire."]],"photo":"À Briançon, tu loues deux saisons. Garde une photo de neige et une photo d'été prêtes, et change la couverture à temps.","menage":"À Briançon, l'hiver, l'entrée est le point sensible : tapis, égouttoir à chaussures et sol à refaire à chaque départ."},
  'trouville-sur-mer': {"quartiers":[["Le port et la rue des Bains","Restaurants, halle aux poissons et boutiques : le cœur animé de la ville."],["Les planches et le front de mer","Villas historiques et plage au pied de l'immeuble : le plus cher."],["Les hauteurs","Vue sur la baie, mais des rues en pente et des escaliers."],["La gare, côté Touques","À la limite de Deauville : idéal pour ceux qui viennent en train."]],"photo":"À Trouville, tes voyageurs réservent un week-end sur un coup de cœur. Trois belles images valent mieux que vingt moyennes.","menage":"À Trouville, tout se joue le dimanche et le lundi. Trouve d'abord une équipe disponible ces jours-là."},
  concarneau: {"quartiers":[["Le centre et le port","Face à la ville close : tout se fait à pied, y compris le marché."],["La corniche et les Sables Blancs","Plages et villas : le secteur préféré des familles."],["Le Passage","De l'autre côté du bac, plus calme, avec une vue sur les remparts."],["Le Cabellou","Une presqu'île résidentielle, entre criques et sentier côtier."]],"photo":"À Concarneau, garde la ville close pour la première image si tu la vois. Sinon, commence par la pièce la plus lumineuse.","menage":"À Concarneau, les maisons anciennes prennent l'humidité. Demande à ton équipe d'aérer avant de commencer, pas après."},
  bergerac: {"quartiers":[["La vieille ville et le port","Maisons à colombages, places et quais : le plus demandé."],["Le centre et le marché","Commerces et halles à pied, un peu plus simple pour se garer."],["La Madeleine","Sur l'autre rive de la Dordogne : calme, avec vue sur la ville."],["Monbazillac et les coteaux","Gîtes dans les vignes : voiture indispensable."]],"photo":"À Bergerac, montre dehors avant dedans : la table, la vigne ou la rivière font rêver plus qu'une chambre.","menage":"À Bergerac, avec une piscine, prévois deux intervenants. Une équipe de ménage ne remplace pas un pisciniste."},
  cahors: {"quartiers":[["Les Badernes et la cathédrale","Le cœur médiéval, avec le marché et les restaurants : le plus demandé."],["Les Soubirous","Le haut de la vieille ville : ruelles calmes et maisons anciennes."],["Le pont Valentré et la gare","Pratique pour les voyageurs en train et les marcheurs."],["Les coteaux et la vallée","Maisons dans les vignes, vers Pradines et Douelle : voiture nécessaire."]],"photo":"À Cahors, il fait chaud l'été. Montre l'ombre, la cour ou la climatisation : c'est un vrai argument.","menage":"À Cahors, les marcheurs partent tôt et arrivent tôt. Demande à ton équipe de passer en fin de matinée."},
  castres: {"quartiers":[["Le centre et les quais","La place Jean-Jaurès, le marché et les maisons sur l'Agout : tout à pied."],["Le musée Goya et l'évêché","Jardins à la française et rues calmes, à deux pas du centre."],["Autour du stade Pierre-Fabre","Pratique les jours de match, avec un stationnement plus facile."],["Le Sidobre","Des gîtes parmi les rochers de granit, à une vingtaine de minutes : voiture nécessaire."]],"photo":"À Castres, il y a peu d'annonces. Avec de bonnes photos et un vrai bureau, tu passes vite devant les autres.","menage":"À Castres, le prix de la nuit est bas. Calcule ton ménage avant de fixer ta durée minimum de séjour."},
  agen: {"quartiers":[["Le centre et les Cornières","Rues à arcades, marché et restaurants : le plus demandé."],["La gare et le canal","Trains pour Bordeaux et Toulouse, et piste cyclable à la porte."],["Le Gravier","La promenade au bord de la Garonne, à deux pas du centre."],["Boé et Le Passage","Les communes voisines : maisons, stationnement et accès rapide à l'autoroute."]],"photo":"À Agen, beaucoup de voyageurs viennent travailler. Montre le parking et le bureau dans les cinq premières photos.","menage":"À Agen, propose un ménage par semaine pour les longs séjours. C'est simple à organiser et ça fidélise."},
  vincennes: {"quartiers":[["Le château et le centre","Métro ligne 1, marché et rues piétonnes : le plus demandé."],["Bérault et l'ouest","À la limite de Paris et de Saint-Mandé : pratique et résidentiel."],["Les abords du bois","Calme et verdure, idéal pour les familles."],["Les Vignerons et le nord","Plus proche de Montreuil et de Fontenay : des prix plus doux."]],"photo":"À Vincennes, ton voyageur veut Paris sans le bruit. Montre une pièce calme et lumineuse, puis écris le temps de métro.","menage":"À Vincennes, ton logement tourne beaucoup. Avant d'ouvrir tout ton calendrier, trouve une deuxième équipe."},
  'rueil-malmaison': {"quartiers":[["Rueil-sur-Seine","Bureaux, RER A et promenade au bord de l'eau : la demande de semaine."],["Le centre","Autour de l'église et du marché : commerces et vie de village."],["La Malmaison","Près du château et du parc de Bois-Préau : résidentiel et vert."],["Buzenval et les coteaux","Maisons et calme, en lisière de forêt : une voiture est utile."]],"photo":"À Rueil, tu vends de l'espace et du calme près de la Défense. Montre un grand séjour et un vrai bureau.","menage":"À Rueil, tes voyageurs viennent souvent travailler. Un ménage tôt le matin laisse le logement prêt pour une arrivée à midi."},
  'lege-cap-ferret': {"quartiers":[["Le Cap Ferret","La pointe, le phare et les plages : le secteur le plus demandé et le plus cher."],["L'Herbe et Le Canon","Des villages ostréicoles face au bassin, avec très peu de stationnement."],["Claouey et Petit Piquey","Plages calmes du bassin : le choix des familles."],["Lège bourg","À l'entrée de la presqu'île, plus abordable et ouvert toute l'année."]],"photo":"À Lège-Cap-Ferret, commence par la terrasse ou la vue sur le bassin. L'intérieur vient en deuxième.","menage":"À Lège-Cap-Ferret, réserve ton équipe de ménage avant le printemps. En juillet, tout le monde est pris."},
  'font-romeu': {"quartiers":[["Le centre-station","Commerces et télécabine : le plus simple sans voiture."],["Odeillo","Un village ancien autour du four solaire, plus calme."],["Via","Des maisons de village, au pied de la station."],["Les Airelles et le haut de la station","Au plus près des pistes, pour les séjours de ski."]],"photo":"À Font-Romeu, fais des photos l'hiver et l'été. Un appartement montré seulement sous la neige se loue mal en juillet.","menage":"À Font-Romeu, l'hiver se joue le samedi. Bloque ton équipe pour toute la saison, pas semaine par semaine."},
  'ax-les-thermes': {"quartiers":[["Le centre et le bassin des Ladres","Thermes, commerces et télécabine : tout à pied."],["Autour de la gare","Pratique pour venir en train depuis Toulouse."],["Bonascre","La station en hauteur, au pied des pistes."],["Les villages voisins","Plus calmes, avec jardin : voiture nécessaire."]],"photo":"À Ax-les-Thermes, montre la montagne depuis la fenêtre si tu l'as. Sinon, écris le temps à pied jusqu'aux bains.","menage":"À Ax-les-Thermes, un curiste reste trois semaines. Propose un ménage au milieu du séjour, il est souvent accepté."},
  dieppe: {"quartiers":[["Le centre et le port","Quais, restaurants et marché : très demandé, places limitées."],["Le front de mer","La vue sur la plage et les falaises, à deux pas du château."],["Le Pollet","L'ancien quartier des pêcheurs, de l'autre côté du pont."],["Neuville-lès-Dieppe","Sur la hauteur, plus calme et plus facile pour se garer."]],"photo":"À Dieppe, si tu vois la mer ou le port, commence par là. Sinon, montre la pièce la plus claire.","menage":"À Dieppe, les départs tombent souvent le dimanche. Vérifie que ton équipe travaille ce jour-là avant de signer."},
  'evian-les-bains': {"quartiers":[["Le centre et les quais","Palais Lumière, casino et embarcadère : tout à pied."],["Les hauteurs","Le lac en grand, avec un vrai dénivelé à signaler."],["Autour de la gare","Pratique sans voiture, à quelques minutes du centre."],["Vers Neuvecelle et Maxilly","Maisons et jardins, plus calmes, à la sortie de la ville."]],"photo":"À Évian, la vue sur le lac passe avant tout. Prends-la tôt le matin, quand l'eau est lisse.","menage":"À Évian, les voyageurs regardent les détails. Donne à ton équipe une liste précise, salle de bains en tête."},
  angouleme: {"quartiers":[["Le plateau (ville haute)","Remparts, halles et cathédrale : le cœur des festivals."],["Saint-Cybard","Au bord de la Charente, près du musée de la bande dessinée."],["L'Houmeau et la gare","Le plus pratique pour arriver en TGV."],["Saint-Ausone","Des rues résidentielles, juste sous les remparts."]],"photo":"À Angoulême, garde une photo avec un détail de bande dessinée. Une seule suffit, le reste doit montrer l'espace.","menage":"À Angoulême, tout se joue pendant les festivals. Réserve ton équipe dès que les dates sortent."},
  niort: {"quartiers":[["Le centre et les halles","Donjon, marché et rues piétonnes : tout à pied."],["La gare","Le TGV et les sièges de mutuelles à proximité."],["Le bord de Sèvre","Calme et vert, avec la voie cyclable vers le marais."],["Vers Coulon et le marais","Des maisons au bord de l'eau : voiture nécessaire."]],"photo":"À Niort, montre le bureau et le wifi avant la déco. Ton premier voyageur vient souvent travailler.","menage":"À Niort, le prix de la nuit est bas. Vise des séjours de deux nuits ou plus pour amortir le ménage."},
  cherbourg: {"quartiers":[["Le centre et le bassin du Commerce","Quais, théâtre et rues piétonnes : le plus demandé."],["La gare maritime","Près de la Cité de la Mer et des ferries."],["Octeville","Sur la hauteur, plus résidentiel, avec un stationnement plus simple."],["Équeurdreville-Hainneville","À l'ouest, proche des chantiers et de la route de la Hague."]],"photo":"À Cherbourg, pense au salarié en mission autant qu'au vacancier : un bureau, un bon lit et une cuisine nette.","menage":"À Cherbourg, une mission dure parfois plusieurs semaines. Propose un passage chaque semaine, linge compris."},
  macon: {"quartiers":[["Le centre et les quais","Terrasses, marché et rues piétonnes face à la Saône."],["Saint-Laurent-sur-Saône","De l'autre côté du pont, dans l'Ain : d'autres règles s'appliquent."],["Saint-Clément","Résidentiel, au sud, facile d'accès en voiture."],["Vers Solutré et les vignes","Des maisons de vignerons au pied de la Roche : voiture nécessaire."]],"photo":"À Mâcon, montre la Saône et le parking. Celui qui s'arrête pour une nuit décide vite.","menage":"À Mâcon, beaucoup de séjours durent une nuit. Vérifie que ton prix couvre le ménage, sinon demande deux nuits l'été."},
  bourges: {"quartiers":[["Le centre ancien","Cathédrale, rue Bourbonnoux et maisons à colombages : tout à pied."],["Les marais","Des jardins au bord de l'eau, à dix minutes du centre."],["La gare et l'avenue Jean-Jaurès","Pratique en train, simple pour les séjours de semaine."],["Le quartier d'Auron","Résidentiel et calme, plus facile pour se garer."]],"photo":"À Bourges, montre les poutres ou la pierre si tu en as. C'est ce que viennent chercher les voyageurs du centre ancien.","menage":"À Bourges, réserve ton équipe tôt pour le Printemps de Bourges. En 2028, la demande sera forte toute l'année."},
  besancon: {
    quartiers: [
      ['La Boucle', "Le centre ancien, entouré par le Doubs : immeubles de pierre, cours et escaliers, au pied de la citadelle."],
      ['Battant', "Ancien quartier des vignerons, sur l'autre rive : rues en pente, petits immeubles, ambiance de quartier."],
      ['Les Chaprais', "Quartier résidentiel proche de la gare Viotte : appartements pour les voyageurs qui viennent en train."],
      ['Planoise et Témis', "À l'ouest, près du CHU et du pôle d'entreprises : une clientèle de soignants, d'étudiants et de salariés en mission."],
    ],
    photo: "À Besançon, la citadelle, les quais du Doubs et la pierre bleutée des façades font la couverture. Dans la Boucle, une cour ou un escalier ancien mérite sa photo.",
    menage: "À Besançon, la Boucle compte beaucoup d'immeubles anciens sans ascenseur et des rues étroites : l'accès et le portage du linge se prévoient avant d'accepter le logement.",
  },
  toulon: {
    quartiers: [
      ['Le Mourillon', "Quartier de bord de mer, avec ses plages et ses restaurants : le plus demandé pour les vacances."],
      ['Le centre ancien et le port', "Ruelles, places et marché du cours Lafayette, près des bateaux pour les îles et la Corse."],
      ['La Haute Ville', "Immeubles du XIXe siècle autour de l'opéra et de la gare : grands appartements avec moulures."],
      ['Cap Brun', "Secteur résidentiel à l'est du Mourillon : villas, jardins et criques."],
    ],
    photo: "À Toulon, la rade et le mont Faron font la couverture. Au Mourillon, la distance à la plage se met en légende ; près du port, celle de l'embarquement pour la Corse.",
    menage: "À Toulon, les voyageurs qui prennent le ferry arrivent ou partent à des heures décalées, et le sable du Mourillon s'invite dans les logements l'été. Deux points à voir avec l'équipe avant la saison.",
  },
  'saint-etienne': {
    quartiers: [
      ['Jean-Jaurès et le centre', "Autour des places Jean-Jaurès et de l'Hôtel-de-Ville : immeubles anciens, commerces et tramway."],
      ['Manufacture et Cité du design', "L'ancienne manufacture d'armes devenue quartier créatif, au cœur de la Biennale du design."],
      ['Châteaucreux', "Le quartier d'affaires autour de la gare : pratique pour les séjours professionnels."],
      ['Bergson et Geoffroy-Guichard', "Au nord, près du stade : des logements recherchés les jours de match."],
    ],
    photo: "À Saint-Étienne, le design est un vrai atout : un meuble chiné, un mur de couleur, un ancien atelier attirent l'œil. Près de la gare ou du stade, la distance à pied se met en légende.",
    menage: "À Saint-Étienne, la clientèle pro remplit la semaine et les matchs le week-end. Un logement peut enchaîner un départ le vendredi matin et une arrivée le soir même.",
  },
  mulhouse: {
    quartiers: [
      ['La place de la Réunion et le centre', "Le cœur historique, piéton, avec ses façades peintes et le marché de Noël."],
      ['Le Nouveau Bassin et la gare', "Entre la gare et le canal : pratique pour le train, le tramway et les séjours professionnels."],
      ['Le Rebberg', "Sur la colline, quartier de villas et de jardins, près du parc zoologique et botanique."],
      ['Dornach', "À l'ouest, ancien village rattaché à la ville, proche des musées et de l'autoroute."],
    ],
    photo: "À Mulhouse, les façades colorées de la place de la Réunion font la couverture. Pour les voyageurs de l'EuroAirport et des entreprises, montre le parking, le bureau et le lit prêt.",
    menage: "À Mulhouse, la clientèle de l'EuroAirport arrive tard et repart tôt, et le marché de Noël remplit le centre piéton pendant plus d'un mois. L'accès des véhicules se vérifie avant.",
  },
  narbonne: {
    quartiers: [
      ['Le centre et la Robine', "Autour de la cathédrale, des Halles et du canal de la Robine : appartements anciens et maisons de ville."],
      ['Bourg', "Sur l'autre rive du canal, près des Halles : ruelles et immeubles anciens rénovés."],
      ['Narbonne-Plage', "La station balnéaire de la commune : appartements et petites maisons pour les vacances d'été."],
      ['Le massif de la Clape', "Entre la ville et la mer, des domaines viticoles et des maisons au calme."],
    ],
    photo: "À Narbonne, le canal de la Robine et la cathédrale font la couverture en ville. À Narbonne-Plage, commence par la terrasse et indique la distance à la mer en légende.",
    menage: "À Narbonne, la ville et la plage n'ont pas le même rythme : courts séjours toute l'année d'un côté, semaines d'été avec sable et linge de plage de l'autre. Précise le secteur quand tu cherches une équipe.",
  },
  amiens: {
    quartiers: [
      ['Saint-Leu', "Ancien quartier des teinturiers au bord de la Somme : maisons colorées, canaux, ambiance vivante."],
      ['La cathédrale et le centre', "Autour de la cathédrale Notre-Dame et des rues commerçantes : appartements anciens et rénovés."],
      ['Henriville', "Quartier résidentiel aux maisons bourgeoises en brique, près de la gare."],
    ],
    photo: "À Amiens, la cathédrale et les maisons colorées de Saint-Leu au bord de l'eau font les plus belles couvertures. Pour un logement près de la gare, l'accès à Paris en train se met en légende.",
    menage: "À Amiens, la clientèle pro et étudiante remplit la semaine, le marché de Noël et Chroma, le spectacle de lumière sur la cathédrale, attirent les visiteurs. Saint-Leu est en partie piéton.",
  },
  angers: {
    quartiers: [
      ['Le centre et la cathédrale', "Immeubles en tuffeau et ardoise autour de la cathédrale et du château, appartements anciens."],
      ['La Doutre', "Rive droite de la Maine : maisons à pans de bois et ruelles, le quartier de caractère."],
      ['La gare et Saint-Laud', "Quartier d'affaires en renouvellement autour de la gare : appartements récents pour la clientèle pro."],
    ],
    photo: "À Angers, le tuffeau, l'ardoise et les pans de bois de la Doutre donnent des photos à part ; une vue sur le château ou la Maine se met en couverture.",
    menage: "À Angers, la clientèle pro et étudiante remplit la semaine, et les grands rendez-vous comme les Accroche-Cœurs en septembre concentrent les rotations. Le centre ancien est en partie piéton.",
  },
  antibes: {
    quartiers: [
      ['La vieille ville', "Ruelles et maisons anciennes derrière les remparts, près du port Vauban et du musée Picasso."],
      ['Juan-les-Pins', "La station balnéaire : résidences près des plages et de la pinède, vie nocturne l'été."],
      ["Le cap d'Antibes", "Villas et propriétés dans la verdure, criques et vue sur la mer, au calme."],
    ],
    photo: "À Antibes, la mer, les remparts et le port Vauban font la couverture ; à Juan-les-Pins, c'est la plage et la terrasse. Une villa du cap se vend sur le jardin, la piscine et la vue.",
    menage: "À Antibes, l'été et Jazz à Juan saturent Juan-les-Pins, et les villas du cap demandent du temps (extérieurs, grands volumes de linge). La vieille ville se fait à pied.",
  },
  bastia: {
    quartiers: [
      ['Le Vieux-Port et Terra Vecchia', "Hautes façades colorées autour du Vieux-Port, appartements anciens souvent sans ascenseur."],
      ['La citadelle (Terra Nova)', "Au-dessus du port, ruelles et maisons anciennes, vue sur la mer."],
      ['Le Cap Corse et les environs', "Villages de pêcheurs et maisons face à la mer, au nord de la ville."],
    ],
    photo: "À Bastia, les façades colorées du Vieux-Port et la vue depuis la citadelle font la couverture. Pour une maison du Cap Corse, la mer et le village se montrent dès la première photo.",
    menage: "À Bastia, les arrivées suivent les ferries et les avions, l'été surtout. Les immeubles du Vieux-Port sont hauts et rarement équipés d'ascenseur : prévoir le portage du linge.",
  },
  beaune: {
    quartiers: [
      ['Le centre dans les remparts', "Autour des Hospices de Beaune : maisons anciennes, caves, appartements de caractère."],
      ['Les faubourgs', "Maisons de ville et logements avec parking, à quelques minutes à pied du centre."],
      ['Les villages viticoles', "Pommard, Meursault, Savigny-lès-Beaune : maisons de vignerons et gîtes au milieu des vignes."],
    ],
    photo: "À Beaune, les toits vernissés, la pierre et les caves voûtées font des photos à part ; une maison de village se vend sur la vue sur les vignes.",
    menage: "À Beaune, la vente des vins des Hospices en novembre et les vendanges concentrent les rotations, et la clientèle œnotouristique reste souvent peu de nuits. Les villages demandent de la route.",
  },
  brest: {
    quartiers: [
      ['Le centre et Siam', "Le centre reconstruit après la guerre : immeubles en pierre claire, appartements spacieux autour de la rue de Siam."],
      ['Recouvrance', "Rive droite de la Penfeld, face au château : le quartier historique, petites maisons et vue sur l'arsenal."],
      ['Le port de commerce et le Moulin Blanc', "Logements près des quais, du port de plaisance et d'Océanopolis."],
    ],
    photo: "À Brest, la mer et la rade font la couverture : vue sur le port, le château ou le pont de Recouvrance. Les appartements du centre se vendent sur l'espace et la lumière.",
    menage: "À Brest, la clientèle pro et militaire remplit la semaine, les grandes fêtes maritimes concentrent les rotations l'été où elles ont lieu. Le climat humide demande d'aérer et de bien sécher le linge.",
  },
  caen: {
    quartiers: [
      ['Le centre et le château', "Immeubles en pierre de Caen autour du château de Guillaume le Conquérant, appartements anciens et reconstruits."],
      ['Le Vaugueux', "Petit quartier ancien aux maisons à colombages et restaurants, au pied du château."],
      ['La presqu\'île et le port', "Quartier récent au bord du bassin : immeubles neufs, balcons, vue sur l'eau."],
    ],
    photo: "À Caen, la pierre claire et le château font la couverture ; pour les voyageurs des plages du Débarquement, la distance à la côte et au Mémorial se met en légende.",
    menage: "À Caen, la clientèle pro et étudiante remplit la semaine, les visiteurs des plages du Débarquement le printemps et l'été, avec un pic autour du 6 juin. Le centre est en partie piéton.",
  },
  carcassonne: {
    quartiers: [
      ['La Cité', "La cité médiévale dans ses remparts : maisons anciennes, ruelles, accès en voiture très limité."],
      ['La Bastide Saint-Louis', "La ville basse : immeubles anciens autour de la place Carnot, appartements pratiques près de la gare."],
      ['Les environs', "Maisons et gîtes dans les vignes et la campagne audoise, souvent avec piscine."],
    ],
    photo: "À Carcassonne, une vue sur la Cité, surtout illuminée le soir, se met en couverture. Dans la Bastide, la proximité de la gare et du canal du Midi se met en légende.",
    menage: "À Carcassonne, l'été et le 14 juillet concentrent les rotations. Dans la Cité, la circulation est très limitée : prévoir l'accès et le portage du linge.",
  },
  chambery: {
    quartiers: [
      ['La vieille ville', "Autour de la fontaine des Éléphants et du château des ducs de Savoie : immeubles anciens aux façades colorées, passages couverts."],
      ['Le centre et la gare', "Appartements pratiques pour la clientèle pro et les voyageurs vers les stations."],
      ['Les environs et le lac du Bourget', "Maisons avec vue sur les montagnes ou le lac, entre Chambéry et Aix-les-Bains."],
    ],
    photo: "À Chambéry, les façades colorées de la vieille ville et la vue sur les montagnes font la couverture. Pour les skieurs, la distance aux stations se met en légende ; l'été, celle du lac du Bourget.",
    menage: "À Chambéry, la clientèle pro remplit la semaine, et l'hiver amène des voyageurs de passage vers les stations, avec des arrivées le samedi. La vieille ville se fait à pied.",
  },
  chamonix: {
    quartiers: [
      ['Le centre', "Rues piétonnes, chalets et résidences près des commerces et de la gare du Montenvers."],
      ['Les Praz et Argentière', "Villages du haut de la vallée : chalets et appartements près des pistes et des Grands Montets."],
      ['Les Bossons et Les Houches', "Bas de la vallée : chalets avec vue sur le mont Blanc et le glacier des Bossons."],
    ],
    photo: "À Chamonix, le mont Blanc fait la couverture : une vue depuis le balcon passe avant tout. Un chalet se vend sur le bois, la cheminée et la distance aux remontées, à écrire en légende.",
    menage: "À Chamonix, hiver et été sont deux saisons pleines, avec des arrivées le samedi. Neige, chaussures de ski et matériel mouillé demandent un soin particulier des entrées et des casiers ; les chalets de la vallée demandent de la route.",
  },
  'clermont-ferrand': {
    quartiers: [
      ['Le centre ancien', "Autour de la cathédrale en pierre de Volvic : immeubles anciens et appartements de caractère."],
      ['Montferrand', "L'autre cœur historique : hôtels particuliers et maisons Renaissance, plus au calme."],
      ['Les Carmes et la gare', "Quartiers pratiques pour la clientèle pro, près de Michelin et de la gare."],
    ],
    photo: "À Clermont-Ferrand, la pierre noire de Volvic et la vue sur le puy de Dôme font des photos uniques ; pour la clientèle pro, le bureau et le parking se mettent en légende.",
    menage: "À Clermont-Ferrand, la clientèle pro remplit la semaine, et le festival du court métrage en février concentre les rotations. Le centre ancien est en pente et en partie piéton.",
  },
  deauville: {
    quartiers: [
      ['Le centre et les Planches', "Villas anglo-normandes, résidences et appartements près de la plage, du casino et des Planches."],
      ['Trouville', "De l'autre côté de la Touques : maisons de pêcheurs, port et plage, ambiance plus populaire."],
      ['Le Haras et Bénerville', "Quartiers résidentiels et villas au calme, près de l'hippodrome et du golf."],
    ],
    photo: "À Deauville, les colombages des villas anglo-normandes et la plage font la couverture ; la marche jusqu'aux Planches et au marché se met en légende.",
    menage: "À Deauville, les week-ends des Parisiens, les festivals et les ventes de chevaux remplissent l'agenda, avec beaucoup d'arrivées le vendredi soir. Les villas demandent du temps et le sable s'invite l'été.",
  },
  dijon: {
    quartiers: [
      ['Le centre historique', "Autour du palais des ducs et de la rue des Forges : hôtels particuliers, toits vernissés, appartements anciens."],
      ['Le quartier de la gare', "Appartements pratiques pour la clientèle pro et les voyageurs en route vers la Côte de Nuits."],
      ['Les Grésilles et la périphérie', "Logements plus récents avec parking, à quelques minutes du centre en tram."],
    ],
    photo: "À Dijon, les toits vernissés, les poutres et la pierre du centre font la couverture. Pour les amateurs de vin, la distance à la route des Grands Crus se met en légende.",
    menage: "À Dijon, la clientèle pro remplit la semaine, et la Foire gastronomique de novembre concentre les rotations. Le centre historique est en grande partie piéton.",
  },
  dinard: {
    quartiers: [
      ['La pointe du Moulinet et la plage de l\'Écluse', "Villas Belle Époque face à la mer, résidences près de la grande plage et du casino."],
      ['Le centre', "Appartements et maisons près du marché et des commerces, à quelques minutes des plages."],
      ['Saint-Énogat', "Quartier plus calme à l'ouest : maisons avec jardin, plage familiale."],
    ],
    photo: "À Dinard, les villas Belle Époque et la vue sur Saint-Malo depuis la côte font la couverture. La distance à pied jusqu'à la plage de l'Écluse se met en légende.",
    menage: "À Dinard, l'été et le Festival du film britannique, à l'automne, concentrent les rotations. Les villas demandent du temps (extérieurs, grands volumes) et le sable s'invite l'été.",
  },
  epernay: {
    quartiers: [
      ['L\'avenue de Champagne', "Maisons de champagne et demeures de prestige : les logements les plus recherchés."],
      ['Le centre', "Appartements et maisons de ville près des commerces et de la gare."],
      ['Les villages de la Côte des Blancs', "Maisons de vignerons et gîtes au milieu des vignes, Avize, Cramant, Le Mesnil-sur-Oger."],
    ],
    photo: "À Épernay, la vue sur les vignes et l'ambiance champenoise (caves, pierre, flûtes) font la couverture ; la marche jusqu'à l'avenue de Champagne se met en légende.",
    menage: "À Épernay, la clientèle œnotouristique reste souvent une ou deux nuits, les vendanges et Habits de Lumière, en décembre, concentrent les rotations. Les villages demandent de la route.",
  },
  etretat: {
    quartiers: [
      ['Le centre et le front de mer', "Maisons normandes à colombages et appartements près de la plage de galets et des falaises."],
      ['Les hauteurs', "Maisons avec jardin sur les coteaux, vue sur la mer ou sur la campagne."],
      ['Les villages voisins', "Bénouville, Le Tilleul, Bordeaux-Saint-Clair : gîtes et maisons au calme, à quelques minutes."],
    ],
    photo: "À Étretat, les falaises et l'arche font la couverture : une vue depuis le logement, même partielle, passe avant tout. Une maison normande se vend sur ses colombages et son jardin.",
    menage: "À Étretat, les week-ends et l'été sont très chargés, et le centre saturé de voitures : prévoir l'accès et le stationnement. Les galets et le vent marin salissent vite les entrées et les vitres.",
  },
  grenoble: {
    quartiers: [
      ['L\'hypercentre', "Autour de la place Grenette et de Notre-Dame : immeubles anciens, appartements avec vue sur les montagnes."],
      ['L\'île Verte et la Bastille', "Quartiers au bord de l'Isère, au pied de la Bastille, immeubles avec vue sur les massifs."],
      ['Europole et la gare', "Quartier d'affaires près de la gare : appartements récents pour la clientèle pro et scientifique."],
    ],
    photo: "À Grenoble, les montagnes sont dans toutes les fenêtres : une vue sur la Bastille, le Vercors ou la Chartreuse se met en couverture. Pour les skieurs, la distance aux stations se met en légende.",
    menage: "À Grenoble, la clientèle pro et scientifique remplit la semaine, les skieurs les week-ends d'hiver avec du matériel à ranger. Le centre se traite à pied ou en tram.",
  },
  honfleur: {
    quartiers: [
      ['Le Vieux Bassin', "Hautes maisons étroites aux façades d'ardoise et de bois autour du port : les logements les plus photographiés."],
      ['Le quartier Sainte-Catherine', "Autour de l'église en bois : ruelles pavées, maisons à colombages, appartements de caractère."],
      ['La côte de Grâce et les environs', "Maisons normandes avec jardin sur les hauteurs, vue sur l'estuaire."],
    ],
    photo: "À Honfleur, le Vieux Bassin et ses façades font la couverture : une vue sur le port vend l'annonce. Une maison des hauteurs se vend sur ses colombages, son jardin et la vue sur l'estuaire.",
    menage: "À Honfleur, les week-ends et l'été sont pleins, le centre est saturé et en partie piéton : prévoir l'accès et le portage du linge. Les maisons anciennes ont souvent des escaliers étroits.",
  },
  'la-baule': {
    quartiers: [
      ['Le front de mer', "Résidences face à la grande plage, balcons et vue sur la baie."],
      ['La Baule-les-Pins', "Villas balnéaires dans les pins, près du marché et de la plage."],
      ['Le Pouliguen et Pornichet', "Les communes voisines de la baie : maisons de pêcheurs, port et appartements près des plages."],
    ],
    photo: "À La Baule, la baie et la plage font la couverture : un balcon avec vue sur la mer passe avant tout. Une villa des Pins se vend sur son architecture, son jardin et la marche jusqu'à la plage.",
    menage: "À La Baule, la saison est courte et dense, avec des arrivées le samedi en juillet et août. Les résidences du front de mer ont des ascenseurs et des parkings saturés l'été, et le sable s'invite partout.",
  },
  'le-touquet': {
    quartiers: [
      ['Le centre et le front de mer', "Appartements et résidences près de la plage et de la rue Saint-Jean, cœur commerçant de la station."],
      ['La forêt', "Villas anglo-normandes dans les pins, grands jardins, au calme."],
      ['Stella-Plage et les environs', "Logements plus simples au sud, près des grandes plages."],
    ],
    photo: "Au Touquet, les villas dans les pins et la grande plage font la couverture ; la distance à la mer et à la rue Saint-Jean se met en légende.",
    menage: "Au Touquet, les week-ends et les vacances scolaires concentrent les rotations, avec une clientèle venue de Paris, de Lille et d'Angleterre. Les villas de la forêt demandent du temps et le sable s'invite partout.",
  },
  megeve: {
    quartiers: [
      ['Le village', "Le centre piéton autour de l'église : chalets anciens, appartements de standing, boutiques."],
      ['Le Mont d\'Arbois et Rochebrune', "Grands chalets près des pistes, vue sur le mont Blanc."],
      ['Demi-Quartier et Praz-sur-Arly', "Communes voisines : chalets et appartements plus accessibles, avec parking."],
    ],
    photo: "À Megève, le bois, la cheminée et une vue sur le mont Blanc font la couverture. Le ski aux pieds ou la distance aux remontées se met en légende.",
    menage: "À Megève, la clientèle haut de gamme attend un niveau hôtelier, avec des arrivées le samedi en hiver et en été. Neige, chaussures de ski et grands chalets demandent du temps ; le village est piéton.",
  },
  metz: {
    quartiers: [
      ['La colline Sainte-Croix et la cathédrale', "Le cœur historique en pierre de Jaumont : immeubles anciens et appartements de caractère."],
      ['Le quartier Impérial', "Autour de la gare : immeubles allemands du début du XXe siècle, grands appartements."],
      ['L\'Amphithéâtre et le Centre Pompidou', "Quartier récent près de Pompidou-Metz : immeubles neufs pour la clientèle pro."],
    ],
    photo: "À Metz, la pierre jaune de Jaumont et la cathédrale font la couverture. Près de la gare, l'accès au TGV et au Luxembourg se met en légende pour la clientèle pro.",
    menage: "À Metz, la clientèle pro et frontalière remplit la semaine, et le marché de Noël concentre les rotations de fin d'année. Le centre historique est en grande partie piéton.",
  },
  nancy: {
    quartiers: [
      ['La place Stanislas et la Vieille Ville', "Autour de la place classée par l'Unesco : hôtels particuliers, immeubles anciens, appartements de prestige."],
      ['La Ville Neuve', "Les rues commerçantes et l'architecture Art nouveau, grands appartements bourgeois."],
      ['La gare et Saurupt', "Quartiers pratiques près de la gare, villas Art nouveau à Saurupt."],
    ],
    photo: "À Nancy, une vue sur la place Stanislas ou une façade Art nouveau se met en couverture ; les hauts plafonds, les moulures et les vitraux font des photos à part.",
    menage: "À Nancy, la clientèle pro et étudiante remplit la semaine, et la Saint-Nicolas en décembre concentre les rotations. Le centre historique est en grande partie piéton.",
  },
  nimes: {
    quartiers: [
      ['L\'Écusson', "Le centre historique autour des Arènes et de la Maison Carrée : immeubles anciens, hôtels particuliers."],
      ['Les Jardins de la Fontaine', "Quartier bourgeois autour des jardins et de la tour Magne, au calme."],
      ['Les environs', "Mas et maisons avec piscine dans la garrigue, vers le pont du Gard et les Cévennes."],
    ],
    photo: "À Nîmes, la pierre, les Arènes et la Maison Carrée donnent le ton : une vue sur un monument ou une terrasse sur les toits se met en couverture. Un mas se vend sur sa piscine et son jardin.",
    menage: "À Nîmes, les ferias de Pentecôte et des Vendanges remplissent tout en même temps, avec des groupes et beaucoup de linge. L'Écusson est piéton et le stationnement difficile.",
  },
  pau: {
    quartiers: [
      ['Le centre et le château', "Autour du château et du quartier du Hédas : immeubles anciens, appartements de caractère."],
      ['Le boulevard des Pyrénées', "Immeubles bourgeois face à la chaîne des Pyrénées : la vue la plus recherchée."],
      ['Les quartiers anglais', "Villas du XIXe siècle et grands jardins, héritage de la clientèle anglaise d'hiver."],
    ],
    photo: "À Pau, la vue sur les Pyrénées depuis le boulevard se met en couverture. Les villas anglaises se vendent sur leur jardin et leurs volumes.",
    menage: "À Pau, la clientèle pro remplit la semaine, et le Grand Prix automobile de mai concentre les rotations. Le centre ancien est en partie piéton.",
  },
  perpignan: {
    quartiers: [
      ['Le centre historique', "Autour du Castillet et de la cathédrale : immeubles anciens aux façades colorées, appartements en étage."],
      ['Saint-Jean et la Loge', "Rues commerçantes et places animées, appartements près de tout."],
      ['Vers la côte', "Canet-en-Roussillon et les plages, à quelques minutes : résidences et maisons pour les vacances."],
    ],
    photo: "À Perpignan, les façades colorées et la lumière catalane font la couverture ; pour un logement en ville, la distance aux plages et à l'Espagne se met en légende.",
    menage: "À Perpignan, la clientèle de passage vers l'Espagne et la côte fait des séjours courts, Visa pour l'image en septembre concentre les rotations. Le centre historique est étroit et en partie piéton.",
  },
  poitiers: {
    quartiers: [
      ['Le centre historique', "Sur le plateau, autour de Notre-Dame-la-Grande : immeubles anciens, ruelles, appartements de caractère."],
      ['La gare et le bas de la ville', "Appartements pratiques pour la clientèle pro et étudiante, à pied du TGV."],
      ['Le Futuroscope', "Au nord, résidences et logements récents pour les familles qui visitent le parc."],
    ],
    photo: "À Poitiers, la pierre des églises romanes et les ruelles du centre font la couverture. Pour les familles, la distance au Futuroscope se met en légende.",
    menage: "À Poitiers, la clientèle pro et étudiante remplit la semaine, les familles du Futuroscope les vacances scolaires et les week-ends. Le centre, sur le plateau, est en pente et en partie piéton.",
  },
  quimper: {
    quartiers: [
      ['Le centre historique', "Autour de la cathédrale Saint-Corentin : maisons à pans de bois, ruelles, quais de l'Odet."],
      ['Locmaria', "Quartier des faïenceries au bord de l'Odet, maisons anciennes, au calme."],
      ['Vers la côte', "Bénodet, Fouesnant, la Forêt-Fouesnant : maisons de vacances près des plages."],
    ],
    photo: "À Quimper, les maisons à pans de bois, l'Odet et la cathédrale font la couverture ; pour un logement en ville, la distance aux plages de la côte se met en légende.",
    menage: "À Quimper, le Festival de Cornouaille en juillet concentre les rotations, la côte attire les familles l'été. Le centre historique est en grande partie piéton.",
  },
  reims: {
    quartiers: [
      ['La cathédrale et le centre', "Immeubles Art déco reconstruits après la Grande Guerre, appartements autour de la cathédrale et de la place d'Erlon."],
      ['Le quartier des maisons de champagne', "Autour de Saint-Remi et des crayères : demeures et appartements près des caves."],
      ['La gare et Clairmarais', "Quartier récent près de la gare : appartements pour la clientèle pro, à moins d'une heure de Paris en TGV."],
    ],
    photo: "À Reims, une vue sur la cathédrale et l'ambiance champenoise font la couverture ; la marche jusqu'aux maisons de champagne et à la gare se met en légende.",
    menage: "À Reims, la clientèle pro et les amateurs de champagne font des séjours courts, et le marché de Noël concentre les rotations de fin d'année. Le centre est en partie piéton.",
  },
  rouen: {
    quartiers: [
      ['Le Vieux-Rouen', "Rue du Gros-Horloge, place du Vieux-Marché : maisons à colombages, appartements de caractère, souvent en étage."],
      ['La cathédrale et Saint-Maclou', "Autour de la cathédrale peinte par Monet : immeubles anciens et ruelles."],
      ['La rive gauche et les quais', "Immeubles plus récents, appartements avec vue sur la Seine et la ville."],
    ],
    photo: "À Rouen, les colombages et la cathédrale font la couverture ; une vue sur les flèches ou sur la Seine distingue l'annonce.",
    menage: "À Rouen, la clientèle pro remplit la semaine, l'Armada concentre les rotations les années où elle a lieu. Le centre historique est piéton et les maisons à colombages ont des escaliers étroits.",
  },
  'saint-malo': {
    quartiers: [
      ['Intra-muros', "La ville close dans ses remparts : immeubles en granit d'armateurs, appartements avec vue sur la mer."],
      ['Saint-Servan', "Quartier village autour de la tour Solidor, ports et petites plages."],
      ['Paramé et le Sillon', "La grande plage et ses villas balnéaires, résidences face à la mer."],
    ],
    photo: "À Saint-Malo, le granit, les remparts et la mer font la couverture : une vue sur la plage du Sillon ou sur les îles vend l'annonce. Une villa de Paramé se vend sur la plage à pied.",
    menage: "À Saint-Malo, l'été, les Étonnants Voyageurs au printemps et la Route du Rhum certaines années concentrent les rotations. Intra-muros, l'accès en voiture est limité : prévoir le portage du linge.",
  },
  'saint-tropez': {
    quartiers: [
      ['Le port et le village', "Maisons colorées autour du port et de la Ponche : appartements de prestige, rues étroites."],
      ['Les Salins et la presqu\'île', "Villas avec piscine dans la verdure, près des plages, au calme."],
      ['Ramatuelle et Pampelonne', "Villas et maisons près de la plage de Pampelonne, la clientèle de l'été."],
    ],
    photo: "À Saint-Tropez, la mer, la piscine et la terrasse font la couverture : la clientèle compare des villas haut de gamme. Le soin du shooting et la mise en scène comptent plus qu'ailleurs.",
    menage: "À Saint-Tropez, la clientèle attend un niveau hôtelier, et la saison est courte et intense. Le village est saturé l'été et les villas demandent du temps : piscine, extérieurs, grands volumes de linge.",
  },
  sarlat: {
    quartiers: [
      ['La cité médiévale', "Maisons en pierre dorée et toits de lauzes, ruelles piétonnes : appartements et maisons de caractère."],
      ['Les abords du centre', "Maisons de ville et logements avec parking, à pied de la cité."],
      ['La vallée de la Dordogne', "Gîtes et maisons en pierre avec piscine, entre châteaux et villages perchés."],
    ],
    photo: "À Sarlat, la pierre dorée et les toits de lauzes font la couverture. Une maison du Périgord se vend sur sa piscine, sa terrasse et la vue sur la vallée.",
    menage: "À Sarlat, la saison est concentrée d'avril à octobre, avec des familles et des séjours d'une semaine en été. La cité est piétonne et les maisons de la vallée demandent de la route et l'entretien des piscines.",
  },
  sete: {
    quartiers: [
      ['Les canaux et le centre', "Immeubles colorés le long des canaux, appartements près des quais et des halles."],
      ['Le quartier haut et le mont Saint-Clair', "Rues en pente et maisons avec vue sur la mer et l'étang de Thau."],
      ['La Corniche et les plages', "Résidences et maisons près des grandes plages du Lido."],
    ],
    photo: "À Sète, les canaux, les bateaux colorés et la vue depuis le mont Saint-Clair font la couverture ; la distance aux plages se met en légende.",
    menage: "À Sète, l'été et la Saint-Louis, fin août, concentrent les rotations. Le quartier haut est en pente et le stationnement difficile au centre : prévoir l'accès.",
  },
  troyes: {
    quartiers: [
      ['Le bouchon de Champagne', "Le centre historique en forme de bouchon : maisons à pans de bois colorées, ruelles, appartements de caractère."],
      ['Le quartier de la gare', "Appartements pratiques pour la clientèle pro et les visiteurs des magasins d'usine."],
      ['Les environs', "Maisons avec jardin vers les lacs de la forêt d'Orient et la route du champagne."],
    ],
    photo: "À Troyes, les maisons à pans de bois colorées font la couverture. Pour un logement en dehors du centre, la distance aux lacs ou aux magasins d'usine se met en légende.",
    menage: "À Troyes, les voyageurs des magasins d'usine et des lacs font des séjours courts, surtout le week-end. Le bouchon de Champagne est en partie piéton.",
  },
  vannes: {
    quartiers: [
      ['La ville close', "Dans les remparts : maisons à pans de bois, ruelles pavées, appartements de caractère."],
      ['Le port', "Appartements près du port de plaisance et de la Rabine, ouverts sur le golfe."],
      ['Le golfe du Morbihan', "Arradon, Séné, la presqu'île de Rhuys : maisons avec vue sur le golfe et les îles."],
    ],
    photo: "À Vannes, les pans de bois de la ville close et le golfe font la couverture. Une maison du golfe se vend sur la vue sur l'eau et les îles.",
    menage: "À Vannes, l'été et les festivals autour du golfe concentrent les rotations. La ville close est piétonne : prévoir le portage du linge.",
  },
  versailles: {
    quartiers: [
      ['Notre-Dame', "Autour du marché Notre-Dame : immeubles anciens, appartements bourgeois, à pied du château."],
      ['Saint-Louis', "Le quartier de la cathédrale et du potager du Roi : hôtels particuliers et appartements de caractère."],
      ['Montreuil et les quartiers résidentiels', "Maisons et appartements plus récents, avec parking, à quelques minutes du château."],
    ],
    photo: "À Versailles, le cachet des immeubles anciens et la distance à pied jusqu'au château font l'annonce ; une vue sur les jardins ou le château, même lointaine, se met en couverture.",
    menage: "À Versailles, les visiteurs du château font des séjours courts toute l'année, avec une clientèle pro en semaine qui travaille à Paris. Le stationnement est difficile autour du château.",
  },
}
