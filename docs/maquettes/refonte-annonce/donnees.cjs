/* Annonce FICTIVE de démonstration : celle du bouton « Voir un exemple » de la
   page d'analyse. Les notes sont calculées par le vrai barème du site. */
const { analyser } = require('../../../analyse-annonce-regles.js')
const avant = { complet: true, titre: 'SUPERBE T2 !!!',
  description: 'Appartement lumineux proche du centre. Cuisine équipée et une chambre avec un grand lit.',
  photos: { total: 9, paysage: 3, legendes: 0, pieces: ['Salon', 'Chambre 1'] },
  equipements: { presents: ['Wifi', 'Cuisine', 'Chauffage', 'Télévision', 'Équipements de base', 'Lave-linge'], absents: ['Détecteur de fumée'] },
  note: 4.62, avis: 3, sousNotes: { proprete: 4.3, exactitude: 4.7, arrivee: 4.8, communication: 5, emplacement: 4.9, qualitePrix: 4.6 },
  superhote: false, coupDeCoeur: false, tauxReponse: 80 }
const titres = ['T2 calme à 8 min à pied du Capitole, pour deux', 'T2 au calme pour 2, à 8 min du Capitole à pied', 'Le Capitole à pied : T2 calme, grand lit 160', 'T2 calme pour 2, métro à 4 min, arrivée autonome', 'T2 pour télétravailler au calme, Capitole à pied']
const description = `Un T2 calme et lumineux pour deux, à 8 minutes à pied du Capitole, en plein centre de Toulouse. Tu poses ta valise, tout se fait à pied.

LE LOGEMENT
Le salon donne sur une rue calme : canapé, télévision et table pour quatre. La chambre a un lit de 160 cm et une table de nuit de chaque côté. La cuisine est complète : four, plaques, grand réfrigérateur et cafetière.

LE QUARTIER
Métro à 4 minutes à pied, boulangerie en bas de la rue, marché le dimanche matin.

L'ARRIVÉE
Arrivée autonome dès 16 h avec une boîte à clés. Je t'envoie les photos du chemin la veille.

POUR QUI
Idéal pour un couple ou un déplacement professionnel : le wifi et la table du salon permettent de travailler.`
const descriptionVous = description.replace('Tu poses ta valise, tout se fait à pied.', 'Vous posez vos valises, tout se fait à pied.').replace("Je t'envoie", 'Je vous envoie')
const anglais = { titre: 'Quiet flat for two, 8 min walk to the Capitole', texte: `A quiet, bright one-bedroom flat for two, 8 minutes on foot from the Capitole, in central Toulouse. Drop your bags and walk everywhere.

THE SPACE
The living room overlooks a quiet street, with a sofa, a TV and a table for four. The bedroom has a 160 cm bed. The kitchen is fully equipped: oven, hob, large fridge and coffee maker.

GETTING IN
Self check-in from 4 pm with a key box.` }
const apres = { ...avant, titre: titres[0], description: descriptionVous,
  photos: { total: 9, paysage: 3, legendes: 9, pieces: ['Salon', 'Chambre 1', 'Cuisine', 'Salle de bain'] },
  equipements: { presents: [...avant.equipements.presents, 'Arrivée autonome', 'Espace de travail dédié', 'Parking payant à proximité'], absents: ['Détecteur de fumée'] } }
const ensuite = { ...apres, photos: { total: 20, paysage: 20, legendes: 20, pieces: apres.photos.pieces }, equipements: { presents: [...apres.equipements.presents, 'Détecteur de fumée'], absents: [] } }
const prix = { debut: '29,98', ensuite: '49,98' }
module.exports = { prix, avant, apres, ensuite, titres, description: descriptionVous, anglais, notes: { avant: analyser(avant), apres: analyser(apres), ensuite: analyser(ensuite) } }
if (require.main === module) { for (const [k, r] of Object.entries(module.exports.notes)) console.log(k, r.score, r.sections.map(s => s.id + ' ' + s.score + '/' + s.max).join(' · '), '\n  ', r.conseils.map(c=>c.titre).join(' | ')); titres.concat(anglais.titre).forEach(t => console.log(t.length, t, '|', t.slice(0,32))); console.log(descriptionVous.length) }
