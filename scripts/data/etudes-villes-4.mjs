// Études de revenus, lot 4 (30/12/2026) : Nantes et Rennes, créées directement
// au nouveau modèle. Même format que etudes-villes.mjs.
import { EUROSTAT, airdna } from './etudes-sources.mjs'

export const LOT4 = {
  Nantes: {
    insee: '44109', region: 'FRG0', plafond: 90, annonces: '2 149',
    voyageurs: { avant: 338502, nuits: 344548, nuitees: 703098, etrangers: 192579, sejours: 106130 },
    description: (c, e) => `Un T2 à Nantes : ${e(c.revenu)} par an sur Airbnb, ${e(c.reste)} après frais. Nouveau plafond de 90 jours, Hellfest, Folle Journée et loyer comparé.`,
    retenir: (c, e) => [
      `Tout frais voté : <b>90 jours par an pour ta résidence principale</b>, au lieu de 120. Le conseil municipal l'a décidé le 4 décembre 2026.`,
      `L'annonce moyenne laisse ${e(c.reste)} après frais, contre ${e(c.loyerAn)} de loyers. <b>À quelques nuits près, c'est pareil</b>.`,
      `Bonne nouvelle pour un particulier : <b>un premier logement sans compensation</b>, même en plein centre. L'autorisation dure quatre ans.`,
    ],
    versus: (c, e) => `Rarement un duel aussi serré : ${c.seuil} nuits pour égaler le loyer, ${c.n} en moyenne. Une dizaine de nuits de plus et la location courte passe devant. En résidence principale, 90 jours rapportent environ ${e(c.plafond(90))}, en plus du fait d'y habiter.`,
    achat: (c, e) => `À ${e(c.prixM2)} le m², Nantes reste sous Lyon ou Bordeaux. Mais compte bien la durée : l'autorisation d'un particulier vaut quatre ans, renouvelable une fois. Ton crédit, lui, court bien plus longtemps. Prévois dès l'achat ce que tu feras au bout de huit ans.`,
    ou: {
      titre: 'Entre Loire, <em>château et Machines</em>', tag: 'Quartiers',
      texte: 'À Nantes, la règle est la même partout : pas de zone fermée ni de quota par rue. Ce qui change d\'un quartier à l\'autre, c\'est le voyageur. Le tram relie les quatre.',
      photos: [
        { img: 'nantes-bouffay', nom: 'Château et Bouffay', texte: 'Le cœur médiéval, tout à pied. Les terrasses font du bruit le soir : dis-le avant, pas après.' },
        { img: 'nantes-graslin', nom: 'Graslin', texte: 'L\'opéra et le passage Pommeraye. Immeubles anciens, beaux volumes, escaliers sans ascenseur.' },
        { img: 'nantes-ile', nom: 'Île de Nantes', texte: 'Les anciens chantiers navals et le Grand Éléphant. Les familles y passent la journée.' },
        { img: 'nantes-erdre', nom: 'Au bord de l\'eau', texte: 'Péniches et promenades. Plus calme, avec des séjours un peu plus longs.' },
      ],
    },
    voyageursTexte: v => `Presque trois nuitées sur quatre sont françaises. On vient pour un week-end, un concert ou un rendez-vous, et on reste ${v.sejour} nuits. Une arrivée possible tard le vendredi soir compte plus ici qu'une annonce traduite en cinq langues.`,
    temps: [
      { img: 'nantes-hellfest', mois: [6], quand: 'Du 17 au 20 juin 2027', titre: 'Le Hellfest, à Clisson', texte: 'Le festival fête sa 20e édition à une demi-heure de Nantes. Ouvre tes dates tôt et demande quatre nuits minimum.' },
      { img: 'nantes-ete', mois: [7, 8], quand: 'Du 3 juillet au 29 août 2027', titre: 'Le Voyage à Nantes', texte: 'Des œuvres dans toute la ville, reliées par une ligne verte au sol. Le thème de 2027 : l\'eau.' },
      { img: 'nantes-folle', mois: [1], quand: 'Du 27 au 31 janvier 2027', titre: 'La Folle Journée', texte: 'Cinq jours de musique classique, avec Beethoven à l\'honneur. De quoi remplir le mois le plus creux.' },
      { img: 'nantes-serbotel', mois: [10], quand: 'Du 17 au 20 octobre 2027', titre: 'Serbotel', texte: 'Le salon des hôteliers et des restaurateurs, un an sur deux. Quatre nuits en milieu de semaine.' },
    ],
    tempsSource: [
      { t: 'Nantes Métropole, Folle Journée 2027', u: 'https://metropole.nantes.fr/actualites/a-la-folle-journee-de-nantes-2027-un-hommage-a-beethoven' },
      { t: 'JDS, dates du Hellfest 2027', u: 'https://www.jds.fr/nantes/actu/hellfest-2027-les-dates-de-la-20e-edition-sont-deja-connues-1587856_A' },
      { t: 'France.fr, Le Voyage à Nantes', u: 'https://www.france.fr/fr/evenement/voyage-nantes/' },
      { t: 'Expobeds, Serbotel 2027', u: 'https://www.expobeds.com/event/serbotel/2027' },
    ],
    regles: [
      ['Ta résidence principale : 90 jours', 'Le plafond de 120 jours a été abaissé par le conseil municipal du 4 décembre 2026. Pas d\'autorisation à demander, mais un numéro d\'enregistrement.'],
      ['Un autre logement, à ton nom', 'Une autorisation de changement d\'usage, sans compensation, pour un seul logement. Quatre ans, renouvelable une fois, et elle ne se transmet pas.'],
      ['Dès le deuxième, ou en société', 'Il faut compenser : créer un logement équivalent dans le même quartier. En contrepartie, cette autorisation reste attachée au local.'],
      ['En copropriété, un papier de plus', 'Le règlement de l\'immeuble ne doit pas s\'y opposer. Sinon, il te faut l\'accord de la copropriété.'],
    ],
    reglesSource: { t: 'Nantes Métropole, changement d\'usage d\'un logement', u: 'https://metropole.nantes.fr/services/urbanisme/demarches/changement-usage' },
    idees: [
      ['Place tes 90 jours sur les bons mois', 'Voyage à Nantes, Hellfest, Folle Journée : en couvrant ces trois rendez-vous, tu utilises déjà les trois quarts de ton plafond.'],
      ['Écris le trajet jusqu\'à Clisson', 'Un festivalier cherche d\'abord comment rentrer la nuit. Donne le train, la route et l\'endroit où garer la voiture.'],
      ['Prépare la neuvième année', 'Après deux périodes de quatre ans, l\'autorisation personnelle s\'arrête. Garde un logement qui peut aussi se louer à l\'année.'],
    ],
    faq: (c, e) => [
      ['Combien de jours peut-on louer sa résidence principale à Nantes ?', 'Quatre-vingt-dix jours par an. Le conseil municipal a abaissé le plafond de 120 jours le 4 décembre 2026.'],
      ['Combien rapporte un Airbnb à Nantes ?', `Un T2 encaisse environ ${e(c.revenu)} par an. Une fois la commission et le ménage payés, il reste ${e(c.reste)}, presque autant qu'un loyer classique (${e(c.loyerAn)}).`],
      ['La compensation est-elle obligatoire à Nantes ?', 'Pas pour le premier logement d\'un particulier. Elle est demandée à partir du deuxième, et à toute société dès le premier.'],
      ['Peut-on acheter en SCI pour louer en Airbnb à Nantes ?', 'Oui, mais une société doit compenser dès son premier logement, donc créer un logement équivalent dans le même quartier. Le même achat à ton nom évite cette étape.'],
    ],
    sources: [airdna('pays-de-la-loire', 'nantes', 'octobre 2026'), EUROSTAT, { t: 'Règlement nantais de changement d\'usage (PDF)', u: 'https://medias-metropole.nantes.fr/s3fs-public/documents/2026-12/Reglement_changement_Usage.pdf' }],
  },

  Rennes: {
    insee: '35238', region: 'FRH0', plafond: 120, annonces: '2 621',
    voyageurs: { avant: 240706, nuits: 225633, nuitees: 436548, etrangers: 112053, sejours: 75660 },
    description: (c, e) => `Un T2 à Rennes : ${e(c.revenu)} par an sur Airbnb, nettement moins qu'un loyer. Un seul logement par foyer, pas de SCI, salons et Trans Musicales.`,
    retenir: (c, e) => [
      `À Rennes, <b>le loyer classique gagne largement</b> : ${e(c.loyerAn)} par an, contre ${e(c.reste)} pour l'annonce moyenne une fois les frais payés.`,
      `La raison est simple : cette annonce n'est ouverte que <b>${c.ouvert} nuits</b> par an. Beaucoup d'hôtes louent quand ils s'absentent.`,
      `Pour investir, <b>un seul logement par foyer fiscal</b> peut être autorisé, et une SCI n'y a pas droit.`,
    ],
    versus: (c, e) => `Pour passer devant, il faudrait ${c.seuil} nuits louées, presque le double de la moyenne actuelle (${c.n}). C'est jouable à l'année près de la gare, avec une clientèle de semaine. En louant seulement l'été, non.`,
    achat: (c, e) => `Le m² est à ${e(c.prixM2)}, plus cher qu'à Nantes ou à Toulouse, alors que la nuit se vend au même prix. Rennes manque de logements pour ses étudiants : un petit appartement s'y loue vite à l'année. C'est ta solution de repli, et peut-être ta première idée.`,
    ou: {
      titre: 'Du <em>pan de bois</em> à la gare', tag: 'Quartiers',
      texte: 'Le centre ancien est le plus demandé, et déjà bien occupé : selon la Ville, un immeuble sur cinq y accueille des locations touristiques. Vérifie combien il en reste à prendre dans le tien.',
      photos: [
        { img: 'rennes-lices', nom: 'Centre ancien', texte: 'Maisons à pans de bois et rue de la Soif à côté. Superbe en photo, animé la nuit.' },
        { img: 'rennes-parlement', nom: 'Parlement de Bretagne', texte: 'Places classiques et façades de pierre. Plus calme, à cinq minutes à pied de tout.' },
        { img: 'rennes-gare', nom: 'La gare', texte: 'Paris à environ 1 h 30 en TGV. Des voyageurs d\'affaires, du lundi au jeudi.' },
        { img: 'rennes-quais', nom: 'Au bord de l\'eau', texte: 'Des immeubles récents, souvent avec un parking. Pratique pour qui visite la région en voiture.' },
      ],
    },
    voyageursTexte: v => `Le nombre de nuits recule de 6 % en un an, alors qu'il monte à Nantes. Les trois quarts des nuitées sont françaises, et on reste ${v.sejour} nuits. Une annonce soignée se distingue donc plus vite, mais le marché ne te portera pas tout seul.`,
    temps: [
      { img: 'rennes-rentree', mois: [9], quand: '14, 15 et 16 septembre 2027', titre: 'Le SPACE et la rentrée', texte: 'Le grand salon de l\'élevage tombe en pleine rentrée des étudiants. Le mois à ne surtout pas bloquer.' },
      { img: 'rennes-trans', mois: [12], quand: 'Début décembre', titre: 'Les Trans Musicales', texte: 'Cinq jours de concerts, du 2 au 6 décembre en 2026. Les départs sont tardifs, prévois le ménage l\'après-midi.' },
      { img: 'rennes-mars', mois: [3], quand: 'Du 9 au 11 mars 2027', titre: 'Le CFIA', texte: 'Le salon de l\'agroalimentaire remplit le parc des expositions en plein hiver. Bureau et facture attendus.' },
      { img: 'rennes-ete', mois: [7, 8], quand: 'Juillet et août', titre: 'La porte de la côte', texte: 'Les plages de Saint-Malo sont à une heure. On dort à Rennes pour payer moins cher, une nuit ou deux.' },
    ],
    tempsSource: [
      { t: 'SPACE, dates 2027', u: 'https://www.space.fr/en/useful-information' },
      { t: 'Fair Point, parc des expositions de Rennes', u: 'https://www.fair-point.com/en/venues/parc-des-expositions-de-rennes?id=108' },
      { t: 'Les Trans Musicales', u: 'https://www.lestrans.com/' },
    ],
    regles: [
      ['Ta résidence principale', '120 jours par an, sans autorisation. Il faut quand même un numéro d\'enregistrement, obligatoire à Rennes depuis le 1er janvier 2025.'],
      ['Un autre logement', 'Autorisation de changement d\'usage, même pour quelques nuits. Une seule par foyer fiscal, en plus de la résidence principale.'],
      ['Pas de SCI', 'Seule une personne physique peut demander. L\'autorisation dure quatre ans et ne suit pas le logement : ton acheteur devra refaire la demande.'],
      ['Au plus la moitié de l\'immeuble', 'Les locations touristiques ne peuvent pas dépasser 50 % de la surface du bâtiment.'],
    ],
    reglesSource: { t: 'Rennes Métropole, déclarer un meublé de tourisme', u: 'https://economie.metropole.rennes.fr/collecter-la-taxe-de-sejour-et-declarer-un-meuble-de-tourisme-ou-une-chambre-dhotes/' },
    idees: [
      ['Vise la semaine avant le week-end', 'Un vrai bureau, un bon wifi et une facture envoyée sans qu\'on la demande : c\'est ce qui fait revenir un voyageur d\'affaires chaque mois.'],
      ['Pense à l\'étudiant de septembre à mai', 'Loue à l\'année universitaire, puis à la nuit l\'été. Demande avant à la Ville quelle autorisation il te faut pour ces mois-là.'],
      ['Propose Saint-Malo sans dormir à Saint-Malo', 'Un itinéraire d\'une journée, avec l\'heure du dernier train, transforme une étape d\'une nuit en séjour de trois.'],
    ],
    faq: (c, e) => [
      ['Un Airbnb à Rennes est-il rentable ?', `En moyenne, moins qu'un loyer : ${e(c.reste)} par an après frais, contre ${e(c.loyerAn)}. Il faut dépasser ${c.seuil} nuits louées pour que ce soit l'inverse.`],
      ['Pourquoi le revenu moyen est-il si bas à Rennes ?', `Parce que l'annonce moyenne n'est ouverte que ${c.ouvert} nuits par an. Un logement ouvert toute l'année gagne plus, mais il lui faut une autorisation s'il n'est pas ta résidence principale.`],
      ['Peut-on louer deux appartements en Airbnb à Rennes ?', 'Pas à la nuit. Le règlement autorise un seul logement en plus de la résidence principale, par foyer fiscal. Les autres se louent avec un bail.'],
      ['J\'avais déclaré mon meublé avant juin 2024, suis-je tranquille ?', 'Non. Le délai laissé aux meublés déjà déclarés avant le 24 juin 2024 s\'est terminé le 1er janvier 2026. Il te faut maintenant l\'autorisation.'],
    ],
    sources: [airdna('brittany', 'rennes', 'page lue en décembre 2026'), EUROSTAT, { t: 'Ville de Rennes, délibération du 24 juin 2024 (PDF)', u: 'https://www.cheuvreux.fr/wp-content/uploads/2025/02/RENNES.pdf' }],
  },
}
