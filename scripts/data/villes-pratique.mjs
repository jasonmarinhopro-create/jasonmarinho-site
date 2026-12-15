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
}
