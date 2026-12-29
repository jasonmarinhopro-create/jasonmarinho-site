// Réécrit le 29/12/2026 : l'ancienne version annonçait un « classement » tiré des signalements de la communauté,
// alors que la base n'en contenait qu'une quinzaine, sans détail par type. Ne pas remettre de classement ni de tendance
// sans chiffres réels. Sources lues : aide Airbnb (199, 971, 1320, 2673, 2869), Service Public F1520, F35254, F2043, Sekoia, Driing.
const L = (u, t) => `<a href="${u}" target="_blank" rel="noopener" style="color:var(--g)">${t}</a>`;
const I = (u, t) => `<a href="${u}" style="color:var(--g);font-weight:500">${t}</a>`;
const p = (text) => ({ type: 'p', text }), ul = (...items) => ({ type: 'ul', items }), tip = (text) => ({ type: 'tip', text });
const H3 = (t) => `<h3 class="gi-h">${t}</h3>`;
const carte = (ic, t, d) => `<div class="gi-c"><i class="ph ph-${ic}" aria-hidden="true"></i><b>${t}</b><small>${d}</small></div>`;
export default {
  slug: 'arnaques-airbnb-2026-classement-types-arnaques-hotes',
  title: 'Arnaques Airbnb : les 8 pièges qui visent les hôtes, et comment réagir',
  seoTitle: 'Arnaques Airbnb : 8 pièges qui visent les hôtes',
  description: 'Trop-perçu, faux virement, faux message Airbnb ou Booking, chantage à l\'avis : reconnaître les 8 pièges, quoi répondre, et quoi faire si tu as payé.',
  keywords: 'arnaque Airbnb, arnaque Airbnb hôte, arnaque Booking propriétaire, faux locataire saisonnier, arnaque trop-perçu, faux virement Wero',
  date: '2026-06-14',
  modified: '2026-12-29',
  categorySlug: 'experience',
  readTime: 7,
  lead: 'Presque toutes les arnaques qui visent les hôtes cherchent la même chose : te faire envoyer de l\'argent, ou te prendre l\'accès à ton compte. Voici les 8 pièges à connaître, le signe qui les trahit, et quoi répondre. Si tu as déjà cliqué ou payé, va directement à la fin de la page.',
  sections: [
    { h2: 'Les 3 règles qui évitent presque tout', content: [
      { type: 'html', html: `<style>.gi-h{font-family:Fraunces,serif;font-weight:400;font-size:22px;line-height:1.3;color:var(--g);margin:32px 0 10px}.gi{margin:22px 0;font-size:16px;line-height:1.5;color:var(--td)}.gi *{box-sizing:border-box}.gi b{font-weight:600}.gi-3{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px}.gi-c{border:1px solid var(--bd,#E3E8E0);border-radius:16px;background:#fff;padding:18px}.gi-c>i{font-size:24px;color:var(--g)}.gi-c b{display:block;margin:8px 0 6px}.gi-c small{font-size:15px;color:var(--tl,#4A5A47)}@media(max-width:700px){.gi-3{grid-template-columns:minmax(0,1fr)}}</style><div class="gi gi-3">${carte('hand-coins', 'C\'est lui qui te paie', 'Un voyageur qui te demande de lui envoyer de l\'argent, même « pour rendre la différence », doit t\'arrêter net.')}${carte('bank', 'Seul ton compte fait foi', 'Une capture d\'écran, un PDF ou un e-mail de banque ne prouve rien. Ouvre ton application bancaire.')}${carte('device-mobile', 'Ouvre l\'app toi-même', 'Ne passe jamais par le lien reçu. Si l\'alerte est vraie, tu la retrouveras dans ton compte.')}</div>` },
      p(`Un doute sur un message, là, maintenant ? La page ${I('/sos-hote/faux-voyageur-faux-message', 'Faux voyageur ou faux message')} te fait cocher ce que tu vois.`),
    ] },
    { h2: 'Les pièges qui visent ton argent', content: [
      { type: 'html', html: H3('1. Le trop-perçu') },
      p(`Le voyageur dit avoir payé trop et te demande la différence. Son paiement est faux ou sera annulé, alors que ton remboursement, lui, est bien parti. Airbnb cite ce piège dans son ${L('https://news.airbnb.com/wp-content/uploads/sites/4/2022/05/Airbnb-x-GSO-Host-guide-FINAL.pdf', 'guide de sécurité pour les hôtes')}.`),
      ul('<b>Le signe :</b> un montant plus élevé que prévu, puis une demande pressée, parfois vers un autre compte.', '<b>Quoi faire :</b> ne renvoie rien. Appelle ta banque pour savoir si l\'argent est vraiment encaissé. Un remboursement ne se fait que vers le compte d\'origine.'),
      { type: 'html', html: H3('2. La fausse preuve de virement') },
      p(`En réservation directe, on t'envoie une capture d'écran ou un faux e-mail de banque, puis on te réclame les codes d'accès. Une variante imite Wero : un SMS avec un lien pour « débloquer » le paiement. Or Wero n'envoie pas de lien, et tu n'as rien à faire pour recevoir de l'argent (source : ${L('https://wero-wallet.eu/fr/securite', 'Wero, page sécurité')}).`),
      ul('<b>Le signe :</b> l\'argent « arrive », mais tu ne le vois pas sur ton compte.', '<b>Quoi faire :</b> pas d\'argent visible, pas de clés. Un vrai voyageur comprendra.'),
      { type: 'html', html: H3('3. La sortie de plateforme') },
      p(`Il a trouvé ton annonce sur Airbnb, mais veut continuer sur WhatsApp et payer par virement. Tu perds la trace des échanges et la protection de la plateforme. Airbnb interdit de réserver et de payer ailleurs, et range les demandes de virement ou de mandat parmi les signes de fraude (source : ${L('https://www.airbnb.fr/help/article/199', 'aide Airbnb, paiements hors plateforme')}).`),
      ul('<b>Le signe :</b> il insiste dès le premier message, sans poser de question sur le logement.', '<b>Quoi faire :</b> réponds dans la messagerie, et signale la conversation s\'il insiste.'),
    ] },
    { h2: 'Les pièges qui visent ton compte', content: [
      { type: 'html', html: H3('4. Le faux message Airbnb ou Booking') },
      p(`Même logo, ton urgent, un lien vers une fausse page de connexion. Avec ton mot de passe, l'escroc peut changer le compte où tu es payé. Côté Booking, des chercheurs ont décrit de faux e-mails qui font passer un test « Je ne suis pas un robot », puis demandent de copier une commande sur l'ordinateur : elle installe un logiciel espion (source : ${L('https://www.sekoia.com/blog/phishing-campaigns-i-paid-twice-targeting-booking-com-hotels-and-customers', 'Sekoia, en anglais')}).`),
      ul('<b>Le signe :</b> « ton compte sera bloqué dans 24 heures », ou une commande à copier. Aucun vrai site ne te demande ça.', `<b>Quoi faire :</b> ferme le message et ouvre l'app. Airbnb explique ${L('https://www.airbnb.fr/help/article/971', 'comment vérifier qu\'un message vient de lui')}.`),
      { type: 'html', html: H3('5. Le code reçu par SMS') },
      p('Quelqu\'un se présente comme le support, ou comme un voyageur, et te demande le code que tu viens de recevoir. Ce code est la clé de ton compte.'),
      ul('<b>Le signe :</b> on te demande un code que tu n\'as pas demandé.', `<b>Quoi faire :</b> ne le donne à personne, raccroche, et change ton mot de passe. Prends ensuite dix minutes pour ${I('/blog/securiser-compte-airbnb-phishing-piratage-2026', 'sécuriser ton compte Airbnb')}.`),
    ] },
    { h2: 'Les pièges autour du séjour', content: [
      { type: 'html', html: H3('6. Le chantage à l\'avis') },
      p(`« Rembourse-moi la moitié ou je te mets une étoile. » Les règles d'Airbnb interdisent de menacer d'un mauvais avis pour obtenir un remboursement (source : ${L('https://www.airbnb.fr/help/article/2673', 'politique d\'Airbnb sur les commentaires')}).`),
      ul('<b>Le signe :</b> l\'argent et l\'avis dans la même phrase.', '<b>Quoi faire :</b> fais-le écrire dans la messagerie, ne cède pas, et signale. Si le problème est réel, règle-le quand même : c\'est ta meilleure défense.'),
      { type: 'html', html: H3('7. Le remboursement « obligatoire »') },
      p(`Le voyageur annule au dernier moment et affirme qu'Airbnb t'oblige à tout rembourser. La politique d'Airbnb sur les circonstances extraordinaires vise les grands événements qui touchent la zone du logement, pas un empêchement personnel : dans ce cas, tes conditions d'annulation s'appliquent (source : ${L('https://www.airbnb.fr/help/article/1320', 'aide Airbnb, circonstances extraordinaires')}).`),
      ul('<b>Le signe :</b> il cite une règle, mais refuse de passer par Airbnb.', '<b>Quoi faire :</b> beaucoup de ces demandes sont sincères. Reste humain, propose un report si tu veux, mais tu n\'es pas obligé de rembourser.'),
      { type: 'html', html: H3('8. Le voyageur qui ne part pas') },
      p(`C'est rare, mais le plus lourd à gérer. Service Public range parmi les squatteurs celui qui reste dans un meublé de tourisme après la fin de la location. Une procédure accélérée existe, qui passe par le préfet. En revanche, tu n'as pas le droit de le mettre dehors toi-même (source : ${L('https://www.service-public.gouv.fr/particuliers/vosdroits/F35254', 'Service Public, logement squatté')}).`),
      ul(`<b>Le signe :</b> un très long séjour demandé en vitesse, sans avis ni explication. En meublé de tourisme, un même client ne peut pas dépasser 90 jours de suite (source : ${L('https://www.service-public.gouv.fr/particuliers/vosdroits/F2043', 'Service Public, meublé de tourisme')}).`, '<b>Quoi faire :</b> garde un contrat avec la date de départ et ton numéro d\'enregistrement. Ce sont les preuves qu\'on te demandera.'),
    ] },
    { h2: 'Trois réponses prêtes à envoyer', content: [
      p('Courtes, polies, et sans accuser personne. Un vrai voyageur ne s\'en vexera pas.'),
      ul('<b>Il veut sortir d\'Airbnb :</b> « Merci pour votre message ! Je garde tous mes échanges et paiements ici, c\'est plus sûr pour vous comme pour moi. »', '<b>Il a « trop payé » :</b> « Je ne peux rien renvoyer. Demandez à votre banque d\'annuler le virement, puis refaites-le au bon montant. »', '<b>Il réclame les codes :</b> « Je vous envoie les informations d\'arrivée dès que le paiement est visible sur mon compte. »'),
    ] },
    { h2: 'Avant d\'accepter : les vérifications utiles', content: [
      ul('<b>Pose une question simple</b> sur le séjour : qui vient, pour quelle occasion. Un message copié-collé n\'y répond pas.', `<b>Regarde ses avis</b>, puis cherche son e-mail ou son téléphone dans ${I('/services/securite', 'la base des hôtes Guidhôte')}, gratuite avec un compte. Elle est encore petite : ne rien trouver n'est pas une garantie.`, `<b>En direct</b>, demande un contrat signé, un acompte et une caution. Sur Driing, dont je suis co-fondateur, le voyageur te paie directement : ces réflexes sont donc à ta charge. Le détail est dans ${I('/blog/securiser-paiement-reservation-directe-sans-airbnb', 'sécuriser un paiement en direct')}.`, '<b>Photographie le logement</b> avant et après chaque séjour. Si tu demandes un remboursement de dégâts à Airbnb, fais-le dans les 14 jours après le départ, avec des photos non retouchées.'),
      p(`Pour les dégâts, Airbnb exige des preuves vraies et refuse celles qui sont falsifiées, y compris avec une IA (source : ${L('https://www.airbnb.fr/help/article/2869', 'conditions de la garantie dommages')}). Pour aller plus loin sur le tri des demandes : ${I('/blog/verification-voyageurs-avant-accepter-reservation-lcd', 'vérifier un voyageur avant d\'accepter')}.`),
      tip('Un seul signe ne prouve rien : un nouveau voyageur sans avis est souvent un voyageur normal. Ce qui doit t\'arrêter, c\'est une demande d\'argent, de code ou de lien.'),
    ] },
    { h2: 'Tu as déjà cliqué ou payé : dans cet ordre', content: [
      ul('<b>1. Ta banque, tout de suite.</b> Demande de bloquer ou de rappeler le virement, et fais opposition si tu as donné ta carte.', '<b>2. Ton compte.</b> Change le mot de passe sur le vrai site, puis vérifie que le compte bancaire où tu es payé est toujours le tien.', '<b>3. Les preuves.</b> Captures, adresses e-mail, numéros, IBAN. Ne supprime rien.', `<b>4. De l'aide gratuite.</b> ${L('https://17cyber.gouv.fr', '17cyber.gouv.fr')} te guide selon ta situation. Info Escroqueries répond au 0 805 805 817.`, `<b>5. La plainte.</b> Au commissariat, à la gendarmerie, ou en ligne avec THESEE quand ton cas le permet (source : ${L('https://www.service-public.gouv.fr/particuliers/vosdroits/F1520', 'Service Public, escroquerie')}).`),
      p('Ne paie jamais quelqu\'un qui promet de récupérer ton argent contre des frais : c\'est souvent la deuxième arnaque.'),
      p('L\'ancienne version de cet article présentait un classement des arnaques « les plus signalées ». Je n\'avais pas assez de signalements pour l\'affirmer. Je l\'ai entièrement réécrite en décembre 2026, avec des sources que tu peux vérifier.'),
      { type: 'cta', text: 'Un voyageur t\'a joué un de ces tours ? Signale-le pour protéger les autres hôtes. Je relis chaque signalement.', button: 'Voir la base des hôtes', href: '/services/securite' },
    ] },
  ],
  related: [
    { slug: 'verification-voyageurs-avant-accepter-reservation-lcd', label: 'Vérifier un voyageur avant d\'accepter', categoryLabel: 'Expérience' },
    { slug: 'securiser-compte-airbnb-phishing-piratage-2026', label: 'Sécuriser ton compte Airbnb', categoryLabel: 'Ressources' },
    { slug: 'securiser-paiement-reservation-directe-sans-airbnb', label: 'Sécuriser un paiement en direct', categoryLabel: 'Réglementation' },
  ],
};
