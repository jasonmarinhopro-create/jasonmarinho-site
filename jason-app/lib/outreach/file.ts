// « Une personne à la fois » (26/12/2026, Admin → Prospection) : la file des pros à
// qui Jason doit un mot. Règles pures, testées. L'ordre, ce qu'on propose de faire
// et l'action principale sont décidés ici ; rien ne part sans le clic de Jason.

import type { Audience } from './engine'
import { etatEchange, propositionEcrite, proposerRappel, proposerRelance, type SensReponse } from './relance'

export interface ProFile {
  id: string
  audience: Audience
  email: string | null
  prenom: string | null
  ville: string | null
  stage: string
  next_action_on: string | null
  replied_at: string | null
  last_reply_at?: string | null
  my_reply_at?: string | null
  rappel_at?: string | null
  reply_excerpt?: string | null
  reply_subject?: string | null
  proposition?: unknown
}

/** repondre : il a écrit en dernier. rappel : resté sans nouvelles. classer : ne rien envoyer. */
export type ActionFile = 'repondre' | 'rappel' | 'classer'

export interface ElementFile {
  id: string
  action: ActionFile
  sens: SensReponse
  objet: string
  texte: string
  conseil: string
  /** Texte écrit d'après tout l'échange (sinon modèle) */
  ecrit: boolean
  /** Depuis quand on attend (son message, ou la dernière réponse de Jason pour un rappel) */
  depuis: string
  /** Relances automatiques conseillées après la réponse (séquence « de l'intérêt à la fiche ») */
  suivi: boolean
}

/** Étiquette posée par « Plus tard » : effacée toute seule une fois le message envoyé */
export const PLUS_TARD = 'À reprendre dans la file'

const jours = (iso: string, now: Date) => Math.floor((now.getTime() - new Date(iso).getTime()) / 86_400_000)
const ms = (iso: string | null | undefined) => (iso ? new Date(iso).getTime() : 0)

/** Ce qu'il faut faire pour ce pro, null s'il n'y a rien à faire maintenant. */
export function elementFile(c: ProFile, today: string, now = new Date()): ElementFile | null {
  if (c.stage !== 'a_repondu' && c.stage !== 'interesse') return null
  if (c.next_action_on && c.next_action_on > today) return null
  const etat = etatEchange(c, now)
  if (etat !== 'a_repondre' && etat !== 'rappel') return null
  // « Intéressé » : les relances automatiques s'occupent de lui, pas de rappel en plus
  if (etat === 'rappel' && c.stage === 'interesse') return null
  const lui = c.last_reply_at ?? c.replied_at
  const depuis = (etat === 'rappel' ? c.my_reply_at : lui) ?? lui
  if (!depuis) return null

  const modele = proposerRelance({ prenom: c.prenom, audience: c.audience, ville: c.ville, texteReponse: c.reply_excerpt ?? null, objet: c.reply_subject ?? null, joursDepuisReponse: lui ? jours(lui, now) : null })
  const dernier = [lui, c.my_reply_at, c.rappel_at].filter((x): x is string => !!x).sort((a, b) => ms(a) - ms(b)).pop()
  const ecrite = propositionEcrite(c.proposition, dernier)
  const base = { id: c.id, sens: modele.sens, depuis }
  const refus = modele.sens === 'non' || modele.sens === 'stop'

  if (modele.sens === 'stop') return { ...base, action: 'classer', objet: '', texte: '', conseil: modele.conseil, ecrit: false, suivi: false }
  if (ecrite && !ecrite.texte.trim()) return { ...base, action: 'classer', objet: '', texte: '', conseil: ecrite.conseil ?? 'Il vaut mieux ne pas répondre.', ecrit: true, suivi: false }
  // Il a refusé et Jason lui a déjà répondu : un rappel serait de trop
  if (etat === 'rappel' && refus) return { ...base, action: 'classer', objet: '', texte: '', conseil: 'Il a décliné et tu lui as déjà répondu : pas de rappel, classe-le.', ecrit: false, suivi: false }
  if (etat === 'rappel') {
    const r = ecrite ?? proposerRappel({ prenom: c.prenom, audience: c.audience, ville: c.ville, objet: c.reply_subject ?? null, joursDepuisMaReponse: jours(depuis, now) })
    return { ...base, action: 'rappel', objet: r.objet, texte: r.texte, conseil: ecrite?.conseil ?? '', ecrit: !!ecrite, suivi: false }
  }
  const r = ecrite ?? modele
  return { ...base, action: 'repondre', objet: r.objet, texte: r.texte, conseil: r.conseil ?? '', ecrit: !!ecrite, suivi: modele.sens === 'oui' || modele.sens === 'prix' }
}

const RANG: Record<ActionFile, number> = { repondre: 0, rappel: 1, classer: 2 }
/** Dans les rappels : ceux qui étaient partants d'abord */
const CHAUD: Partial<Record<SensReponse, number>> = { oui: 0, prix: 1, question: 2 }

/** La file du jour : réponses (la plus ancienne d'abord), rappels (les plus partants d'abord), puis à classer. */
export function fileDuJour(contacts: ProFile[], today: string, now = new Date()): ElementFile[] {
  return contacts
    .map(c => elementFile(c, today, now))
    .filter((x): x is ElementFile => !!x)
    .sort((a, b) => RANG[a.action] - RANG[b.action]
      || (a.action === 'rappel' ? (CHAUD[a.sens] ?? 3) - (CHAUD[b.sens] ?? 3) : 0)
      || ms(a.depuis) - ms(b.depuis))
}

/** Mots de la carte verte, null quand il n'y a rien à faire. */
export function resumeFile(file: Pick<ElementFile, 'action'>[]): { total: number; repondre: number; rappel: number; classer: number; phrase: string } | null {
  if (!file.length) return null
  const n = (a: ActionFile) => file.filter(x => x.action === a).length
  const [repondre, rappel, classer] = [n('repondre'), n('rappel'), n('classer')]
  const mots = [
    repondre ? `${repondre} réponse${repondre > 1 ? 's' : ''}` : '',
    rappel ? `${rappel} rappel${rappel > 1 ? 's' : ''}` : '',
    classer ? `${classer} à classer` : '',
  ].filter(Boolean)
  const phrase = mots.length > 1 ? `${mots.slice(0, -1).join(', ')} et ${mots[mots.length - 1]}` : mots[0]
  return { total: file.length, repondre, rappel, classer, phrase }
}

/** Places par jour laissées aux réponses de Jason au-dessus des envois automatiques, sous la limite de la boîte (100). */
export const LIMITE_REPONSES = 90

/** Ce qu'on fait d'un pro une fois son message parti (ou sans message) : `proposition.puis` */
export type SuiteValidee = 'pas_interesse' | 'desinscrit'

/**
 * Textes validés d'avance (28/12/2026, Jason : « tu peux envoyer toutes les relances, je valide ») :
 * une proposition écrite d'après l'échange ET marquée `valide: true` peut partir sans clic, une seule
 * fois. Un modèle automatique, ou un texte non validé, ne part jamais d'ici.
 */
export function elementValide(c: ProFile, today: string, now = new Date()): (ElementFile & { puis: SuiteValidee | null }) | null {
  const p = c.proposition as { valide?: unknown; puis?: unknown } | null | undefined
  if (p?.valide !== true) return null
  const e = elementFile(c, today, now)
  if (!e?.ecrit) return null
  const puis = p.puis === 'pas_interesse' || p.puis === 'desinscrit' ? p.puis : null
  // Rien à envoyer et rien à classer : on laisse à Jason
  if (e.action === 'classer' && !puis) return null
  return { ...e, puis }
}
