// Blocs « pratique » propres à une page de ville (audit SEO du 14/12/2026,
// Jason le 15/12/2026 : « attaque le contenu des pages de ville »).
// But : du texte qui n'existe sur aucune autre page de ville, utile au métier
// de la page, vérifié sur une source officielle. Posés par
// scripts/inject-pratique-villes.mjs (marqueurs PRATIQUE:START/END, après le
// bloc des quartiers). Aucun fait sans source ; date de vérification affichée.
//
// Champs : label (petit titre), titre (h2, <em> permis), intro, cartes
// [{ icone, titre, html }], conseilsTitre, conseils [html], modele (texte à
// copier, facultatif), sources [{ label, url }], verifie.
export const PRATIQUE = {
  'menage-lcd-lyon': {
    label: 'Tri et déchets à Lyon',
    titre: 'Le tri des déchets <em>à Lyon</em>, ce que ton équipe doit savoir',
    intro: 'Le dernier geste d’un turnover, c’est vider les poubelles. Dans la Métropole de Lyon, les règles sont simples, mais un voyageur de passage ne les connaît pas : c’est à toi et à ton équipe de ménage de rattraper le tri.',
    cartes: [
      { icone: 'recycle', titre: 'Emballages et papiers', html: 'Tous les emballages en plastique, en carton, en métal et les papiers vont dans la <strong>poubelle de tri</strong> ou dans les <strong>silos bleus</strong>. <strong>En vrac, pas dans un sac</strong>, vidés, sans les laver, sans les emboîter, cartons pliés.' },
      { icone: 'wine', titre: 'Le verre', html: 'Bouteilles, bocaux et pots dans les <strong>silos à verre</strong>, jamais dans la poubelle de tri. Vaisselle cassée, vases, ampoules et miroirs brisés vont dans la <strong>poubelle grise</strong>.' },
      { icone: 'trash', titre: 'Poubelle grise et compost', html: 'Mouchoirs, essuie-tout, lingettes, cotons et petits objets en plastique : <strong>poubelle grise</strong>. Restes de repas, marc de café et thé : <strong>compost</strong>. Les encombrants (vieux matelas, meuble cassé) vont en <strong>déchèterie</strong> ou en collecte à domicile sur rendez-vous.' },
    ],
    conseilsTitre: 'Ce que ça change pour le ménage à Lyon',
    conseils: [
      '<strong>Vider les sacs de tri en vrac :</strong> beaucoup de voyageurs mettent leurs emballages dans un sac fermé. L’équipe les vide dans la poubelle de tri, sinon le sac part avec les déchets refusés.',
      '<strong>Prévoir le verre après les grosses semaines :</strong> après la Fête des Lumières ou un week-end de congrès, les bouteilles s’accumulent. Le passage au silo à verre fait partie du turnover, à prévoir dans le temps facturé.',
      '<strong>Un matelas ou un meuble à remplacer :</strong> il ne se laisse pas sur le trottoir. Déchèterie ou collecte sur rendez-vous, à organiser avec ton équipe avant le prochain check-in.',
    ],
    modele: 'Pour le tri : emballages et papiers en vrac dans la poubelle de tri (pas dans un sac), bouteilles et bocaux dans le silo à verre le plus proche, le reste dans la poubelle grise. Merci de ton aide !',
    sources: [
      { label: 'Métropole de Lyon : tout savoir sur le tri', url: 'https://www.grandlyon.com/mes-services-au-quotidien/gerer-ses-dechets/tout-savoir-sur-le-tri' },
    ],
    verifie: 'décembre 2026',
  },
  'menage-lcd-nice': {
    label: 'Tri et déchets à Nice',
    titre: 'Le tri des déchets <em>à Nice</em>, ce que ton équipe doit savoir',
    intro: 'Le dernier geste d’un turnover, c’est vider les poubelles. La Métropole Nice Côte d’Azur trie en trois flux (emballages, papiers, verre) : un voyageur de passage ne le sait pas, c’est à toi et à ton équipe de ménage de rattraper le tri.',
    cartes: [
      { icone: 'recycle', titre: 'Emballages', html: 'Emballages en carton, briques alimentaires, bouteilles et flacons en plastique, autres emballages en plastique, emballages en métal (acier et aluminium) : <strong>bien vidés, sans être lavés et en vrac</strong>.' },
      { icone: 'newspaper', titre: 'Papiers et verre, à part', html: 'Les <strong>papiers</strong> (prospectus, journaux, magazines, courriers) se trient à part, <strong>sans film plastique</strong>. Le <strong>verre</strong> (bouteilles, pots, bocaux) va dans les conteneurs à verre, <strong>bien vidé et sans bouchon</strong>.' },
      { icone: 'trash', titre: 'Ordures et encombrants', html: 'Le reste va dans les <strong>bacs à couvercle marron</strong>. Encombrants, électroménager, piles, peintures : <strong>déchetterie</strong>. Une question sur le tri : le <strong>3906</strong>, numéro de la Métropole.' },
    ],
    conseilsTitre: 'Ce que ça change pour le ménage à Nice',
    conseils: [
      '<strong>Trois sacs, pas un :</strong> laisser dans le logement de quoi séparer emballages, papiers et verre aide les voyageurs à bien trier, et fait gagner du temps à l’équipe au départ.',
      '<strong>Le verre de l’été :</strong> en haute saison, les rotations rapprochées font vite monter les bouteilles. Le passage au conteneur à verre fait partie du turnover, à prévoir dans le temps facturé.',
      '<strong>Un électroménager en panne à remplacer :</strong> il part en déchetterie, pas dans la rue. À organiser avec ton équipe avant le prochain check-in.',
    ],
    modele: 'Pour le tri : emballages bien vidés et en vrac dans le bac de tri, papiers à part (sans film plastique), bouteilles et bocaux sans bouchon dans le conteneur à verre, le reste dans le bac à couvercle marron. Merci de ton aide !',
    sources: [
      { label: 'Métropole Nice Côte d’Azur : guide du tri 2026', url: 'https://www.nicecotedazur.org/wp-content/uploads/2026/02/Guide-du-tri-2026-WEB.pdf' },
    ],
    verifie: 'décembre 2026',
  },
  'photographe-lcd-paris': {
    label: 'Règles photo à Paris',
    titre: 'Drone et tour Eiffel : <em>les règles à Paris</em>',
    intro: 'Deux idées reviennent souvent pour une annonce parisienne : une vue aérienne de l’immeuble et une photo de la tour Eiffel illuminée. Les deux ont des règles propres à Paris, à connaître avant de réserver ta séance.',
    cartes: [
      { icone: 'drone', titre: 'Drone : interdit sans dérogation', html: 'Hors dérogation de la Préfecture de police, les prises de vues par drone sont <strong>strictement interdites dans Paris</strong>. La demande ne peut être faite que par une <strong>société professionnelle habilitée par la DGAC</strong>, au moins <strong>10 jours ouvrables</strong> avant le vol, avec en plus une demande à Paris Film sur la plateforme AGATE.' },
      { icone: 'buildings', titre: 'Tour Eiffel : le jour, la nuit', html: 'L’image de la tour Eiffel <strong>de jour</strong> est libre. Ses <strong>illuminations de nuit</strong> (dorée, scintillement, phare) sont protégées : leur exploitation commerciale demande une <strong>autorisation préalable</strong> de la société d’exploitation de la tour, en général payante.' },
    ],
    conseilsTitre: 'Ce que ça change pour ta séance photo à Paris',
    conseils: [
      '<strong>Une vue d’en haut sans drone :</strong> la vue depuis le balcon, une fenêtre ou le dernier étage montre le quartier sans démarche. Si tu tiens au drone, demande au photographe s’il est habilité par la DGAC et prévois au moins deux semaines.',
      '<strong>La tour Eiffel en photo de jour :</strong> pour une annonce, qui sert à louer, la vue de jour évite toute question de droits. Pour une photo de nuit illuminée, demande l’autorisation ou garde-la pour toi.',
      '<strong>Le bon moment :</strong> une vue dégagée par beau temps, en fin de journée, met la vue en valeur sans dépendre des illuminations.',
    ],
    sources: [
      { label: 'Ville de Paris : tourner avec un drone, quelles démarches ?', url: 'https://www.paris.fr/pages/tourner-avec-un-drone-35519' },
      { label: 'Tour Eiffel : utiliser l’image de la tour', url: 'https://www.toureiffel.paris/en/business/use-image-of-eiffel-tower' },
    ],
    verifie: 'décembre 2026',
  },
  'menage-lcd-paris': {
    label: 'Tri et déchets à Paris',
    titre: 'Le tri des déchets <em>à Paris</em>, ce que ton équipe doit savoir',
    intro: 'Le dernier geste d’un turnover, c’est vider les poubelles. À Paris, chaque immeuble a ses bacs de couleur, et un voyageur de passage ne sait pas lequel prendre : c’est à toi et à ton équipe de ménage de rattraper le tri.',
    cartes: [
      { icone: 'recycle', titre: 'Bac jaune', html: 'Tous les <strong>papiers et emballages</strong>, bien vidés et <strong>en vrac</strong>. Pas besoin de les laver, les bouchons et couvercles sont acceptés.' },
      { icone: 'wine', titre: 'Bac blanc ou colonne à verre', html: 'Bouteilles, bocaux et pots en verre, bien vidés, sans les laver, <strong>en vrac et pas dans un sac</strong>. Pas de bac blanc dans l’immeuble : Paris compte <strong>plus de 1 000 colonnes à verre</strong>, une tous les 150 m. Verres à boire, vaisselle et miroirs n’y vont pas.' },
      { icone: 'trash', titre: 'Borne marron, bac vert ou gris', html: 'Déchets alimentaires dans la <strong>borne marron</strong>. Tout le reste dans le <strong>bac vert ou gris</strong>, dans un sac fermé. Un dépôt sur le trottoir est interdit et puni d’une amende de <strong>135 à 1 500 euros</strong> ; pour un objet encombrant, la Ville propose une <strong>collecte gratuite au pied de l’immeuble</strong>, sur rendez-vous (paris.fr ou le 39 75).' },
    ],
    conseilsTitre: 'Ce que ça change pour le ménage à Paris',
    conseils: [
      '<strong>Repérer les bacs une fois pour toutes :</strong> local poubelles, cour ou rue, chaque immeuble est différent. Note dans tes consignes où se trouvent le bac jaune, le bac blanc ou la colonne à verre la plus proche.',
      '<strong>Les bouteilles, pas dans un sac :</strong> un sac de bouteilles vides se vide en vrac dans le bac blanc ou la colonne. Ça fait partie du turnover, à prévoir dans le temps facturé.',
      '<strong>Un vieux matelas ou un appareil en panne :</strong> jamais sur le trottoir. Prends rendez-vous pour la collecte gratuite des encombrants ou passe par une déchèterie avant le prochain check-in.',
    ],
    modele: 'Pour le tri : papiers et emballages vides en vrac dans le bac jaune, bouteilles et bocaux en verre dans le bac blanc ou la colonne à verre (sans sac), restes de repas dans la borne marron si l’immeuble en a une, le reste dans le bac vert ou gris. Merci de ton aide !',
    sources: [
      { label: 'Ville de Paris : guide du tri', url: 'https://cdn.paris.fr/paris/2025/02/25/guidedutri-2024-hd-roh2.pdf' },
    ],
    verifie: 'décembre 2026',
  },
  'menage-lcd-marseille': {
    label: 'Tri et déchets à Marseille',
    titre: 'Le tri des déchets <em>à Marseille</em>, ce que ton équipe doit savoir',
    intro: 'Le dernier geste d’un turnover, c’est vider les poubelles. La Métropole Aix-Marseille-Provence a simplifié le tri, mais un voyageur de passage ne connaît pas les règles : c’est à toi et à ton équipe de ménage de rattraper le tri.',
    cartes: [
      { icone: 'recycle', titre: 'Emballages et papiers', html: 'Tous les emballages (bouteilles, pots, barquettes, films, sachets, cartons, briques) et les papiers dans les <strong>points de collecte jaunes</strong> : <strong>en vrac, bien vidés, pliés ou compactés, sans les rincer</strong>.' },
      { icone: 'wine', titre: 'Le verre', html: 'Bouteilles, pots, bocaux et flacons en verre : <strong>bien vidés, sans couvercle</strong>, sans les rincer, dans les points de collecte du verre. Vaisselle et verres à boire vont avec les ordures ménagères.' },
      { icone: 'trash', titre: 'Ordures et restes de repas', html: 'Ordures ménagères <strong>dans des sacs fermés de 30 litres maximum</strong>, bac à sortir <strong>après 19 h</strong>. Restes de repas et petits déchets verts : borne déchets alimentaires ou composteur, selon le type de logement.' },
    ],
    conseilsTitre: 'Ce que ça change pour le ménage à Marseille',
    conseils: [
      '<strong>Le bon horaire :</strong> un bac sorti trop tôt après un check-out du matin attend toute la journée dans la rue. L’équipe le laisse au local et le sort après 19 h, ou le confie au gardien.',
      '<strong>Des sacs de 30 litres :</strong> prévois-en dans le logement. Un grand sac de 50 ou 100 litres plein après un séjour en famille ne respecte pas la règle.',
      '<strong>Les bouteilles de l’été :</strong> en haute saison, le passage au point verre fait partie du turnover, à prévoir dans le temps facturé.',
    ],
    modele: 'Pour le tri : emballages et papiers en vrac et bien vidés dans le bac jaune, bouteilles et bocaux sans couvercle au point de collecte du verre, le reste dans un sac fermé de 30 litres maximum. Merci de ton aide !',
    sources: [
      { label: 'Métropole Aix-Marseille-Provence : mémo du tri 2025', url: 'https://dechets.ampmetropole.fr/wp-content/uploads/2025/09/2025_2.3_02_r3flexe_flyer_memo-tri-illustration_BD.pdf' },
    ],
    verifie: 'décembre 2026',
  },
  'menage-lcd-bordeaux': {
    label: 'Tri et déchets à Bordeaux',
    titre: 'Le tri des déchets <em>à Bordeaux</em>, ce que ton équipe doit savoir',
    intro: 'Le dernier geste d’un turnover, c’est vider les poubelles. À Bordeaux, la poubelle de tri est verte ou jaune et le verre a ses propres bornes : un voyageur de passage ne le sait pas, c’est à toi et à ton équipe de ménage de rattraper le tri.',
    cartes: [
      { icone: 'recycle', titre: 'Poubelle verte ou jaune', html: 'Tous les <strong>papiers et emballages</strong> (carton, métal, plastique) : <strong>vidés, non lavés, avec leur bouchon et surtout en vrac</strong>, pas dans un sac.' },
      { icone: 'wine', titre: 'Le verre', html: 'Bouteilles, pots et bocaux dans les <strong>bornes à verre bleues ou vertes</strong>. La vaisselle et le verre cassé vont dans la poubelle noire.' },
      { icone: 'trash', titre: 'Poubelle noire et encombrants', html: 'Le reste en sacs dans la <strong>poubelle noire</strong>. Encombrants et gros déchets : les <strong>centres de recyclage</strong> de la Métropole. Une question : le numéro vert déchets <strong>0800 22 21 20</strong>.' },
    ],
    conseilsTitre: 'Ce que ça change pour le ménage à Bordeaux',
    conseils: [
      '<strong>Vider les sacs de tri en vrac :</strong> beaucoup de voyageurs mettent leurs emballages dans un sac fermé. L’équipe les vide dans la poubelle verte ou jaune, sinon le sac part avec les déchets refusés.',
      '<strong>Les bouteilles après les grosses semaines :</strong> le passage à la borne à verre fait partie du turnover, à prévoir dans le temps facturé.',
      '<strong>Un meuble ou un électroménager à remplacer :</strong> direction le centre de recyclage, à organiser avec ton équipe avant le prochain check-in.',
    ],
    modele: 'Pour le tri : papiers et emballages vides en vrac dans la poubelle verte ou jaune (pas dans un sac), bouteilles et bocaux dans la borne à verre, le reste en sac dans la poubelle noire. Merci de ton aide !',
    sources: [
      { label: 'Ville de Bordeaux : la collecte des poubelles', url: 'https://www.bordeaux.fr/tout-ce-quil-faut-savoir-sur-la-collecte-des-poubelles-a-bordeaux' },
      { label: 'Bordeaux Métropole : guide du nouvel habitant 2026', url: 'https://www.bordeaux-metropole.fr/sites/MET-BXMETRO-DRUPAL/files/2026-07/guide_nouvel_habitant_03072026.pdf' },
    ],
    verifie: 'décembre 2026',
  },
  'menage-lcd-nantes': {
    label: 'Tri et déchets à Nantes',
    titre: 'Le tri des déchets <em>à Nantes</em>, ce que ton équipe doit savoir',
    intro: 'Le dernier geste d’un turnover, c’est vider les poubelles. Piège nantais : le bac bleu n’est pas celui du tri, c’est celui des ordures ménagères. Un voyageur de passage ne peut pas le deviner, c’est à toi et à ton équipe de ménage de rattraper le tri.',
    cartes: [
      { icone: 'recycle', titre: 'Bac jaune : le recyclable', html: 'Depuis 2021, <strong>tous les emballages</strong> vont dans le bac jaune dans les 24 communes de la métropole : flacons, pots de yaourt, barquettes, films, boîtes, canettes, capsules, ainsi que les papiers, journaux et cartons.' },
      { icone: 'trash', titre: 'Bac bleu : les ordures', html: 'Le <strong>bac bleu reçoit les déchets ménagers</strong> : papier absorbant, cotons-tiges, couches, vaisselle jetable, rasoirs, litière. Restes de repas, épluchures et marc de café : <strong>composteur</strong>.' },
      { icone: 'wine', titre: 'Le verre, en journée', html: 'Bouteilles, pots, bocaux et flacons dans les <strong>colonnes à verre</strong>. Par respect pour le voisinage, le dépôt est autorisé <strong>entre 8 h et 21 h</strong>.' },
    ],
    conseilsTitre: 'Ce que ça change pour le ménage à Nantes',
    conseils: [
      '<strong>Expliquer le bac bleu :</strong> dans la plupart des villes, le bleu sert au tri. À Nantes, c’est l’inverse. Une phrase dans le livret d’accueil évite que les emballages finissent avec les ordures.',
      '<strong>Le verre avant 21 h :</strong> un check-out tardif ou un ménage du soir ne permet pas toujours de passer à la colonne. L’équipe garde les bouteilles et les dépose au passage suivant, en journée.',
      '<strong>Les gros cartons :</strong> les cartons de livraison volumineux vont en déchèterie, pas dans le bac jaune.',
    ],
    modele: 'Pour le tri : à Nantes, le bac jaune est pour tous les emballages et les papiers, le bac bleu pour les ordures ménagères. Les bouteilles et bocaux vont dans la colonne à verre, entre 8 h et 21 h. Merci de ton aide !',
    sources: [
      { label: 'Nantes Métropole : trier ses déchets chez soi', url: 'https://metropole.nantes.fr/mes-services-mon-quotidien/trier-ses-dechets-chez-soi' },
    ],
    verifie: 'décembre 2026',
  },
  'menage-lcd-montpellier': {
    label: 'Tri et déchets à Montpellier',
    titre: 'Le tri des déchets <em>à Montpellier</em>, ce que ton équipe doit savoir',
    intro: 'Le dernier geste d’un turnover, c’est vider les poubelles. La Métropole de Montpellier trie en quatre flux, avec un bac qui change pour les biodéchets : un voyageur de passage ne le sait pas, c’est à toi et à ton équipe de ménage de rattraper le tri.',
    cartes: [
      { icone: 'recycle', titre: 'Emballages et papiers', html: 'Tous les emballages et tous les papiers <strong>en vrac</strong> dans le sac jaune, le bac jaune ou les <strong>points d’apport volontaire jaunes</strong>, vidés mais sans les rincer. Des emballages emboîtés ne se séparent plus au centre de tri.' },
      { icone: 'wine', titre: 'Le verre', html: 'Bouteilles, pots et bocaux, <strong>sans bouchon</strong>, vidés sans les rincer, dans les <strong>points d’apport volontaire verts</strong>. Verres de table, vaisselle et vitrage vont dans le bac gris.' },
      { icone: 'trash', titre: 'Biodéchets et bac gris', html: 'Les biodéchets : le <strong>bac orange est progressivement remplacé par le bac brun</strong> et les points d’apport biodéchets. Le reste dans le <strong>bac gris</strong>. Encombrants : l’une des <strong>20 déchèteries</strong> de la Métropole. Numéro gratuit : <strong>0 800 88 11 77</strong>.' },
    ],
    conseilsTitre: 'Ce que ça change pour le ménage à Montpellier',
    conseils: [
      '<strong>Le bac des biodéchets change :</strong> orange ou brun selon le quartier. Vérifie celui de l’immeuble et écris-le dans tes consignes, l’équipe et les voyageurs gagnent du temps.',
      '<strong>Vider les sacs de tri en vrac :</strong> un sac fermé d’emballages dans le bac jaune risque de partir avec les refus. L’équipe le vide en vrac.',
      '<strong>Les bouteilles de l’été :</strong> en haute saison, le passage au point verre fait partie du turnover, à prévoir dans le temps facturé.',
    ],
    modele: 'Pour le tri : emballages et papiers en vrac dans le bac jaune, bouteilles et bocaux sans bouchon au point verre, restes de repas dans le bac des biodéchets de l’immeuble, le reste dans le bac gris. Merci de ton aide !',
    sources: [
      { label: 'Ville de Montpellier : mémo du tri', url: 'https://www.montpellier.fr/sites/default/files/2024-12/memo_du_tri.pdf' },
      { label: 'Montpellier Méditerranée Métropole : guide du tri', url: 'https://montpellier.fr/sites/default/files/2025-01/GUIDE%20DU%20TRI.pdf' },
    ],
    verifie: 'décembre 2026',
  },
}
