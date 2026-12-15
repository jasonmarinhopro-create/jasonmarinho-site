// Pages de ville retravaillées une par une d'après la Search Console (audit SEO
// du 14/12/2026, accord de Jason le 15/12/2026). Pour chaque page : titre,
// description et, si besoin, un sous-titre qui reprend les mots réellement
// cherchés. Seulement des chiffres déjà affichés sur la page.
// Lu par build-pages-pros-villes.mjs (régénération), inject-desc-villes.mjs
// (descriptions) et inject-seo-villes-cibles.mjs (pages en place).
export const CIBLES = {
  // « photographe airbnb lyon » : place 4,4, 30 affichages, 0 clic en 28 jours
  'photographe-lcd-lyon': {
    title: 'Photographe Airbnb à Lyon : tarifs, conseils et annuaire',
    desc: 'Photographe Airbnb à Lyon : séance dès 150 €, conseils pour des photos qui font cliquer et photographes à contacter, gratuit et sans commission.',
  },
  'photographe-lcd-paris': {
    title: 'Photographe Airbnb à Paris : tarifs, conseils et annuaire',
    desc: 'Photographe Airbnb à Paris : séance dès 200 €, conseils pour des photos qui font cliquer et photographes à contacter, gratuit et sans commission.',
  },
  // « nettoyage location saisonnière lyon » : 11 affichages, place 49,5 (mots absents de la page)
  'menage-lcd-lyon': {
    title: 'Ménage Airbnb à Lyon : nettoyage location saisonnière',
    desc: 'Nettoyage de location saisonnière à Lyon : turnover de 40 à 60 € pour un studio, linge, checklist et équipes de ménage Airbnb à contacter.',
    h2: ['Le ménage LCD à Lyon, <em>un vrai métier</em>', 'Nettoyage de location saisonnière à Lyon, <em>un vrai métier</em>'],
  },
  'menage-lcd-nice': {
    title: 'Ménage Airbnb à Nice : nettoyage location saisonnière',
    desc: 'Nettoyage de location saisonnière à Nice : turnover de 50 à 70 € pour un studio, linge, checklist et équipes de ménage Airbnb à contacter.',
    h2: ['Le ménage LCD à Nice, <em>un vrai métier</em>', 'Nettoyage de location saisonnière à Nice, <em>un vrai métier</em>'],
  },
}
