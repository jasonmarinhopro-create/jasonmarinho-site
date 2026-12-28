// Contenu de SOS Hôte (version 2, 28/12/2026) : une étape par écran.
// Règle : rien ici qui ne soit vérifié. Loi, délais et numéros relus le
// 28/12/2026 (sources dans docs/claude/espace-hote.md, « SOS Hôte »).
// Variables des messages : {bonjour}, {heure}, {entree}, {plateforme}.
import type { Channel } from './scenarios'

export type Action =
  | { type: 'suite'; label: string }
  | { type: 'appel'; label: string }
  | { type: 'lien'; label: string; href: string }

export interface Etape {
  titre: string
  texte: string
  /** Remplace le texte pour un canal précis */
  parCanal?: Partial<Record<Channel, string>>
  message?: string
  action: Action
}
export interface Modele { titre: string; texte: string; canaux?: Channel[] }
export interface Parcours {
  etapes: Etape[]
  jamais: string[]
  prochaine: string[]
  recours?: string[]
  modeles?: Modele[]
  sources?: Array<{ nom: string; href: string }>
}

const ok = (label = 'C’est réglé'): Action => ({ type: 'suite', label })
const RECOURS_PLATEFORME = [
  'Demander par écrit qu’un responsable relise ton dossier.',
  'Signaler la plateforme sur signal.conso.gouv.fr si elle ne respecte pas ses propres règles.',
  'Conciliateur de justice : gratuit, et obligatoire avant le tribunal jusqu’à 5 000 €.',
]

export const PARCOURS: Record<string, Parcours> = {
  'voyageur-n-entre-pas': {
    etapes: [
      { titre: 'Renvoie-lui l’accès', texte: 'Vérifie le code avant d’envoyer.', message: '{bonjour} voici comment entrer :\n{entree}\nJe reste joignable tant que tu n’es pas à l’intérieur.', action: ok('Étape suivante') },
      { titre: 'Appelle et reste en ligne', texte: 'Demande ce qu’il voit devant lui. Vérifie l’adresse, l’étage, puis le code chiffre par chiffre.', action: { type: 'appel', label: 'Appeler' } },
      { titre: 'Passe au double des clés', texte: 'Voisin, gardien ou équipe de ménage. Un serrurier seulement ensuite, avec le prix demandé avant qu’il vienne.', action: ok() },
    ],
    jamais: ['Le laisser sans nouvelles, même cinq minutes', 'Lui dire de forcer la porte ou une fenêtre'],
    prochaine: ['Confier un double à quelqu’un du quartier', 'Ajouter une photo de la porte au message d’arrivée', 'Changer le code après chaque séjour'],
  },
  'panne-logement': {
    etapes: [
      { titre: 'Demande une photo', texte: 'Tu sauras tout de suite si c’est grave. Odeur de gaz : tout le monde sort sans toucher à l’électricité, puis appelle le 0 800 47 33 33 (gratuit, jour et nuit) depuis dehors.', message: '{bonjour} merci de m’avoir prévenu. Peux-tu m’envoyer une photo et me dire depuis quand ? Je m’en occupe tout de suite.', action: ok('Étape suivante') },
      { titre: 'Essaie le plus simple avec lui', texte: 'Un appareil à débrancher, le robinet d’arrivée d’eau, des piles, le thermostat.', action: { type: 'appel', label: 'Appeler' } },
      { titre: 'Fais venir quelqu’un', texte: 'Les dépanneurs de ta ville sont dans l’app.', action: { type: 'lien', label: 'Trouver un dépanneur', href: 'https://guidhote.fr/trouver-un-pro?utm_source=app&utm_medium=sos&metier=depannage' } },
      { titre: 'Donne une heure au voyageur', texte: 'Même si tout n’est pas réparé. Écris-le dans la messagerie : ça compte en cas de réclamation.', message: '{bonjour} quelqu’un passe aujourd’hui à [heure]. Je te tiens au courant dès que c’est réparé. Merci pour ta patience.', action: ok() },
    ],
    jamais: ['Lui faire ouvrir le tableau électrique ou toucher au gaz', 'Promettre une heure avant l’accord du dépanneur'],
    prochaine: ['Noter où sont le disjoncteur et l’arrivée d’eau', 'Garder le numéro d’un dépanneur sous la main', 'Laisser des piles et des ampoules dans un tiroir'],
    sources: [{ nom: 'GRDF, urgence sécurité gaz', href: 'https://www.grdf.fr' }],
  },
  'voyageur-fete-nuisance': {
    etapes: [
      { titre: 'Écris-lui maintenant', texte: 'Calme et précis : le problème, la règle, ce que tu attends.', message: '{bonjour} un voisin me signale du bruit. Le logement doit rester calme et sans fête. Peux-tu baisser le son maintenant et me confirmer ? Merci.', action: ok('Étape suivante') },
      { titre: 'Appelle dans la foulée', texte: 'Un message se rate facilement avec la musique.', action: { type: 'appel', label: 'Appeler' } },
      { titre: 'Préviens la plateforme', texte: 'Dans l’app, avec l’heure et le nombre de personnes. Joins le message du voisin.', parCanal: { direct: 'En direct, pas de plateforme : note l’heure et demande au voisin de t’écrire un message. Il servira de preuve.' }, action: ok('C’est fait') },
      { titre: 'Ça continue ? Appelle le 17', texte: 'N’y va pas seul. Hors de France : 112 en Europe, 911 au Québec.', action: ok() },
    ],
    jamais: ['Entrer de force ou y aller seul', 'Couper l’eau ou l’électricité', 'Tout régler au téléphone sans rien écrire'],
    prochaine: ['Écrire l’interdiction de fête et le nombre de personnes dans l’annonce', 'Laisser ton numéro au voisin', 'Demander la raison du séjour quand la réservation est de dernière minute'],
    recours: ['Des dégâts ou un ménage plus long : ouvre « Dégâts dans le logement ».', 'Prévenir le syndic si d’autres habitants sont gênés.', 'Conciliateur de justice : gratuit, et obligatoire avant le tribunal jusqu’à 5 000 €.'],
    modeles: [
      { titre: 'Signaler à la plateforme', canaux: ['airbnb', 'booking', 'vrbo'], texte: 'Bonjour,\n\nJe signale un comportement contraire à mon règlement, réservation [numéro].\n\n[Date et heure] : bruit signalé par les voisins, message joint.\n[Nombre] personnes présentes au lieu de [nombre] annoncées.\n\nJ’ai écrit au voyageur à [heure], sans amélioration. Merci d’intervenir rapidement et de me répondre par écrit.\n\n[Prénom Nom]' },
      { titre: 'Après le séjour, en direct', canaux: ['direct'], texte: 'Bonjour [Prénom],\n\nPendant votre séjour du [date] au [date], les voisins ont signalé du bruit le [date et heure], ce que notre contrat interdit.\n\nJ’ai aussi constaté : [liste]. Les photos et les devis sont joints, pour un total de [montant] €.\n\nJe vous propose de régler ce montant sous 15 jours. Sans réponse, je saisirai le conciliateur de justice.\n\n[Prénom Nom]' },
    ],
  },
  'voyageur-refuse-partir': {
    etapes: [
      { titre: 'Rappelle l’heure de départ', texte: 'Le plus souvent, un message suffit. Il servira aussi de preuve.', message: '{bonjour} le départ était prévu {heure}. Peux-tu me dire à quelle heure tu libères le logement ? L’équipe de ménage attend. Merci.', action: ok('Étape suivante') },
      { titre: 'Appelle-le', texte: 'Un train raté ou un réveil oublié se règle en deux minutes.', action: { type: 'appel', label: 'Appeler' } },
      { titre: 'Préviens la plateforme', texte: 'Elle peut le contacter de son côté. Dis-lui si un autre voyageur arrive.', parCanal: { direct: 'En direct, pas de plateforme : ressors ton contrat, avec la date et l’heure de départ signées.' }, action: ok('C’est fait') },
      { titre: 'Il refuse vraiment ? Porte plainte', texte: 'Au commissariat ou à la gendarmerie, avec le contrat et le numéro d’enregistrement du meublé. Fais ensuite constater qu’il est resté : officier de police judiciaire, maire ou commissaire de justice.', action: ok('C’est fait') },
      { titre: 'Demande l’évacuation au préfet', texte: 'En France, c’est possible pour les meublés de tourisme depuis août 2026. Joins la plainte, le constat et la preuve que le logement est à toi. Il répond sous 48 heures, même en hiver.', action: ok() },
    ],
    jamais: ['Le mettre dehors toi-même : c’est interdit', 'Changer la serrure ou sortir ses affaires', 'Couper l’eau ou l’électricité'],
    prochaine: ['Rappeler l’heure la veille du départ', 'Écrire la date et l’heure de départ dans le contrat', 'Garder ton numéro d’enregistrement à portée de main'],
    recours: ['Le préfet refuse ? Il doit dire pourquoi. Tu peux alors saisir le juge, avec un avocat.', 'Demander au voyageur le prix des nuits perdues, preuves à l’appui.'],
    modeles: [
      { titre: 'Mise en demeure, à envoyer en recommandé', texte: 'Objet : mise en demeure de quitter le logement\n[Ville], le [date]\n\nMadame, Monsieur [Nom],\n\nVotre séjour dans le meublé de tourisme situé [adresse] devait prendre fin le [date] à [heure]. Vous occupez toujours le logement à ce jour.\n\nJe vous mets en demeure de le quitter dès réception de cette lettre.\n\nSans départ de votre part, je demanderai au préfet votre évacuation (article 38 de la loi n° 2007-290 du 5 mars 2007) ainsi que la réparation de mon préjudice.\n\n[Prénom Nom]\n[Signature]' },
    ],
    sources: [
      { nom: 'service-public.gouv.fr, fiche F35254', href: 'https://www.service-public.gouv.fr/particuliers/vosdroits/F35254' },
      { nom: 'Loi n° 2026-798 du 18 août 2026, article 14', href: 'https://www.legifrance.gouv.fr/jorf/article_jo/JORFARTI000054707429' },
    ],
  },
  'faux-message': {
    etapes: [
      { titre: 'Ne clique sur rien', texte: 'Ni lien, ni pièce jointe, ni numéro donné dans le message.', action: ok('C’est noté') },
      { titre: 'Vérifie depuis l’app', texte: 'Ouvre toi-même Airbnb, Booking ou ta banque. Si le message n’y est pas, il est faux.', parCanal: { direct: 'Une demande reçue par e-mail ? Appelle la personne. Un chèque ou un virement « en trop » à rembourser est une arnaque connue.' }, action: ok('Il est faux') },
      { titre: 'Tu as déjà cliqué ou donné un code ?', texte: 'Change ton mot de passe, partout où tu utilises le même. Vérifie aussi que le compte bancaire où tu es payé n’a pas changé.', action: ok('C’est fait') },
      { titre: 'Tu as donné ta carte ou payé ?', texte: 'Appelle ta banque tout de suite et fais opposition. Va ensuite sur 17cyber.gouv.fr : la police et la gendarmerie y répondent jour et nuit.', action: { type: 'lien', label: 'Ouvrir 17Cyber', href: 'https://17cyber.gouv.fr' } },
    ],
    jamais: ['Donner un code reçu par SMS, même à « Airbnb »', 'Rembourser un trop-perçu avant que l’argent soit vraiment sur ton compte', 'Quitter la plateforme parce qu’on te presse'],
    prochaine: ['Activer la double vérification sur tes comptes', 'Un mot de passe différent pour chaque plateforme'],
    sources: [
      { nom: 'cybermalveillance.gouv.fr, hameçonnage', href: 'https://www.cybermalveillance.gouv.fr/tous-nos-contenus/fiches-reflexes/hameconnage-phishing' },
      { nom: '17cyber.gouv.fr', href: 'https://17cyber.gouv.fr' },
    ],
  },
  'annulation-last-minute': {
    etapes: [
      { titre: 'Regarde ce qui t’est dû', texte: 'Cela dépend des conditions d’annulation de ton annonce. Le détail est dans la réservation annulée.', parCanal: { direct: 'Cela dépend de ce que ton contrat dit sur l’annulation. Relis cet article avant de répondre.' }, action: ok('J’ai regardé') },
      { titre: 'Rouvre les dates', texte: 'Vérifie qu’elles sont libres partout, puis baisse un peu le prix pour ces nuits.', action: { type: 'lien', label: 'Voir mon calendrier', href: '/dashboard/calendrier' } },
      { titre: 'Préviens l’équipe de ménage', texte: 'Avant que quelqu’un se déplace pour rien.', action: { type: 'lien', label: 'Voir mes ménages', href: '/dashboard/menages' } },
      { titre: 'Réponds au voyageur', texte: 'Court et poli : il reviendra peut-être.', message: '{bonjour} j’ai bien reçu ton annulation. J’espère que tout va bien. Le remboursement suit les conditions prévues à la réservation. Au plaisir de t’accueillir une prochaine fois.', action: ok() },
    ],
    jamais: ['Annuler toi-même à la place du voyageur', 'Promettre un remboursement avant d’avoir relu tes conditions'],
    prochaine: ['Revoir tes conditions d’annulation pour la haute saison', 'Écrire au voyageur deux jours avant l’arrivée', 'En direct : écrire dans le contrat ce qui est gardé, et jusqu’à quelle date'],
    recours: ['Le montant versé ne correspond pas à tes conditions : ouvre « Désaccord avec la plateforme ».', 'Voyageur absent sans prévenir sur Booking : signale-le depuis la réservation, sans attendre.'],
    modeles: [
      { titre: 'Confirmer une annulation en direct', canaux: ['direct'], texte: 'Bonjour [Prénom],\n\nJ’ai bien reçu votre annulation pour le séjour du [date] au [date].\n\nD’après l’article [numéro] de notre contrat, [ce qui est gardé ou remboursé], soit [montant] €.\n\nJe reste disponible si vous souhaitez d’autres dates.\n\n[Prénom Nom]' },
    ],
  },
  'degradation-logement': {
    etapes: [
      { titre: 'Prends des photos avant de ranger', texte: 'Vue large, puis de près. Garde aussi les photos d’avant.', action: ok('C’est fait') },
      { titre: 'Écris au voyageur', texte: 'Sans accuser : les faits et une question.', message: '{bonjour} j’ai trouvé [ce qui est abîmé] après ton départ. Sais-tu ce qui s’est passé ? Je t’envoie les photos.', action: ok('Étape suivante') },
      { titre: 'Chiffre les dégâts', texte: 'Facture d’achat, devis ou lien vers le même objet.', action: ok('C’est fait') },
      {
        titre: 'Fais ta demande', texte: 'Airbnb : 14 jours au plus après le départ, dans le Centre de résolution. Le voyageur a 24 heures pour répondre, puis tu peux faire intervenir Airbnb.',
        parCanal: {
          booking: 'Booking : 14 jours au plus après le départ pour demander un paiement, et 7 jours pour signaler le comportement du voyageur.',
          vrbo: 'Vrbo et Abritel : 14 jours au plus après le départ, sans dépasser le montant de la caution.',
          direct: 'En direct : retiens la somme sur la caution, avec les photos et le devis.',
        },
        action: ok(),
      },
    ],
    jamais: ['Ranger ou réparer avant les photos', 'Libérer la caution avant d’avoir vérifié', 'Te faire payer en dehors de la plateforme : tu perds sa protection'],
    prochaine: ['Faire des photos à chaque ménage', 'Demander une caution pour les réservations en direct', 'Vérifier que ton assurance couvre la location courte durée'],
    recours: [
      'Gros dégâts : préviens ton assurance vite, le délai est dans ton contrat.',
      'Conciliateur de justice : gratuit, et obligatoire avant le tribunal jusqu’à 5 000 €.',
      'Un vol ou une casse volontaire : dépose plainte.',
    ],
    modeles: [
      { titre: 'Demander l’aide de la plateforme', canaux: ['airbnb', 'booking', 'vrbo'], texte: 'Bonjour,\n\nAprès le séjour de [Prénom], réservation [numéro], j’ai constaté : [liste].\n\nJ’ai écrit au voyageur le [date], sans accord. Je joins les photos avant et après, le devis ou la facture ([montant] €) et nos échanges.\n\nJe demande la prise en charge de ce montant et une réponse écrite.\n\n[Prénom Nom]' },
      { titre: 'Lettre recommandée au voyageur', texte: 'Objet : demande de règlement des dégâts\n[Ville], le [date]\n\nMadame, Monsieur [Nom],\n\nVous avez séjourné du [date] au [date] au [adresse]. À votre départ, j’ai constaté : [liste].\n\nLes photos et le devis joints fixent la remise en état à [montant] €. La caution retenue est de [montant] €. Il reste [montant] € à régler.\n\nJe vous demande de régler cette somme sous 15 jours. Sans réponse, je saisirai le conciliateur de justice, puis le tribunal.\n\n[Prénom Nom]\n[Signature]' },
    ],
    sources: [
      { nom: 'Airbnb, article 279', href: 'https://www.airbnb.fr/help/article/279' },
      { nom: 'Booking, dommages', href: 'https://partner.booking.com/en-us/help/policies-payments/guest-payments/everything-you-need-know-about-damage-policy-options' },
      { nom: 'Abritel, dépôt de garantie', href: 'https://aide.abritel.fr/articles/Comment-deposer-une-reclamation-relative-a-un-depot-de-garantie' },
    ],
  },
  'avis-injuste': {
    etapes: [
      { titre: 'Laisse passer la colère', texte: 'Ta réponse sera lue par tes prochains voyageurs. Écris-la à froid.', action: ok('C’est noté') },
      { titre: 'Il enfreint les règles ? Signale-le', texte: 'Menace, insulte, propos hors sujet, chantage au remboursement : demande son retrait avec des captures. « C’est injuste » ne suffit pas.', action: ok('C’est fait') },
      { titre: 'Réponds court et calme', texte: 'Un merci, un fait, ce que tu as changé.', message: 'Merci pour ton retour. [Un fait, en une phrase : le chauffage a été réparé le jour même et vérifié depuis.] Je te souhaite une bonne continuation.', action: ok() },
    ],
    jamais: ['Répondre avec ironie ou en majuscules', 'Donner des infos privées sur le voyageur', 'Proposer de l’argent contre un meilleur avis'],
    prochaine: ['Demander si tout va bien dès le premier soir', 'Demander un avis à chaque voyageur content', 'Répondre aussi aux bons avis'],
    modeles: [
      { titre: 'Avis hors sujet', texte: 'Bonjour,\n\nJe demande le retrait de l’avis de [Prénom], réservation [numéro].\n\nIl ne parle pas du logement ni du séjour, mais de [sujet]. Passage concerné : « [citation] ».\n\nCaptures jointes. Merci de me répondre par écrit.\n\n[Prénom Nom]' },
      { titre: 'Avis laissé sous la menace', texte: 'Bonjour,\n\nJe demande le retrait de l’avis de [Prénom], réservation [numéro].\n\nLe [date], ce voyageur a menacé de laisser un mauvais avis si je ne [ce qu’il demandait]. J’ai refusé. L’avis a été publié le [date].\n\nNos échanges sont joints. Merci de me répondre par écrit.\n\n[Prénom Nom]' },
    ],
  },
  'litige-plateforme': {
    etapes: [
      { titre: 'Rassemble tout au même endroit', texte: 'Numéro de réservation, captures, dates, montants.', action: ok('C’est fait') },
      { titre: 'Écris une seule demande claire', texte: 'Ce qui s’est passé, ce que tu demandes, pour quelle date.', message: 'Bonjour, je conteste [la décision] sur la réservation [numéro]. Voici les preuves en pièces jointes. Je demande [le montant ou la correction] et une réponse écrite avant le [date]. Merci.', action: ok('Étape suivante') },
      { titre: 'Relance dans la même conversation', texte: 'Demande qu’un responsable relise le dossier. Note la date et le nom de chaque personne.', action: ok('C’est fait') },
      { titre: 'Toujours non ? Va plus loin', texte: 'Lettre recommandée à l’adresse écrite dans les conditions de la plateforme, puis conciliateur de justice, gratuit.', action: ok() },
    ],
    jamais: ['Ouvrir cinq demandes pour le même sujet', 'Accepter une première offre trop basse sans répondre'],
    prochaine: ['Garder une copie de tes échanges importants', 'Ne pas dépendre d’une seule plateforme'],
    recours: RECOURS_PLATEFORME,
    modeles: [
      { titre: 'Lettre recommandée à la plateforme', texte: 'Objet : réclamation, réservation [numéro]\n[Ville], le [date]\n\nMadame, Monsieur,\n\nJe suis hôte sur votre plateforme, identifiant [identifiant].\n\n[Ce qui s’est passé, en quelques phrases.]\n\nJ’ai contacté votre service le [date], référence [numéro], sans solution.\n\nJe demande [le montant ou la correction] sous 15 jours. Sans réponse, je saisirai le conciliateur de justice, puis le tribunal compétent.\n\n[Prénom Nom]' },
    ],
  },
}

/** Date de la dernière relecture (loi, délais, numéros), affichée en bas */
export const VERIFIE_LE = '2026-12-28'

export interface SejourSOS {
  cle: string
  prenom: string | null
  tel: string | null
  logement: string
  canal: Channel
  arrivee: string
  depart: string
  heureDepart: string | null
  entree: string | null
}

const heureLisible = (v: string) => { const m = v.match(/^(\d{1,2}):(\d{2})/); return m ? `${Number(m[1])} h${m[2] === '00' ? '' : ` ${m[2]}`}` : v }
const jourLisible = (iso: string) => new Date(iso + 'T12:00:00Z').toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' })

/** Remplit un message avec le séjour choisi ; ce qui manque reste entre crochets */
export function remplirSOS(texte: string, s: SejourSOS | null, today: string): string {
  const quand = !s ? 'aujourd’hui à [heure]'
    : `${s.depart === today ? 'aujourd’hui' : jourLisible(s.depart)}${s.heureDepart ? ` à ${heureLisible(s.heureDepart)}` : ''}`
  return texte
    .replaceAll('{bonjour}', s?.prenom ? `Bonjour ${s.prenom},` : 'Bonjour,')
    .replaceAll('{heure}', quand)
    .replaceAll('{entree}', s?.entree || '[adresse, porte, code]')
}

/** Séjours utiles pour une situation, le plus probable en premier */
export function sejoursPour(moment: 'pendant' | 'fin' | 'apres' | 'aucun', liste: SejourSOS[], today: string, il_y_a: (n: number) => string): SejourSOS[] {
  if (moment === 'aucun') return []
  const garde = liste.filter(s =>
    moment === 'pendant' ? s.arrivee <= today && s.depart >= today
    : moment === 'fin' ? s.arrivee < today && s.depart <= today && s.depart >= il_y_a(3)
    : s.arrivee < today && s.depart <= today && s.depart >= il_y_a(14))
  // Pendant : l'arrivée la plus récente d'abord ; ensuite : le dernier parti d'abord
  return garde.sort((a, b) => moment === 'pendant' ? b.arrivee.localeCompare(a.arrivee) : b.depart.localeCompare(a.depart)).slice(0, 8)
}
