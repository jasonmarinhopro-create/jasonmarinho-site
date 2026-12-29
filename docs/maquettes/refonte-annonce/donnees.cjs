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
const apres = { ...avant, titre: titres[0], description: descriptionVous,
  photos: { total: 9, paysage: 3, legendes: 9, pieces: ['Salon', 'Chambre 1', 'Cuisine', 'Salle de bain'] },
  equipements: { presents: [...avant.equipements.presents, 'Arrivée autonome', 'Espace de travail dédié', 'Parking payant à proximité'], absents: ['Détecteur de fumée'] } }
const ensuite = { ...apres, photos: { total: 20, paysage: 20, legendes: 20, pieces: apres.photos.pieces }, equipements: { presents: [...apres.equipements.presents, 'Détecteur de fumée'], absents: [] } }
// Le même logement, au format de l'app (Rapport.tsx). n = place de la photo dans l'annonce d'origine.
const ordre = [['salon', 7, 'Salon lumineux, table pour 4', 'Salon'], ['canape', 9, 'Canapé et coin lecture', 'Salon'], ['table', 2, 'Petit déjeuner côté fenêtre', 'Salon'], ['cuisine', 5, 'Cuisine complète, four et plaques', 'Cuisine'], ['tabourets', 8, 'Îlot pour manger ou travailler', 'Cuisine'], ['chambre', 3, 'Chambre calme, lit 160 cm', 'Chambre 1'], ['chevet', 6, 'Une lampe de chaque côté du lit', 'Chambre 1'], ['fenetre', 4, 'Vue sur la rue calme', 'Chambre 1'], ['sdb', 1, 'Salle de bain, avec rangements', 'Salle de bain']]
const urls = []; for (const [f, n] of ordre) urls[n - 1] = `/docs/maquettes/refonte-annonce/photos/${f}.jpg`
const rapport = { prenom: 'Camille', exemple: true, urls, photos: urls.map((u, i) => ({ chemin: u, l: i < 3 ? 1600 : 1200, h: i < 3 ? 1200 : 1600 })),
  mot: 'Ta première photo montrait la salle de bain, et ta plus belle pièce arrivait en septième. C’est ce que je changerais avant tout le reste. Ton logement est bien, ton annonce ne le disait pas.',
  r: { titre: avant.titre, description: avant.description, lieu: '', couchages: '', arrivee: '', voyageurs: '', regles: '', legendes: 'aucune', parPiece: false, note: 4.62, avis: 3,
    equipements: { wifi: 'affiche', cuisine: 'affiche', autonome: 'oublie', 'lave-linge': 'affiche', travail: 'oublie', parking: 'oublie', temperature: 'affiche', tv: 'affiche', linge: 'affiche', fumee: 'non' } },
  b: { titres, description: descriptionVous, photos: ordre.map(([, n, legende, piece]) => ({ n, legende, piece })),
    pourquoi: { titre: '« Superbe » se lit partout et ne prouve rien. Le Capitole à 8 minutes, ça se vérifie sur la carte. Le calme passe en premier : c’est ce que tes voyageurs citent dans leurs avis.', description: 'La première phrase répond à trois questions : pour qui, où, et ce que ça change pour le séjour. Le voyageur pressé peut s’arrêter là, il sait déjà si c’est pour lui.', couverture: 'On choisit un séjour en s’imaginant dedans. Le salon et sa lumière font ça tout de suite, une salle de bain jamais.' },
    essentiel: [{ titre: 'La couverture', texte: 'Le salon passe de la 7e à la 1re place. C’est ta pièce la plus lumineuse.' }, { titre: 'Le titre', texte: 'Un lieu connu et un temps à pied remplacent trois points d’exclamation.' }, { titre: 'L’arrivée autonome', texte: 'Tu as une boîte à clés, mais la case n’était pas cochée.' }],
    aRefaire: ['6 photos sont verticales : reprends-les à l’horizontale', 'La chambre vue de la porte, avec la fenêtre', 'La douche et le lavabo, séparément', 'Les rangements ouverts : placard, penderie', 'La cuisine côté plan de travail, avec la cafetière', 'L’entrée de l’immeuble et la boîte à clés', 'La façade et la rue, en plein jour', 'La boulangerie en bas et la station de métro'],
    regles: [{ avant: 'Merci de faire la vaisselle et de la ranger avant de partir.', apres: 'Laissez la vaisselle utilisée dans l’évier.' }, { avant: 'Enlevez les draps et lancez une machine.', apres: 'Rassemblez les serviettes utilisées dans la salle de bain.' }, { avant: 'Départ après 11 h : 50 € d’amende.', apres: 'Le départ se fait avant 11 h.' }, { avant: 'Descendez les poubelles au local de la rue.', apres: 'Triez vos déchets dans les deux poubelles de la cuisine.' }],
    aVerifier: [] } }
// Le même logement, annonce créée de zéro
const creation = { ...rapport, mot: 'Ton salon est la pièce qui donne envie : il ouvre l’annonce. Avant de publier, installe le détecteur de fumée et reprends la photo de la chambre depuis la porte. Le reste est prêt.',
  r: { ...rapport.r, creation: true, titre: '', description: '', note: null, avis: null, equipements: Object.fromEntries(Object.entries(rapport.r.equipements).map(([k, v]) => [k, v === 'affiche' ? 'oublie' : v])) },
  b: { ...rapport.b, pourquoi: { ...rapport.b.pourquoi, titre: 'Le Capitole à 8 minutes, ça se vérifie sur la carte. Le calme et la taille passent avant la coupure du téléphone. « Superbe » ou « charmant » se lisent partout et ne prouvent rien.' },
    essentiel: [{ titre: 'La couverture', texte: 'Le salon en premier. C’est ta pièce la plus lumineuse.' }, { titre: 'Le titre', texte: 'Un lieu connu, un temps à pied et pour qui : tout se vérifie.' }, { titre: 'L’arrivée autonome', texte: 'Ta boîte à clés compte : coche la case dès la publication.' }] } }
const prix = { debut: '29,98', ensuite: '49,98' }
module.exports = { prix, avant, apres, ensuite, titres, description: descriptionVous, rapport, creation, notes: { avant: analyser(avant), apres: analyser(apres), ensuite: analyser(ensuite) } }
if (require.main === module) { for (const [k, r] of Object.entries(module.exports.notes)) console.log(k, r.score, r.sections.map(s => s.id + ' ' + s.score + '/' + s.max).join(' · '), '\n  ', r.conseils.map(c=>c.titre).join(' | ')); titres.forEach(t => console.log(t.length, t, '|', t.slice(0,32))); console.log(descriptionVous.length) }
