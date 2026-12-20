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

// Bloc « tri des déchets » d'une page ménage, à partir des faits d'un guide officiel.
function tri({ ville, de, intro, emballages, verre, reste, conseils, modele, sources }) {
  return {
    label: `Tri et déchets ${de}`,
    titre: `Le tri des déchets <em>${de}</em>, ce que ton équipe doit savoir`,
    intro,
    cartes: [
      { icone: 'recycle', titre: emballages[0], html: emballages[1] },
      { icone: 'wine', titre: verre[0], html: verre[1] },
      { icone: 'trash', titre: reste[0], html: reste[1] },
    ],
    conseilsTitre: `Ce que ça change pour le ménage ${de}`,
    conseils,
    modele,
    sources,
    verifie: 'décembre 2026',
  }
}
const SACS_VRAC = '<strong>Vider les sacs de tri en vrac :</strong> beaucoup de voyageurs mettent leurs emballages dans un sac fermé. L’équipe les vide dans le bac de tri, sinon le sac part avec les déchets refusés.'
const VERRE_TURNOVER = '<strong>Le verre fait partie du turnover :</strong> après un séjour en groupe ou un week-end chargé, les bouteilles s’accumulent. Le passage au conteneur à verre se prévoit dans le temps facturé.'
const INTRO = (de, detail) => `Le dernier geste d’un turnover, c’est vider les poubelles. ${detail} Un voyageur de passage ne connaît pas ces règles : c’est à toi et à ton équipe de ménage de rattraper le tri.`

Object.assign(PRATIQUE, {
  'menage-lcd-strasbourg': tri({ de: 'à Strasbourg',
    intro: INTRO('à Strasbourg', 'Piège strasbourgeois : le bac bleu reçoit les ordures ménagères, et le jaune le tri.'),
    emballages: ['Bac jaune ou sac de tri', 'Papiers, cartons, bouteilles et flacons en plastique, briques et emballages métalliques : <strong>en vrac dans le bac, sans sac plastique</strong>. En cas de doute, l’Eurométropole demande de jeter dans le bac bleu.'],
    verre: ['Le verre, de 7 h à 20 h', 'Bouteilles, pots et bocaux <strong>sans bouchon, couvercle ni capsule</strong>, dans les conteneurs, <strong>entre 7 h et 20 h</strong> pour éviter le bruit. Pas de pots de fleurs, de vaisselle, d’ampoules ni de sacs plastiques, et aucun dépôt à côté des conteneurs.'],
    reste: ['Bac bleu : les ordures', 'Les ordures ménagères vont dans le <strong>bac bleu, en sacs bien fermés</strong>. Encombrants : collecte dédiée ou déchèterie. Un problème de bac ou une question : le <strong>03 68 98 51 90</strong>.'],
    conseils: ['<strong>Expliquer le bac bleu :</strong> ailleurs, le bleu sert souvent au tri. À Strasbourg, c’est l’inverse : une phrase dans le livret d’accueil évite que les emballages finissent avec les ordures.', '<strong>Le verre avant 20 h :</strong> un ménage du soir ne permet pas toujours de passer au conteneur. L’équipe garde les bouteilles pour le passage suivant, en journée.', SACS_VRAC],
    modele: 'Pour le tri : à Strasbourg, le bac jaune est pour les emballages et les papiers (en vrac, sans sac), le bac bleu pour les ordures en sacs fermés. Bouteilles et bocaux sans bouchon au conteneur à verre, entre 7 h et 20 h. Merci de ton aide !',
    sources: [{ label: 'Eurométropole de Strasbourg : collecte des déchets', url: 'https://www.strasbourg.eu/fr/collecte-des-dechets' }] }),
  'menage-lcd-annecy': tri({ de: 'à Annecy',
    intro: INTRO('à Annecy', 'Le Grand Annecy publie même un mémo du tri bilingue pensé pour les locations de vacances.'),
    emballages: ['Bac jaune', 'Tous les emballages en plastique et en métal et les papiers : <strong>bien vidés, inutile de les laver</strong>, déposés dans le bac jaune <strong>séparés les uns des autres et sans sac</strong>.'],
    verre: ['Le verre', 'Bouteilles, pots et bocaux en verre, <strong>sans bouchon ni couvercle</strong>, dans les conteneurs à verre.'],
    reste: ['Restes de repas', 'Pour les déchets alimentaires, le Grand Annecy oriente vers les <strong>composteurs partagés</strong> : il conseille aux voyageurs de se renseigner auprès de leur hôte. Le reste va dans le bac des ordures ménagères.'],
    conseils: ['<strong>Imprimer le mémo officiel :</strong> le Grand Annecy propose un mémo du tri en français et en anglais pour les locations. Affiché dans la cuisine, il fait gagner du temps à l’équipe.', '<strong>Indiquer le composteur :</strong> le mémo renvoie les voyageurs vers leur hôte. Écris dans le livret où se trouve le composteur partagé le plus proche.', SACS_VRAC],
    modele: 'Pour le tri : emballages et papiers vidés, séparés et sans sac dans le bac jaune, bouteilles et bocaux sans bouchon ni couvercle au conteneur à verre, restes de repas au composteur partagé. Merci de ton aide !',
    sources: [{ label: 'Grand Annecy : mémo du tri bilingue pour les locations', url: 'https://www.grandannecy.fr/fileadmin/mediatheque/fichiers/Mon_quotidien/Preserve_mon_environnement/dechets/le_tri_des_dechets/A3_MEMO_TRI_airbnb_BILINGUE.pdf' }] }),
  'menage-lcd-antibes': tri({ de: 'à Antibes',
    intro: INTRO('à Antibes', 'À Antibes, c’est la Communauté d’agglomération Sophia Antipolis (CASA) qui fixe les règles.'),
    emballages: ['Emballages et papiers', 'Journaux, papiers, cartons, briques, emballages en métal et en plastique : <strong>en vrac ou en sac transparent, jamais en sac noir</strong>, non imbriqués et bien vidés.'],
    verre: ['Le verre', 'Bouteilles, pots, bocaux et flacons : <strong>en vrac, bien vidés, sans les laver</strong>. Vaisselle en verre ou en porcelaine, terre cuite et verres de table n’y vont pas.'],
    reste: ['Ordures et encombrants', 'Bacs d’ordures à sortir <strong>à partir de 18 h</strong>. Encombrants en déchetterie ou en <strong>collecte gratuite sur rendez-vous</strong> (jusqu’à 2 m³ en maison). Un dépôt sauvage peut coûter <strong>jusqu’à 1 500 euros</strong> d’amende.'],
    conseils: ['<strong>Pas de sac noir pour le tri :</strong> laisse dans le logement des sacs transparents, ou un panier pour vider le tri en vrac.', '<strong>Sortir le bac au bon moment :</strong> après un check-out du matin, l’équipe laisse le bac au local et le sort à partir de 18 h.', VERRE_TURNOVER],
    modele: 'Pour le tri : emballages et papiers en vrac ou en sac transparent (jamais de sac noir), bouteilles et bocaux vidés au conteneur à verre, le reste dans le bac des ordures. Merci de ton aide !',
    sources: [{ label: 'CASA (Sophia Antipolis) : guide des déchets', url: 'https://www.agglo-sophiaantipolis.fr/fileadmin/medias/pdf/entre_les_lignes/guide_dechets_web.pdf' }] }),
  'menage-lcd-arcachon': tri({ de: 'à Arcachon',
    intro: INTRO('à Arcachon', 'La COBAS (Bassin d’Arcachon Sud) a étendu le tri à tous les emballages et à tous les papiers.'),
    emballages: ['Emballages et papiers', '<strong>Tous les emballages et tous les papiers</strong> se trient : bien vidés, <strong>pas besoin de les laver</strong>, sans les imbriquer, en vrac.'],
    verre: ['Le verre, avant 22 h', 'Bouteilles, pots et bocaux dans les bornes à verre. Pour la tranquillité des riverains, la COBAS conseille de <strong>déposer le verre avant 22 h</strong>. Verre et vaisselle cassés, pots en terre : bac des ordures.'],
    reste: ['Ordures et encombrants', 'Ordures ménagères <strong>en sac fermé</strong>, avec les déchets d’hygiène et les restes alimentaires. Encombrants trop gros pour une voiture : <strong>demande de collecte individuelle</strong> auprès de la COBAS. Appli « COBAS Collecte Déchets ».'],
    conseils: ['<strong>Le verre de l’été :</strong> sur le Bassin, la haute saison enchaîne les rotations. Le passage à la borne à verre fait partie du turnover, avant 22 h.', SACS_VRAC, '<strong>Un matelas à changer :</strong> s’il ne rentre pas dans une voiture, demande la collecte des encombrants avant le prochain check-in.'],
    modele: 'Pour le tri : tous les emballages et papiers vidés et en vrac dans le bac de tri, bouteilles et bocaux à la borne à verre (avant 22 h), le reste en sac fermé dans le bac des ordures. Merci de ton aide !',
    sources: [{ label: 'COBAS : guide du tri et de la prévention', url: 'https://www.agglo-cobas.fr/wp-content/uploads/2022/09/guide-tri-prevention-residences-agglo-cobas.pdf' }] }),
  'menage-lcd-avignon': tri({ de: 'à Avignon',
    intro: INTRO('à Avignon', 'Le Grand Avignon donne cinq bons gestes pour que les emballages soient bien reconnus au centre de tri.'),
    emballages: ['Emballages : les bons gestes', '<strong>Aplatir</strong> emballages et bouteilles dans la longueur, <strong>laisser les bouchons</strong>, ne pas imbriquer, <strong>inutile de laver</strong> (bien vider suffit), et déposer <strong>en vrac</strong>, jamais dans un sac en plastique.'],
    verre: ['Papiers et cartons', 'Journaux, prospectus, enveloppes, briques, petits cartons et boîtes à pizza : ne pas les déchirer ni les froisser avant de les trier, et les déposer selon les équipements de ton quartier (bac jaune ou point d’apport).'],
    reste: ['Ordures ménagères', 'Tout ce qui ne se trie pas, <strong>uniquement en sacs fermés</strong> : couches, lingettes, mouchoirs, masques, verre alimentaire cassé, et déchets alimentaires si tu n’as pas de composteur.'],
    conseils: [SACS_VRAC, '<strong>Laisser les bouchons :</strong> au Grand Avignon, ils se recyclent avec la bouteille. Inutile de demander à l’équipe de les enlever.', VERRE_TURNOVER],
    modele: 'Pour le tri : emballages vidés, aplatis, avec leur bouchon et en vrac dans le bac de tri (pas de sac), papiers non froissés, le reste en sac fermé dans le bac des ordures. Merci de ton aide !',
    sources: [{ label: 'Grand Avignon : guide du tri 2024', url: 'https://www.grandavignon.fr/sites/default/files/media/downloads/depliant-guide-du-tri-ga-2024-10x21cm-3volets-hd.pdf' }] }),
  'menage-lcd-caen': tri({ de: 'à Caen',
    intro: INTRO('à Caen', 'Sur le territoire de Caen la mer, tous les emballages et tous les papiers se trient.'),
    emballages: ['Emballages et papiers', '<strong>En vrac, bien vidés, ni lavés ni emboîtés</strong> : bouteilles, flacons, briques, cartons, emballages en métal, sacs, sachets, barquettes, pots, tubes et tous les papiers.'],
    verre: ['Le verre', 'Bouteilles, bocaux, pots et flacons <strong>uniquement</strong>. Vaisselle cassée (verres compris), miroirs et morceaux de vitrage n’y vont pas.'],
    reste: ['Ordures et déchèteries', 'Ordures ménagères <strong>en sacs fermés de 50 litres maximum</strong>. Pour les objets encombrants en bon état, plusieurs déchèteries de Caen la mer ont un <strong>local de réemploi</strong>.'],
    conseils: ['<strong>Des sacs de 50 litres :</strong> prévois-en dans le logement, un sac plus grand plein après un séjour en famille ne respecte pas la règle.', SACS_VRAC, '<strong>Un meuble en bon état à remplacer :</strong> pense au local de réemploi de la déchèterie plutôt qu’à la benne.'],
    modele: 'Pour le tri : emballages et papiers en vrac, vidés, ni lavés ni emboîtés dans le bac de tri, bouteilles et bocaux à la borne à verre, le reste en sac fermé de 50 litres maximum. Merci de ton aide !',
    sources: [{ label: 'Caen la mer : mémo du tri 2025', url: 'https://caenlamer.fr/sites/caenlamer/files/2025-03/memo-tri-2025.pdf' }] }),
  'menage-lcd-epernay': tri({ de: 'à Épernay',
    intro: INTRO('à Épernay', 'Épernay Agglo Champagne trie en bac ou sac jaune, avec le verre uniquement en bornes.'),
    emballages: ['Bac ou sac jaune', 'Emballages en plastique (bouteilles, flacons, pots, barquettes, films, sachets), emballages en carton et en papier, briques de lait et de jus.'],
    verre: ['Le verre, en bornes', 'Le verre se dépose <strong>exclusivement dans les bornes</strong> : bouteilles, bocaux, pots. Vaisselle cassée, pare-brise, ampoules et verrerie médicale sont interdits, et les abords des bornes doivent rester propres.'],
    reste: ['Ordures et biodéchets', 'Litières, couches, masques, sacs d’aspirateur, cotons et lingettes vont avec les ordures ménagères. Les <strong>biodéchets de cuisine</strong> vont dans le bac des biodéchets ou un composteur. Infodéchets : <strong>03 26 56 47 15</strong>.'],
    conseils: ['<strong>Les bouteilles de Champagne :</strong> une soirée de voyageurs, et le carton de bouteilles est plein. Le passage à la borne à verre fait partie du turnover, à prévoir dans le temps facturé.', '<strong>Le bac des biodéchets :</strong> indique dans le livret où il se trouve, les restes de repas ne vont plus avec les ordures.', SACS_VRAC],
    modele: 'Pour le tri : emballages et papiers dans le bac ou sac jaune, bouteilles et bocaux uniquement à la borne à verre, restes de repas dans le bac des biodéchets, le reste dans le bac des ordures. Merci de ton aide !',
    sources: [{ label: 'Épernay Agglo Champagne : consignes de tri', url: 'https://epernay-agglo.fr/print/pdf/node/2516' }] }),
  'menage-lcd-la-baule': tri({ de: 'à La Baule',
    intro: INTRO('à La Baule', 'Cap Atlantique collecte le verre uniquement en conteneurs, avec un horaire à respecter.'),
    emballages: ['Emballages et papiers', 'Dans les bacs ou les conteneurs <strong>à bandeau jaune</strong> : <strong>inutile de laver</strong>, bien vider suffit, et <strong>laisser les bouchons</strong> sur les bouteilles et flacons en plastique.'],
    verre: ['Le verre, jamais la nuit', 'Uniquement en apport volontaire : près de <strong>400 conteneurs à bandeau vert</strong>. <strong>Pas de dépôt entre 20 h et 8 h</strong>. Enlever bouchons et couvercles (ils vont au tri jaune). Verres à boire, vaisselle, miroirs et pots de fleurs sont interdits.'],
    reste: ['Le reste', 'Mouchoirs, essuie-tout et articles d’hygiène vont avec les ordures ménagères. Encombrants, gros cartons et meubles : déchetterie.'],
    conseils: ['<strong>Le verre avant 20 h :</strong> un ménage de fin de journée doit passer au conteneur avant 20 h, sinon l’équipe garde les bouteilles pour le lendemain matin.', '<strong>Bouchons au jaune, verre au vert :</strong> les capsules et couvercles métalliques des bocaux vont dans le tri jaune, pas dans le conteneur à verre.', VERRE_TURNOVER],
    modele: 'Pour le tri : emballages et papiers vidés, avec leur bouchon, dans le bac jaune, bouteilles et bocaux sans couvercle au conteneur vert, jamais entre 20 h et 8 h, le reste dans le bac des ordures. Merci de ton aide !',
    sources: [{ label: 'Cap Atlantique : guide des déchets', url: 'https://www.cap-atlantique.fr/app/uploads/sites/6/2025/08/CAP_022_guide_dechets_2024_sans_tra.pdf' }] }),
  'menage-lcd-biarritz': tri({ de: 'à Biarritz',
    intro: INTRO('à Biarritz', 'La Ville de Biarritz a publié un livret de règles simples, avec des amendes à la clé.'),
    emballages: ['Poubelle jaune', '<strong>Tous les emballages</strong> (plastiques, papiers, petits cartons, métal) <strong>en vrac</strong>, dans le bac individuel ou au point d’apport volontaire, jamais au pied des conteneurs ni sur le trottoir.'],
    verre: ['Le verre, avant 22 h', 'Le verre se dépose dans les <strong>conteneurs dédiés, avant 22 h</strong>. Jamais de verre ni de canettes sur le sable ou dans l’océan.'],
    reste: ['Bacs et amendes', 'Les bacs se sortent <strong>la veille au soir, quand ils sont pleins</strong>. Un dépôt au pied des conteneurs ou sur le trottoir expose à une <strong>amende</strong>. Signalement : appli « Allo Madame le Maire » ou le <strong>0800 70 60 64</strong>.'],
    conseils: ['<strong>Rien au pied des conteneurs :</strong> si le point d’apport est plein, l’équipe garde les sacs et revient plus tard, plutôt que de risquer l’amende.', '<strong>Le verre avant 22 h :</strong> un check-out tardif ou un ménage du soir passe au conteneur avant 22 h.', VERRE_TURNOVER],
    modele: 'Pour le tri : tous les emballages en vrac dans la poubelle jaune, le verre au conteneur avant 22 h, et rien au pied des conteneurs. Merci de ton aide !',
    sources: [{ label: 'Ville de Biarritz : livret propreté', url: 'https://www.biarritz.fr/fileadmin/user_upload/biarritz/Ville/kiosque/Livret_12_pages_180x267_PAP_juillet_2023_WEB__1_.pdf' }] }),
  'menage-lcd-etretat': tri({ de: 'à Étretat',
    intro: INTRO('à Étretat', 'Étretat fait partie de Le Havre Seine Métropole, qui fixe les règles du tri.'),
    emballages: ['Bac jaune', '<strong>Tous les emballages et papiers se trient</strong> : bien vidés, sans les laver, sans les imbriquer, en vrac. Jouets en plastique, couches et vêtements n’y vont pas.'],
    verre: ['Colonnes à verre', 'Bouteilles, pots et bocaux bien vidés, y compris les petits pots de yaourt ou pour bébé. Vaisselle, verres, miroirs, vitres et pots de fleurs n’y vont pas.'],
    reste: ['Bac gris et biodéchets', 'Tout le reste va dans le <strong>bac gris</strong>. Pour les biodéchets, la communauté urbaine peut fournir <strong>gratuitement un composteur</strong>, et certaines communes ont une collecte dédiée.'],
    conseils: [SACS_VRAC, VERRE_TURNOVER, '<strong>Un composteur gratuit :</strong> pour un logement avec jardin, demande-le à la communauté urbaine et indique-le dans le livret.'],
    modele: 'Pour le tri : emballages et papiers vidés et en vrac dans le bac jaune, bouteilles et bocaux à la colonne à verre, le reste dans le bac gris. Merci de ton aide !',
    sources: [{ label: 'Le Havre Seine Métropole : guide du tri', url: 'https://www.lehavreseinemetropole.fr/sites/default/files/media/downloads/guide-du-tri-2023.pdf' }] }),
  'menage-lcd-perpignan': tri({ de: 'à Perpignan',
    intro: INTRO('à Perpignan', 'Perpignan Méditerranée Métropole compte plus de 1 300 colonnes à verre sur son territoire.'),
    emballages: ['Bacs jaunes', 'Tous les emballages, <strong>en vrac, vidés, écrasés et non imbriqués</strong>.'],
    verre: ['Le verre d’emballage', 'Bouteilles, pots, bocaux et flacons <strong>sans les bouchons, bien vidés et en vrac</strong>, dans l’une des <strong>1 347 colonnes à verre</strong>. Ampoules, miroirs, vitres, vaisselle cassée type Pyrex, flacons de parfum et vases sont interdits.'],
    reste: ['Le reste', 'Ordures ménagères dans le bac habituel, déchets volumineux en déchetterie. Un composteur individuel peut être demandé gratuitement à la Métropole.'],
    conseils: ['<strong>Les flacons de parfum :</strong> à Perpignan, ils ne vont pas dans la colonne à verre. Un détail à connaître pour la salle de bain.', SACS_VRAC, VERRE_TURNOVER],
    modele: 'Pour le tri : emballages vidés, écrasés et en vrac dans le bac jaune, bouteilles et bocaux sans bouchon à la colonne à verre, le reste dans le bac des ordures. Merci de ton aide !',
    sources: [{ label: 'Perpignan Méditerranée Métropole : guide du tri sélectif', url: 'https://perpignanmediterraneemetropole.fr/en/guide-du-tri-selectif/' }] }),
  'menage-lcd-rouen': tri({ de: 'à Rouen',
    intro: INTRO('à Rouen', 'À Rouen, la collecte se fait en porte-à-porte ou en apport volontaire selon les quartiers, avec des horaires de sortie précis.'),
    emballages: ['Emballages et papiers', 'Collectés en porte-à-porte ou en colonnes selon le quartier. Pour connaître le mode de collecte et le matériel de l’adresse : l’appli <strong>Mon Tri</strong> ou Ma Métropole au <strong>0 800 021 021</strong>.'],
    verre: ['Le verre', 'Dans le centre, les emballages en verre se déposent en <strong>apport volontaire</strong>, dans les colonnes du quartier.'],
    reste: ['Horaires de sortie', 'Collecte entre 5 h et 14 h : bacs et sacs sortis <strong>la veille au soir, à partir de 20 h</strong>. Collecte entre 17 h 30 et minuit : <strong>à partir de 17 h</strong>. Un dépôt hors règles est puni d’amende, <strong>jusqu’à 135 euros</strong> pour un dépôt important ou des encombrants.'],
    conseils: ['<strong>Vérifier l’adresse une fois :</strong> porte-à-porte ou colonnes, chaque rue est différente à Rouen. Note la réponse de l’appli Mon Tri dans tes consignes.', '<strong>Respecter l’horaire de sortie :</strong> après un check-out du matin, l’équipe laisse les sacs au local et ne les sort qu’à l’heure prévue.', VERRE_TURNOVER],
    modele: 'Pour le tri : emballages et papiers dans le bac ou la colonne de tri, bouteilles et bocaux dans la colonne à verre du quartier. Merci de ne pas sortir les poubelles avant l’heure indiquée dans le livret !',
    sources: [{ label: 'Métropole Rouen Normandie : guide des déchets 2026', url: 'https://www.metropole-rouen-normandie.fr/sites/default/files/documents/dechets/guides/2026/guide-dechets-rouen.pdf' }] }),
  'menage-lcd-aix-en-provence': tri({ de: 'à Aix-en-Provence',
    intro: INTRO('à Aix-en-Provence', 'Le Pays d’Aix fait partie de la Métropole Aix-Marseille-Provence, qui a simplifié le tri sur tout son territoire.'),
    emballages: ['Points de collecte jaunes', 'Emballages en plastique, en métal et en carton, et papiers dans la grande majorité des communes : <strong>en vrac, bien vidés, pliés ou compactés, sans prélavage</strong>.'],
    verre: ['Le verre', 'Bouteilles, pots, bocaux et flacons <strong>bien vidés, sans couvercle</strong>, sans prélavage. Vaisselle et verres à boire vont avec les ordures.'],
    reste: ['Ordures et restes de repas', 'Ordures <strong>en sacs fermés de 30 litres maximum</strong>. Restes alimentaires : composteur ou borne déchets alimentaires selon le logement. Les cartons pliés prennent moins de place dans le bac jaune.'],
    conseils: ['<strong>Des sacs de 30 litres :</strong> prévois-en dans le logement, la règle vaut pour toute la Métropole.', '<strong>Plier les cartons :</strong> les colis et cartons de courses pliés laissent de la place dans le bac jaune pour les voyageurs suivants.', VERRE_TURNOVER],
    modele: 'Pour le tri : emballages et papiers en vrac, vidés et pliés au point de collecte jaune, bouteilles et bocaux sans couvercle au conteneur à verre, le reste en sac fermé de 30 litres maximum. Merci de ton aide !',
    sources: [{ label: 'Métropole Aix-Marseille-Provence : mémo du tri 2025', url: 'https://dechets.ampmetropole.fr/wp-content/uploads/2025/09/2025_2.3_02_r3flexe_flyer_memo-tri-illustration_BD.pdf' }] }),
})

// Lot 4 (20/12/2026, Jason : « continue les pages ménage des villes restantes »)
Object.assign(PRATIQUE, {
  'menage-lcd-versailles': tri({ de: 'à Versailles',
    intro: INTRO('à Versailles', 'À Versailles, les bacs ne se sortent pas la veille : Versailles Grand Parc fixe un créneau d’une demi-heure le soir de la collecte.'),
    emballages: ['Emballages et papiers', 'Tous les emballages en plastique, en métal et en carton, et les papiers : <strong>vidés, en vrac et non imbriqués</strong>. Collecte le <strong>mardi et le jeudi</strong> à Versailles.'],
    verre: ['Le verre', 'Bouteilles, pots, bocaux et flacons <strong>vidés, en vrac, sans sac, sans couvercle ni bouchon</strong>. Vaisselle, faïence, verres à boire, porcelaine, miroirs et ampoules n’y vont pas.'],
    reste: ['Ordures : un créneau précis', 'Ordures <strong>en sacs fermés</strong>, collectées le lundi, le mercredi et le vendredi. À Versailles, les bacs se sortent <strong>entre 19 h et 19 h 30 le jour de la collecte</strong> et se rentrent <strong>avant 9 h le lendemain</strong>.'],
    conseils: ['<strong>Le créneau de 19 h :</strong> un ménage du matin ne peut pas sortir les bacs. Prévois qui les sort le soir (toi, un voisin, la gardienne) et qui les rentre avant 9 h.', '<strong>Rien à côté des bacs :</strong> un sac posé au sol en dehors du créneau reste sur le trottoir jusqu’au passage suivant. L’équipe garde les sacs en trop au local.', SACS_VRAC],
    modele: 'Pour le tri : emballages et papiers vidés et en vrac dans le bac de tri, bouteilles et bocaux sans bouchon au conteneur à verre, ordures en sacs fermés. Merci de ne rien déposer dehors : les bacs se sortent seulement le soir de la collecte, entre 19 h et 19 h 30.',
    sources: [{ label: 'Versailles Grand Parc : guide du tri 2024', url: 'https://www.versaillesgrandparc.fr/fileadmin/user_upload/gestion_doc/Publications/Publications_2023/Guide_du_tri_2024.pdf' }] }),
  'menage-lcd-brest': tri({ de: 'à Brest',
    intro: INTRO('à Brest', 'À Brest, la poubelle des ordures a un couvercle bordeaux : une couleur qu’un voyageur ne connaît pas.'),
    emballages: ['Couvercle jaune', 'Tous les emballages (métal, carton, briques, plastique) et tous les papiers : <strong>en vrac, non lavés mais bien vidés, pas emboîtés</strong> l’un dans l’autre, dans la poubelle à couvercle jaune ou le conteneur à bandeau jaune.'],
    verre: ['Le verre', 'Bouteilles, bocaux, pots et <strong>flacons de parfum</strong>, en vrac, non lavés mais bien vidés, dans les <strong>conteneurs à bandeau vert</strong>.'],
    reste: ['Couvercle bordeaux : les ordures', 'Litière, lingettes, mouchoirs, couches : <strong>dans un sac bien fermé</strong>, poubelle à couvercle bordeaux. Les restes de repas ont des <strong>points de collecte</strong> dans les quartiers denses, installés peu à peu par la métropole.'],
    conseils: ['<strong>Nommer les couleurs :</strong> jaune pour le tri, bordeaux pour les ordures, bandeau vert pour le verre. Écris-le tel quel dans le livret.', '<strong>Repérer le point le plus proche :</strong> Brest métropole publie une carte des points d’apport (emballages, verre, restes de repas). Note l’adresse du plus proche dans tes consignes.', SACS_VRAC],
    modele: 'Pour le tri : à Brest, emballages et papiers en vrac dans la poubelle à couvercle jaune, bouteilles et bocaux au conteneur à bandeau vert, le reste en sac fermé dans la poubelle à couvercle bordeaux. Merci de ton aide !',
    sources: [{ label: 'Brest métropole : trier ses déchets (mis à jour le 20/10/2026)', url: 'https://brest.fr/gerer-mon-quotidien/dechets/trier-ses-dechets' }] }),
  'menage-lcd-poitiers': tri({ de: 'à Poitiers',
    intro: INTRO('à Poitiers', 'Dans le centre-ville de Poitiers, les restes de repas ont leurs propres bornes, avec des sacs kraft fournis par Grand Poitiers.'),
    emballages: ['Bac jaune', 'Tous les emballages et tous les papiers : <strong>en vrac, non lavés mais bien vidés, pas emboîtés</strong> l’un dans l’autre.'],
    verre: ['Le verre', 'Emballages en verre <strong>en vrac, non lavés, bien vidés, sans bouchon ni couvercle</strong>, au conteneur à verre.'],
    reste: ['Bac noir et restes de repas', 'Ordures <strong>dans un sac bien fermé</strong>, bac noir. Restes de repas : composteur, ou dans le centre-ville de Poitiers <strong>bornes de dépôt</strong>, avec <strong>sacs kraft et bioseau</strong> fournis par Grand Poitiers.'],
    conseils: ['<strong>Un bioseau dans la cuisine :</strong> si ton logement est dans le centre, demande le kit (bioseau et sacs kraft) et indique la borne la plus proche dans le livret.', '<strong>Vider le bioseau à chaque départ :</strong> les restes de repas sentent vite. L’équipe le vide à la borne pendant le turnover.', SACS_VRAC],
    modele: 'Pour le tri : emballages et papiers en vrac dans le bac jaune, bouteilles et bocaux sans bouchon au conteneur à verre, restes de repas dans le bioseau (sac kraft), le reste en sac fermé dans le bac noir. Merci de ton aide !',
    sources: [
      { label: 'Grand Poitiers : emballages, papiers, ordures et restes alimentaires', url: 'https://grandpoitiers.fr/mes-dechets/consignes-de-tri/emballages-papiers-ordures-menageres-restes-alimentaires' },
      { label: 'Grand Poitiers : tri du verre (page des professionnels)', url: 'https://www.grandpoitiers.fr/mes-dechets/dechets-des-professionnels/tri-et-mode-de-collecte-des-dechets-professionnels' },
    ] }),
  'menage-lcd-roanne': tri({ de: 'à Roanne',
    intro: INTRO('à Roanne', 'À Roanne, les colonnes à verre récompensent le tri : chaque dépôt rapporte des points.'),
    emballages: ['Bac jaune ou point tri', 'Papiers, cartonnettes, briques, emballages en acier, en aluminium et en plastique : <strong>en vrac, sans sac et bien vidés</strong>, sans imbriquer les matières. Inutile de les laver.'],
    verre: ['Le verre qui rapporte', 'Bouteilles, pots, bocaux et <strong>flacons de parfum</strong> dans les colonnes à verre. Roannais Agglomération les a équipées du dispositif <strong>Cliiink</strong> : chaque dépôt rapporte des points, convertibles en bons d’achat ou en dons.'],
    reste: ['Encombrants sur appel', 'Les encombrants (mobilier, vaisselle, objets divers) sont <strong>ramassés sur rendez-vous à domicile, gratuitement</strong> : numéro vert <strong>0 800 00 08 56</strong>. Questions sur le tri : <strong>0 800 17 34 50</strong>.'],
    conseils: ['<strong>Cliiink pour toi ou tes voyageurs :</strong> l’équipe qui dépose le verre peut cumuler les points sur ton compte. Une ligne dans le livret peut aussi le proposer aux voyageurs.', '<strong>Le canapé fatigué part sur appel :</strong> pas besoin de camionnette, la collecte vient au logement sur rendez-vous.', SACS_VRAC],
    modele: 'Pour le tri : emballages et papiers en vrac, sans sac et bien vidés dans le bac jaune, bouteilles et bocaux à la colonne à verre la plus proche. Merci de ton aide !',
    sources: [{ label: 'Roannais Agglomération : mémo du tri', url: 'https://www.aggloroanne.fr/fileadmin/Aggloroanne.fr/3_Au_quotidien/Dechets/Tri/2023_MEMO_TRI-roannais-agglomeration.pdf' }] }),
  'menage-lcd-les-sables-d-olonne': tri({ de: 'aux Sables-d’Olonne',
    intro: INTRO('aux Sables-d’Olonne', 'Aux Sables-d’Olonne, le bac jaune ne reçoit que les emballages : papiers et verre partent aux conteneurs.'),
    emballages: ['Bac jaune : les emballages', 'Emballages en plastique (sacs et films compris), en métal et en carton : <strong>non lavés mais vidés, en vrac, non imbriqués</strong>. Les <strong>grands sacs opaques</strong> qui protègent le bac sont interdits : le bac peut ne pas être collecté.'],
    verre: ['Verre et papiers aux conteneurs', 'Bouteilles, bocaux, flacons et pots vidés, et les papiers, aux <strong>points d’apport volontaire</strong>. Dépôt de verre <strong>interdit entre 23 h et 7 h</strong>, pour le calme du voisinage.'],
    reste: ['Ordures en sacs', 'Les ordures sont <strong>obligatoirement en sacs</strong> dans le bac, jamais en vrac. Objet coupant ou ampoule cassée : bien emballé avant de le jeter.'],
    conseils: ['<strong>Pas de sac dans le bac jaune :</strong> l’habitude de doubler le bac avec un grand sac poubelle fait refuser la collecte. Laisse un panier ou un cabas pour vider le tri en vrac.', '<strong>Le verre avant 23 h :</strong> un départ tardif ou un ménage du soir ne permet pas toujours de passer au conteneur. L’équipe garde les bouteilles pour le lendemain.', VERRE_TURNOVER],
    modele: 'Pour le tri : emballages en vrac et sans sac dans le bac jaune, papiers et bouteilles aux conteneurs (pas de verre entre 23 h et 7 h), ordures en sacs fermés dans le bac. Merci de ton aide !',
    sources: [{ label: 'Les Sables d’Olonne Agglomération : règlement de collecte', url: 'https://lsoagglo.fr/media/reglement_de_collecte_des_dechets_menagers_et_assimiles.pdf' }] }),
  'menage-lcd-menton': tri({ de: 'à Menton',
    intro: INTRO('à Menton', 'À Menton, la Communauté de la Riviera Française collecte le tri en sacs jaunes translucides dans certains secteurs, en bacs ailleurs.'),
    emballages: ['Sacs ou bacs jaunes', 'Papiers-journaux et emballages <strong>vidés et non imbriqués</strong>, mis tels quels dans les <strong>sacs jaunes translucides</strong> (remis gratuitement aux ménages des secteurs concernés) ou dans les bacs à couvercle jaune. Dans un autre sac, ils ne sont pas collectés.'],
    verre: ['Le verre, jamais la nuit', 'Bouteilles, bocaux et pots dans les <strong>colonnes à verre</strong>. Dépôt <strong>interdit entre 22 h et 7 h</strong>. Du verre jeté avec les ordures n’est pas ramassé.'],
    reste: ['Rien au pied des colonnes', 'Tout dépôt de déchet ou d’encombrant à côté des conteneurs est <strong>strictement interdit</strong> et traité comme un abandon sur la voie publique. Encombrants : déchèterie ou dépôt-relais de la Communauté.'],
    conseils: ['<strong>Les bons sacs :</strong> vérifie si ton secteur est en sacs jaunes et, si oui, laisse-en un rouleau dans le logement. Un emballage dans un sac noir n’est pas trié.', '<strong>Le verre avant 22 h :</strong> les bouteilles d’un dîner se déposent le lendemain. L’équipe les emporte pendant le turnover de jour.', VERRE_TURNOVER],
    modele: 'Pour le tri : papiers et emballages vidés, en vrac dans le sac ou le bac jaune, bouteilles et bocaux à la colonne à verre (jamais entre 22 h et 7 h), rien au pied des conteneurs. Merci de ton aide !',
    sources: [{ label: 'Communauté de la Riviera Française : règlement de collecte 2022', url: 'https://www.riviera-francaise.fr/wp-content/uploads/2025/02/reglement-collecte-2022.pdf' }] }),
  'menage-lcd-sete': tri({ de: 'à Sète',
    intro: INTRO('à Sète', 'Sète agglopôle méditerranée fixe des horaires aussi bien pour sortir les bacs que pour les conteneurs de rue.'),
    emballages: ['Tri en vrac', 'Le tri se dépose <strong>en vrac</strong> dans les bacs ou points d’apport, <strong>sans empiler ni imbriquer</strong> les déchets les uns dans les autres.'],
    verre: ['Le verre, en colonnes', 'Bouteilles, pots et bocaux, <strong>uniquement dans les colonnes à verre</strong>. Les plats de cuisine en verre (type Arcopal) et la vaisselle n’y vont pas.'],
    reste: ['Des horaires à respecter', 'Bacs et sacs individuels sortis <strong>la veille de la collecte, à partir de 20 h</strong>, rentrés au plus vite après. Conteneurs de rue : dépôt <strong>de préférence entre 6 h et 22 h</strong>. Ordures en <strong>sacs fermés et étanches</strong>.'],
    conseils: ['<strong>Sortir le bac à partir de 20 h :</strong> après un ménage de l’après-midi, l’équipe laisse le bac au local. Prévois qui le sort le soir.', '<strong>Rien au pied des conteneurs :</strong> le règlement interdit tout dépôt au sol. Un conteneur plein se signale, on ne laisse pas le sac à côté.', VERRE_TURNOVER],
    modele: 'Pour le tri : emballages et papiers en vrac dans le bac ou le conteneur de tri, bouteilles et bocaux à la colonne à verre, ordures en sacs fermés. Merci de déposer aux conteneurs entre 6 h et 22 h !',
    sources: [{ label: 'Sète agglopôle méditerranée : règlement de collecte (décembre 2025)', url: 'https://www.agglopole.fr/wp-content/uploads/2026/01/Reglement-de-collecte-des-dechets-menagers-et-assimiles.pdf' }] }),
})
// Pages photographe (20/12/2026, Jason : « pages photographe ») : domaines
// nationaux (code du patrimoine, art. L621-42) et droit d'auteur des
// bâtiments récents. Sources lues en entier : page « Les domaines nationaux »
// du ministère de la Culture (liste des décrets, règle de l'image) et fiche
// de la Banque des Territoires (70 ans, exemple de la pyramide du Louvre).
const SRC_DOMAINES = { label: 'Ministère de la Culture : les domaines nationaux (liste et usage de l’image)', url: 'https://www.culture.gouv.fr/thematiques/monuments-sites/monuments-historiques-sites-patrimoniaux/les-monuments-historiques/les-domaines-nationaux' }
const SRC_70ANS = { label: 'Banque des Territoires : droit d’auteur et image d’un bâtiment', url: 'https://www.banquedesterritoires.fr/est-il-legalement-possible-de-proteger-le-droit-dauteur-le-droit-limage-dune-tour-geree-et' }
const CARTE_ANNONCE = { icone: 'camera', titre: 'Une annonce, c’est commercial', html: 'Une annonce sert à louer : c’est un <strong>usage commercial</strong>. Les exemptions prévues (service public, fins culturelles, pédagogiques, de recherche, d’information) <strong>ne la couvrent pas</strong>.' }
const CARTE_RECENT = { icone: 'image', titre: 'Les bâtiments récents aussi', html: 'Un bâtiment qui présente un caractère artistique reste protégé par le droit d’auteur <strong>jusqu’à 70 ans après la mort de son architecte</strong>. En faire le sujet d’une photo commerciale demande l’accord des ayants droit.' }
function domaine({ de, ville, monument, decret, intro, conseil }) {
  return {
    label: `Règles photo ${de}`,
    titre: `${monument} : <em>ce que ta photo peut montrer</em>`,
    intro,
    cartes: [
      { icone: 'bank', titre: `${monument} : domaine national`, html: `${monument} fait partie des <strong>domaines nationaux</strong> (${decret}). L’utilisation <strong>à des fins commerciales</strong> de l’image de ses bâtiments est soumise à l’<strong>autorisation préalable de son gestionnaire</strong>, parfois assortie de conditions financières.` },
      CARTE_ANNONCE,
      CARTE_RECENT,
    ],
    conseilsTitre: `Ce que ça change pour ta séance photo ${de}`,
    conseils: [
      '<strong>Le logement d’abord :</strong> une annonce se loue sur ses pièces, sa lumière et sa vue. Garde le monument pour le texte (« à 5 minutes à pied de… »), sans démarche à faire.',
      conseil,
      '<strong>En parler avant la séance :</strong> dis au photographe ce que tu veux montrer. S’il faut une autorisation, elle se demande avant, jamais après la mise en ligne.',
    ],
    sources: [SRC_DOMAINES, SRC_70ANS],
    verifie: 'décembre 2026',
  }
}
Object.assign(PRATIQUE, {
  'photographe-lcd-pau': domaine({ de: 'à Pau', monument: 'Le château de Pau', decret: 'décret n° 2017-720 du 2 mai 2017, « Domaine de Pau »',
    intro: 'À Pau, le château et le boulevard des Pyrénées attirent l’œil, et l’envie de les mettre dans l’annonce. Le domaine de Pau est un domaine national : son image ne se réutilise pas librement pour louer.',
    conseil: '<strong>La vue sur les Pyrénées :</strong> le panorama des montagnes depuis le logement se montre sans démarche. Le château dans les photos de l’annonce demande l’autorisation de son gestionnaire.' }),
  'photographe-lcd-strasbourg': domaine({ de: 'à Strasbourg', monument: 'Le palais du Rhin', decret: 'décret n° 2017-720 du 2 mai 2017',
    intro: 'À Strasbourg, le quartier impérial (la Neustadt) séduit les voyageurs. Son palais du Rhin est un domaine national : son image ne se réutilise pas librement pour louer.',
    conseil: '<strong>Le quartier plutôt que le palais :</strong> les rues, les façades du logement et la vue depuis tes fenêtres se montrent sans démarche. Le palais dans les photos de l’annonce demande l’autorisation de son gestionnaire.' }),
})
// Versailles et Angers : posés le 20/12/2026 après changement de la photo d'en-tête
// (le château, domaine national, y figurait) : cathédrale Saint-Louis, place du Ralliement.
Object.assign(PRATIQUE, {
  'photographe-lcd-versailles': domaine({ de: 'à Versailles', monument: 'Le château de Versailles', decret: 'décret n° 2024-472 du 24 mai 2024',
    intro: 'Un logement à Versailles, c’est souvent la tentation d’une photo du château dans l’annonce. Le domaine du château est un domaine national : son image ne se réutilise pas librement pour louer.',
    conseil: '<strong>Si tu tiens au château en photo :</strong> demande l’autorisation au gestionnaire du domaine avant la séance. Sans elle, mieux vaut ne pas mettre le château dans les photos de l’annonce.' }),
  'photographe-lcd-angers': domaine({ de: 'à Angers', monument: 'Le château d’Angers', decret: 'décret n° 2017-720 du 2 mai 2017',
    intro: 'À Angers, le château et ses tours sont l’image de la ville. C’est aussi un domaine national : son image ne se réutilise pas librement dans une annonce de location.',
    conseil: '<strong>Si tu tiens au château en photo :</strong> demande l’autorisation au gestionnaire avant la séance. Sans elle, montre plutôt le quartier et les rues autour du logement.' }),
})
// Bâtiments et œuvres récents des grandes villes (20/12/2026, Jason : « continue
// les pages photographe des autres villes »). Auteurs et dates lus sur les
// sites officiels (musées, offices de tourisme, métropoles). Une œuvre de
// l'année N reste protégée au moins jusqu'en N + 70 (70 ans après la mort de
// l'auteur, mort forcément après la création) : seule année écrite quand la
// date de création est confirmée.
function recent({ de, titre, intro, carte, conseil, sources }) {
  return {
    label: `Règles photo ${de}`,
    titre,
    intro,
    cartes: [carte, CARTE_ANNONCE, CARTE_RECENT],
    conseilsTitre: `Ce que ça change pour ta séance photo ${de}`,
    conseils: [
      '<strong>Le logement d’abord :</strong> une annonce se loue sur ses pièces, sa lumière et sa vue. Le monument se cite dans le texte (« à 10 minutes à pied de… »), sans démarche à faire.',
      conseil,
      '<strong>En parler avant la séance :</strong> dis au photographe ce que tu veux montrer. S’il faut une autorisation, elle se demande avant, jamais après la mise en ligne.',
    ],
    sources: [...sources, SRC_70ANS],
    verifie: 'décembre 2026',
  }
}
Object.assign(PRATIQUE, {
  'photographe-lcd-marseille': recent({ de: 'à Marseille',
    titre: 'Mucem et ombrière : <em>ce que ta photo peut montrer</em>',
    intro: 'Le Vieux-Port, le Mucem et son fort : à Marseille, l’envie de mettre la vue la plus connue dans l’annonce est forte. Deux de ces repères sont des œuvres récentes, protégées par le droit d’auteur.',
    carte: { icone: 'buildings', titre: 'Deux œuvres de 2013', html: 'Le <strong>Mucem</strong> (bâtiment J4, Rudy Ricciotti avec Roland Carta, inauguré en 2013) et l’<strong>ombrière du Vieux-Port</strong> (Norman Foster, inaugurée en mars 2013) sont protégés <strong>au moins jusqu’en 2083</strong>. En faire le sujet d’une photo d’annonce demande l’accord de leurs auteurs.' },
    conseil: '<strong>Le Vieux-Port autrement :</strong> les quais, les bateaux et la lumière du port se montrent sans démarche. Évite seulement de cadrer l’ombrière ou le Mucem comme sujet principal.',
    sources: [
      { label: 'Mucem : l’architecture du Mucem', url: 'https://mucem.org/en/the-architecture-of-the-mucem/' },
      { label: 'Office de tourisme de Marseille : l’ombrière du Vieux-Port', url: 'https://www.marseille-tourisme.com/decouvrez-marseille/culture-et-patrimoine/ombriere-du-vieux-port-marseille-1er-fr-2799687/' },
    ] }),
  'photographe-lcd-metz': recent({ de: 'à Metz',
    titre: 'Le Centre Pompidou-Metz : <em>ce que ta photo peut montrer</em>',
    intro: 'Son grand toit blanc est devenu une image de Metz. C’est une œuvre récente, protégée par le droit d’auteur de ses architectes.',
    carte: { icone: 'buildings', titre: 'Un bâtiment de 2010', html: 'Le <strong>Centre Pompidou-Metz</strong>, conçu par <strong>Shigeru Ban et Jean de Gastines</strong> et inauguré en 2010, reste protégé <strong>au moins jusqu’en 2080</strong>. En faire le sujet d’une photo d’annonce demande l’accord de ses auteurs.' },
    conseil: '<strong>La cathédrale et la vieille ville :</strong> la pierre de Jaumont et les rues du centre se montrent sans démarche. Le toit du Centre Pompidou se cite dans le texte.',
    sources: [{ label: 'Centre Pompidou-Metz : l’architecture', url: 'https://www.centrepompidou-metz.fr/en/unique-architecture' }] }),
  'photographe-lcd-nantes': recent({ de: 'à Nantes',
    titre: 'Le Grand Éléphant : <em>ce que ta photo peut montrer</em>',
    intro: 'Le Grand Éléphant des Machines de l’île attire les voyageurs à Nantes. C’est une œuvre d’artistes, protégée par le droit d’auteur, comme un bâtiment récent.',
    carte: { icone: 'buildings', titre: 'Une œuvre de 2007', html: 'Le <strong>Grand Éléphant</strong>, imaginé par <strong>François Delarozière et Pierre Orefice</strong>, émerveille Nantes depuis 2007 : il reste protégé <strong>au moins jusqu’en 2077</strong>. Bon à savoir : ses voyages sont arrêtés pour maintenance du 2 novembre 2026 au 26 février 2027.' },
    conseil: '<strong>L’île de Nantes autrement :</strong> les quais, les grues et les hangars se montrent sans démarche. L’éléphant se cite dans le texte de l’annonce.',
    sources: [
      { label: 'Les Machines de l’île : le projet artistique', url: 'https://www.lesmachines-nantes.fr/en/the-project/the-artistic-project/' },
      { label: 'Nantes Métropole : le Grand Éléphant en maintenance', url: 'https://metropole.nantes.fr/actualites/le-grand-elephant-se-retire-pour-quatre-mois-de-maintenance' },
    ] }),
  'photographe-lcd-lyon': recent({ de: 'à Lyon',
    titre: 'Le musée des Confluences : <em>ce que ta photo peut montrer</em>',
    intro: 'Entre cristal et nuage, le musée des Confluences est devenu une image du Lyon moderne. C’est une œuvre récente, protégée par le droit d’auteur de ses architectes.',
    carte: { icone: 'buildings', titre: 'Un bâtiment contemporain', html: 'Le <strong>musée des Confluences</strong> a été conçu par l’agence autrichienne <strong>Coop Himmelb(l)au</strong>, sa seule réalisation française. Bâtiment contemporain, il est protégé par le droit d’auteur : en faire le sujet d’une photo d’annonce demande l’accord de ses auteurs.' },
    conseil: '<strong>Le Vieux-Lyon et les quais :</strong> les façades Renaissance, les traboules et les quais de Saône se montrent sans démarche. Le musée se cite dans le texte.',
    sources: [{ label: 'Ville de Lyon : le musée des Confluences', url: 'https://www.lyon.fr/lieu/musees/musee-des-confluences' }] }),
  'photographe-lcd-nimes': recent({ de: 'à Nîmes',
    titre: 'Arènes et musée de la Romanité : <em>ce que ta photo peut montrer</em>',
    intro: 'À Nîmes, deux bâtiments se font face : les arènes romaines et le musée de la Romanité. Le premier est libre de droits, le second est une œuvre récente, protégée par le droit d’auteur.',
    carte: { icone: 'buildings', titre: '2 000 ans d’écart', html: 'Le <strong>musée de la Romanité</strong>, conçu par <strong>Elizabeth de Portzamparc</strong> en réponse aux arènes, est protégé par le droit d’auteur : en faire le sujet d’une photo d’annonce demande son accord. Les <strong>arènes</strong>, elles, sont depuis longtemps dans le domaine public.' },
    conseil: '<strong>Les arènes, oui :</strong> une vue sur l’amphithéâtre romain se montre sans démarche. Cadre-la sans faire du musée vitré le sujet de la photo.',
    sources: [{ label: 'Musée de la Romanité : la conception du musée', url: 'https://museedelaromanite.fr/?p=2196' }] }),
})
// Bordeaux : posé le 20/12/2026 après changement de la photo de ville (le miroir d'eau y figurait).
Object.assign(PRATIQUE, {
  'photographe-lcd-bordeaux': recent({ de: 'à Bordeaux',
    titre: 'Le miroir d’eau : <em>ce que ta photo peut montrer</em>',
    intro: 'La place de la Bourse qui se reflète dans le miroir d’eau, c’est l’image de Bordeaux. La place date du XVIIIe siècle, mais le miroir d’eau est une œuvre récente, protégée par le droit d’auteur.',
    carte: { icone: 'buildings', titre: 'Le miroir d’eau, 2006', html: 'Le <strong>miroir d’eau</strong>, livré en 2006, est l’œuvre du paysagiste <strong>Michel Corajoud</strong>, mort en octobre 2014 : il reste protégé <strong>au moins jusqu’en 2084</strong>. Une photo d’annonce centrée sur lui demande l’accord des ayants droit.' },
    conseil: '<strong>Les quais et les façades :</strong> la pierre blonde, les quais et les rues du centre se montrent sans démarche. Garde le reflet du miroir d’eau pour tes souvenirs.',
    sources: [{ label: 'Batiweb : le concepteur du miroir d’eau de Bordeaux est décédé (30/10/2014)', url: 'https://www.batiweb.com/actualites/architecture/le-concepteur-du-miroir-d-eau-a-bordeaux-est-decede-25322' }] }),
})
// Pages dépannage (20/12/2026, Jason : « continue les pages dépannage des
// villes ») : zones à faibles émissions et utilitaires des artisans. Les ZFE
// restent en vigueur (suppression censurée par le Conseil constitutionnel le
// 21/05/2026). Règles lues sur les documents officiels de chaque métropole.
function zfe({ de, intro, cartes, conseil, sources }) {
  return {
    label: `Circuler ${de}`,
    titre: `Zone à faibles émissions : <em>l’utilitaire de l’artisan ${de}</em>`,
    intro,
    cartes,
    conseilsTitre: `Ce que ça change pour un dépannage ${de}`,
    conseils: [
      '<strong>Côté hôte :</strong> en urgence, demande à l’artisan si son utilitaire peut entrer dans la zone. Un camion trop ancien, c’est une intervention qui tarde ou un surcoût de transport.',
      conseil,
      '<strong>La vignette Crit’Air, toujours :</strong> elle est obligatoire pour circuler dans une zone à faibles émissions. Elle se commande sur le site officiel certificat-air.gouv.fr.',
    ],
    sources,
    verifie: 'décembre 2026',
  }
}
Object.assign(PRATIQUE, {
  'depannage-lcd-paris': zfe({ de: 'à Paris',
    intro: 'Un dégât des eaux un mardi matin, et l’artisan doit venir en utilitaire. À Paris et dans toute la zone à l’intérieur de l’A86, la zone à faibles émissions de la Métropole du Grand Paris s’applique en semaine.',
    cartes: [
      { icone: 'prohibit', titre: 'Crit’Air 3 à 5 et non classés', html: 'À l’intérieur de l’<strong>A86</strong> (A86 exclue), les véhicules <strong>Crit’Air 3, 4, 5 et non classés</strong> ne peuvent pas rouler. La restriction aux Crit’Air 3 date du 1er janvier 2025.' },
      { icone: 'clock', titre: 'Utilitaires : en semaine, de 8 h à 20 h', html: 'Pour les <strong>utilitaires légers</strong>, la restriction s’applique <strong>du lundi au vendredi, de 8 h à 20 h</strong>, hors jours fériés. Le soir et le week-end, ils circulent.' },
      { icone: 'calendar-x', titre: 'Pass et dérogations', html: 'Un <strong>Pass ZFE 24 h</strong> et des <strong>dérogations pour les professionnels</strong> se demandent sur la plateforme de la Métropole du Grand Paris. La Ville de Paris annonçait une période sans sanction jusqu’à fin 2026.' },
    ],
    conseil: '<strong>Côté artisan :</strong> avec un utilitaire Crit’Air 3, une intervention le soir après 20 h ou le samedi reste possible. Pour la semaine, demande un Pass ZFE ou une dérogation professionnelle.',
    sources: [{ label: 'Ville de Paris : la zone à faibles émissions métropolitaine (mise à jour du 30/12/2025)', url: 'https://www.paris.fr/zfe' }] }),
  'depannage-lcd-lyon': zfe({ de: 'à Lyon',
    intro: 'À Lyon, la zone à faibles émissions s’applique jour et nuit : un utilitaire trop ancien ne peut ni y circuler ni s’y garer.',
    cartes: [
      { icone: 'prohibit', titre: 'Crit’Air 0, 1 ou 2 seulement', html: 'Depuis le <strong>1er janvier 2025</strong>, seuls les véhicules <strong>Crit’Air 0, 1 ou 2</strong> peuvent <strong>circuler et stationner</strong> dans la zone : Lyon (sauf port Édouard-Herriot et Saint-Rambert), Caluire-et-Cuire, et Bron, Vénissieux, Villeurbanne à l’intérieur du périphérique Laurent-Bonnevay.' },
      { icone: 'clock', titre: 'Dérogations pour les pros', html: 'Exemples de la Métropole : <strong>« Petit rouleur »</strong> (52 jours d’accès par an), <strong>horaires décalés</strong> entre 21 h et 6 h pour un Crit’Air 3, valable jusqu’au 31 décembre 2027. Demande sur zfe.grandlyon.com.' },
      { icone: 'calendar-x', titre: 'Aides au changement', html: 'Les microentreprises, PME et associations de la Métropole peuvent être aidées pour renouveler leur utilitaire, <strong>jusqu’à 14 000 euros par véhicule</strong>. Des conseillers de la CCI et de la CMA accompagnent les artisans.' },
    ],
    conseil: '<strong>Côté artisan :</strong> la dérogation « Petit rouleur » couvre une activité occasionnelle dans la zone. Au-delà, l’aide de la Métropole peut financer un utilitaire plus récent.',
    sources: [{ label: 'Métropole de Lyon : la ZFE pour les professionnels (2026)', url: 'https://zfe.grandlyon.com/app/uploads/2026/03/Flyer-ZFE_PRO-2026.pdf' }] }),
  'depannage-lcd-strasbourg': zfe({ de: 'à Strasbourg',
    intro: 'Dans l’Eurométropole de Strasbourg, la zone à faibles émissions concerne aussi les utilitaires. Son calendrier vient de bouger pour les Crit’Air 3.',
    cartes: [
      { icone: 'prohibit', titre: 'Crit’Air 4 et 5 interdits', html: 'Les véhicules <strong>Crit’Air 5 et 4</strong> sont déjà interdits dans la zone. Chaque nouvelle interdiction est précédée d’<strong>une année pédagogique</strong>, sans amende.' },
      { icone: 'calendar-x', titre: 'Crit’Air 3 : report d’un an', html: 'L’interdiction des <strong>Crit’Air 3</strong>, prévue au <strong>1er janvier 2027</strong>, ne s’appliquera pas à cette date : l’Eurométropole a annoncé le 8 octobre 2026 un report d’un an.' },
      { icone: 'clock', titre: 'Utilitaires compris', html: 'La zone vise tous les véhicules à moteur : voitures, <strong>utilitaires légers</strong>, poids lourds, bus et deux-roues. La vignette Crit’Air doit être collée sur le pare-brise.' },
    ],
    conseil: '<strong>Côté artisan :</strong> un utilitaire Crit’Air 3 circule encore en 2027. C’est le bon moment pour préparer son remplacement, avant l’échéance repoussée.',
    sources: [
      { label: 'Eurométropole de Strasbourg : la ZFE-m', url: 'https://www.strasbourg.eu/fr/la-zfe-m' },
      { label: 'Eurométropole de Strasbourg : report de l’interdiction des Crit’Air 3 (08/10/2026)', url: 'https://www.strasbourg.eu/fr/-/zfe-vers-un-report-de-l-interdiction-des-crit-air-3' },
    ] }),
  'depannage-lcd-rouen': zfe({ de: 'à Rouen',
    intro: 'À Rouen et dans 12 communes autour, la zone à faibles émissions s’applique jour et nuit, aux utilitaires comme aux voitures.',
    cartes: [
      { icone: 'prohibit', titre: 'Crit’Air 4, 5 et non classés', html: 'Les véhicules <strong>non classés, Crit’Air 5 et 4</strong> ne peuvent ni circuler ni stationner dans la zone, <strong>24 h sur 24 et 7 jours sur 7</strong>. Les Crit’Air 3 restent autorisés.' },
      { icone: 'calendar-x', titre: 'Pass ZFE 24 h, gratuit', html: 'Un <strong>Pass ZFE-m 24 h</strong>, gratuit, ouvre la zone à n’importe quel véhicule pour une journée, <strong>24 fois au plus par année civile</strong>. Il se demande en ligne et ne dispense pas de la vignette.' },
      { icone: 'clock', titre: '68 euros par jour', html: 'Circuler sans vignette ou avec une vignette non autorisée coûte <strong>68 euros</strong> pour un utilitaire léger, une seule fois par jour. La Métropole prévoit un contrôle automatisé.' },
    ],
    conseil: '<strong>Côté artisan :</strong> pour une urgence ponctuelle avec un vieil utilitaire, le Pass 24 h suffit. Au-delà de 24 jours par an, il faut un véhicule autorisé.',
    sources: [{ label: 'Métropole Rouen Normandie : la ZFE-m en détail (mars 2026)', url: 'https://zfe.metropole-rouen-normandie.fr/sites/default/files/2026-03/ZFEm_detail_V20260309_0.pdf' }] }),
})
// Lot 2 des pages dépannage (20/12/2026, Jason : « continue les pages dépannage des autres villes »)
Object.assign(PRATIQUE, {
  'depannage-lcd-montpellier': zfe({ de: 'à Montpellier',
    intro: 'À Montpellier, la zone à faibles émissions s’applique jour et nuit, et elle couvre toute la Métropole depuis l’été 2026. Les utilitaires ont été visés avant les voitures.',
    cartes: [
      { icone: 'prohibit', titre: 'Utilitaires : Crit’Air 3 exclus depuis 2024', html: 'La zone est en vigueur depuis le <strong>1er juillet 2022</strong>, <strong>24 h sur 24 et 7 jours sur 7</strong>. L’exclusion des <strong>Crit’Air 3</strong> a commencé le <strong>1er janvier 2024 pour les utilitaires légers</strong> et les poids lourds, un an avant les voitures.' },
      { icone: 'calendar-x', titre: 'Toute la Métropole depuis juillet 2026', html: 'Phase 1 : Montpellier et 10 communes autour. Phase 2, depuis le <strong>1er juillet 2026</strong> : <strong>toutes les communes de la Métropole</strong>. Une infraction coûte <strong>68 euros</strong> pour un utilitaire léger.' },
      { icone: 'clock', titre: 'Pass 52 jours et dérogations', html: 'Un <strong>Pass 52 jours</strong> ouvre la zone à tout véhicule, quelle que soit sa vignette, 52 jours par année civile. Une dérogation existe pour les <strong>véhicules professionnels aménagés</strong> (aménagement inscrit sur la carte grise), et des aides aident à changer d’utilitaire.' },
    ],
    conseil: '<strong>Côté artisan :</strong> un utilitaire atelier aménagé peut entrer dans la dérogation des véhicules professionnels. Sinon, le Pass 52 jours couvre une activité occasionnelle dans la zone.',
    sources: [{ label: 'Ville de Montpellier : circuler dans la zone à faibles émissions', url: 'https://www.montpellier.fr/en/daily-life/living-here/moving-around/I%27m-moving-around-in-my-car/turning-around-in-the-low-emissions-zone' }] }),
  'depannage-lcd-nice': zfe({ de: 'à Nice',
    intro: 'Bonne nouvelle pour les dépannages à Nice : la zone à faibles émissions du centre ne vise que les véhicules lourds. L’utilitaire de l’artisan peut venir.',
    cartes: [
      { icone: 'prohibit', titre: 'Seuls les poids lourds visés', html: 'Dans la zone, seuls sont interdits les <strong>poids lourds de plus de 3,5 tonnes, bus et autocars Crit’Air 4, 5 ou non classés</strong>. Les autres véhicules, <strong>utilitaires légers compris</strong>, circulent librement.' },
      { icone: 'calendar-x', titre: 'Le centre-ville', html: 'La zone couvre le centre de Nice, de la <strong>Promenade des Anglais</strong> et du quai des États-Unis jusqu’aux boulevards qui le bordent. La carte détaillée est publiée par la Ville.' },
      { icone: 'clock', titre: 'Vignette et amende', html: 'La <strong>vignette Crit’Air</strong> reste obligatoire dans le périmètre (3,81 euros port compris sur le site officiel). Le non-respect des restrictions peut coûter <strong>68 euros</strong>.' },
    ],
    conseil: '<strong>Côté artisan :</strong> avec un utilitaire léger, rien ne change pour intervenir dans le centre, à condition d’avoir la vignette collée. Un camion de plus de 3,5 tonnes ancien, lui, reste interdit.',
    sources: [{ label: 'Ville de Nice : circuler dans la ZFE, vignette Crit’Air', url: 'https://www.nice.fr/demarches/circuler-dans-la-zfe-vignette-critair/' }] }),
})
// Pages dépannage sans zone à faibles émissions (20/12/2026, Jason : « bloc stationnement ») :
// stationnement des artisans en intervention, d'après les pages et règlements officiels.
function stationnement({ de, intro, cartes, conseil, sources }) {
  return {
    label: `Stationner ${de}`,
    titre: `Stationner pour intervenir : <em>les règles ${de}</em>`,
    intro,
    cartes,
    conseilsTitre: `Ce que ça change pour un dépannage ${de}`,
    conseils: [
      '<strong>Côté hôte :</strong> le stationnement de l’artisan se retrouve souvent sur la facture. Demande-lui avant s’il a un abonnement professionnel, et indique dans tes consignes le parking ou la place la plus proche.',
      conseil,
      '<strong>Garder les justificatifs :</strong> les tarifs professionnels se demandent avec un Kbis ou un extrait D1 et la carte grise au nom de l’entreprise. Mieux vaut les avoir prêts avant le premier chantier.',
    ],
    sources,
    verifie: 'décembre 2026',
  }
}
Object.assign(PRATIQUE, {
  'depannage-lcd-bordeaux': stationnement({ de: 'à Bordeaux',
    intro: 'À Bordeaux, une journée de stationnement au tarif visiteur peut coûter cher en zone rouge. Depuis le 1er janvier 2026, tous les artisans de la Gironde ont droit au tarif professionnel.',
    cartes: [
      { icone: 'clock', titre: '1,60 euro par jour', html: 'Le tarif professionnel est de <strong>1,60 euro par jour</strong> ou <strong>32 euros par mois</strong>, contre <strong>jusqu’à 39 euros par jour</strong> au tarif visiteur en zone rouge. Le stationnement est payant <strong>de 9 h à 19 h, du lundi au samedi</strong>.' },
      { icone: 'calendar-x', titre: 'Itinérants : toute la ville', html: 'Les artisans <strong>itinérants girondins</strong> ont un droit valable <strong>dans toute la ville</strong>, à condition que leur code NAF figure dans la liste de la Ville (par exemple l’électricité, la plomberie et le chauffage). Ouvert à toute la Gironde depuis le 1er janvier 2026.' },
      { icone: 'warning-circle', titre: 'La démarche', html: 'Demande en ligne sur <strong>monstationnement.bordeaux.fr</strong> : droit accordé <strong>sous trois jours</strong> après étude du dossier. Ou au service stationnement de la Cité municipale, 4 rue Claude-Bonnier, du lundi au vendredi de 9 h à 17 h.' },
    ],
    conseil: '<strong>Côté artisan girondin :</strong> si tu interviens souvent à Bordeaux, l’abonnement au mois se rembourse en quelques jours de stationnement visiteur évités. Fais la demande avant l’intervention, pas le jour même.',
    sources: [
      { label: 'Ville de Bordeaux : le stationnement pour les professionnels (mis à jour le 29/10/2026)', url: 'https://www.bordeaux.fr/le-stationnement-pour-les-professionnels-a-bordeaux' },
      { label: 'Ville de Bordeaux : le tarif professionnel s’élargit aux artisans girondins', url: 'https://www.bordeaux.fr/le-mag/le-tarif-de-stationnement-evolue-et-selargit-pour-les-artisans-girondins' },
    ] }),
  'depannage-lcd-nantes': stationnement({ de: 'à Nantes',
    intro: 'À Nantes, un dépannage rapide se gare sur une place payante. Pour des travaux prévus entre deux saisons, la Métropole permet de réserver un emplacement devant le logement.',
    cartes: [
      { icone: 'calendar-x', titre: 'Réserver 14 jours avant', html: 'Particuliers et professionnels peuvent <strong>réserver un emplacement pour travaux</strong>, démarche payante. La demande se fait <strong>au moins 14 jours à l’avance</strong>, par formulaire envoyé à autorisation.stationnement@nantesmetropole.fr.' },
      { icone: 'warning-circle', titre: 'Panneaux 48 h avant', html: 'Les panneaux d’interdiction de stationner se posent <strong>au moins 48 heures avant</strong> les travaux (hors dimanches et jours fériés), puis une attestation est envoyée à la police municipale. C’est ce qui permet d’enlever un véhicule gênant.' },
      { icone: 'clock', titre: 'Le jour J', html: 'La plaque du véhicule autorisé s’enregistre à l’horodateur (ticket « autorisations spéciales ») ou sur l’application <strong>PayByPhone</strong>, code <strong>44035</strong>. Des conditions préférentielles existent aussi pour les professionnels.' },
    ],
    conseil: '<strong>Côté hôte :</strong> pour une rénovation entre deux réservations (salle de bains, cuisine), bloque la date avec l’artisan au moins trois semaines avant pour avoir l’emplacement réservé.',
    sources: [
      { label: 'Nantes Métropole : réserver un stationnement pour travaux (mis à jour le 20/08/2026)', url: 'https://metropole.nantes.fr/stationnement-demenagement' },
      { label: 'Nantes Métropole : stationner dans la rue', url: 'https://metropole.nantes.fr/stationner-rues' },
    ] }),
  'depannage-lcd-amiens': stationnement({ de: 'à Amiens',
    intro: 'Amiens prévoit un abonnement de stationnement pensé pour les entreprises qui interviennent en urgence : exactement le cas d’un dépannage entre deux voyageurs.',
    cartes: [
      { icone: 'warning-circle', titre: 'Abonnement « urgence »', html: 'Réservé aux véhicules des <strong>sociétés qui interviennent pour des travaux d’urgence</strong>, il ouvre <strong>tous les secteurs payants, centre-ville compris</strong> : <strong>500 euros par an</strong> ou <strong>130 euros pour 3 mois</strong>.' },
      { icone: 'calendar-x', titre: 'Abonnement « itinérant »', html: 'Pour les artisans qui se garent un peu partout dans la journée : <strong>350 euros par an</strong> ou <strong>90 euros pour 3 mois</strong>, valable sur les secteurs résidentiels, <strong>centre-ville non compris</strong>. Jusqu’à 5 véhicules par société.' },
      { icone: 'clock', titre: 'Les justificatifs', html: 'Les codes APE admis et les pièces à fournir sont en annexe du règlement 2026 de la Ville. Un véhicule personnel utilisé pour le travail doit avoir une <strong>assurance à usage professionnel</strong>.' },
    ],
    conseil: '<strong>Côté artisan :</strong> si tes interventions passent par le centre-ville, c’est l’abonnement « urgence » qu’il te faut, l’itinérant ne couvre pas le centre.',
    sources: [{ label: 'Ville d’Amiens : règlements de distribution des abonnements de stationnement 2026', url: 'https://www.amiens.fr/Media/Images/Vivre-a-Amiens/Mobilite/Reglements-de-distribution-des-abonnements-de-stationnements_2026' }] }),
})
PRATIQUE['depannage-lcd-metz'] = stationnement({ de: 'à Metz',
  intro: 'À Metz, la Ville garde un tarif de stationnement à la journée pour les artisans qui interviennent sur des chantiers. Le stationnement sur voirie a changé d’exploitant au 1er janvier 2026.',
  cartes: [
    { icone: 'clock', titre: '10 euros la journée', html: 'Le <strong>tarif journalier artisans</strong> est de <strong>10 euros</strong>, pour les artisans des codes <strong>NAF 43.2, 43.3 et 43.9</strong> (installation électrique et de plomberie, finitions, autres travaux spécialisés) qui interviennent sur des chantiers.' },
    { icone: 'warning-circle', titre: 'Inscription chaque année', html: 'Il faut <strong>s’inscrire auprès de Metz Stationnement</strong>, le délégataire, avec un <strong>extrait D1 de moins de 3 mois</strong> (ou la carte annuelle de la Chambre des métiers) et la carte grise au nom de l’entreprise, à renouveler chaque année.' },
    { icone: 'calendar-x', titre: 'Sinon : 30 euros', html: 'Sans paiement, le <strong>forfait post-stationnement est de 30 euros</strong>. Il ne couvre qu’une durée limitée selon la zone : <strong>2 h 30 en zone A</strong>, jusqu’à 10 heures dans les zones les plus éloignées.' },
  ],
  conseil: '<strong>Côté artisan messin :</strong> pour une journée d’intervention en centre-ville, le tarif artisans à 10 euros coûte bien moins qu’un forfait post-stationnement, qui ne couvre en plus que 2 h 30 en zone A.',
  sources: [{ label: 'Ville de Metz : décision tarifaire du stationnement payant (publiée le 13/01/2026)', url: 'https://metz.fr/fichiers/2026/01/13/Decision_Tarifaire_Stationnement_Payant_date.pdf' }] })
// Paris : le Louvre en plus du drone et de la tour Eiffel
PRATIQUE['photographe-lcd-paris'].titre = 'Drone, tour Eiffel, Louvre : <em>les règles à Paris</em>'
PRATIQUE['photographe-lcd-paris'].intro = 'Trois idées reviennent souvent pour une annonce parisienne : une vue aérienne de l’immeuble, la tour Eiffel illuminée et le Louvre. Les trois ont des règles propres, à connaître avant de réserver ta séance.'
PRATIQUE['photographe-lcd-paris'].cartes.push({ icone: 'bank', titre: 'Louvre : domaine national', html: 'Le palais du Louvre et le jardin des Tuileries sont un <strong>domaine national</strong> : l’usage commercial de leur image demande l’<strong>autorisation du gestionnaire</strong>. La <strong>pyramide</strong> (1989) reste en plus protégée par le droit d’auteur de son architecte, mort en 2019, <strong>jusqu’en 2089</strong>.' })
PRATIQUE['photographe-lcd-paris'].sources.push(SRC_DOMAINES, SRC_70ANS)
// Avignon : la 2e carte parle des papiers, pas du verre
PRATIQUE['menage-lcd-avignon'].cartes[1].icone = 'newspaper'
