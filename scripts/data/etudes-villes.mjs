// Études de revenus enrichies (29/12/2026, Jason : contenu propre à chaque ville,
// presque rien de répété). Une ville absente d'ici garde l'ancien gabarit.
// `c` = résultat de lib/rentabilite-ville.mjs, `e` = montant en euros, `p` = plafond en jours.
// Aucun chiffre sans source : les prix par quartier non sourcés ont été retirés.
// Voyageurs : Eurostat tour_ce_oarc (agglomération, plateformes en ligne), nuits
// louées 2024 et 2025, nuitées totales et étrangères 2025, séjours 2025.
const EUROSTAT = { t: 'Eurostat, locations courte durée par ville, 2025', u: 'https://ec.europa.eu/eurostat/databrowser/view/tour_ce_oarc/default/table' }
const airdna = (r, v, d) => ({ t: `AirDNA, ${d}`, u: `https://www.airdna.co/vacation-rental-data/app/fr/${r}/${v}/overview` })

export const ETUDES = {
  Paris: {
    insee: '75056', region: 'FR10', plafond: 90, annonces: '37 286',
    voyageurs: { avant: 9336369, nuits: 10286787, nuitees: 26299564, etrangers: 19564149, sejours: 2594127 },
    description: (c, e) => `Un T2 à Paris : ${e(c.revenu)} par an sur Airbnb, ${e(c.reste)} après frais. Comparé à un loyer, prix par arrondissement et limite des 90 jours.`,
    retenir: (c, e) => [
      `Paris paie très bien la nuit, mais <b>ta résidence principale est limitée à 90 jours par an</b>. Un T2 laisse alors environ ${e(c.plafond(90))} après frais.`,
      `Pour battre un loyer classique, il faudrait <b>${c.seuil} nuits</b>. Avec 90 jours autorisés, Airbnb est un complément quand tu t'absentes, pas un remplacement.`,
      `Acheter pour louer à la nuit toute l'année demande une autorisation <b>avec compensation</b>. Sans elle, le calcul ne tient pas.`,
    ],
    versus: (c, e) => `Sur le papier, la nuit gagne largement. En vrai, ces ${c.n} nuits ne sont permises qu'à un logement qui a obtenu son changement d'usage. Pour tous les autres, le compteur s'arrête à 90.`,
    achat: (c, e) => `À ${e(c.prixM2)} le m² en moyenne, un petit T2 dépasse déjà ${e(Math.floor(c.achat / 10000) * 10000)}. Avant de signer, demande deux papiers : l'usage actuel du local et le règlement de copropriété. Ce sont eux qui décident, plus que la vue.`,
    ou: {
      titre: 'Quel <em>arrondissement</em> choisir', tag: 'Arrondissements',
      texte: 'Les arrondissements où une nuit rapporte le plus par rapport au prix d\'achat arrivent en premier. Le centre reste devant malgré son prix. Le 10e et le 15e s\'en sortent bien aussi, avec un achat nettement moins lourd.',
      tete: ['Arrondissement', 'Nuit, T2', 'Achat au m²', 'Un T2 de 40 m²'],
      // Prix médian d'un logement entier d'une chambre, au moins 3 avis sur 12 mois (Inside Airbnb, 16/09/2026)
      nuits: [293, 270, 262, 263, 227, 278, 269, 281, 215, 192, 189, 168, 164, 165, 196, 225, 186, 171, 150, 139],
      source: { t: 'Inside Airbnb, 16 septembre 2026 (CC BY 4.0), logements entiers d\'une chambre actifs', u: 'https://insideairbnb.com/paris/' },
    },
    voyageursTexte: v => `Trois nuitées sur quatre sont réservées par des étrangers : une annonce traduite en anglais et un livret d'accueil bilingue ne sont pas une option ici. Et la demande grimpe encore, avec ${v.plus} de nuits louées en un an.`,
    temps: [
      ['17 mai au 6 juin 2027', 'Roland-Garros. Le 16e et l\'ouest parisien se remplissent en premier, avec des séjours de quelques nuits. Ouvre ton calendrier dès l\'hiver.'],
      ['Juin', 'Le mois le plus chargé de l\'année en Île-de-France : 10,7 % des nuits louées en 2025.'],
      ['Septembre et octobre', 'La rentrée des salons et de la mode. Octobre pèse 9,6 % des nuits, plus que le mois d\'août.'],
      ['Août', 'Contrairement au reste du pays, Paris ralentit : 7,9 % des nuits seulement. C\'est le bon moment pour les travaux ou pour baisser un peu ton prix.'],
      ['Janvier et février', 'Les deux mois les plus calmes, autour de 6 % chacun. Vise les séjours d\'une semaine plutôt que le week-end.'],
    ],
    tempsSource: [{ t: 'Paris Région Tourisme', u: 'https://www.visitparisregion.com/fr/roland-garros' }, { t: 'Eurostat, nuits par mois, 2025', u: 'https://ec.europa.eu/eurostat/databrowser/view/tour_ce_omn12/default/table' }],
    regles: [
      ['Tu loues ta résidence principale', '90 jours par an au plus, chambre chez toi non comprise. Au-delà, l\'amende peut atteindre 10 000 € par année de dépassement.'],
      ['Tu loues un autre logement', 'Il faut un changement d\'usage avec compensation : transformer en logement un local qui n\'en était pas un, comme un bureau ou un commerce. C\'est obligatoire dès la première nuit.'],
      ['Tu loues un ancien commerce', 'Deux autorisations à obtenir : celle de la Ville au titre du règlement sur les locaux commerciaux, puis celle d\'urbanisme.'],
      ['Tu loues sans autorisation', 'Jusqu\'à 100 000 € d\'amende par logement, plus une astreinte par jour et par m² jusqu\'au retour à l\'habitation.'],
    ],
    reglesSource: { t: 'Ville de Paris, meublés touristiques', u: 'https://www.paris.fr/pages/meubles-touristiques-3637' },
    idees: [
      ['Loue tes absences, pas ton année', 'Place tes 90 jours là où ils valent le plus : Roland-Garros, juin, les salons de la rentrée. En juin, il se loue presque deux fois plus de nuits qu\'en février.'],
      ['Pense au bail mobilité', 'Entre deux périodes, un bail d\'un à dix mois pour un étudiant ou un salarié en mission ne compte pas dans tes 90 jours.'],
      ['Montre l\'ascenseur ou l\'étage', 'Un cinquième sans ascenseur se loue bien quand c\'est écrit. Quand c\'est découvert à l\'arrivée avec deux valises, c\'est un mauvais avis.'],
    ],
    faq: (c, e) => [
      ['Combien rapporte un Airbnb à Paris ?', `Un T2 proposé ${c.ouvert} nuits par an fait environ ${e(c.revenu)} de recettes, soit ${e(c.reste)} après la commission d'Airbnb et le ménage. En résidence principale, avec 90 jours, compte plutôt ${e(c.plafond(90))}.`],
      ['Peut-on encore acheter à Paris pour faire de l\'Airbnb ?', 'Oui, mais seulement avec un changement d\'usage et une compensation, ce qui coûte cher et prend du temps. Un logement déjà autorisé se paie plus cher, demande la preuve écrite.'],
      ['Quel arrondissement est le plus rentable à Paris ?', 'Par rapport au prix d\'achat, les 1er, 2e et 8e arrondissements arrivent devant. Les 19e et 20e coûtent moins cher à l\'achat, mais la nuit s\'y loue deux fois moins cher qu\'au Louvre.'],
      ['Que se passe-t-il après 90 jours ?', 'Les plateformes bloquent ton calendrier. Continuer ailleurs reste interdit : les nuits de toutes les plateformes s\'additionnent.'],
    ],
    sources: [airdna('ile-de-france', 'paris', 'octobre 2026'), EUROSTAT],
  },

  Nice: {
    insee: '06088', region: 'FRL0', plafond: 120, annonces: '11 869',
    voyageurs: { avant: 3048700, nuits: 3361519, nuitees: 8697965, etrangers: 6338210, sejours: 702386 },
    description: (c, e) => `Un T2 à Nice : ${e(c.revenu)} par an sur Airbnb, ${e(c.reste)} après frais. Quotas par quartier depuis septembre 2026, Carnaval 2027 et loyer comparé.`,
    retenir: (c, e) => [
      `Un T2 laisse environ <b>${e(c.reste)} par an</b> après la commission et le ménage, contre ${e(c.loyerAn)} avec un loyer classique.`,
      `Depuis le 1er septembre 2026, <b>quatre secteurs ont un quota</b> : 691 autorisations au plus pour toute l'année. Vérifie ton adresse avant tout.`,
      `L'été fait l'année : juillet et août pèsent <b>37 % des nuits</b> de la région.`,
    ],
    versus: (c, e) => `À Nice, la courte durée passe devant à partir de ${c.seuil} nuits, soit moins de quatre mois pleins. Une résidence principale louée 120 jours y arrive donc tout juste, si l'été est bien rempli.`,
    achat: (c, e) => `Le m² tourne autour de ${e(c.prixM2)}, moitié moins qu'à Paris, pour un prix de nuit qui n'est inférieur que d'un quart. C'est ce qui rend Nice intéressante. Mais ne signe pas sans une condition écrite sur l'obtention du changement d'usage.`,
    ou: {
      titre: 'Quels secteurs ont <em>un quota</em>', tag: 'Quartiers',
      texte: 'Depuis septembre 2026, le nombre de nouvelles autorisations est limité dans quatre zones, et les dossiers sont pris par ordre d\'arrivée. En dehors, tu peux demander toute l\'année.',
      tete: ['Zone', 'Quartiers compris', 'Autorisations en 2026'],
      lignes: [
        ['Vieux Nice', 'Saleya, Château, Sainte-Réparate, Visitation', '47'],
        ['Riquier, Port, Mont Boron', 'Garibaldi, Port, Cassini, République, TNL, Carnot', '204'],
        ['Centre-ville', 'Notre-Dame, Jean Médecin, Musiciens, Liberté, Thiers', '324'],
        ['Ouest', 'Baumettes, Californie, Carras', '116'],
      ],
      apres: 'Un seul dossier par propriétaire et par zone. Les renouvellements, les dossiers avec compensation et la location mixte étudiants puis vacanciers sont hors quota.',
      source: { t: 'Métropole Nice Côte d\'Azur, avis au public, août 2026', u: 'https://www.nicecotedazur.org/wp-content/uploads/2026/08/Avis-au-public-changement-usage-nice-quotas-15.08.2026.pdf' },
    },
    voyageursTexte: v => `On vient de loin et on reste : ${v.sejour} nuits en moyenne, bien plus qu'à Toulouse ou Marseille. Moins de départs, c'est moins de ménages à payer. Et près de trois nuitées sur quatre sont étrangères.`,
    temps: [
      ['9 au 28 février 2027', 'Le Carnaval, sur le thème « Vive l\'Amour ». Presque trois semaines de demande en plein hiver, quand la région ne fait que 4,6 % de ses nuits. Le meilleur coup de l\'année pour un logement près de la Promenade.'],
      ['Mai et juin', 'Le Grand Prix de Monaco et le Festival de Cannes débordent jusqu\'à Nice, à une demi-heure en train. Mets un minimum de trois nuits.'],
      ['Juillet et août', '17 % puis 20 % des nuits de l\'année. La clim n\'est plus un bonus, c\'est un filtre de recherche.'],
      ['Novembre', 'Le vrai creux : 3 % des nuits. Vise les congrès, les séjours d\'un mois ou une location étudiante.'],
    ],
    tempsSource: [{ t: 'Office de tourisme, Carnaval de Nice 2027', u: 'https://www.explorenicecotedazur.com/fiche/carnaval-de-nice-2027-vive-lamour/' }, { t: 'Eurostat, nuits par mois, 2025', u: 'https://ec.europa.eu/eurostat/databrowser/view/tour_ce_omn12/default/table' }],
    regles: [
      ['Ta résidence principale', '120 jours par an au plus, sans changement d\'usage. Le plafond était passé à 90 jours début 2026, il est revenu à 120 : beaucoup de sites donnent encore l\'ancien chiffre.'],
      ['Un autre logement, dans un secteur à quota', 'Dossier en ligne uniquement, pris dans l\'ordre d\'arrivée. Pour 2026, le dépôt s\'est arrêté le 21 décembre.'],
      ['Un autre logement, hors quota', 'Changement d\'usage à demander avant la première location. Tu attestes aussi que la copropriété le permet.'],
      ['Étudiants l\'hiver, vacanciers l\'été', 'C\'est la location mixte : elle demande une autorisation, mais elle échappe aux quotas. Une vraie piste à Nice.'],
    ],
    reglesSource: { t: 'Métropole Nice Côte d\'Azur, meublés touristiques', u: 'https://www.nicecotedazur.org/services/logement/autorisations-de-changements-dusage/logements-en-meubles-touristiques/' },
    idees: [
      ['Étudie la location mixte', 'Un étudiant de septembre à mai, des vacanciers en juillet et août : tu gardes les deux mois qui rapportent le plus et tu supprimes le creux de novembre.'],
      ['Vends la marche à pied', 'Écris le temps jusqu\'à la plage et jusqu\'au tram, en minutes. Beaucoup de voyageurs arrivent par l\'aéroport et ne louent pas de voiture.'],
      ['Prépare février dès octobre', 'Une photo du Carnaval et un prix adapté sur ces trois semaines suffisent à te démarquer d\'annonces restées au tarif d\'hiver.'],
    ],
    faq: (c, e) => [
      ['Combien rapporte un Airbnb à Nice ?', `Environ ${e(c.revenu)} de recettes par an pour un T2 proposé ${c.ouvert} nuits, soit ${e(c.reste)} après la commission et le ménage.`],
      ['Est-ce 90 ou 120 jours à Nice ?', '120 jours par an pour une résidence principale, d\'après la page de la Métropole mise à jour avec le règlement de juin 2026. Les 90 jours ne s\'appliquent plus.'],
      ['Mon quartier a-t-il un quota ?', 'Le Vieux Nice, le secteur Riquier, Port et Mont Boron, le centre-ville et une partie de l\'ouest en ont un. Tu peux tester ton adresse sur le site changementdusage.fr/nice.'],
      ['Louer à Nice en hiver, ça marche ?', 'Février oui, grâce au Carnaval. Novembre est le mois le plus faible de la région, avec 3 % des nuits de l\'année.'],
    ],
    sources: [airdna('provence-alpes-cote-d-azur', 'nice', 'août 2026'), EUROSTAT],
  },

  Toulouse: {
    insee: '31555', region: 'FRJ2', plafond: 120, annonces: '4 226',
    voyageurs: { avant: 731915, nuits: 764525, nuitees: 1588676, etrangers: 514253, sejours: 224962 },
    description: (c, e) => `Un T2 à Toulouse : ${e(c.revenu)} par an sur Airbnb, ${e(c.reste)} après frais, à peine plus qu'un loyer. Voyageurs d'affaires, règles et prix d'achat.`,
    retenir: (c, e) => [
      `Toulouse est une ville où <b>le loyer classique fait presque jeu égal</b> : ${e(c.loyerAn)} par an, contre ${e(c.reste)} sur Airbnb après la commission et le ménage.`,
      `Il faut louer <b>${c.seuil} nuits</b> pour que la courte durée passe devant. C'est beaucoup, et ça se joue sur les voyageurs d'affaires en semaine.`,
      `La règle locale est plus souple qu'à Paris : un particulier peut obtenir <b>deux autorisations sans compensation</b>.`,
    ],
    versus: (c, e) => `L'écart est mince, et il ne compte ni l'électricité, ni internet, ni ton temps. Si tu n'aimes pas gérer des voyageurs, un bail étudiant ou un bail mobilité rapporte ici presque autant, avec beaucoup moins de travail.`,
    achat: (c, e) => `C'est l'atout de Toulouse : ${e(c.prixM2)} le m², un tiers du prix parisien. Mais la nuit y est aussi trois fois moins chère. Un achat ici se défend si le logement plaît autant à un étudiant qu'à un ingénieur de passage.`,
    ou: {
      titre: 'Qui vient dormir <em>dans quel quartier</em>', tag: 'Quartiers',
      texte: 'Je ne donne pas de prix par quartier : aucune source ouverte ne les publie à Toulouse. Ce qui change vraiment, c\'est la raison du séjour.',
      cartes: [
        ['Capitole et Carmes', 'Week-ends en couple, tout à pied. Attention au bruit des terrasses : dis-le, et fournis des bouchons d\'oreilles.'],
        ['Compans-Caffarelli', 'Le centre de congrès Pierre-Baudis est là. Voyageurs seuls, arrivée le soir, facture demandée.'],
        ['Saint-Cyprien', 'La Garonne, les Abattoirs et le métro. Plaît aux familles qui veulent du calme sans s\'éloigner.'],
        ['Blagnac et l\'ouest', 'L\'aéroport, Airbus et le parc des expositions. Le parking compte plus que la décoration.'],
        ['Montaudran', 'Entre l\'Envol des Pionniers, la Halle de la Machine et les écoles d\'ingénieurs. Bon pour les missions de plusieurs semaines.'],
      ],
    },
    voyageursTexte: v => `C'est l'inverse de Nice : deux nuitées sur trois sont françaises, et on vient surtout seul ou à deux. Un studio ou un T2 avec un vrai bureau se remplit mieux qu'un grand logement familial.`,
    temps: [
      ['Toute l\'année, du lundi au jeudi', 'L\'aéronautique et le spatial. Un tarif semaine et une facture propre font revenir les mêmes personnes.'],
      ['9 au 18 avril 2027', 'La Foire internationale au MEETT, dates annoncées et à confirmer. L\'édition 2025 a reçu 112 000 visiteurs.'],
      ['Mai, juin, septembre et octobre', 'Les bons mois : météo douce, congrès, week-ends. C\'est là que ton prix peut monter.'],
      ['Les soirs de match', 'Le Stade Toulousain remplit la ville pour une nuit ou deux. Regarde le calendrier dès qu\'il sort et passe à deux nuits minimum.'],
      ['Août', 'La ville se vide de ses voyageurs d\'affaires. Vise les familles : la Cité de l\'espace a reçu 394 000 visiteurs en 2025.'],
    ],
    tempsSource: [{ t: 'Toulouse Métropole, fréquentation 2025', u: 'https://metropole.toulouse.fr/espace-presse/frequentation-2025' }, { t: 'Foire de Toulouse, bilan', u: 'https://www.foiredetoulouse.com/sites/default/files/uploads/CP_Bilan_FIT_26.pdf' }],
    regles: [
      ['Ta résidence principale', '120 jours par an au plus. La mairie précise qu\'aucune dérogation n\'est possible.'],
      ['Un autre logement', 'Une autorisation temporaire de changement d\'usage, sans compensation, valable 2 ans et renouvelable. Deux au maximum par personne.'],
      ['À partir du troisième, ou en société', 'Changement d\'usage avec compensation. La SCI familiale ne donne donc pas droit à l\'autorisation simple.'],
      ['La durée d\'un séjour', '90 jours d\'affilée au plus pour un même voyageur. Pense au renouvellement dans les deux mois avant la fin de ton autorisation.'],
    ],
    reglesSource: { t: 'Toulouse Métropole, louer en meublé de tourisme', u: 'https://metropole.toulouse.fr/demarches/louer-un-local-meuble-pour-du-tourisme-ou-de-courtes-durees' },
    idees: [
      ['Travaille la semaine avant le week-end', 'Un bureau, une bonne chaise, le débit du wifi écrit dans l\'annonce. C\'est ce qui remplit les mardis de novembre.'],
      ['Propose la mission longue', 'Une remise à partir de sept nuits réduit le nombre de ménages, qui pèsent lourd quand la nuit est à ce prix.'],
      ['Surveille ton coût de ménage', 'Avec un prix de nuit bas, chaque passage coûte presque une nuit de location. Deux nuits minimum changent tout sur l\'année.'],
    ],
    faq: (c, e) => [
      ['Airbnb est-il rentable à Toulouse ?', `Oui, mais de peu face à un loyer : environ ${e(c.reste)} par an après la commission et le ménage pour un T2, contre ${e(c.loyerAn)} de loyers. Il faut ${c.seuil} nuits louées pour passer devant.`],
      ['Combien de logements peut-on louer à Toulouse ?', 'Ta résidence principale, puis deux autres logements au plus avec l\'autorisation temporaire sans compensation. Ensuite, la compensation devient obligatoire.'],
      ['Faut-il viser les touristes ou les professionnels ?', 'Les deux : les professionnels en semaine, les visiteurs le week-end. Seules 32 % des nuitées viennent de l\'étranger, la clientèle est surtout française.'],
      ['Quel logement marche le mieux à Toulouse ?', 'Les petits : on compte à peine plus de deux voyageurs par nuit louée. Un studio ou un T2 près du métro suffit.'],
    ],
    sources: [airdna('occitania', 'toulouse', 'septembre 2026'), EUROSTAT],
  },

  Marseille: {
    insee: '13055', region: 'FRL0', plafond: 90, annonces: '8 574',
    voyageurs: { avant: 1271011, nuits: 1217887, nuitees: 3026253, etrangers: 1142666, sejours: 351600 },
    description: (c, e) => `Un T2 à Marseille : ${e(c.revenu)} par an sur Airbnb, ${e(c.reste)} après frais. Limite de 90 jours, prix d'achat des 16 arrondissements et loyer comparé.`,
    retenir: (c, e) => [
      `Le prix d'achat est bas et la nuit se vend bien : un T2 laisse environ <b>${e(c.reste)} par an</b> après frais, contre ${e(c.loyerAn)} avec un loyer.`,
      `Mais <b>la résidence principale est limitée à 90 jours</b> depuis janvier 2026, ce qui ramène à ${e(c.plafond(90))} environ.`,
      `La demande a <b>baissé de 4 % en 2025</b>, alors qu'elle montait à Nice et à Paris. Une annonce moyenne se voit tout de suite dans le calendrier.`,
    ],
    versus: (c, e) => `Il faut ${c.seuil} nuits pour dépasser un loyer, donc plus que les 90 jours d'une résidence principale. La courte durée à l'année ne gagne ici que pour un logement autorisé avec compensation.`,
    achat: (c, e) => `La moyenne de ${e(c.prixM2)} le m² cache deux villes : le 7e est à près de 4 900 €, le 15e à 1 300 €. Un prix bas dans un quartier où personne ne passe ses vacances ne fait pas une bonne affaire.`,
    ou: {
      titre: 'Prix d\'achat des <em>16 arrondissements</em>', tag: 'Arrondissements',
      texte: 'Le bord de mer, du 7e au 8e, attire les vacanciers et se paie au prix fort. Le 1er et le 2e, autour du Vieux-Port et du Panier, coûtent bien moins cher et restent au cœur des visites.',
      tete: ['Arrondissement', 'Achat au m²', 'Un T2 de 40 m²', 'Loyer par mois'], insee: true,
    },
    voyageursTexte: v => `Marseille reste une destination de Français : ils font plus de six nuitées sur dix. Les séjours sont courts, ${v.sejour} nuits, souvent un long week-end en train. C'est aussi la seule des grandes villes de cette série où le nombre de nuits a reculé.`,
    temps: [
      ['Juillet et août', 'Les Calanques. L\'accès à certains massifs peut fermer pour risque d\'incendie : envoie le lien du jour à tes voyageurs, ils te remercieront.'],
      ['14 au 16 février 2027', 'Sirha Méditerranée, le salon des métiers de bouche. Trois jours de professionnels en plein hiver.'],
      ['Mai et juin', 'Le meilleur moment pour monter ton prix : 20 % des nuits de la région sur ces deux mois, avec des voyageurs sans enfants et une chaleur supportable.'],
      ['Fin septembre', 'La Foire internationale. Une dizaine de jours qui prolongent l\'été.'],
      ['Les soirs de Vélodrome', 'Un match ou un concert remplit le 8e et le 6e pour une nuit. Demande-en deux.'],
    ],
    tempsSource: [{ t: 'Office de tourisme de Marseille, agenda', u: 'https://www.marseille-tourisme.com/vivez-marseille-blog/agenda/sirha-mediterranee-marseille-fr-3293007/' }, { t: 'Eurostat, nuits par mois, 2025', u: 'https://ec.europa.eu/eurostat/databrowser/view/tour_ce_omn12/default/table' }],
    regles: [
      ['Ta résidence principale', '90 jours par an au plus depuis le 1er janvier 2026, contre 120 avant.'],
      ['Un autre logement', 'Changement d\'usage avec compensation, dès le premier logement. Le local que tu transformes doit être de qualité et de surface équivalentes, dans un périmètre défini.'],
      ['Le règlement tient bon', 'Voté le 27 février 2025 et appliqué depuis le 6 mai 2025. Des professionnels ont demandé sa suspension, le tribunal administratif a refusé en juin 2025.'],
      ['Les contrôles', 'En septembre 2026, le tribunal judiciaire a prononcé 440 000 € d\'amendes pour des locations sans autorisation, d\'après <a href="https://www.mediaterranee.com/3012026-marseille-un-meuble-loue-sans-autorisation-peut-couter-100-000-euros.html" target="_blank" rel="noopener">Mediaterranee</a>.'],
    ],
    reglesSource: { t: 'Ville de Marseille, changements d\'usage', u: 'https://www.marseille.fr/logement-urbanisme/logement/changements-d-usage' },
    idees: [
      ['Place tes 90 jours en été', 'Juillet et août font 62 jours. Ajoute les ponts de mai et tu as utilisé ton plafond aux meilleurs prix.'],
      ['Rassure sur le quartier', 'Beaucoup hésitent avant de réserver ici. Dis franchement comment on rentre le soir, où se garer et quel métro prendre.'],
      ['Parle de l\'ombre et de l\'air', 'Volets, ventilateur, clim, orientation : en août, c\'est ce qui sépare un cinq étoiles d\'un trois.'],
    ],
    faq: (c, e) => [
      ['Combien rapporte un Airbnb à Marseille ?', `Un T2 proposé ${c.ouvert} nuits par an fait environ ${e(c.revenu)}, soit ${e(c.reste)} après la commission et le ménage. En résidence principale, compte ${e(c.plafond(90))} pour 90 jours.`],
      ['Peut-on acheter à Marseille pour louer sur Airbnb ?', 'Seulement avec un changement d\'usage et une compensation. Fais de cette autorisation une condition de la vente, et garde un plan en location classique.'],
      ['Quel arrondissement choisir à Marseille ?', 'Le 1er et le 2e pour le Vieux-Port et le Panier, le 7e pour la mer. Les quartiers nord sont moins chers, mais loin des visiteurs.'],
      ['Le marché marseillais est-il saturé ?', 'Les nuits louées ont baissé de 4 % en 2025, à 1,2 million. La demande reste forte en été, mais les annonces banales se remplissent moins bien.'],
    ],
    sources: [airdna('provence-alpes-cote-d-azur', 'marseille', 'septembre 2026'), EUROSTAT],
  },

  Megève: {
    insee: '74173', region: 'FRK2', plafond: 120, annonces: '853', nom: 'Megève',
    description: (c, e) => `Un T2 à Megève : ${e(c.revenu)} par an sur Airbnb pour ${c.n} nuits louées, ${e(c.reste)} après frais. Saison d'hiver, prix d'achat, règles et loyer comparé.`,
    retenir: (c, e) => [
      `Ici, <b>${c.seuil} nuits suffisent</b> pour dépasser une année de loyer classique. C'est la durée d'un bel hiver.`,
      `Le revers : un logement n'est proposé que <b>${c.ouvert} nuits par an</b> en moyenne, et moins d'une sur deux trouve preneur.`,
      `À ${e(c.prixM2)} le m², <b>le crédit mange les trois quarts</b> de ce que la location laisse. On achète d'abord pour en profiter.`,
    ],
    versus: (c, e) => `Aucune des autres villes de cette série n'a un tel écart. Un loyer annuel prive aussi de ses propres vacances au chalet, ce que peu de propriétaires acceptent ici.`,
    achat: (c, e) => `Megève se paie au prix de Paris, sans l'activité toute l'année. Ajoute le chauffage, le déneigement et des charges de copropriété souvent élevées : demande les trois derniers décomptes, pas une estimation.`,
    ou: {
      titre: 'Choisir <em>son versant</em>', tag: 'Secteurs',
      texte: 'Le domaine se répartit sur trois massifs. Pour un voyageur, la vraie question est simple : peut-on aller skier sans prendre la voiture ?',
      cartes: [
        ['Le centre du village', 'Rues piétonnes, patinoire, boutiques. Se loue aussi l\'été et aux beaux week-ends d\'automne.'],
        ['Rochebrune', 'Accessible depuis le village. Plaît aux familles et aux bons skieurs.'],
        ['Mont d\'Arbois', 'Vue sur le Mont-Blanc, golf en été. Le secteur des grands chalets.'],
        ['Le Jaillet', 'Plus calme et plus boisé. Bon choix pour les débutants, moins cher à la nuit.'],
      ],
    },
    temps: [
      ['Mi-décembre 2026 au 4 avril 2027', 'La saison de ski. Une quinzaine de semaines qui font l\'essentiel de l\'année.'],
      ['Noël et Nouvel An', 'Le pic. Sept nuits minimum, du samedi au samedi, et un acompte : un trou de dernière minute ne se rattrape pas.'],
      ['Vacances de février', 'Quatre semaines selon les zones, sans compter les Suisses et les Britanniques. Regarde les trois calendriers scolaires français.'],
      ['Juillet et août', 'La fraîcheur attire quand les villes étouffent. Assouplis la règle de la semaine : trois ou quatre nuits marchent bien.'],
      ['Mai et novembre', 'Le village dort. Garde ces mois pour les travaux et pour toi.'],
    ],
    tempsSource: [{ t: 'Bergfex, dates de la station de Megève', u: 'https://www.bergfex.at/megeve/' }],
    regles: [
      ['Déclarer le logement', 'La déclaration se fait en ligne auprès de la commune, avec la taxe de séjour.'],
      ['Ta résidence principale', '120 jours par an, la limite nationale. Je n\'ai pas trouvé de vote qui l\'abaisse à Megève.'],
      ['Une résidence secondaire', 'Je n\'ai trouvé aucun règlement de changement d\'usage propre à la commune. Des stations voisines en ont un : demande confirmation écrite à la mairie avant d\'acheter.'],
      ['Le DPE', 'Un vieux chalet mal isolé peut poser problème pour louer, même quelques semaines. Fais faire le diagnostic avant l\'offre.'],
    ],
    reglesSource: { t: 'Commune de Megève, déclaration et taxe de séjour', u: 'https://megeve.taxesejour.fr/portail/homepage-declaloc' },
    idees: [
      ['Soigne l\'entrée', 'Un banc, des patères, un sèche-chaussures. C\'est la première chose que cherchent des gens qui rentrent mouillés.'],
      ['Mets deux annonces en une', 'Une couverture enneigée l\'hiver, une terrasse au soleil dès mai. Change la photo le jour où les remontées ferment.'],
      ['Réserve ton équipe avant ton premier client', 'Tous les départs tombent le samedi. En février, trouver un ménage au dernier moment est presque impossible.'],
    ],
    faq: (c, e) => [
      ['Combien rapporte un appartement à Megève sur Airbnb ?', `Environ ${e(c.revenu)} par an pour un T2, avec ${c.n} nuits louées à ${e(c.adr)} en moyenne. Il en reste ${e(c.reste)} après la commission et le ménage.`],
      ['Peut-on rembourser un achat à Megève avec la location ?', `Difficilement. Avec 20 % d'apport, la mensualité d'un T2 approche ${e(c.mens)}. La location la couvre avec une petite marge, que les charges et les impôts peuvent vite effacer.`],
      ['Faut-il louer à la semaine ?', 'En haute saison d\'hiver, oui : le samedi au samedi reste la norme. Le reste de l\'année, des séjours de trois ou quatre nuits remplissent mieux.'],
      ['L\'été vaut-il le coup à Megève ?', 'Oui, en complément. Le prix est plus bas qu\'en hiver, mais juillet et août évitent de laisser le logement vide.'],
    ],
    sources: [airdna('auvergne-rhone-alpes', 'megeve', 'septembre 2026')],
  },
}
