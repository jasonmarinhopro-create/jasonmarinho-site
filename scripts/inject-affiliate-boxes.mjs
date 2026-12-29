#!/usr/bin/env node
// Encadrés affiliés/parrainage (Hospitable, Shine, Indy, JD2M, Keobiz, LegalPlace, Tiime, Lodgify, Brevo, AirDNA) injectés dans les pages
// qui parlent déjà de l'outil. Idempotent : chaque encadré est entouré de
// marqueurs <!-- AFF:<id>:START/END --> et remplacé à chaque passage. À
// relancer après régénération d'un article (scripts/generate-article.mjs).
//
// Règles (cf. CLAUDE.md, Liens affiliés) : rel="sponsored noopener" sur
// chaque lien + mention visible. Le suivi des clics (nav.js) est automatique
// sur tout lien rel="sponsored".
//
// Usage : node scripts/inject-affiliate-boxes.mjs

import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')

const HOSPITABLE_BLOG = 'https://hospitable.com/partners/refer?utm_source=affiliates&utm_medium=blog&utm_campaign=BASWTYN7'
// Shine (Affilae, 10/10/2026) : compte pro, numéro d'affilié 2249
const SHINE = 'https://www.shine.fr/?utm_source=affiliation&utm_medium=affilae&utm_campaign=jason-marinho&ae=2249'
// Qonto (Affilae, affilié 3386, 12/10/2026)
const QONTO = 'https://lb.affilae.com/r/?p=5ce4f2a2b6302009e29d84f3&af=3386&lp=https%3A%2F%2Fqonto.com%2Ffr%3Futm_medium%3Daffilaefr%26utm_source%3Daffiliate%26utm_campaign%3Djason-marinho'
// AirDNA (affilié, 10/10/2026) : lien d'invitation fourni par AirDNA
const AIRDNA = 'https://eur-invite.airdna.co/Jason-Marinho'
// Indy (partenariat du 30/09/2026) : lien « spécial immobilier » fourni par Indy
const INDY = 'https://urlr.me/FEqNfy'
// JD2M / Jedeclaremonmeuble.com (Affilae, numéro d'affilié 244, 17/10/2026)
const JD2M = 'https://www.jedeclaremonmeuble.com/offres-comptabilite-lmnp/?utm_source=affilae&utm_campaign=partenariat&utm_content=244&ae=244'
// Keobiz (Affilae, numéro d'affilié 936, 27/10/2026) : cabinet d'expertise comptable
const KEOBIZ = 'https://www.keobiz.fr/programme-affiliation-keobiz-2/?utm_campaign=affilie936&utm_medium=lp&utm_source=affilie&ae=936'
// LegalPlace (partenariat du 30/09/2026, numéro d'affilié 1773)
// Sport Découverte (Affilae, numéro d'affilié 410, 01/11/2026) : aucun avantage pour l'hôte
const SPORT_DECOUVERTE = 'https://sport-decouverte.com/?utm_source=affilae&utm_medium=affiliate&utm_campaign=Jason%20Marinho&ae=410'
const LP = 'utm_source=affilae&utm_medium=partner&utm_campaign=Jason%20Marinho&ae=1773'
const LP_SOCIETE = `https://creation.legalplace.fr/creation-entreprise-2?${LP}`
const LP_MICRO = `https://www.legalplace.fr/contrats/creation-micro-entreprise/?${LP}`
const LP_DOMICILIATION = `https://landing.legalplace.fr/domiciliation?${LP}`
// Tiime (partenariat Affilae accepté le 01/10/2026, numéro d'affilié 1127) :
// lien traqué généré dans Affilae, vers la page facturation électronique
const TIIME = 'https://lb.affilae.com/r/?p=651c0d1e40e2d575f87b3b27&af=1127&lp=https%3A%2F%2Fwww.tiime.fr%2Ffacturation-electronique-2026%3Futm_source%3Dother%26utm_medium%3Daffiliation%26utm_campaign%3DJason%2520Marinho%26ae%3D1127%26program_id%3D651c0d1e40e2d575f87b3b27%26program_name%3DTiime'

const btn = (href, label) => `<a href="${href}" target="_blank" rel="sponsored noopener" style="display:inline-flex;align-items:center;gap:6px;font-weight:600;font-size:14px;padding:10px 16px;border-radius:9px;text-decoration:none;background:#004c3f;color:#fff">${label}</a>`
const box = (id, intro, button, mention) => `<!-- AFF:${id}:START -->
<div class="aff-${id.split('-')[0]}" style="margin:18px 0 22px;padding:16px 18px;border:1px solid rgba(0,76,63,.18);border-radius:12px;background:rgba(0,76,63,.04)">
<p style="margin:0 0 12px;font-size:15px;line-height:1.55;color:#111827">${intro}</p>
<div style="display:flex;flex-wrap:wrap;gap:8px">${button}</div>
<p style="margin:10px 0 0;font-size:12.5px;line-height:1.5;color:#6B7280">${mention}</p>
</div>
<!-- AFF:${id}:END -->
`

const hospitableTu = box('hospitable-tu',
  "<strong>Tester Hospitable :</strong> essai gratuit de 14 jours sans carte bancaire, puis <strong>25 % de réduction sur tes 3 premiers mois</strong> en passant par ce lien.",
  btn(HOSPITABLE_BLOG, 'Essayer Hospitable gratuitement'),
  "Lien affilié : si tu t'abonnes via ce lien, je touche une commission, sans aucun surcoût pour toi (tu profites au contraire de la réduction). Mon avis reste indépendant. <a href=\"/hospitable-avis\" style=\"color:#004c3f\">Lire mon avis complet sur Hospitable</a>.")

const hospitableVous = box('hospitable-vous',
  "<strong>Tester Hospitable :</strong> essai gratuit de 14 jours sans carte bancaire, puis <strong>25 % de réduction sur vos 3 premiers mois</strong> en passant par ce lien.",
  btn(HOSPITABLE_BLOG, 'Essayer Hospitable gratuitement'),
  "Lien affilié : si vous vous abonnez via ce lien, je perçois une commission, sans aucun surcoût pour vous (vous profitez au contraire de la réduction). Mon avis reste indépendant. <a href=\"/hospitable-avis\" style=\"color:#004c3f\">Lire mon avis complet sur Hospitable</a>.")

const shineTu = box('shine-tu',
  "<strong>Ouvrir un compte Shine :</strong> néobanque pro française, filiale de la Société Générale, ouverture en ligne. Offre Free à 0 €, et <strong>Shine Facture</strong> pour faire tes devis et factures gratuitement si tu as des clients.",
  btn(SHINE, 'Ouvrir mon compte Shine'),
  "Lien affilié : si tu ouvres un compte via ce lien, Shine me verse une commission, sans aucun surcoût pour toi. Shine reste une option parmi d'autres (Qonto, Blank, Indy) : compare selon tes besoins. <a href=\"/partenaires/shine\" style=\"color:#004c3f\">Voir l'offre Shine en détail</a>.")

const qontoTu = box('qonto-tu',
  "<strong>Ou ouvrir un compte Qonto :</strong> compte pro en ligne très répandu chez les indépendants et les sociétés, avec cartes, facturation et accès pour ton comptable. Formules payantes, à partir d'environ 9 € HT par mois à l'année d'après les relevés d'octobre 2026 (grille officielle à vérifier). Qonto est un établissement de paiement agréé, pas encore une banque.",
  btn(QONTO, 'Ouvrir mon compte Qonto'),
  "Lien affilié : si tu ouvres un compte via ce lien, Qonto me verse une commission, sans aucun surcoût pour toi. Pour une offre à 0 €, regarde Shine juste au-dessus. <a href=\"/partenaires/qonto\" style=\"color:#004c3f\">Voir l'offre Qonto en détail</a>.")

const airdnaTu = box('airdna-tu',
  "<strong>Essayer AirDNA :</strong> crée un compte gratuit pour voir l'occupation, le prix moyen et la saisonnalité de ta ville, et tester ton adresse dans le Rentalizer. Les formules payantes ne servent que si tu veux aller plus loin.",
  btn(AIRDNA, 'Essayer AirDNA gratuitement'),
  "Lien affilié : si tu prends une formule payante via ce lien, AirDNA me verse une commission, sans aucun surcoût pour toi. <a href=\"/partenaires/airdna\" style=\"color:#004c3f\">Ce que ça coûte et les limites</a>.")

const airdnaVous = box('airdna-vous',
  "<strong>Essayer AirDNA :</strong> créez un compte gratuit pour voir l'occupation, le prix moyen et la saisonnalité de votre ville, et tester une adresse dans le Rentalizer. Les formules payantes ne servent que pour aller plus loin.",
  btn(AIRDNA, 'Essayer AirDNA gratuitement'),
  "Lien affilié : si vous prenez une formule payante via ce lien, AirDNA me verse une commission, sans aucun surcoût pour vous. <a href=\"/partenaires/airdna\" style=\"color:#004c3f\">Ce que ça coûte et les limites</a>.")

const indyTu = box('indy-tu',
  "<strong>Ta compta LMNP avec Indy :</strong> offre gratuite (suivi, facture électronique en plateforme agréée), puis offre LMNP avec amortissements et liasse 2031 télétransmise. <strong>Premier mois offert</strong>, sans engagement, avec ce lien.",
  btn(INDY, 'Essayer Indy gratuitement'),
  "Lien affilié : si tu t'inscris via ce lien, Indy me verse une commission, sans aucun surcoût pour toi (tu as au contraire ton premier mois offert). <a href=\"/blog/indy-lmnp-location-courte-duree-avis-2026\" style=\"color:#004c3f\">Lire mon avis complet sur Indy, limites comprises</a>.")

const jd2mTu = box('jd2m-tu',
  "<strong>Tu préfères être accompagné ?</strong> JD2M (Jedeclaremonmeuble.com) ne fait que de la comptabilité LMNP : logiciel guidé avec des conseillers spécialisés, ou offre où un expert-comptable établit et télédéclare ta liasse. À partir de 299 € TTC par an d'après les relevés d'octobre 2026 (grille officielle à vérifier), frais déductibles au réel.",
  btn(JD2M, 'Voir les offres JD2M'),
  "Lien affilié : si tu souscris via ce lien, JD2M me verse une commission, sans aucun surcoût pour toi. <a href=\"/partenaires/jd2m\" style=\"color:#004c3f\">Voir l'offre JD2M en détail, limites comprises</a>.")

// JD2M, article LMNP 2027 (19/12/2026) : lien de suivi demandé par JD2M (e-mail Affilae d'Amandine) vers leur page LMNP 2027, sans prix
const JD2M_2027 = 'https://www.jedeclaremonmeuble.com/lmnp-2027/?utm_content=244&utm_source=affilae&utm_campaign=partenariat&ae=244'
const jd2m2027 = box('jd2m-2027',
  "<strong>Ton bien est-il concerné par le plafond ?</strong> JD2M (Jedeclaremonmeuble.com), spécialiste de la comptabilité LMNP, tient à jour une page sur le LMNP en 2027 avec ses propres calculs. À lire comme l'avis d'un professionnel du régime réel, qui vend ses services de comptabilité.",
  btn(JD2M_2027, 'Lire le point de JD2M'),
  "Lien affilié : si tu souscris via ce lien, JD2M me verse une commission, sans aucun surcoût pour toi. <a href=\"/partenaires/jd2m\" style=\"color:#004c3f\">Voir l'offre JD2M en détail, limites comprises</a>.")

// Keobiz : jamais de prix (sources contradictoires au 27/10/2026, « sur devis »)
const keobizNote = "Lien affilié : si tu deviens client via ce lien, Keobiz me verse une commission, sans aucun surcoût pour toi (tu as au contraire 1 mois offert). <a href=\"/partenaires/keobiz\" style=\"color:#004c3f\">Voir l'offre Keobiz en détail, limites comprises</a>."
const keobizTu = box('keobiz-tu',
  "<strong>Tu veux tout confier à un expert-comptable ?</strong> Keobiz est un cabinet d'expertise comptable avec une offre dédiée aux loueurs en meublé : amortissements, liasse et déclarations faits pour toi. Utile surtout si ton dossier est chargé : plusieurs logements, LMP, SCI ou société à côté. Sur devis, honoraires déductibles au réel, et <strong>1 mois offert</strong> avec ce lien.",
  btn(KEOBIZ, 'Demander un devis Keobiz'),
  keobizNote)
const keobizSociete = box('keobiz-societe',
  "<strong>Un expert-comptable pour ta société :</strong> Keobiz tient la comptabilité des conciergeries et des sociétés (bilan, TVA si tu y es soumis, déclarations), et peut suivre en même temps ta location meublée ou ta SCI. Un seul interlocuteur quand tes activités se croisent. Sur devis, <strong>1 mois offert</strong> avec ce lien.",
  btn(KEOBIZ, 'Demander un devis Keobiz'),
  keobizNote)

const indyVous = box('indy-vous',
  "<strong>Essayer Indy :</strong> offre gratuite à vie, puis offre LMNP avec amortissements et liasse 2031 télétransmise. <strong>Premier mois offert</strong>, sans engagement, avec ce lien.",
  btn(INDY, 'Essayer Indy gratuitement'),
  "Lien affilié : si vous vous inscrivez via ce lien, Indy me verse une commission, sans aucun surcoût pour vous (vous avez au contraire votre premier mois offert). Mon avis reste indépendant. <a href=\"/blog/indy-lmnp-location-courte-duree-avis-2026\" style=\"color:#004c3f\">Lire mon avis complet sur Indy</a>.")

const LP_MENTION = "Lien affilié : si tu passes par ce lien, LegalPlace me verse une commission, sans aucun surcoût pour toi. Si tu es à l'aise avec les formalités, tu peux aussi tout faire toi-même sur le guichet unique de l'INPI (gratuit pour une micro-entreprise)."
const legalplaceConciergerie = box('legalplace-conciergerie',
  "<strong>Créer ta structure en ligne :</strong> LegalPlace rédige et dépose les statuts de ta SASU ou SARL, ou crée ta micro-entreprise, et propose aussi la domiciliation si tu ne veux pas mettre ton adresse perso. Avec le <strong>code JASON15</strong>, tu as une réduction : saisis-le au moment du paiement.",
  btn(LP_SOCIETE, 'Créer ma société') + ' ' + btn(LP_MICRO, 'Créer ma micro-entreprise') + ' ' + btn(LP_DOMICILIATION, 'Domicilier mon entreprise'),
  LP_MENTION)
const legalplaceMenage = box('legalplace-menage',
  "<strong>Démarrer en micro-entreprise :</strong> LegalPlace s'occupe de la déclaration en ligne si tu préfères être guidé. Avec le <strong>code JASON15</strong>, tu as une réduction : saisis-le au moment du paiement.",
  btn(LP_MICRO, 'Créer ma micro-entreprise'),
  LP_MENTION)

// Les Tricolores (Affilae, numéro d'affilié 420, 13/12/2026) : domiciliation en ligne.
// Code GUIDHOTE11 (-11 %, créé par Les Tricolores le 23/12/2026) ; prix relevés sur
// lestricolores.fr en décembre 2026 (docs/claude/seo-partenaires.md).
const TRICOLORES = 'https://www.lestricolores.fr/?ae=420'
const TRICO_MENTION = 'Lien affilié : si tu souscris via ce lien, Les Tricolores me verse une commission, sans aucun surcoût pour toi. <a href="/code-promo-les-tricolores" style="color:inherit;text-decoration:underline">Conditions du code GUIDHOTE11</a>.'
const tricoloresTu = box('tricolores-tu',
  "<strong>Une adresse de siège sans donner la tienne :</strong> si tu crées ta société depuis chez toi, Les Tricolores domicilie ton entreprise à Paris ou dans une autre grande ville, dès 14,90 € HT par mois, avec un tarif fixe à vie. Ton courrier est scanné si tu veux. Avec le <strong>code GUIDHOTE11</strong>, tu as 11 % de réduction, en plus des 10 % du paiement annuel.",
  btn(TRICOLORES, 'Voir les adresses et les formules'),
  TRICO_MENTION)
const tricoloresParis = box('tricolores-paris',
  "<strong>Ton adresse à Paris avec 11 % de réduction :</strong> Les Tricolores domicilie ta société à Victor Hugo, Bastille, Parc Monceau ou Arc de Triomphe, dès 14,90 € HT par mois, sans frais de dossier et avec un tarif fixe à vie. Saisis le <strong>code GUIDHOTE11</strong> au paiement : -11 %, en plus des 10 % du paiement annuel.",
  btn(TRICOLORES, 'Domicilier mon entreprise à Paris'),
  TRICO_MENTION)

const tiimeTu = box('tiime-tu',
  "<strong>Facturer simplement avec Tiime :</strong> devis et factures illimités, factures électroniques conformes à la réforme (Tiime est plateforme agréée), le tout dans l'offre gratuite, sans carte bancaire. Le compte pro et les notes de frais sont dans les offres payantes.",
  btn(TIIME, 'Créer mon compte Tiime gratuit'),
  "Lien affilié : si tu t'inscris via ce lien, Tiime me verse une commission, sans aucun surcoût pour toi. Indy et Henrri sont d'autres options gratuites : <a href=\"/comparatif-indy-tiime-henrri\" style=\"color:#004c3f\">voir le comparatif</a>.")
const tiimeVous = box('tiime-vous',
  "<strong>Essayer Tiime :</strong> l'offre gratuite couvre les devis, les factures illimitées et la facture électronique (émission et réception), sans carte bancaire.",
  btn(TIIME, 'Créer un compte Tiime gratuit'),
  "Lien affilié : si vous vous inscrivez via ce lien, Tiime me verse une commission, sans aucun surcoût pour vous. Pour un LMNP au régime réel, Tiime ne suffit pas : voyez Indy ci-dessus.")

// Lodgify (code JASON15 du 01/10/2026) : articles sur la réservation directe
// qui n'avaient pas encore d'encadré (ceux qui en ont un : classe .aff-lodgify
// écrite à la main, ligne du code ajoutée dedans)
const LODGIFY_TRIAL = 'https://app.lodgify.com/signup/fr/?afmc=ui1'
const lodgifyTu = box('lodgify-tu',
  "<strong>Ton site de réservation directe avec Lodgify :</strong> un site à ton nom, relié à Airbnb, Booking.com et Vrbo, avec le paiement en ligne. Essai gratuit de 7 jours, puis <strong>-15 % avec le code JASON15</strong> en paiement annuel ou tous les 2 ans (formules Professional et Ultimate, jusqu'au 1er octobre 2027).",
  btn(LODGIFY_TRIAL, 'Essai gratuit 7 jours') + ' <a href="/partenaires/lodgify" style="display:inline-flex;align-items:center;gap:6px;font-weight:600;font-size:14px;padding:10px 16px;border-radius:9px;text-decoration:none;border:1px solid rgba(0,76,63,.3);color:#004c3f;background:#fff">Voir l\'offre partenaire</a>',
  "Lien affilié : si tu t'abonnes via ce lien, Lodgify me verse une commission, sans aucun surcoût pour toi (tu gardes la réduction). <a href=\"/code-promo-lodgify\" style=\"color:#004c3f\">Conditions du code JASON15</a>.")

// Brevo (partenariat PartnerStack du 06/10/2026) : 3 liens fournis par Brevo
// (e-mail marketing, plateforme, CRM). Commission sur chaque inscription.
const BREVO_EMAIL = 'https://get.brevo.com/ui6inugm9ub6'
const BREVO_CRM = 'https://get.brevo.com/z0u697ij3brq-5bwioc'
const brevoOffre = '<a href="/partenaires/brevo" style="display:inline-flex;align-items:center;gap:6px;font-weight:600;font-size:14px;padding:10px 16px;border-radius:9px;text-decoration:none;border:1px solid rgba(0,76,63,.3);color:#004c3f;background:#fff">Voir l\'offre partenaire</a>'
const brevoTu = box('brevo-tu',
  "<strong>Ta newsletter avec Brevo :</strong> offre gratuite à 300 e-mails par jour, contacts illimités, sans carte bancaire. Entreprise française, données hébergées en Europe, désabonnement géré tout seul. C'est l'outil de ma propre newsletter.",
  btn(BREVO_EMAIL, 'Créer mon compte Brevo gratuit') + ' ' + brevoOffre,
  "Lien affilié : si tu t'inscris via ce lien, Brevo me verse une commission, sans aucun surcoût pour toi. Rappel : seuls tes voyageurs venus en direct peuvent recevoir ta newsletter, jamais ceux d'Airbnb ou de Booking.com.")
const brevoCrm = box('brevo-crm',
  "<strong>Suivre tes propriétaires avec un CRM gratuit :</strong> Brevo propose un CRM gratuit (pipeline de prospects, tâches et rappels, contacts illimités, jusqu'à 50 opportunités ouvertes) et l'e-mailing dans le même outil, pour ta lettre aux propriétaires.",
  btn(BREVO_CRM, 'Essayer le CRM Brevo gratuit') + ' ' + brevoOffre,
  "Lien affilié : si tu t'inscris via ce lien, Brevo me verse une commission, sans aucun surcoût pour toi.")

// Sport Découverte : jamais présenté comme un gain pour l'hôte (il n'y en a pas)
const sportNote = "Lien affilié : Sport Découverte me verse une commission sur les réservations faites via ce lien, sans surcoût pour toi mais sans réduction non plus. Si tu mets ce lien dans ton livret, la commission est pour moi, pas pour toi. <a href=\"/partenaires/sport-decouverte\" style=\"color:#004c3f\">Voir ma présentation de Sport Découverte, limites comprises</a>."
const sportLocal = box('sport-local',
  "<strong>Pas de prestataire d'activités à démarcher près de chez toi ?</strong> Sport Découverte regroupe des activités de loisirs en France et en Belgique (sensations, nature, bien-être, sorties en famille), assurées par des prestataires partenaires. Pratique pour repérer ce qui existe autour du logement avant d'aller négocier en direct, ou pour compléter ta liste.",
  btn(SPORT_DECOUVERTE, 'Voir les activités autour du logement'),
  sportNote)
const sportLivret = box('sport-livret',
  "<strong>Une idée pour la partie « que faire autour » :</strong> parcours les activités proposées par Sport Découverte près de ton logement (sorties nature, sensations, bien-être, activités en famille) et garde les 3 ou 4 qui collent à tes voyageurs. Décris-les avec tes mots, à côté de tes adresses à toi.",
  btn(SPORT_DECOUVERTE, 'Voir les activités autour du logement'),
  sportNote)
const sportEquipe = box('sport-equipe',
  "<strong>Un cadeau de fin d'année pour ton équipe :</strong> un bon cadeau Sport Découverte (une activité au choix, valable 1 an à compter de l'achat) est un geste qui marque plus qu'une prime noyée dans la paie. Vérifie avant qu'il existe des activités près de chez la personne, et dis-lui de réserver sans attendre : une prolongation est payante.",
  btn(SPORT_DECOUVERTE, 'Voir les bons cadeaux'),
  "Lien affilié : Sport Découverte me verse une commission sur les achats faits via ce lien, sans surcoût pour toi mais sans réduction non plus. <a href=\"/partenaires/sport-decouverte\" style=\"color:#004c3f\">Voir ma présentation de Sport Découverte, limites comprises</a>.")

// [fichier, id, texte avant lequel insérer l'encadré, contenu]
const PLACEMENTS = [
  // comparatif-smoobu-hospitable : encadré intégré à la page depuis sa refonte (14/11/2026)
  ['blog/messagerie-unifiee-3-plateformes-tester/index.html', 'hospitable-tu', '<h2 class="art-h2">2. Smoobu : l\'option européenne complète</h2>', hospitableTu],
  ['blog/logiciels-conciergerie-comparatif-2026/index.html', 'hospitable-tu', '<h2 class="art-h2">2. Smoobu : l\'option européenne tout-en-un</h2>', hospitableTu],
  ['blog/hospitable-tarification-dynamique-incluse-pms-fin-outils-seuls/index.html', 'hospitable-tu', '<h2 class="art-h2">4. L\'automatisation au-delà du pricing', hospitableTu],
  ['blog/creer-conciergerie-airbnb-2025/index.html', 'legalplace-conciergerie', '<h2 class="art-h2">Étape 2 : Trouver ses premiers clients', legalplaceConciergerie],
  // Après LegalPlace (même ancre) : créer la société, puis qui tient la compta
  // Domiciliation : entre la création (LegalPlace) et l'expert-comptable (Keobiz), même ancre
  ['blog/creer-conciergerie-airbnb-2025/index.html', 'tricolores-tu', '<h2 class="art-h2">Étape 2 : Trouver ses premiers clients', tricoloresTu],
  ['blog/creer-conciergerie-airbnb-2025/index.html', 'keobiz-societe', '<h2 class="art-h2">Étape 2 : Trouver ses premiers clients', keobizSociete],
  ['blog/creer-societe-conciergerie-en-ligne-legalplace-2026/index.html', 'tricolores-tu', '<h2 class="art-h2">6. Juste après la création</h2>', tricoloresTu],
  ['blog/domiciliation-entreprise-paris-cfe/index.html', 'tricolores-paris', '<h2 class="art-h2">5. Les démarches, de la signature au Kbis</h2>', tricoloresParis],
  ['blog/devenir-prestataire-menage-airbnb-se-lancer/index.html', 'legalplace-menage', '<h2 class="art-h2">Fixer tes tarifs sans te brader', legalplaceMenage],
  ['comparatif-indy-tiime-henrri/index.html', 'indy-vous', '</section>\n\n<section id="tiime">', indyVous],
  ['comparatif-indy-tiime-henrri/index.html', 'tiime-vous', '</section>\n\n<section id="henrri">', tiimeVous],
  ['blog/devenir-prestataire-menage-airbnb-se-lancer/index.html', 'tiime-tu', '<h2 class="art-h2">Trouver tes premiers clients hôtes</h2>', tiimeTu],
  ['blog/creer-conciergerie-airbnb-2025/index.html', 'tiime-tu', '<h2 class="art-h2">Étape 5 : Le contrat de gestion</h2>', tiimeTu],
  ['blog/declarer-lmnp-sans-expert-comptable-decla-fr/index.html', 'indy-tu', '<h2 class="art-h2">5. Les limites : quand ce n\'est pas fait pour toi', indyTu],
  ['blog/regime-reel-vs-micro-bic-decision-2026/index.html', 'indy-tu', '<h2 class="art-h2">4. Comment basculer en régime réel', indyTu],
  // Après l'encadré Indy (même ancre, placé ensuite)
  ['blog/regime-reel-vs-micro-bic-decision-2026/index.html', 'jd2m-tu', '<h2 class="art-h2">4. Comment basculer en régime réel', jd2mTu],
  // Keobiz après Indy et JD2M (même ancre, placé ensuite)
  ['blog/regime-reel-vs-micro-bic-decision-2026/index.html', 'keobiz-tu', '<h2 class="art-h2">4. Comment basculer en régime réel', keobizTu],
  ['blog/lmnp-2027-meuble-tourisme-5-changements-amortissement-reel/index.html', 'jd2m-2027', '<h2 class="art-h2">Ce qu\'il faut retenir', jd2m2027],
  ['blog/declarer-lmnp-sans-expert-comptable-decla-fr/index.html', 'jd2m-tu', '<h2 class="art-h2">5. Les limites : quand ce n\'est pas fait pour toi', jd2mTu],
  ['blog/lmnp-vs-lmp-changement-2026-impact/index.html', 'indy-tu', '<h2 class="art-h2">4. Optimiser sa fiscalité LCD en 2026', indyTu],
  ['blog/lmnp-vs-lmp-changement-2026-impact/index.html', 'keobiz-tu', '<h2 class="art-h2">4. Optimiser sa fiscalité LCD en 2026', keobizTu],
  ['blog/cloture-comptable-lcd-2026-7-actions-avant-31-decembre/index.html', 'keobiz-tu', '<h2 class="art-h2">Passer à l\'action en novembre', keobizTu],
  ['blog/tva-location-courte-duree-2026/index.html', 'keobiz-societe', '<h2 class="art-h2">Sources', keobizSociete],
  ['blog/location-directe-pourquoi-saffranchir-plateformes/index.html', 'lodgify-tu', '<h2 class="art-h2">Ce que la location directe ne remplace pas (encore)</h2>', lodgifyTu],
  ['blog/fixer-prix-reservation-directe-location-courte-duree/index.html', 'lodgify-tu', '<h2 class="art-h2">Et pour les séjours longs en direct ?</h2>', lodgifyTu],
  ['blog/outils-gerer-location-courte-duree-2025/index.html', 'lodgify-tu', '<h2 class="art-h2">2. Le channel manager : des calendriers toujours à jour</h2>', lodgifyTu],
  ['blog/stripe-paiement-direct-lcd-mise-en-place/index.html', 'lodgify-tu', '<h2 class="art-h2">3. Paramétrage avancé</h2>', lodgifyTu],
  ['blog/email-marketing-newsletter-hote-lcd/index.html', 'brevo-tu', '<h2 class="art-h2">4. Mesurer et améliorer</h2>', brevoTu],
  ['blog/base-voyageurs-fideles-location-directe-durable/index.html', 'brevo-tu', '<h2 class="art-h2">Étape 5 : Activer le bouche-à-oreille</h2>', brevoTu],
  ['blog/basse-saison-location-courte-duree-strategies-reservations/index.html', 'brevo-tu', '<h2 class="art-h2">Ce qu\'il faut retenir</h2>', brevoTu],
  ['blog/creer-conciergerie-airbnb-2025/index.html', 'brevo-crm', '<h2 class="art-h2">Étape 5 : Le contrat de gestion</h2>', brevoCrm],
  ['blog/prospection-conciergerie-trouver-premier-mandat/index.html', 'brevo-crm', '<h2 class="art-h2">7. Programme de parrainage clients existants</h2>', brevoCrm],
  ['blog/scripts-check-out-automatique-lcd/index.html', 'brevo-tu', '<div class="art-cta-box"><p>Tu veux automatiser tous tes messages voyageurs', brevoTu],
  ['blog/modele-email-post-sejour-fideliser-voyageur/index.html', 'brevo-tu', '<div class="art-cta-box">', brevoTu],
  ['blog/premieres-reservations-directes-sans-audience-site-web/index.html', 'brevo-tu', '<h2 class="art-h2">Méthode 2 : Dépose ton annonce sur Driing</h2>', brevoTu],
  ['blog/blog-hote-lcd-strategie-trafic-organique/index.html', 'brevo-tu', '<div class="art-cta-box">', brevoTu],
  ['blog/mesurer-performance-canal-reservation-directe-kpi/index.html', 'brevo-tu', '<h2 class="art-h2">Indicateur 4 : Le taux de conversion des contacts directs</h2>', brevoTu],
  ['blog/scaler-conciergerie-5-30-mandats-process/index.html', 'brevo-crm', '<div class="art-cta-box">', brevoCrm],
  ['blog/airdna-mode-emploi-hote-lcd-debutant/index.html', 'airdna-tu', '<h2 class="art-h2">3. Identifier la concurrence directe</h2>', airdnaTu],
  ['comparatif-airdna-mashvisor/index.html', 'airdna-vous', '</section>\n\n<section id="verdict">', airdnaVous],
  ['blog/compte-bancaire-pro-hote-lcd-6-raisons-choisir-2026/index.html', 'shine-tu', '<ul class="art-ul"><li>Ouverture 100 % en ligne recommandée', shineTu],
  // Après l'encadré Shine (même ancre, placé ensuite : ordre stable à chaque relance)
  ['blog/compte-bancaire-pro-hote-lcd-6-raisons-choisir-2026/index.html', 'qonto-tu', '<ul class="art-ul"><li>Ouverture 100 % en ligne recommandée', qontoTu],
  ['blog/partenariats-locaux-hotes-lcd-restaurants-activites/index.html', 'sport-local', '<h2 class="art-h2">3. Boulangerie partenaire', sportLocal],
  ['blog/livret-accueil-digital-creer-location-courte-duree/index.html', 'sport-livret', '<h2 class="art-h2">Les outils pour créer ton livret digital', sportLivret],
  ['blog/equipe-menage-conciergerie-recruter-fideliser/index.html', 'sport-equipe', '<div class="art-cta-box"><p>Tu veux structurer ta conciergerie de A à Z', sportEquipe],
]

let n = 0
for (const [rel, id, anchor, html] of PLACEMENTS) {
  const file = path.join(ROOT, rel)
  let src = fs.readFileSync(file, 'utf8')
  src = src.replace(new RegExp(`<!-- AFF:${id}:START -->[\\s\\S]*?<!-- AFF:${id}:END -->\\n?`), '')
  const i = src.indexOf(anchor)
  if (i === -1) throw new Error(`Ancre introuvable dans ${rel} : ${anchor}`)
  src = src.slice(0, i) + html + src.slice(i)
  fs.writeFileSync(file, src)
  n++
}
console.log(`[inject-affiliate-boxes] ${n} encadrés injectés`)
