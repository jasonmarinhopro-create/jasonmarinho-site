// Études de revenus, villes européennes (29/12/2026) : textes propres à chaque ville.
// Pas de loyer ni de prix d'achat : aucune source comparable à l'ANIL et aux DVF.
import { EUROSTAT, EUROMOIS } from './etudes-sources.mjs'

const dna = (chemin, d) => ({ t: `AirDNA, ${d}`, u: `https://www.airdna.co/vacation-rental-data/app/${chemin}` })
const roi = (chemin, d) => ({ t: `AirROI, ${d}`, u: `https://www.airroi.com/${chemin}` })
const V = (avant, nuits, nuitees, etrangers, sejours) => ({ avant, nuits, nuitees, etrangers, sejours })
const q = (img, nom, texte) => ({ img, nom, texte })
const t = (img, mois, quand, titre, texte) => ({ img, mois, quand, titre, texte })

export const EUROPE = {
  Lisboa: {
    nom: 'Lisbonne', annonces: '15 394', voyageurs: V(4038999, 4160295, 11600764, 10923892, 1027431),
    description: (c, e) => `Un T2 à Lisbonne : ${e(c.revenu)} par an sur Airbnb, ${e(c.reste)} après frais. Quartiers fermés aux nouveaux registres, saisons et règles 2026.`,
    retenir: (c, e) => [
      `Un T2 loué ${c.n} nuits laisse environ <b>${e(c.reste)}</b> après la plateforme et le ménage.`,
      'Dans les quartiers saturés, <b>plus aucun nouveau registre</b> : l\'adresse compte avant le logement.',
      'Le nombre d\'annonces actives a baissé de <b>31 % en un an</b> : ceux qui restent sont mieux remplis.',
    ],
    versus: (c, e) => `Lisbonne se remplit presque toute l'année. C'est ce qui sauve le compte : une bonne nuit laisse ${e(c.parNuit)} une fois la commission et le ménage retirés.`,
    limite: { titre: 'Seuil de blocage d\'un quartier', valeur: () => '10 %', texte: 'de logements touristiques par rapport aux habitations : au-delà, la ville n\'accepte plus de nouveau registre.' },
    ou: { tag: 'Quartiers', titre: 'Sept collines, <em>et des marches</em>', texte: 'Dis toujours combien il y a d\'escaliers entre l\'arrêt de tram et la porte. C\'est la première déception des voyageurs à Lisbonne.', photos: [
      q('lisbonne-alfama', 'Alfama', 'Le fado, les ruelles, le tram 28. Aucune voiture ne monte jusqu\'à la porte.'),
      q('lisbonne-chiado', 'Baixa et Chiado', 'Tout à pied, à plat pour une fois. Clientèle de premiers séjours.'),
      q('lisbonne-belem', 'Belém', 'Les monuments et le fleuve. Plus calme le soir, bien pour les familles.'),
      q('lisbonne-graca', 'Graça', 'Les plus beaux belvédères et une vraie vie de quartier.') ] },
    voyageursTexte: v => `Presque tous tes voyageurs viennent de l'étranger et restent ${v.sejour} nuits. Un livret en anglais n'est pas un plus ici, c'est la base.`,
    temps: [
      t('lisbonne-printemps', [3, 4, 5], 'De mars à mai', 'Les jacarandas', 'La ville devient mauve en mai. Une belle photo de rue fleurie attire l\'œil.'),
      t('lisbonne-fetes', [6], '12 et 13 juin', 'La nuit de Santo António', 'Sardines grillées et musique jusqu\'au matin. À Alfama, préviens du bruit et offre des bouchons d\'oreilles.'),
      t('lisbonne-ete', [7, 8, 9], 'De juillet à septembre', 'Ville et plage', 'Cascais et Caparica sont tout près. Laisse deux serviettes de plage et l\'horaire du train.'),
      t('lisbonne-hiver', [11, 12, 1, 2], 'De novembre à février', 'Les longs séjours', 'Le télétravail remplit le creux. Bureau, bon débit et chauffage : les appartements sont froids en janvier.') ],
    tempsSource: [EUROMOIS],
    regles: [
      ['Le registre avant tout', 'Chaque logement doit être inscrit comme alojamento local, avec un numéro affiché dans l\'annonce.'],
      ['Contention absolue', 'À partir de 10 % de logements touristiques, la zone est fermée aux nouveaux registres. Le centre historique est le plus touché.'],
      ['Contention relative', 'Entre 5 et 10 %, il faut une autorisation de la mairie, accordée au cas par cas.'],
      ['Une carte qui bouge', 'Les seuils sont recalculés régulièrement. Des quartiers ont changé de catégorie en 2026 : vérifie le jour où tu signes.'] ],
    reglesSource: { t: 'Ville de Lisbonne, nouveau règlement', u: 'https://informacao.lisboa.pt/noticias/detalhe/alojamento-local-em-lisboa-tem-novo-regulamento' },
    idees: [
      ['Filme la montée', 'Une courte vidéo du trajet entre le métro et la porte évite les mauvaises surprises et les mauvais avis.'],
      ['Méfie-toi d\'un registre « inclus »', 'En zone de contention, un registre peut tomber à la vente. Fais-le confirmer par la mairie avant de payer.'],
      ['Pense à la valise', 'Beaucoup de vols partent le soir. Une consigne de quartier citée dans ton livret règle la question.'] ],
    faq: (c, e) => [
      ['Peut-on encore ouvrir un Airbnb à Lisbonne ?', 'Oui, hors des zones de contention absolue. Dans les zones relatives, il faut l\'accord de la mairie.'],
      ['Combien rapporte un T2 à Lisbonne ?', `Environ ${e(c.revenu)} de recettes par an pour ${c.n} nuits, soit ${e(c.reste)} après commission et ménage, avant impôts.`],
      ['Quel est le meilleur moment à Lisbonne ?', 'D\'avril à octobre. L\'hiver reste correct si tu acceptes des séjours d\'une semaine et plus.'] ],
    sources: [dna('pt/lisboa/lisbon/overview', 'octobre 2026'), EUROSTAT],
  },
  Porto: {
    annonces: '10 199', voyageurs: V(2630958, 2756513, 7338372, 6755467, 765158),
    description: (c, e) => `Un T2 à Porto : ${e(c.revenu)} par an sur Airbnb, ${e(c.reste)} après frais. Paroisses fermées du centre, saisons, São João et règles à connaître.`,
    retenir: (c, e) => [
      `Compte <b>${e(c.adr)} la nuit</b> pour un T2 : Porto reste moins chère que Lisbonne, avec presque le même remplissage.`,
      'Cinq paroisses du centre historique sont <b>en zone de contention</b>.',
      `Après frais, il reste <b>${e(c.reste)}</b> par an, avant impôts.`,
    ],
    versus: (c, e) => `Les séjours sont courts, donc le ménage pèse lourd : ${e(c.menage)} par an. Passer de deux à trois nuits minimum change plus ton résultat que quelques euros sur le prix.`,
    limite: { titre: 'Une nuit louée te laisse', valeur: (c, e) => e(c.parNuit), texte: 'une fois la commission et la part de ménage retirées.' },
    ou: { tag: 'Quartiers', titre: 'Des deux côtés <em>du Douro</em>', texte: 'La rive d\'en face, Vila Nova de Gaia, est une autre commune avec ses propres règles. Ne confonds pas les deux en cherchant un bien.', photos: [
      q('porto-ribeira', 'Ribeira', 'La carte postale au bord du fleuve. Très visité, très surveillé.'),
      q('porto-cedofeita', 'Cedofeita', 'Galeries, cafés et jeunes créateurs, à quinze minutes à pied du centre.'),
      q('porto-foz', 'Foz do Douro', 'L\'océan et les promenades. Un public plus familial.'),
      q('porto-gaia', 'Gaia, les chais', 'Les caves de porto et la meilleure vue sur la ville.') ] },
    voyageursTexte: v => `La demande progresse encore, avec des séjours de ${v.sejour} nuits. Porto se visite souvent en étape, avant ou après Lisbonne et la vallée du Douro.`,
    temps: [
      t('porto-printemps', [4, 5], 'Avril et mai', 'Les escapades', 'Des couples pour trois nuits. Mets une adresse de vin et une de brunch en première page du livret.'),
      t('porto-joao', [6], '23 et 24 juin', 'La São João', 'La plus grande nuit de l\'année, avec feu d\'artifice sur le fleuve. Ouvre tes dates longtemps avant.'),
      t('porto-vendanges', [9, 10], 'Septembre et octobre', 'Les vendanges du Douro', 'Le train de la vallée part de São Bento. Propose une remise en température du vin, pas une réduction.'),
      t('porto-hiver', [11, 12, 1, 2], 'De novembre à février', 'La pluie', 'Il pleut vraiment. Parapluies à l\'entrée, sèche-linge, et une déshumidification qui marche.') ],
    tempsSource: [EUROMOIS],
    regles: [
      ['Le numéro de registre', 'Obligatoire avant la première nuit et à afficher sur toutes les plateformes.'],
      ['Cinq paroisses sous contrôle', 'Vitória, São Nicolau, Sé, Santo Ildefonso et Miragaia dépassent 15 % de logements touristiques.'],
      ['Les exceptions', 'Dans ces paroisses, un nouveau registre reste possible à titre exceptionnel, par exemple après une réhabilitation reconnue par la ville.'],
      ['Le ménage dans les registres', 'La mairie a lancé en 2026 l\'annulation de plus d\'un millier de registres irréguliers. Tiens ton dossier à jour, assurance comprise.'] ],
    reglesSource: { t: 'Viva Porto, les règles de la ville', u: 'https://viva-porto.pt/o-panorama-das-regras-do-alojamento-local-no-porto/' },
    idees: [
      ['Joue la carte du trajet', 'L\'aéroport est relié par le métro. Indique la ligne, la durée à pied et le prix du billet.'],
      ['Assèche avant de décorer', 'L\'humidité est le premier reproche dans les vieux immeubles. Un déshumidificateur vaut mieux qu\'un nouveau canapé.'],
      ['Regarde Bonfim', 'À l\'est du centre, hors des cinq paroisses, le quartier se rénove vite et reste accessible à pied.'] ],
    faq: (c, e) => [
      ['Peut-on ouvrir un logement touristique dans le centre de Porto ?', 'En principe non dans les cinq paroisses en contention, sauf exception accordée par la ville. Ailleurs, l\'inscription reste possible.'],
      ['Combien gagne un T2 à Porto ?', `Environ ${e(c.revenu)} par an pour ${c.n} nuits. Il reste ${e(c.reste)} après la plateforme et le ménage.`],
      ['Porto ou Lisbonne ?', 'Lisbonne vend la nuit un peu plus cher. Porto demande un prix d\'entrée plus doux : compare surtout la rue et le registre.'] ],
    sources: [dna('pt/porto/porto/overview', 'septembre 2026'), EUROSTAT],
  },
  Funchal: {
    annonces: '2 923', voyageurs: V(664419, 862490, 2448762, 2232755, 130827),
    description: (c, e) => `Un T2 à Funchal : ${e(c.revenu)} par an sur Airbnb, ${e(c.reste)} après frais. Nouveau règlement de juin 2026, maisons autorisées, saisons de Madère.`,
    retenir: (c, e) => [
      'Le règlement du 29 juin 2026 couvre <b>toute la commune</b> : les appartements sont presque fermés, les maisons restent possibles.',
      `Les voyageurs restent <b>près d'une semaine</b>, donc peu de ménages pour ${c.n} nuits.`,
      `Un T2 laisse <b>${e(c.reste)}</b> par an après frais, avant impôts.`,
    ],
    versus: (c, e) => `Madère a un avantage rare : des séjours longs. Le ménage ne coûte que ${e(c.menage)} sur l'année, bien moins que dans une ville de week-end.`,
    limite: { titre: 'Une nuit louée te laisse', valeur: (c, e) => e(c.parNuit), texte: 'après commission et ménage. La moyenne du marché comprend des villas : un petit appartement peut être en dessous.' },
    ou: { tag: 'Quartiers', titre: 'La ville <em>en amphithéâtre</em>', texte: 'Funchal monte vite depuis le port. Plus tu es haut, plus la vue est belle et plus la voiture devient utile.', photos: [
      q('funchal-velha', 'La vieille ville', 'Portes peintes et restaurants. Animé le soir.'),
      q('funchal-lido', 'Le Lido', 'La promenade et les piscines d\'eau de mer. Le secteur des vacanciers fidèles.'),
      q('funchal-monte', 'Monte', 'Le téléphérique, les jardins, l\'air plus frais.'),
      q('funchal-port', 'Le port et la marina', 'Les bateaux partent d\'ici voir les baleines. Pratique sans voiture.') ] },
    voyageursTexte: v => `La plus forte hausse des quatorze villes européennes de cette série : l'île attire et les séjours durent ${v.sejour} nuits en moyenne. Équipe la cuisine pour de vrais repas.`,
    temps: [
      t('funchal-fleurs', [4, 5], 'Au printemps', 'La fête des fleurs', 'Le défilé remplit la ville. Les dates changent chaque année : bloque ton prix dès leur annonce.'),
      t('funchal-ete', [6, 7, 8, 9], 'De juin à septembre', 'Mer et levadas', 'Ils marchent le matin et nagent l\'après-midi. Un bac à chaussures sauve ton carrelage.'),
      t('funchal-automne', [10, 11], 'Octobre et novembre', 'La douceur', 'Encore bon pour se baigner. Des couples retraités du nord de l\'Europe, souvent deux semaines.'),
      t('funchal-nouvelan', [12, 1, 2], 'Fin décembre', 'Le feu d\'artifice', 'Le réveillon de Funchal est célèbre. Une terrasse avec vue sur la baie se réserve très tôt.') ],
    tempsSource: [EUROMOIS],
    regles: [
      ['La paroisse de Sé', 'Zone 1 : en principe, aucun nouveau registre. Les exceptions sont très limitées.'],
      ['Les neuf autres paroisses', 'Zone 2 : de nouveaux registres sont admis pour les maisons individuelles et les chambres dans ces maisons.'],
      ['Les appartements', 'Ils sont écartés, sauf cas particuliers comme un immeuble entièrement prévu pour des commerces ou des services.'],
      ['Mettre en pause', 'Tu peux suspendre un registre jusqu\'à cinq ans si tu loues le logement à des habitants.'] ],
    reglesSource: { t: 'Règlement 787/2026, Diário da República', u: 'https://diariodarepublica.pt/dr/detalhe/regulamento/787-2026-1139824458' },
    idees: [
      ['Cherche une petite maison', 'C\'est la porte que le règlement a laissée ouverte. Une maison sur les hauteurs avec parking se loue bien.'],
      ['Règle la question de la voiture', 'Pente, virages, stationnement : photographie la place et donne sa largeur.'],
      ['Prépare le jour de vent', 'L\'aéroport ferme parfois. Un message prêt, avec tes conditions pour une nuit de plus, rassure tout le monde.'] ],
    faq: (c, e) => [
      ['Peut-on encore louer un appartement sur Airbnb à Funchal ?', 'Un appartement déjà inscrit peut continuer. Pour un nouveau registre, le règlement de 2026 réserve presque tout aux maisons.'],
      ['Combien rapporte un T2 à Funchal ?', `Environ ${e(c.revenu)} par an pour ${c.n} nuits, soit ${e(c.reste)} après commission et ménage.`],
      ['Y a-t-il une basse saison à Madère ?', 'Très peu. Le climat reste doux en hiver et le Nouvel An est l\'un des meilleurs moments.'] ],
    sources: [roi('report/world/portugal/madeira/funchal', 'octobre 2026'), EUROSTAT],
  },
  Madrid: {
    annonces: '18 943', voyageurs: V(4419782, 4549691, 12321894, 9206773, 1235257),
    description: (c, e) => `Un T2 à Madrid : ${e(c.revenu)} par an sur Airbnb, ${e(c.reste)} après frais. Plan Reside, double autorisation, quartiers et saisons de la capitale.`,
    retenir: (c, e) => [
      'Dans le centre, un appartement au milieu de voisins <b>ne peut plus obtenir de licence</b>.',
      `Avec une licence, un T2 laisse environ <b>${e(c.reste)}</b> par an.`,
      'La demande est <b>régulière</b> : aucun mois ne dépasse 9,5 % des nuits de l\'année.',
    ],
    versus: (c, e) => `${e(c.revenu)} de recettes, c'est le chiffre d'un logement autorisé. Sans licence de la ville, il vaut zéro, et l'amende peut dépasser une année de revenus.`,
    limite: { titre: 'Demandes de licence en 2026', valeur: () => '51', texte: 'jusqu\'en septembre dans toute la ville, contre 289 en 2024. La porte est devenue étroite.' },
    ou: { tag: 'Quartiers', titre: 'Une ville <em>de barrios</em>', texte: 'Le règlement coupe Madrid en deux : le centre historique, très fermé, et le reste, où un accès indépendant peut suffire.', photos: [
      q('madrid-sol', 'Sol et Gran Vía', 'Tout est là, le bruit aussi. Double vitrage indispensable.'),
      q('madrid-malasana', 'Malasaña', 'Bars, friperies, clientèle jeune.'),
      q('madrid-salamanca', 'Salamanca', 'Boutiques et avenues calmes. Les voyageurs d\'affaires l\'aiment.'),
      q('madrid-retiro', 'Retiro', 'Le parc, les musées à pied, des familles.') ] },
    voyageursTexte: v => `Un quart des nuitées environ vient d'Espagne : écris ton annonce en espagnol d'abord. Les séjours durent ${v.sejour} nuits.`,
    temps: [
      t('madrid-printemps', [3, 4, 5], 'De mars à mai', 'San Isidro et les terrasses', 'La fête de la ville tombe le 15 mai. C\'est la meilleure lumière et l\'un des meilleurs mois.'),
      t('madrid-pride', [6, 7], 'Fin juin et début juillet', 'La Pride', 'Un des plus grands rassemblements d\'Europe. Chueca affiche complet, les quartiers voisins aussi.'),
      t('madrid-aout', [8], 'Août', 'La ville au ralenti', 'Les Madrilènes partent, des touristes arrivent. Sans climatisation, n\'espère rien ; avec, baisse le minimum de nuits.'),
      t('madrid-noel', [11, 12, 1], 'De novembre au 6 janvier', 'Lumières et Rois mages', 'Les fêtes durent jusqu\'au 6 janvier. Garde ces dates pour des familles, avec quatre nuits minimum.') ],
    tempsSource: [EUROMOIS],
    regles: [
      ['Au centre', 'Le Plan Reside refuse les appartements touristiques isolés dans les immeubles d\'habitation, même au rez-de-chaussée.'],
      ['Hors du centre', 'C\'est possible avec un accès indépendant de celui des voisins.'],
      ['Deux autorisations', 'La ville donne le droit d\'usage, la région inscrit le logement au registre du tourisme. Il faut les deux.'],
      ['L\'accord des copropriétaires', 'Trois cinquièmes des voix sont demandés pour un nouveau logement touristique.'] ],
    reglesSource: { t: 'Observatorio Inmobiliario, le Plan Reside', u: 'https://observatorioinmobiliario.es/noticias/residencial/el-plan-reside-de-madrid-entra-en-vigor-veta-las-vut-de-particulares-y-abre-la-puerta-a-grandes-operadores/' },
    idees: [
      ['Demande la licence avant la visite', 'Un vendeur qui répond « tout le monde le fait » t\'a déjà répondu.'],
      ['Regarde la location au mois', 'Étudiants, missions, soins : au-delà d\'un mois, le cadre est différent et la demande solide.'],
      ['Montre la climatisation', 'Une photo de l\'appareil et de sa télécommande. L\'été, c\'est la question numéro un.'] ],
    faq: (c, e) => [
      ['Peut-on louer son appartement sur Airbnb à Madrid ?', 'Seulement avec l\'autorisation de la ville et l\'inscription régionale. Dans un immeuble d\'habitants du centre, elle n\'est plus donnée.'],
      ['Combien rapporte un T2 à Madrid ?', `Environ ${e(c.revenu)} par an pour ${c.n} nuits, soit ${e(c.reste)} après commission et ménage.`],
      ['Quel mois est le plus faible ?', 'Février, avec 6,8 % des nuits de l\'année, puis janvier. Août recule un peu à cause de la chaleur.'] ],
    sources: [dna('es/madrid/madrid/overview', '2026'), EUROSTAT],
  },
  Barcelona: {
    nom: 'Barcelone', alerte: 'Pour un logement qui a déjà sa licence', annonces: '13 115', voyageurs: V(4185018, 4350424, 13179021, 12113524, 937341),
    description: (c, e) => `Un T2 à Barcelone : ${e(c.revenu)} par an sur Airbnb, ${e(c.reste)} après frais. Aucune nouvelle licence, fin annoncée en novembre 2028 : que faire ?`,
    retenir: (c, e) => [
      'La ville <b>ne donne plus de licence</b> et veut éteindre les 10 101 existantes en novembre 2028.',
      `Les revenus sont élevés, <b>${e(c.reste)}</b> par an pour un T2, mais ils ont une date de fin.`,
      'Acheter aujourd\'hui un appartement « avec licence », c\'est acheter <b>moins de deux ans</b> d\'activité garantie.',
    ],
    versus: (c, e) => `C'est l'une des villes les plus rentables de cette série, et la plus fragile. ${e(c.revenu)} par an ne suffisent pas à payer le surprix d'une licence qui s'arrête.`,
    limite: { titre: 'Fin annoncée des licences', valeur: () => '2028', texte: 'en novembre. La ville a dit qu\'elle ne les renouvellerait pas ; la loi catalane prévoit une durée de cinq ans.' },
    ou: { tag: 'Quartiers', titre: 'De la mer <em>à la colline</em>', texte: 'Ces repères servent si tu as déjà une licence, ou si tu loues au mois. Ils ne disent pas qu\'une nouvelle location à la nuit est possible.', photos: [
      q('barcelone-gotic', 'Le quartier gothique', 'Des ruelles sombres et vivantes. Les voisins sont à bout : le silence après 22 h n\'est pas une option.'),
      q('barcelone-eixample', 'L\'Eixample', 'Les grands immeubles à cour, la Sagrada Família, de vraies chambres.'),
      q('barcelone-gracia', 'Gràcia', 'Des places de village. Clientèle de séjours plus longs.'),
      q('barcelone-mer', 'Barceloneta', 'La plage au bout de la rue, des appartements minuscules.') ] },
    voyageursTexte: v => `Les séjours durent ${v.sejour} nuits, et les voyageurs viennent presque tous de l'étranger. Ils arrivent souvent à trois par logement : deux vrais couchages valent mieux qu'un grand salon.`,
    temps: [
      t('barcelone-mwc', [3], '1er au 4 mars 2027', 'Le salon du mobile', 'Des professionnels, seuls, pour quatre nuits. Facture rapide et arrivée tardive.'),
      t('barcelone-printemps', [4, 5, 6], 'D\'avril à juin', 'La belle saison', 'Le 23 avril, la Sant Jordi couvre la ville de livres et de roses. Elle finit sur les feux de la Saint-Jean.'),
      t('barcelone-ete', [7, 8], 'Juillet et août', 'Plage et chaleur', 'Climatisation, ventilateur de secours et douche de retour de plage.'),
      t('barcelone-merce', [9, 10], 'Fin septembre', 'La Mercè', 'La fête de la ville, avec ses tours humaines. L\'automne est plus doux et presque aussi plein.') ],
    tempsSource: [{ t: 'GSMA, MWC Barcelona 2027', u: 'https://www.gsma.com/about-us/regions/europe/gsma_events/mwc27-barcelona/' }, EUROMOIS],
    regles: [
      ['Pas de nouvelle licence', 'La ville n\'en accorde plus pour un logement entier. Le numéro HUT est exigé dans chaque annonce.'],
      ['Novembre 2028', 'Date annoncée pour l\'extinction des licences actuelles. Jusque-là, elles restent valables.'],
      ['Le cadre catalan', 'Un décret de 2023 impose une licence d\'urbanisme de cinq ans. Le Tribunal constitutionnel l\'a validé en mars 2025.'],
      ['Louer sans licence', 'La ville contrôle beaucoup et les amendes sont lourdes. Ne tente pas.'] ],
    reglesSource: { t: 'RadarVUT, règles de Barcelone en 2026', u: 'https://www.radarvut.com/normativa/barcelona' },
    idees: [
      ['Si tu as une licence, prépare la suite', 'Calcule dès maintenant ce que donnerait une location au mois ou une vente en 2028.'],
      ['Regarde hors de la commune', 'Sitges ou la côte ont leurs propres règles. Vérifie-les mairie par mairie.'],
      ['Soigne les voisins', 'Un capteur de bruit et ton numéro affiché dans l\'entrée évitent la plainte de trop.'] ],
    faq: (c, e) => [
      ['Peut-on encore ouvrir un Airbnb à Barcelone ?', 'Non, pas pour un logement entier : la ville ne donne plus de licence.'],
      ['Que se passe-t-il en 2028 ?', 'La mairie a annoncé que les licences existantes ne seraient pas renouvelées en novembre 2028. La décision peut encore être discutée : suis-la de près.'],
      ['Combien rapporte un T2 avec licence ?', `Environ ${e(c.revenu)} par an pour ${c.n} nuits, soit ${e(c.reste)} après commission et ménage.`] ],
    sources: [dna('es/barcelona/barcelona/overview', 'décembre 2026'), EUROSTAT],
  },
  Sevilla: {
    nom: 'Séville', annonces: '7 659', voyageurs: V(2128300, 2269428, 6749029, 4831241, 668556),
    description: (c, e) => `Un T2 à Séville : ${e(c.revenu)} par an sur Airbnb, ${e(c.reste)} après frais. Plafond de 10 % par quartier, dates de la Feria 2027 et saisons.`,
    retenir: (c, e) => [
      'La règle est simple à lire : <b>10 % de logements touristiques par quartier</b>, pas un de plus.',
      'Le centre ancien et le vieux Triana sont <b>déjà pleins</b>.',
      `Deux semaines de printemps font une part énorme de l'année. Au total, un T2 laisse <b>${e(c.reste)}</b>.`,
    ],
    versus: (c, e) => `La moyenne de ${e(c.adr)} la nuit cache deux villes : celle de la Semaine sainte et de la Feria, et celle d'août, quand il fait 40 degrés.`,
    limite: { titre: 'Plafond par quartier', valeur: () => '10 %', texte: 'des logements. Une fois atteint, la ville refuse les nouvelles demandes.' },
    ou: { tag: 'Quartiers', titre: 'Autour <em>de la Giralda</em>', texte: 'Le 10 % se compte quartier par quartier, parmi 108. Deux rues d\'écart peuvent changer la réponse.', photos: [
      q('seville-cruz', 'Santa Cruz', 'Patios et orangers. Complet côté licences.'),
      q('seville-triana', 'Triana', 'Le flamenco et les céramistes, de l\'autre côté du pont.'),
      q('seville-macarena', 'Macarena', 'Plus populaire, à pied du centre. Vérifie le pourcentage du quartier.'),
      q('seville-nervion', 'Nervión', 'La gare, le stade, des immeubles récents avec ascenseur.') ] },
    voyageursTexte: v => `Séville garde beaucoup de voyageurs espagnols, près de trois nuitées sur dix. Les séjours sont de ${v.sejour} nuits, souvent calés sur un week-end.`,
    temps: [
      t('seville-santa', [3], '21 au 28 mars 2027', 'La Semaine sainte', 'Les processions passent sous les fenêtres. Un balcon sur le parcours vaut de l\'or : dis-le.'),
      t('seville-feria', [4], '12 au 18 avril 2027', 'La Feria', 'Ils rentrent à l\'aube en robe à volants. Prévois un miroir en pied, un fer et un départ tardif.'),
      t('seville-ete', [7, 8], 'Juillet et août', 'La fournaise', 'Climatisation dans chaque chambre, volets fermés l\'après-midi. Baisse le prix sans regret.'),
      t('seville-automne', [10, 11, 12], 'D\'octobre à décembre', 'La deuxième saison', 'Il fait bon, les files sont courtes. Des couples du nord de l\'Europe, trois ou quatre nuits.') ],
    tempsSource: [{ t: 'Andalucia.com, Feria 2027', u: 'https://www.andalucia.com/node/6394' }, EUROMOIS],
    regles: [
      ['Le pourcentage du quartier', 'La ville publie trois zones. Au-dessus de 10 %, c\'est non.'],
      ['Onze quartiers fermés', 'Santa Cruz, Arenal, Alfalfa, San Bartolomé, le vieux Triana et leurs voisins.'],
      ['Le registre andalou', 'Le logement s\'inscrit au registre du tourisme d\'Andalousie, en plus du feu vert de la ville.'],
      ['Un durcissement possible', 'La mairie étudie depuis novembre 2026 un plafond plus bas que 10 %. Rien n\'est figé.'] ],
    reglesSource: { t: 'RadarVUT, règles de Séville en 2026', u: 'https://www.radarvut.com/normativa/sevilla' },
    idees: [
      ['Fixe tes prix de printemps en été', 'La Semaine sainte et la Feria se réservent très tôt. Ouvre le calendrier un an avant.'],
      ['Vends le patio', 'Une photo du patio à l\'ombre, avec un verre d\'eau fraîche, dit tout en juillet.'],
      ['Regarde près de la gare', 'Nervión et Santa Justa attirent les voyageurs du train, et la règle y est moins serrée.'] ],
    faq: (c, e) => [
      ['Peut-on obtenir une licence touristique à Séville ?', 'Oui, si ton quartier est sous les 10 %. Dans le centre ancien et le vieux Triana, non.'],
      ['Quand a lieu la Feria en 2027 ?', 'Du 13 au 18 avril, avec l\'allumage des lumières le soir du 12.'],
      ['Combien rapporte un T2 à Séville ?', `Environ ${e(c.revenu)} par an pour ${c.n} nuits, soit ${e(c.reste)} après commission et ménage.`] ],
    sources: [dna('es/sevilla/seville/overview', 'octobre 2026'), EUROSTAT],
  },
  Valencia: {
    titre: 'Rentabilité Airbnb à Valencia (Espagne) : combien ça rapporte ?', annonces: '7 311', voyageurs: V(2067160, 2038470, 5712674, 4621865, 478655),
    description: (c, e) => `Un T2 à Valencia, en Espagne : ${e(c.revenu)} par an sur Airbnb, ${e(c.reste)} après frais. Limite de 2 % par quartier votée en 2026, Fallas, plages.`,
    retenir: (c, e) => [
      'Depuis mars 2026, les logements touristiques sont limités à <b>2 % du parc</b> dans chaque quartier.',
      'Le nombre de nuits a <b>légèrement baissé</b> en 2025 : la ville serre la vis et cela se voit.',
      `Un T2 autorisé laisse <b>${e(c.reste)}</b> par an, avant impôts.`,
    ],
    versus: (c, e) => `Valencia vend la nuit moins cher que Séville et Barcelone, mais les séjours y sont plus longs qu'à Séville. Moins de rotations, moins de draps, et ${e(c.menage)} de ménage sur l'année.`,
    limite: { titre: 'Part maximale par quartier', valeur: () => '2 %', texte: 'des logements. Si le quartier, le district ou l\'îlot dépasse sa limite, tout est bloqué.' },
    ou: { tag: 'Quartiers', titre: 'Du vieux centre <em>à la plage</em>', texte: 'L\'ancien lit du fleuve, devenu un parc, relie tout à vélo. Un garage pour deux vélos vaut une chambre de plus.', photos: [
      q('valencia-carmen', 'El Carmen', 'Le centre médiéval et ses fresques. Bruyant le week-end.'),
      q('valencia-ruzafa', 'Ruzafa', 'Cafés et marchés, clientèle jeune et créative.'),
      q('valencia-cabanyal', 'El Cabanyal', 'Les maisons de pêcheurs carrelées, à deux pas du sable.'),
      q('valencia-arts', 'La Cité des arts', 'Immeubles récents, piscine parfois, idéal avec des enfants.') ] },
    voyageursTexte: v => `${v.sejour} nuits par séjour : on vient ici pour vivre un peu, pas seulement pour visiter. Une machine à laver et une bonne poêle comptent.`,
    temps: [
      t('valencia-fallas', [3], '15 au 19 mars', 'Les Fallas', 'Des pétards jour et nuit, des géants brûlés le 19. Préviens les familles avec bébé et les propriétaires de chien.'),
      t('valencia-ete', [6, 7, 8, 9], 'De juin à septembre', 'La plage en ville', 'Parasol, glacière, tapis de sable. C\'est ce qui te distingue d\'un hôtel du centre.'),
      t('valencia-automne', [10, 11], 'Octobre et novembre', 'Le riz et la lumière', 'Il fait encore bon. Le marathon de décembre commence à remplir les dernières semaines.'),
      t('valencia-hiver', [12, 1, 2], 'De décembre à février', 'Les nomades', 'Soleil d\'hiver et télétravail. Au-delà d\'un mois, renseigne-toi : les règles changent.') ],
    tempsSource: [EUROMOIS],
    regles: [
      ['2 % par quartier et par district', 'La norme votée le 31 mars 2026 s\'applique aux nouveaux logements touristiques.'],
      ['15 % des rez-de-chaussée', 'Une deuxième limite vise les locaux en bas d\'immeuble, îlot par îlot.'],
      ['Le nombre de places', 'Troisième filtre : les places touristiques ne doivent pas dépasser 8 % des habitants du secteur.'],
      ['Le registre régional', 'Le numéro de la Communauté valencienne doit figurer dans l\'annonce.'] ],
    reglesSource: { t: 'Valencia Extra, la nouvelle norme', u: 'https://www.valenciaextra.com/es/valencia/valencia-endurece-su-normativa-de-apartamentos-turisticos-para-proteger-el-tejido-residencial_584556_102.html' },
    idees: [
      ['Demande les trois chiffres', 'Quartier, district, îlot : fais écrire la réponse par la mairie avant tout compromis.'],
      ['Mets deux vélos', 'La ville est plate et le parc du Turia la traverse. C\'est l\'équipement le plus cité dans une bonne journée.'],
      ['Explique la paella', 'Un plat adapté, une adresse au marché central, une recette : ils en parleront dans leur avis.'] ],
    faq: (c, e) => [
      ['Peut-on ouvrir un logement touristique à Valencia en 2026 ?', 'Seulement si le quartier, le district et l\'îlot sont sous leurs limites. Demande la réponse écrite de la mairie pour ton adresse.'],
      ['Combien rapporte un T2 à Valencia ?', `Environ ${e(c.revenu)} par an pour ${c.n} nuits, soit ${e(c.reste)} après commission et ménage.`],
      ['Faut-il louer pendant les Fallas ?', 'Oui, la demande est très forte. Annonce le bruit clairement pour éviter un mauvais avis.'] ],
    sources: [dna('es/valencia/valencia/overview', 'septembre 2026'), EUROSTAT],
  },
  Roma: {
    nom: 'Rome', annonces: '30 558', voyageurs: V(5110056, 5985032, 18775424, 16529057, 1545498),
    description: (c, e) => `Un T2 à Rome : ${e(c.revenu)} par an sur Airbnb, ${e(c.reste)} après frais. Code CIN obligatoire, règlement attendu, quartiers et saisons de la ville.`,
    retenir: (c, e) => [
      `Rome gagne encore des voyageurs : un T2 laisse environ <b>${e(c.reste)}</b> par an après frais.`,
      'Le code national <b>CIN</b> est obligatoire depuis janvier 2025, sur l\'annonce et à l\'entrée.',
      'La ville prépare <b>son propre règlement</b> : garde une marge dans tes calculs.',
    ],
    versus: (c, e) => `2025 était une année sainte et a gonflé la fréquentation. Garde une marge dans ton budget, et prends le reste comme une bonne surprise.`,
    limite: { titre: 'Avec 15 % de recettes en moins', valeur: (c, e) => e(c.reste * .85), texte: 'c\'est le montant sur lequel bâtir un projet prudent, après commission et ménage.' },
    ou: { tag: 'Quartiers', titre: 'Où dorment <em>les voyageurs</em>', texte: 'Le métro évite une bonne partie du centre historique. Compte la distance à pied, pas en stations.', photos: [
      q('rome-centre', 'Le centre historique', 'Panthéon, Navone, Trevi. Le plus demandé, et le premier visé par les restrictions.'),
      q('rome-trastevere', 'Trastevere', 'Le lierre et les trattorias. Très vivant la nuit.'),
      q('rome-prati', 'Prati', 'À côté du Vatican. Rues larges, ascenseurs, clientèle de familles.'),
      q('rome-monti', 'Monti', 'Le petit village derrière le Colisée.') ] },
    voyageursTexte: v => `${v.plus} de nuits en plus en un an, portées par le Jubilé. Les groupes sont grands, plus de trois personnes par logement en moyenne : pense couchages et deuxième salle de bain.`,
    temps: [
      t('rome-paques', [3, 4], '28 mars 2027', 'Pâques', 'La place Saint-Pierre se remplit une semaine entière. Prati part en premier.'),
      t('rome-printemps', [5, 6], 'Mai et juin', 'Le meilleur moment', 'Longues journées, chaleur supportable. Quatre nuits minimum passent sans mal.'),
      t('rome-ete', [7, 8], 'Juillet et août', 'La chaleur', 'Des familles malgré tout. Climatisation, volets, gourde et carte des fontaines d\'eau potable.'),
      t('rome-automne', [9, 10, 11], 'De septembre à novembre', 'L\'ottobrata', 'Les Romains ont un mot pour leur automne doré. Aussi fort que le printemps.') ],
    tempsSource: [EUROMOIS],
    regles: [
      ['Le code CIN', 'À demander sur la base du ministère du Tourisme, puis à afficher devant le logement et dans l\'annonce.'],
      ['La déclaration des voyageurs', 'L\'identité de chaque voyageur se transmet à la police sur le portail Alloggiati, dans les 24 heures.'],
      ['Dans le centre', 'La ville a gelé les changements d\'usage vers le tourisme en attendant son règlement.'],
      ['Ce qui se prépare', 'Un plafond de 120 jours et l\'obligation d\'habiter l\'immeuble sont évoqués. Rien de voté à notre connaissance.'] ],
    reglesSource: { t: 'BnB Academy, règlements des villes d\'art', u: 'https://www.bnbacademy.it/blog/regolamenti-comunali-affitti-brevi-citta-arte' },
    idees: [
      ['Reçois en personne le premier soir', 'Ou organise une arrivée très claire : l\'Italie est exigeante sur le contrôle d\'identité.'],
      ['Donne la fontaine la plus proche', 'Les nasoni coulent partout et l\'eau est bonne. Une carte de poche suffit à faire un bon avis.'],
      ['Évite de tout miser sur le centre', 'Prati, San Giovanni ou Ostiense sont moins exposés à la prochaine règle.'] ],
    faq: (c, e) => [
      ['Que faut-il pour louer sur Airbnb à Rome ?', 'Un code CIN, l\'affichage du code et la déclaration des voyageurs à la police. Une taxe de séjour s\'ajoute par personne et par nuit.'],
      ['Rome va-t-elle limiter les locations courtes ?', 'La ville y travaille et a déjà gelé les changements d\'usage au centre. Vérifie l\'état du texte avant d\'acheter.'],
      ['Combien rapporte un T2 à Rome ?', `Environ ${e(c.revenu)} par an pour ${c.n} nuits, soit ${e(c.reste)} après commission et ménage.`] ],
    sources: [dna('it/lazio/rome/revenue', 'septembre 2026'), EUROSTAT],
  },
  Firenze: {
    nom: 'Florence', annonces: '11 566', voyageurs: V(2034689, 2086431, 6018397, 5320446, 585755),
    description: (c, e) => `Un T2 à Florence : ${e(c.revenu)} par an sur Airbnb, ${e(c.reste)} après frais. Centre UNESCO fermé, autorisation de cinq ans, zones élargies en 2026.`,
    retenir: (c, e) => [
      'Aucune <b>nouvelle location courte</b> dans le centre UNESCO depuis mai 2025.',
      'Depuis juin 2026, le gel <b>déborde sur d\'autres zones</b> autour du centre.',
      `Ceux qui louaient déjà en 2024 gardent leur place : environ <b>${e(c.reste)}</b> par an pour un T2.`,
    ],
    versus: (c, e) => `L'offre est figée, la demande monte. Pour un logement déjà en règle, ${e(c.adr)} la nuit n'est pas un plafond. Pour un nouveau venu, le chiffre ne sert qu'hors des zones gelées.`,
    limite: { titre: 'Durée d\'une autorisation', valeur: () => '5 ans', texte: 'logement par logement, pour toute location de trente jours au plus.' },
    ou: { tag: 'Quartiers', titre: 'Dedans ou dehors, <em>c\'est la question</em>', texte: 'Le tramway a rapproché les quartiers du dehors. C\'est là que se joue une nouvelle activité.', photos: [
      q('florence-duomo', 'Autour du Duomo', 'Le cœur de la zone gelée. Réservé à ceux qui y étaient déjà.'),
      q('florence-oltrarno', 'Oltrarno', 'Les artisans et les places du soir, aussi dans le périmètre UNESCO.'),
      q('florence-marco', 'Campo di Marte', 'Résidentiel, avec le stade et une gare. Vérifie la zone exacte.'),
      q('florence-collines', 'Les collines', 'Fiesole et ses jardins sont une autre commune, avec d\'autres règles.') ] },
    voyageursTexte: v => `Neuf nuitées sur dix environ sont prises par des étrangers, pour ${v.sejour} nuits. Beaucoup rayonnent en Toscane : donne les horaires de train pour Sienne et Lucques.`,
    temps: [
      t('florence-printemps', [4, 5], 'Avril et mai', 'Les iris et les musées', 'Le jardin des iris n\'ouvre que quelques semaines. Rappelle de réserver les Offices avant de partir.'),
      t('florence-juin', [6], '24 juin', 'La Saint-Jean', 'Le calcio historique et le feu d\'artifice sur l\'Arno. Le salon Pitti Uomo tombe aussi en juin.'),
      t('florence-ete', [7, 8], 'Juillet et août', 'La cuvette', 'Florence étouffe. Un vrai climatiseur, pas un ventilateur, et des volets pleins.'),
      t('florence-automne', [9, 10, 11], 'De septembre à novembre', 'Vin et huile nouvelle', 'Vendanges puis récolte des olives. Une bouteille d\'huile fraîche vaut tous les cadeaux.') ],
    tempsSource: [EUROMOIS],
    regles: [
      ['Centre historique', 'Aucune nouvelle activité de location courte dans le périmètre UNESCO.'],
      ['Zones ajoutées', 'La délibération du 4 juin 2026 étend le gel à d\'autres secteurs depuis le 21 juin. Demande la carte.'],
      ['Déjà en règle en 2024', 'Ces logements sont protégés jusqu\'au 31 mai 2028.'],
      ['Partout en Italie', 'Le code CIN et la déclaration des voyageurs à la police s\'ajoutent à l\'autorisation de la ville.'] ],
    reglesSource: { t: 'BnB Academy, règles de Florence', u: 'https://www.bnbacademy.it/blog/affitti-brevi-firenze-guida-host' },
    idees: [
      ['Suis la ligne de tram', 'À quinze minutes de Santa Maria Novella, un logement hors zone gelée garde une vraie demande.'],
      ['Protège ton antériorité', 'Si tu louais en 2024, garde contrats, déclarations et relevés : c\'est ta preuve.'],
      ['Aide pour la voiture', 'Le centre est interdit aux non-résidents motorisés et les amendes arrivent chez toi en photo. Donne un parking précis.'] ],
    faq: (c, e) => [
      ['Peut-on ouvrir un Airbnb dans le centre de Florence ?', 'Non. Les nouvelles activités y sont interdites, et d\'autres secteurs ont été ajoutés en juin 2026.'],
      ['Le règlement a-t-il été attaqué ?', 'Oui. Le tribunal administratif de Toscane a rejeté les recours en 2026.'],
      ['Combien rapporte un T2 à Florence ?', `Environ ${e(c.revenu)} par an pour ${c.n} nuits, soit ${e(c.reste)} après commission et ménage.`] ],
    sources: [dna('it/toscana/florence/overview', 'octobre 2026'), EUROSTAT],
  },
  Bruxelles: {
    annonces: '4 120', voyageurs: V(971157, 966226, 2283842, 2103610, 294385),
    description: (c, e) => `Un T2 à Bruxelles : ${e(c.revenu)} par an sur Airbnb, ${e(c.reste)} après frais. Nouvelles règles au 1er janvier 2027, quartiers et calendrier européen.`,
    retenir: (c, e) => [
      'De nouvelles règles s\'appliquent au <b>1er janvier 2027</b>, plus simples pour ta résidence principale.',
      'La clientèle est double : <b>les institutions en semaine</b>, les visiteurs le week-end.',
      `Un T2 laisse environ <b>${e(c.reste)}</b> par an après frais.`,
    ],
    versus: (c, e) => `À ${e(c.adr)} la nuit, Bruxelles ne fait pas rêver sur le papier. Sa force est la régularité : quand l'Europe siège, les nuits de semaine partent toutes seules.`,
    limite: { titre: 'Ta résidence principale, 120 nuits', valeur: (c, e) => e(c.plafond(120)), texte: 'c\'est ce qu\'il peut rester après commission et ménage si tu loues ton chez-toi 120 nuits dans l\'année.' },
    ou: { tag: 'Quartiers', titre: 'Dix-neuf communes, <em>dix-neuf guichets</em>', texte: 'Pour un bien qui n\'est pas ta résidence principale, l\'urbanisme se règle avec la commune. D\'un trottoir à l\'autre, elle peut changer.', photos: [
      q('bruxelles-centre', 'Grand-Place et îlot Sacré', 'Le premier séjour, à pied de tout. Bruyant.'),
      q('bruxelles-europe', 'Quartier européen', 'Plein du lundi au jeudi, vide le dimanche.'),
      q('bruxelles-ixelles', 'Ixelles', 'Les étangs, les cafés, l\'Art nouveau. La clientèle la plus fidèle.'),
      q('bruxelles-gilles', 'Saint-Gilles', 'Proche de la gare du Midi et de l\'Eurostar. Vérifie la rue le soir.') ] },
    voyageursTexte: v => `Le nombre de nuits est stable depuis deux ans. Les séjours font ${v.sejour} nuits, avec peu de monde par logement : une chambre bien isolée vaut mieux qu'un canapé-lit de plus.`,
    temps: [
      t('bruxelles-printemps', [3, 4, 5, 6], 'De mars à juin', 'Sommets et serres royales', 'Les serres de Laeken n\'ouvrent que quelques semaines au printemps. En semaine, l\'agenda européen fait le reste.'),
      t('bruxelles-ete', [7, 8], 'Juillet et août', 'Les touristes prennent le relais', 'Les institutions ferment, mais les nuits restent hautes : 9,6 % de l\'année chaque mois. Mets un lit bébé.'),
      t('bruxelles-automne', [9, 10, 11], 'De septembre à novembre', 'La rentrée européenne', 'La meilleure période pour les missions de plusieurs semaines. Propose une facture claire.'),
      t('bruxelles-noel', [12], 'Décembre', 'Plaisirs d\'hiver', 'Le marché de Noël fait remonter les week-ends. Le premier trimestre est ensuite calme.') ],
    tempsSource: [EUROMOIS],
    regles: [
      ['S\'enregistrer d\'abord', 'Le numéro se demande à Bruxelles Économie et Emploi avant la première nuit.'],
      ['Résidence principale', 'À partir de 2027, plus besoin de l\'attestation d\'urbanisme de la commune. La limite de 120 nuits par an est rappelée par plusieurs sources.'],
      ['Autre logement', 'L\'attestation de la commune reste nécessaire. Son prix est plafonné à 150 €.'],
      ['À surveiller', 'La justice européenne a critiqué cette attestation en 2026. Le texte peut encore bouger.'] ],
    reglesSource: { t: 'BNP Paribas Fortis, réglementation et fiscalité', u: 'https://myexperts.bnpparibasfortis.be/patrimoine/location-touristique-reglementation-et-fiscalite' },
    idees: [
      ['Deux prix, deux publics', 'Un tarif de semaine pour les missions, un tarif de week-end pour les visiteurs.'],
      ['Écris en trois langues', 'Français, anglais, néerlandais. Même un message d\'accueil court suffit.'],
      ['Regarde l\'agenda du Parlement', 'Les semaines de session sont publiées un an à l\'avance. Sers-t\'en pour fixer tes prix.'] ],
    faq: (c, e) => [
      ['Qu\'est-ce qui change à Bruxelles en 2027 ?', 'L\'enregistrement reste obligatoire, mais l\'attestation d\'urbanisme n\'est plus demandée pour une résidence principale.'],
      ['Combien rapporte un T2 à Bruxelles ?', `Environ ${e(c.revenu)} par an pour ${c.n} nuits, soit ${e(c.reste)} après commission et ménage.`],
      ['Où louer pour des voyageurs d\'affaires ?', 'Autour du quartier européen et d\'Ixelles, avec un vrai bureau et une arrivée autonome.'] ],
    sources: [dna('be/default/brussels/overview', 'novembre 2026'), EUROSTAT],
  },
  Berlin: {
    alerte: 'Avec l\'autorisation du district ; 90 jours en résidence secondaire', annonces: '6 647', voyageurs: V(1338490, 1317291, 3274282, 2216192, 328646),
    description: (c, e) => `Un T2 à Berlin : ${e(c.revenu)} par an sur Airbnb, ${e(c.reste)} après frais. Autorisation du quartier, 90 jours en résidence secondaire, saisons.`,
    retenir: (c, e) => [
      'Louer un logement entier demande <b>l\'accord du district</b> et un numéro dans l\'annonce.',
      `Une résidence secondaire est limitée à <b>90 jours</b> : compte ${e(c.plafond(90))} après frais, pas ${e(c.reste)}.`,
      'Un tiers des nuitées vient d\'Allemagne : c\'est <b>rare en Europe</b>, et rassurant hors saison.',
    ],
    versus: (c, e) => `Le tableau montre un logement loué toute l'année. À Berlin, peu de particuliers y ont droit. Regarde surtout la case d'à côté.`,
    limite: { titre: 'Une résidence secondaire, 90 jours', valeur: (c, e) => e(c.plafond(90)), texte: 'après commission et ménage. C\'est le vrai revenu possible pour la plupart des particuliers.' },
    ou: { tag: 'Quartiers', titre: 'Douze districts, <em>douze façons de dire oui</em>', texte: 'Le dossier se dépose au Bezirksamt du logement. Les délais et l\'humeur ne sont pas les mêmes partout.', photos: [
      q('berlin-mitte', 'Mitte', 'La porte de Brandebourg et l\'île aux Musées. Très demandé.'),
      q('berlin-kreuzberg', 'Kreuzberg', 'Le canal, les bars, la nuit. Peu de patience pour les valises à roulettes.'),
      q('berlin-prenzlauer', 'Prenzlauer Berg', 'Façades claires et poussettes. Le bon choix pour des familles.'),
      q('berlin-charlottenburg', 'Charlottenburg', 'Le château, les grandes avenues, les salons professionnels.') ] },
    voyageursTexte: v => `Les séjours sont longs, ${v.sejour} nuits. Les visiteurs louent un rythme de vie autant qu'un lit : vélo, café, bonne connexion.`,
    temps: [
      t('berlin-berlinale', [2], 'Février', 'La Berlinale', 'Le festival du film réchauffe un mois glacial. Des professionnels, pour une semaine.'),
      t('berlin-ete', [5, 6, 7, 8], 'De mai à août', 'La ville dehors', 'Lacs, terrasses, nuits claires. Des rideaux occultants sont indispensables en juin.'),
      t('berlin-marathon', [9], '26 septembre 2027', 'Le marathon', 'Des dizaines de milliers de coureurs. Petit-déjeuner possible dès 5 heures et départ tardif.'),
      t('berlin-noel', [11, 12], 'Novembre et décembre', 'Les marchés de Noël', 'Il y en a dans chaque quartier. Donne la liste des trois que tu préfères.') ],
    tempsSource: [{ t: 'visitBerlin, marathon 2027', u: 'https://www.visitberlin.de/en/event/generali-berlin-marathon-2027' }, EUROMOIS],
    regles: [
      ['L\'interdiction de départ', 'Détourner un logement de l\'habitation demande une autorisation. C\'est la règle, la location courte est l\'exception.'],
      ['Ton propre appartement', 'Possible pendant ton absence, avec l\'accord du district et un numéro d\'enregistrement.'],
      ['Résidence secondaire', 'En général, 90 jours par an au plus.'],
      ['Les amendes', 'Elles peuvent monter jusqu\'à 500 000 €. Le numéro manquant se repère en deux clics.'] ],
    reglesSource: { t: 'Wunderflats, règles de Berlin 2026', u: 'https://hub.wunderflats.com/de/articles/wohnraumzweckentfremdung-in-berlin-was-vermieter-wissen-m%C3%BCssen/' },
    idees: [
      ['Loue pendant tes vacances', 'Quelques semaines d\'été dans ton propre appartement, c\'est le cas le plus simple à faire accepter.'],
      ['Pense au meublé au mois', 'Berlin a une forte demande pour un à six mois. Vérifie les règles de durée et de loyer.'],
      ['Demande au propriétaire', 'Si tu es locataire, il te faut son accord écrit. Sans lui, tu risques ton bail.'] ],
    faq: (c, e) => [
      ['Peut-on louer sur Airbnb à Berlin ?', 'Oui, avec l\'autorisation du district et un numéro visible. Une résidence secondaire est en général limitée à 90 jours par an.'],
      ['Combien rapportent 90 jours ?', `Environ ${e(c.plafond(90))} pour un T2, après commission et ménage, avant impôts.`],
      ['Et une simple chambre ?', 'Louer une partie de ton logement est plus souple si tu en gardes la plus grande part. Le numéro reste nécessaire.'] ],
    sources: [dna('de/berlin/berlin/overview', 'novembre 2026'), EUROSTAT],
  },
  'München': {
    nom: 'Munich', alerte: 'Sans autorisation, tu as huit semaines par an', annonces: '3 486', voyageurs: V(379668, 379410, 887648, 642409, 103994),
    description: (c, e) => `Un T2 à Munich : ${e(c.revenu)} par an sur Airbnb, ${e(c.reste)} après frais. Huit semaines sans autorisation, Oktoberfest 2027 et grands salons.`,
    retenir: (c, e) => [
      'Sans autorisation, tu as <b>huit semaines par an</b>, 56 jours, pendant tes absences.',
      `Bien placées, elles suffisent : compte <b>${e(c.plafond(56))}</b> après frais au prix moyen.`,
      'L\'Oktoberfest 2027 dure <b>seize jours</b>. C\'est là que tu les places en premier.',
    ],
    versus: (c, e) => `Munich est la ville du calendrier. Hors fête de la bière et salons, l'occupation tombe à ${57} % en moyenne, ce qui est modeste pour une ville aussi chère.`,
    limite: { titre: 'Tes huit semaines, 56 nuits', valeur: (c, e) => e(c.plafond(56)), texte: 'après commission et ménage, au prix moyen. Pendant l\'Oktoberfest, une nuit vaut nettement plus.' },
    ou: { tag: 'Quartiers', titre: 'À combien de stations <em>de la fête ?</em>', texte: 'Donne le trajet jusqu\'à Theresienwiese et jusqu\'au parc des expositions de Riem. Ce sont les deux questions posées.', photos: [
      q('munich-altstadt', 'Altstadt', 'Marienplatz et le marché aux victuailles. Peu de logements, chers.'),
      q('munich-ludwig', 'Ludwigsvorstadt', 'À pied de la fête de la bière et de la gare centrale.'),
      q('munich-schwabing', 'Schwabing', 'Cafés, université et Jardin anglais.'),
      q('munich-haidhausen', 'Haidhausen', 'Un village à l\'est, direct vers le parc des expositions.') ] },
    voyageursTexte: v => `C'est le plus petit marché des quatorze villes étudiées, et il ne bouge pas. Les séjours durent ${v.sejour} nuits : la règle des huit semaines tient l'offre en laisse.`,
    temps: [
      t('munich-hiver', [1, 2], 'Janvier et février', 'Salons et ski', 'Des professionnels en semaine, des skieurs le week-end. Un local à skis se remarque.'),
      t('munich-ete', [5, 6, 7, 8], 'De mai à août', 'Biergarten et lacs', 'Les familles visitent aussi les châteaux. Le billet de train régional pour groupes les intéresse.'),
      t('munich-oktoberfest', [9, 10], '18 septembre au 3 octobre 2027', 'L\'Oktoberfest', 'Caution, règlement clair, pas de fête à la maison. Et un seau : personne ne te le dira.'),
      t('munich-noel', [11, 12], 'De fin novembre à Noël', 'Les marchés', 'Marienplatz s\'illumine. Deux nuits, surtout des couples.') ],
    tempsSource: [{ t: 'Ville de Munich, Oktoberfest 2027', u: 'https://www.muenchen.de/veranstaltungen/oktoberfest/programm-termine.html' }, EUROMOIS],
    regles: [
      ['Huit semaines', 'Ton propre logement, loué pendant ton absence, jusqu\'à huit semaines par année civile, en une ou plusieurs fois.'],
      ['Au-delà', 'Il faut une autorisation de changement d\'usage, difficile à obtenir.'],
      ['Moins de la moitié', 'Louer une chambre en gardant la plus grande partie du logement reste plus simple.'],
      ['Un numéro en préparation', 'La Bavière a changé sa loi en avril 2026 et la ville son règlement. Vérifie si le numéro est déjà exigé.'] ],
    reglesSource: { t: 'ReceptionGo, règles de Munich 2026', u: 'https://receptiongo.com/blog/de/ferienwohnung-muenchen/' },
    idees: [
      ['Compte tes jours', 'Tiens un tableau des nuits louées. En cas de contrôle, c\'est à toi de montrer les 56 jours.'],
      ['Réserve d\'abord l\'Oktoberfest', 'Seize nuits prises, il t\'en reste quarante pour l\'été et les salons.'],
      ['Demande à être payé tôt', 'Pour les grosses semaines, choisis des conditions d\'annulation strictes. Une chambre vide en septembre ne se rattrape pas.'] ],
    faq: (c, e) => [
      ['Combien de jours peut-on louer à Munich ?', 'Huit semaines par an, soit 56 jours, pour ton propre logement et sans autorisation.'],
      ['Quand a lieu l\'Oktoberfest 2027 ?', 'Du 18 septembre au 3 octobre 2027.'],
      ['Combien peut-on gagner en huit semaines ?', `Environ ${e(c.plafond(56))} pour un T2 au prix moyen, après commission et ménage. Davantage si tu loues pendant la fête.`] ],
    sources: [dna('de/bayern/munich/overview', 'décembre 2026'), EUROSTAT],
  },
  Amsterdam: {
    alerte: 'Un particulier n\'a droit qu\'à 30 nuits, 15 au centre', annonces: '4 359', voyageurs: V(444271, 437308, 1034702, 1007500, 124155),
    description: (c, e) => `Amsterdam sur Airbnb : ${e(c.adr)} la nuit pour un T2, mais 30 nuits par an, 15 au centre depuis avril 2026. Ce qu'il reste vraiment après frais.`,
    retenir: (c, e) => [
      'Oublie le revenu annuel : tu as droit à <b>30 nuits par an</b>, et 15 dans le centre et à De Pijp.',
      `Pour un T2, 30 nuits laissent environ <b>${e(c.plafond(30))}</b>, et 15 nuits <b>${e(c.plafond(15))}</b>.`,
      'C\'est réservé à <b>ta résidence principale</b>, pour quatre voyageurs au plus.',
    ],
    versus: (c, e) => `Ce tableau vaut pour les rares logements autorisés toute l'année. Pour un particulier, le calcul tient en une ligne : 30 nuits, ${e(c.parNuit)} chacune une fois tout payé.`,
    limite: { titre: 'Ta part réelle, 30 nuits', valeur: (c, e) => e(c.plafond(30)), texte: 'après commission et ménage. Divise par deux si tu habites le centre ou De Pijp.' },
    ou: { tag: 'Quartiers', titre: 'La carte <em>des 15 nuits</em>', texte: 'Le quartier décide de ton nombre de nuits. La ville publie la liste précise : cherche ton adresse avant de fixer un prix.', photos: [
      q('amsterdam-canaux', 'La ceinture des canaux', '15 nuits. Les escaliers sont raides : écris-le.'),
      q('amsterdam-jordaan', 'Jordaan', '15 nuits. Le plus photographié, des appartements étroits.'),
      q('amsterdam-pijp', 'De Pijp', '15 nuits dans la partie ancienne. Le marché Albert Cuyp en bas.'),
      q('amsterdam-noord', 'Noord', '30 nuits. Le ferry est gratuit et la vue sur la ville superbe.') ] },
    voyageursTexte: v => `Presque plus aucun voyageur néerlandais : 97 % des nuitées sont étrangères. Le marché est petit pour une capitale, parce que la règle l'a voulu ainsi.`,
    temps: [
      t('amsterdam-tulipes', [4, 5], 'Mi-avril à début mai', 'Tulipes et fête du Roi', 'Le 27 avril, la ville passe à l\'orange. Si tu n\'as que 15 nuits, en voici dix.'),
      t('amsterdam-ete', [6, 7, 8], 'De juin à août', 'Tes propres vacances', 'Tu pars, tu loues. C\'est exactement ce que la règle autorise.'),
      t('amsterdam-automne', [10], '30 et 31 octobre 2027', 'Le marathon', 'Un week-end plein à l\'entrée de l\'hiver. Pâtes, tapis et vélo rangé.'),
      t('amsterdam-lumieres', [12, 1], 'De décembre à janvier', 'La fête des lumières', 'Les œuvres se reflètent dans les canaux. Une fenêtre côté eau se vend toute seule.') ],
    tempsSource: [{ t: 'TCS Amsterdam Marathon', u: 'https://www.tcsamsterdammarathon.eu/' }, EUROMOIS],
    regles: [
      ['Une licence et un numéro', 'Les deux sont obligatoires. Le numéro apparaît dans l\'annonce.'],
      ['Chaque séjour se déclare', 'Tu préviens la ville avant l\'arrivée. Les plateformes transmettent aussi tes nuits.'],
      ['30 ou 15 nuits', 'Le centre et De Pijp sont passés à 15 nuits le 1er avril 2026.'],
      ['Quatre personnes', 'C\'est le maximum par séjour. La taxe de séjour est de 12,5 % du prix.'] ],
    reglesSource: { t: 'Ville d\'Amsterdam, location de vacances', u: 'https://www.amsterdam.nl/wonen-leefomgeving/wonen/vakantieverhuur/' },
    idees: [
      ['Place tes nuits comme des jetons', 'Fête du Roi, un long week-end de mai, tes vacances d\'été. Le reste de l\'année, ferme le calendrier.'],
      ['Regarde le bed and breakfast', 'Louer une chambre en restant chez toi suit un autre régime, avec une autre licence.'],
      ['Préviens le voisin du dessous', 'Les plaintes déclenchent les contrôles. Un mot dans l\'escalier coûte moins qu\'une amende.'] ],
    faq: (c, e) => [
      ['Combien de nuits peut-on louer à Amsterdam ?', '30 nuits par an, 15 dans le centre et à De Pijp depuis avril 2026, uniquement dans ta résidence principale.'],
      ['Peut-on acheter pour louer sur Airbnb à Amsterdam ?', 'Pas pour une location de vacances : elle est réservée au logement que tu habites.'],
      ['Combien rapportent 30 nuits ?', `Environ ${e(c.plafond(30))} pour un T2, après commission et ménage, avant impôts.`] ],
    sources: [dna('nl/default/amsterdam/overview', 'octobre 2026'), EUROSTAT],
  },
  Wien: {
    nom: 'Vienne', alerte: 'Avec une dérogation : sans elle, 90 jours par an', titre: 'Rentabilité Airbnb à Vienne en Autriche : combien ?', annonces: '9 120', voyageurs: V(2543913, 2462605, 6348835, 5755510, 702156),
    description: (c, e) => `Un T2 à Vienne, en Autriche : ${e(c.revenu)} par an sur Airbnb, ${e(c.reste)} après frais. Limite de 90 jours, dérogations, saison des bals et de Noël.`,
    retenir: (c, e) => [
      'Sans dérogation, <b>90 jours par an</b>, dans un logement que tu habites vraiment.',
      `90 nuits laissent environ <b>${e(c.plafond(90))}</b> après frais pour un T2.`,
      'Depuis fin 2026, créer un vrai meublé touristique demande un <b>permis partout en ville</b>.',
    ],
    versus: (c, e) => `Les nuits ont reculé de 3 % en 2025 : la règle de 2024 a commencé à trier. Le tableau décrit un logement qui a sa dérogation ; sans elle, lis la case d'à côté.`,
    limite: { titre: 'Sans dérogation, 90 nuits', valeur: (c, e) => e(c.plafond(90)), texte: 'après commission et ménage, en gardant ton domicile dans le logement.' },
    ou: { tag: 'Quartiers', titre: 'À l\'intérieur <em>ou hors du Ring</em>', texte: 'Certaines rues sont classées zone d\'habitation. Là, aucune dérogation n\'est possible. Vérifie le plan de la ville avant le parquet.', photos: [
      q('vienne-innere', 'Innere Stadt', 'L\'Opéra, la cathédrale, les cafés historiques.'),
      q('vienne-leopold', 'Leopoldstadt', 'Le Prater, le canal et les restaurants du Karmelitermarkt.'),
      q('vienne-neubau', 'Neubau', 'Galeries et boutiques derrière le quartier des musées.'),
      q('vienne-schonbrunn', 'Près de Schönbrunn', 'Plus calme, direct en métro, apprécié des familles.') ] },
    voyageursTexte: v => `${v.sejour} nuits par séjour, neuf nuitées sur dix prises par des étrangers. Beaucoup viennent pour un concert. Un cintre solide et un fer servent ici plus qu'ailleurs.`,
    temps: [
      t('vienne-bals', [1, 2], 'Janvier et février', 'La saison des bals', 'Des centaines de bals en quelques semaines. Un grand miroir, de la place pour une robe longue.'),
      t('vienne-printemps', [4, 5, 6], 'D\'avril à juin', 'Jardins et festivals', 'Le concert d\'été de Schönbrunn est gratuit et attire la foule.'),
      t('vienne-automne', [9, 10], 'Septembre et octobre', 'Le vin nouveau', 'Les Heuriger servent leur vin au bout de la ligne de tram. Donne le numéro de la ligne.'),
      t('vienne-noel', [11, 12], 'De mi-novembre au 1er janvier', 'Marchés et concert du Nouvel An', 'Décembre est le premier mois de l\'année : 11,5 % des nuits. Garde une partie de tes 90 jours pour elle.') ],
    tempsSource: [EUROMOIS],
    regles: [
      ['90 jours', 'La limite compte par logement et par année civile. Tu dois y garder ton domicile.'],
      ['Plus de 90 jours', 'Il faut une dérogation du service des bâtiments, la MA 37, pour cinq ans au plus.'],
      ['Zones d\'habitation', 'Dans les Wohnzonen, la dérogation n\'est pas accordée.'],
      ['La réforme de 2026', 'La souplesse des 90 jours ne vaut plus que pour un seul logement à Vienne.'] ],
    reglesSource: { t: 'Immofokus, la réforme viennoise de 2026', u: 'https://immofokus.at/a/kurzzeitvermietung-in-wien-was-die-novelle-2026-aendert' },
    idees: [
      ['Demande avant d\'acheter', '506 dérogations avaient été accordées en mai 2026, sur 1 163 demandes. Ce n\'est pas acquis.'],
      ['Garde Noël et les bals', 'Deux périodes courtes et bien payées : trois mois bien choisis font plus de la moitié d\'une année moyenne.'],
      ['Lis ton contrat', 'Copropriété et bail peuvent interdire la location courte même quand la ville l\'accepte.'] ],
    faq: (c, e) => [
      ['Combien de jours peut-on louer sur Airbnb à Vienne ?', '90 jours par an sans dérogation, si tu gardes ton domicile dans le logement.'],
      ['Peut-on obtenir plus de 90 jours ?', 'Oui, avec une dérogation limitée à cinq ans, hors des zones d\'habitation protégées.'],
      ['Combien rapporte un T2 à Vienne ?', `Environ ${e(c.plafond(90))} après frais pour 90 nuits, et ${e(c.reste)} avec une dérogation et ${c.n} nuits louées.`] ],
    sources: [roi('airbnb-data/austria', 'septembre 2026'), EUROSTAT],
  },
}
