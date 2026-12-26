// Relance proposée à un pro qui a répondu (22/12/2026, Jason : « les 25
// photographes qui t'ont répondu, c'est toujours délicat, je suis un peu
// perdu »). Règles pures, testées : on lit le sens de la réponse (prix,
// question, accord, « plus tard », refus poli) et on propose un brouillon que
// Jason relit, modifie et envoie lui-même depuis sa boîte. Rien ne part tout seul.
// Vouvoiement (règle des e-mails de prospection), faits de l'offre du 06/12/2026.

import { classifyReply, replyNewText, type Audience } from './engine'

const SITE = 'https://guidhote.fr'
const INSCRIPTION: Partial<Record<Audience, string>> = {
  photographe: `${SITE}/annuaires/photographes/inscription?utm_source=prospection&utm_campaign=relance_photo`,
  menage: `${SITE}/annuaires/menage/inscription?utm_source=prospection&utm_campaign=relance_menage`,
  depannage: `${SITE}/annuaires/depannage/inscription?utm_source=prospection&utm_campaign=relance_depannage`,
}
/** Durée affichée par le formulaire (9 étapes) et ce qu'il exige : ne jamais promettre « deux minutes » (26/12/2026) */
const DUREE = 'Comptez une dizaine de minutes, avec votre SIRET et une photo de votre travail.'
const OFFRE = 'La fiche peut se créer gratuitement, et la première demande d’hôte est offerte. Les 20 premiers peuvent aussi prendre la formule complète à 39,98 € par an, bloqué à vie, au lieu de 79,98 €.'

/** Ce que disait le premier e-mail, repris quand on n'a pas de réponse écrite pour lui */
const CONTEXTE: Partial<Record<Audience, { besoin: string; qui: string }>> = {
  photographe: { besoin: 'les hôtes Airbnb que j’accompagne me demandent souvent qui appeler pour refaire leurs photos', qui: 'un photographe' },
  menage: { besoin: 'trouver une équipe de ménage fiable est le premier casse-tête des hôtes que j’accompagne', qui: 'une équipe de ménage' },
  depannage: { besoin: 'les hôtes que j’accompagne ne savent pas quel artisan appeler quand une panne tombe la veille d’une arrivée', qui: 'un dépanneur' },
}

/**
 * Réponse écrite d'après tout l'échange, gardée en base (migration 229).
 * Texte vide = il ne faut pas répondre, le conseil dit pourquoi.
 */
export interface PropositionEcrite { objet: string; texte: string; conseil: string | null; ecrit_le: string }

/** La réponse écrite, seulement si aucun message n'est arrivé ou parti depuis. */
export function propositionEcrite(p: unknown, dernierMessage: string | null | undefined): PropositionEcrite | null {
  const x = p as Partial<PropositionEcrite> | null
  if (!x || typeof x.texte !== 'string' || typeof x.objet !== 'string' || typeof x.ecrit_le !== 'string') return null
  const le = new Date(x.ecrit_le).getTime()
  if (!Number.isFinite(le) || (dernierMessage && new Date(dernierMessage).getTime() > le)) return null
  return { objet: x.objet, texte: x.texte, conseil: x.conseil ?? null, ecrit_le: x.ecrit_le }
}

export type SensReponse = 'stop' | 'prix' | 'question' | 'oui' | 'plus_tard' | 'non' | 'inconnu'

const fold = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')

/** Sens probable d'une réponse, à partir de son texte (vide = inconnu). */
export function sensReponse(texte: string | null | undefined): SensReponse {
  const t = fold(texte ?? '').replace(/\s+/g, ' ').trim()
  if (!t) return 'inconnu'
  if (classifyReply(texte ?? '') === 'stop') return 'stop'
  if (/\b(pas interess|non merci|ne suis pas|ne sommes pas|aucun interet|pas pour moi|pas (vraiment |forcement )?besoin|ne m.? ?int?e?ress?e? pas|pas donner suite)/.test(t)) return 'non'
  if (/\b(prix|tarif|combien|cout|payant|gratuit|abonnement|commission|€|euros?)\b/.test(t)) return 'prix'
  if (/\b(plus tard|pas le temps|rappel|en ce moment|actuellement|janvier|fevrier|printemps|apres les fetes|debut d.annee|l.an prochain)/.test(t)) return 'plus_tard'
  if (/\b(pourquoi pas|avec plaisir|volontiers|je veux bien|d.accord|ca m.interesse)\b/.test(t)) return 'oui'
  if (/\?|\bcomment\b|\bpourquoi\b|\bc.est quoi\b|\bqu.est.ce\b/.test(t)) return 'question'
  if (/\b(oui|ok|interess)/.test(t)) return 'oui'
  return 'inconnu'
}

export const SENS_LABEL: Record<SensReponse, string> = {
  stop: 'Ne plus écrire',
  prix: 'Demande le prix',
  question: 'Pose une question',
  oui: 'Plutôt partant',
  plus_tard: 'Plus tard',
  non: 'Refus poli',
  inconnu: 'Réponse à relire',
}

export interface RelanceInput {
  prenom: string | null
  audience: Audience
  ville: string | null
  texteReponse: string | null
  /** Objet du dernier e-mail envoyé, pour répondre dans le même fil */
  objet: string | null
  joursDepuisReponse: number | null
}

/** Brouillon de relance : objet et texte, à relire avant envoi. */
export function proposerRelance(i: RelanceInput): { sens: SensReponse; objet: string; texte: string; conseil: string } {
  const sens = sensReponse(i.texteReponse)
  const bonjour = `Bonjour${i.prenom ? ` ${i.prenom}` : ''},`
  const lien = INSCRIPTION[i.audience] ?? SITE
  const aVille = i.ville ? ` à ${i.ville}` : ''
  const objet = i.objet ? (/^re\s*:/i.test(i.objet) ? i.objet : `Re: ${i.objet}`) : 'Votre fiche sur Guidhôte'
  const ctx = CONTEXTE[i.audience]
  const rappelContexte = ctx ? `Je vous ai écrit parce que ${ctx.besoin}.` : 'Je vous ai écrit parce que j’accompagne des hôtes en location courte durée.'
  const concept = `${rappelContexte} J'ai donc créé Guidhôte : un hôte qui cherche ${ctx?.qui ?? 'un pro'}${aVille} y décrit son besoin, et vous contacte en direct. Il n'y a aucune commission, vous fixez vos tarifs.`
  const tard = (i.joursDepuisReponse ?? 0) > 7
  const excuse = tard ? 'Pardon pour le délai de ma réponse. ' : ''
  // La signature de la boîte s'ajoute à l'envoi
  const fin = 'Bonne journée,'

  let corps: string
  let conseil: string
  switch (sens) {
    case 'stop':
      return { sens, objet, texte: '', conseil: 'Il demande de ne plus recevoir d’e-mails : ne réponds pas, passe-le en « Désinscrit » dans Prospection.' }
    case 'prix':
      corps = `${excuse}Merci pour votre réponse. Pour le prix, c'est simple : ${OFFRE}\n\nIl n'y a aucune commission : les hôtes vous contactent en direct et vous fixez vos tarifs.\n\nLe lien pour créer la fiche : ${lien}\n\nSi vous préférez, je peux aussi vous appeler cinq minutes pour vous montrer une fiche. Quel moment vous arrange ?`
      conseil = 'Il demande le prix : réponds vite et simplement, puis propose un appel.'
      break
    case 'question':
      corps = `${excuse}Merci pour votre message.

${concept}

${OFFRE}

Le lien pour créer la fiche : ${lien}

Si vous préférez en parler, je peux vous appeler cinq minutes. Quel moment vous arrange ?`
      conseil = 'Il pose une question : vérifie que ce texte y répond bien.'
      break
    case 'oui':
      corps = `${excuse}Merci pour votre réponse. ${concept}

Voici le lien pour créer votre fiche : ${lien}\n\n${DUREE}\n\n${OFFRE}\n\nUne fois la fiche en ligne, dites-le-moi : je la relis avec vous pour qu'elle donne envie aux hôtes${aVille}.`
      conseil = 'Il est partant : réponds vite, tant qu’il y pense.'
      break
    case 'plus_tard':
      corps = `${excuse}Merci pour votre réponse, je comprends tout à fait. Je vous propose de revenir vers vous un peu plus tard.\n\nEn attendant, la fiche peut se créer gratuitement, le jour où vous le souhaitez : ${lien}`
      conseil = 'Il dit plus tard : envoie ce mot court, puis note un rappel à la date qu’il a donnée.'
      break
    case 'non':
      corps = `${excuse}Merci d'avoir pris le temps de me répondre, c'est noté. Je ne vous relancerai pas.\n\nSi un jour vous cherchez plus de clients parmi les hôtes${aVille}, la fiche reste gratuite : ${lien}`
      conseil = 'Refus poli : un merci court suffit, puis passe-le en « Pas intéressé ».'
      break
    default:
      corps = `${excuse}Merci pour votre réponse.

${concept}

${OFFRE}

Le lien pour créer la fiche : ${lien}

Voulez-vous qu'on en parle cinq minutes au téléphone ?`
      conseil = 'Texte général : relis sa réponse et vérifie que celle-ci convient.'
  }
  return { sens, objet, texte: `${bonjour}\n\n${corps}\n\n${fin}`, conseil }
}

/**
 * Rappel à un pro à qui Jason a déjà répondu, resté sans nouvelles (22/12/2026, Jason :
 * « j'ai répondu à tout le monde, refais encore un rappel, mais à checker »). Court,
 * dans le même fil, une seule fois : Jason le relit puis l'envoie d'un clic.
 */
export function proposerRappel(i: { prenom: string | null; audience: Audience; ville: string | null; objet: string | null; joursDepuisMaReponse: number | null }): { objet: string; texte: string } {
  const bonjour = `Bonjour${i.prenom ? ` ${i.prenom}` : ''},`
  const lien = INSCRIPTION[i.audience] ?? SITE
  const objet = i.objet ? (/^re\s*:/i.test(i.objet) ? i.objet : `Re: ${i.objet}`) : 'Votre fiche sur Guidhôte'
  const quand = (i.joursDepuisMaReponse ?? 0) >= 14 ? 'il y a quelques semaines' : 'il y a quelques jours'
  const aVille = i.ville ? ` à ${i.ville}` : ''
  const texte = `${bonjour}\n\nJe me permets de revenir vers vous après mon message d’${quand}.`
  return {
    objet,
    texte: `${texte}\n\nAvez-vous eu le temps d'y jeter un œil ? La fiche est gratuite, sans carte bancaire, et la première demande d'hôte${aVille} vous est offerte, avec ses coordonnées. ${DUREE}\n\nLe lien : ${lien}\n\nQuelque chose vous bloque ? Répondez-moi en une ligne, je regarde avec vous. Et si ce n'est pas le bon moment, dites-le-moi simplement, je ne vous relancerai pas.\n\nBonne journée,`,
  }
}

/** Lien Gmail qui ouvre un brouillon prêt (destinataire, objet, texte). */
export function lienGmail(to: string, objet: string, texte: string): string {
  return `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(to)}&su=${encodeURIComponent(objet)}&body=${encodeURIComponent(texte)}`
}

/** Recherche Gmail des échanges avec cette adresse. */
export function rechercheGmail(email: string): string {
  return `https://mail.google.com/mail/u/0/#search/${encodeURIComponent(`from:${email} OR to:${email}`)}`
}

/**
 * Extrait gardé d'une réponse : texte nouveau seulement (sans notre message
 * cité ni la ligne « Le … a écrit »), lignes vides resserrées, 1 200 caractères au plus.
 */
export function replyExcerpt(raw: string): string {
  const t = replyNewText(raw)
    .split(/\r?\n/)
    .filter(l => !/^(le|on) .{4,120}(a écrit|wrote)\s*:?\s*$/i.test(l.trim()))
    .join('\n')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
  return t.length > 1200 ? `${t.slice(0, 1200).trimEnd()}…` : t
}

/** Jours d'attente après la réponse de Jason avant de proposer un rappel */
export const RAPPEL_APRES_JOURS = 5
/** Jours sans nouvelles après le rappel avant de proposer de clore */
export const CLORE_APRES_JOURS = 10

export type EtatEchange = 'a_repondre' | 'rappel' | 'attente' | 'sans_nouvelles'

/**
 * Qui doit écrire (22/12/2026) : « à répondre » si le pro a écrit en dernier,
 * « rappel » si Jason a répondu il y a 5 jours ou plus sans nouvelles (une fois),
 * « sans nouvelles » 10 jours après le rappel, sinon « en attente ».
 */
export function etatEchange(c: { last_reply_at?: string | null; replied_at?: string | null; my_reply_at?: string | null; rappel_at?: string | null }, now = new Date()): EtatEchange {
  const lui = c.last_reply_at ?? c.replied_at ?? null
  const moi = c.my_reply_at ?? null
  if (!moi || (lui && lui > moi)) return 'a_repondre'
  const jours = (iso: string) => (now.getTime() - new Date(iso).getTime()) / 86_400_000
  if (c.rappel_at && (!lui || c.rappel_at > lui)) return jours(c.rappel_at) >= CLORE_APRES_JOURS ? 'sans_nouvelles' : 'attente'
  return jours(moi) >= RAPPEL_APRES_JOURS ? 'rappel' : 'attente'
}
