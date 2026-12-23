// Les 5 messages de base (24/12/2026, maquette validée par Jason) : courts,
// rangés en blocs, sans emoji, au vouvoiement (ils partent aux voyageurs).
// L'hôte les change dans « Mes textes » (table message_textes, migration 234).
import type { MomentKey } from './sequence'

export type Langue = 'fr' | 'en' | 'pt'
export const LANGUES: { key: Langue; nom: string }[] = [{ key: 'fr', nom: 'français' }, { key: 'en', nom: 'anglais' }, { key: 'pt', nom: 'portugais' }]

/** Une ligne de message_textes : un des 5 messages réécrit, ou un message ajouté (`perso-…`) */
export interface TexteHote {
  cle: string
  titre: string | null
  contenu: string | null
  contenu_en: string | null
  contenu_pt: string | null
  note: string | null
  /** Messages ajoutés : jour d'envoi. null = « quand j'en ai besoin » */
  ancrage: 'arrivee' | 'depart' | null
  decalage: number | null
  actif: boolean
}
export const TEXTE_COLS = 'cle, titre, contenu, contenu_en, contenu_pt, note, ancrage, decalage, actif'

const PERSO = /^perso-[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/
export const estPerso = (cle: string) => PERSO.test(cle)

export const TEXTES: Record<MomentKey, { fr: string; en: string }> = {
  'avant-arrivee': {
    fr: "Bonjour [Prénom],\n\nVotre séjour approche ! Je vous attends [Jour d'arrivée], à partir de [Heure d'arrivée].\n\nÀ quelle heure pensez-vous arriver ?\n\n[Prénom hôte]",
    en: "Hi [Prénom],\n\nYour stay is coming up! I look forward to welcoming you on [Jour d'arrivée], from [Heure d'arrivée].\n\nWhat time do you expect to arrive?\n\n[Prénom hôte]",
  },
  'veille-arrivee': {
    fr: "Bonjour [Prénom],\n\nTout est prêt pour demain.\n\nAdresse\n[Adresse]\n\nPour entrer, dès [Heure d'arrivée]\n[Comment on entre]\n\nWi-Fi\nRéseau [Nom réseau], mot de passe [Mot de passe]\n\nUn souci sur place ? Écrivez-moi ici.\n\nBonne route,\n[Prénom hôte]",
    en: "Hi [Prénom],\n\nEverything is ready for tomorrow.\n\nAddress\n[Adresse]\n\nGetting in, from [Heure d'arrivée]\n[Comment on entre]\n\nWi-Fi\nNetwork [Nom réseau], password [Mot de passe]\n\nAny problem? Just message me here.\n\nSafe travels,\n[Prénom hôte]",
  },
  arrivee: {
    fr: "Bonjour [Prénom],\n\nVous êtes bien installés ? S'il manque quelque chose, dites-le-moi, je m'en occupe.\n\n[Prénom hôte]",
    en: "Hi [Prénom],\n\nHave you settled in well? If anything is missing, let me know and I'll take care of it.\n\n[Prénom hôte]",
  },
  'veille-depart': {
    fr: "Bonjour [Prénom],\n\nVotre départ est prévu demain avant [Heure départ].\n\nAvant de partir :\n1. Fermez les fenêtres\n2. Descendez les poubelles\n3. Remettez les clés là où vous les avez trouvées\n\nMerci et bon retour,\n[Prénom hôte]",
    en: "Hi [Prénom],\n\nYour check-out is tomorrow before [Heure départ].\n\nBefore you leave:\n1. Close the windows\n2. Take out the bins\n3. Put the keys back where you found them\n\nThank you and safe travels,\n[Prénom hôte]",
  },
  avis: {
    fr: "Bonjour [Prénom],\n\nMerci pour votre séjour, j'espère que vous êtes bien rentrés.\n\nSi vous avez une minute, dites-moi ce que vous en avez pensé [Où laisser un avis]. Ça m'aide beaucoup.\n\nÀ bientôt,\n[Prénom hôte]",
    en: "Hi [Prénom],\n\nThank you for your stay, I hope you got home safely.\n\nIf you have a minute, please tell me what you thought [Où laisser un avis]. It helps me a lot.\n\nSee you soon,\n[Prénom hôte]",
  },
}

/** Quand part un message ajouté. `''` = quand l'hôte en a besoin */
export const QUANDS: { v: string; label: string }[] = [
  { v: '', label: "Quand j'en ai besoin" },
  { v: 'arrivee:-7', label: "Une semaine avant l'arrivée" },
  { v: 'arrivee:-3', label: "3 jours avant l'arrivée" },
  { v: 'arrivee:-1', label: "La veille de l'arrivée" },
  { v: 'arrivee:0', label: "Le jour de l'arrivée" },
  { v: 'arrivee:1', label: "Le lendemain de l'arrivée" },
  { v: 'depart:-1', label: 'La veille du départ' },
  { v: 'depart:0', label: 'Le jour du départ' },
  { v: 'depart:1', label: 'Le lendemain du départ' },
  { v: 'depart:7', label: 'Une semaine après le départ' },
]
export const quandDe = (t: Pick<TexteHote, 'ancrage' | 'decalage'>) => t.ancrage && t.decalage !== null ? `${t.ancrage}:${t.decalage}` : ''
export const quandLabel = (v: string) => QUANDS.find(q => q.v === v)?.label ?? QUANDS[0].label
export function lireQuand(v: string): Pick<TexteHote, 'ancrage' | 'decalage'> {
  if (!v || !QUANDS.some(q => q.v === v)) return { ancrage: null, decalage: null }
  const [a, d] = v.split(':')
  return { ancrage: a as 'arrivee' | 'depart', decalage: Number(d) }
}

/** Idées proposées quand l'hôte ajoute un message */
export const IDEES: { titre: string; quand: string; texte: string }[] = [
  { titre: 'Message vide', quand: '', texte: 'Bonjour [Prénom],\n\n\n\n[Prénom hôte]' },
  { titre: 'Des nouvelles du séjour', quand: 'arrivee:1', texte: "Bonjour [Prénom],\n\nVotre première nuit s'est bien passée ? S'il y a quoi que ce soit à améliorer, dites-le-moi maintenant, je m'en occupe.\n\n[Prénom hôte]" },
  { titre: 'Où se garer', quand: 'arrivee:-1', texte: "Bonjour [Prénom],\n\nSi vous venez en voiture, voici où vous garer :\n[Parking]\n\nÀ demain,\n[Prénom hôte]" },
  { titre: 'Mes bonnes adresses', quand: 'arrivee:0', texte: "Bonjour [Prénom],\n\nPour ce soir ou demain, voici un endroit que j'aime bien près du logement :\n[Restaurant]\n\nBon séjour,\n[Prénom hôte]" },
  { titre: 'Rappel du calme', quand: '', texte: "Bonjour [Prénom],\n\nUn petit rappel : le voisinage est calme le soir. Merci de baisser le son après 22 h.\n\nMerci de votre compréhension,\n[Prénom hôte]" },
]

/** Infos que l'hôte peut ajouter dans un texte */
export const INFOS: { tag: string; nom: string }[] = [
  { tag: '[Prénom]', nom: 'Prénom du voyageur' }, { tag: "[Jour d'arrivée]", nom: "Jour d'arrivée" }, { tag: '[Jour de départ]', nom: 'Jour de départ' },
  { tag: "[Heure d'arrivée]", nom: "Heure d'arrivée" }, { tag: '[Heure départ]', nom: 'Heure de départ' }, { tag: '[Nom logement]', nom: 'Nom du logement' },
  { tag: '[Adresse]', nom: 'Adresse' }, { tag: '[Comment on entre]', nom: 'Comment on entre' }, { tag: '[Nom réseau]', nom: 'Nom du Wi-Fi' },
  { tag: '[Mot de passe]', nom: 'Mot de passe du Wi-Fi' }, { tag: '[Parking]', nom: 'Parking' }, { tag: '[Poubelles]', nom: 'Poubelles' }, { tag: '[Restaurant]', nom: 'Restaurant conseillé' }, { tag: '[Prénom hôte]', nom: 'Ton prénom' },
]
export const nomInfo = (tag: string) => INFOS.find(x => x.tag.toLowerCase() === tag.toLowerCase())?.nom ?? tag.slice(1, -1)

/** Textes du catalogue : sans emoji ni tiret cadratin, fins de ligne simples */
export function nettoyer(t: string): string {
  return t.replace(/\r\n?/g, '\n').replace(/[\p{Extended_Pictographic}\u{1F3FB}-\u{1F3FF}]\uFE0F?(\u200D\p{Extended_Pictographic}\uFE0F?)*[ \t]?/gu, '')
    .replace(/\s+—\s+/g, ', ').replace(/[ \t]+$/gm, '').trim()
}
