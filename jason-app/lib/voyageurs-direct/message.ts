// Trouver des voyageurs : le message s'écrit à partir de la fiche du logement
// (25/12/2026). Rien n'est inventé : une information absente n'est pas citée.
// Vouvoiement, ce sont des voyageurs qui lisent. Pur, testé dans message.test.ts.
import { duAuCourt, moment, nuitsTexte, type Nuits } from './nuits'

export interface LogementMessage {
  nom: string
  type: string | null
  ville: string | null
  capacite: number | null
  chambres: number | null
  equipements: string[]
  prixDirect: number | null
  /** Lien de réservation en direct (Driing d'abord, sinon le site de l'hôte) */
  lien: string | null
  numero: string | null
}
export type Statut = 'particulier' | 'professionnel'
export type Style = 0 | 1 | 2

const NOM: Record<string, string> = {
  maison: 'Ma maison', villa: 'Ma villa', appartement: 'Mon appartement', studio: 'Mon studio', gite: 'Mon gîte', 'chambres-hotes': 'Ma chambre d’hôtes',
}
/** Ce qui donne envie, dans cet ordre ; le reste (télé, chauffage) ne se dit pas dans une annonce */
const ENVIE: Array<[string, string]> = [
  ['piscine', 'une piscine'], ['spa', 'un spa'], ['jacuzzi', 'un jacuzzi'], ['sauna', 'un sauna'], ['cheminee', 'une cheminée'],
  ['jardin', 'un jardin'], ['terrasse', 'une terrasse'], ['balcon', 'un balcon'], ['climatisation', 'la climatisation'], ['parking', 'un parking'],
]
const joinFr = (l: string[]) => (l.length > 1 ? `${l.slice(0, -1).join(', ')} et ${l[l.length - 1]}` : l[0] ?? '')

/** « 12 rue X, 21200 Beaune » → « Beaune ». null si l'adresse n'a pas de code postal. */
export function villeDeLAdresse(adresse: string | null | undefined): string | null {
  const m = (adresse ?? '').match(/\b\d{5}\s+([^,\d]+)/) ?? (adresse ?? '').match(/([^,\d]+?),?\s+\d{5}\s*(?:,|$)/)
  const v = m?.[1]?.replace(/\s*[-–]?\s*france\s*$/i, '').trim()
  if (!v || v.length < 2 || v.length > 40) return null
  return v === v.toUpperCase() || v === v.toLowerCase() ? v.toLowerCase().replace(/(^|[\s'’-])(\p{L})/gu, (_, a, b) => a + b.toUpperCase()) : v
}
const aVille = (v: string) => (/^le /i.test(v) ? `au ${v.slice(3)}` : /^les /i.test(v) ? `aux ${v.slice(4)}` : `à ${v}`)

export const nomDuLieu = (l: Pick<LogementMessage, 'type' | 'ville'>) => `${NOM[l.type ?? ''] ?? 'Mon logement'}${l.ville ? ` ${aVille(l.ville)}` : ''}`

export function libelleStyles(n: Nuits | null): [string, string, string] {
  const m = n ? moment(n) : 'escapade'
  return ['Simple', 'Dernière minute', m === 'semaine' ? 'En semaine' : m === 'weekend' ? 'Week-end' : 'Escapade']
}

/** Le message en morceaux : `cle` = ce que l'hôte vient de choisir, surligné à l'écran */
export function morceaux(l: LogementMessage, n: Nuits | null, style: Style, statut: Statut | null): Array<{ t: string; cle?: boolean }> {
  const lieu = nomDuLieu(l), bas = lieu.charAt(0).toLowerCase() + lieu.slice(1)
  const quand = n ? duAuCourt(n, true) : '(tes dates)'
  const soit = n ? `, soit ${nuitsTexte(n)}` : ''
  const m = n ? moment(n) : 'escapade'
  const envie = m === 'semaine' ? 'Envie d’une pause en semaine ?' : m === 'weekend' ? 'Envie d’un week-end ailleurs ?' : 'Envie de quelques jours ailleurs ?'
  const debut = style === 1 ? `Il reste des nuits libres dans ${bas} : ` : style === 2 ? `${envie} ${lieu} est libre ` : `${lieu} est libre `

  const pieces: string[] = []
  if (l.chambres) pieces.push(`${l.chambres} chambre${l.chambres > 1 ? 's' : ''}`)
  pieces.push(...ENVIE.filter(([k]) => l.equipements.includes(k)).slice(0, 3).map(([, t]) => t))
  const accueil = l.capacite ? `Jusqu’à ${l.capacite} personne${l.capacite > 1 ? 's' : ''}${pieces.length ? `, avec ${joinFr(pieces)}` : ''}.` : pieces.length ? `Sur place : ${joinFr(pieces)}.` : ''
  const prix = l.prixDirect ? `${String(l.prixDirect).replace('.', ',')} € la nuit.` : ''
  const corps = [accueil, prix].filter(Boolean).join(' ')
  const resa = l.lien ? `Photos et réservation en direct : ${l.lien}` : 'Pour réserver, écrivez-moi en message privé.'
  const legal = [statut ? `Annonce d’un ${statut}.` : '', l.numero ? `Enregistrement n° ${l.numero}` : ''].filter(Boolean).join(' ')

  return [
    { t: `Bonjour,\n\n${debut}` }, { t: quand, cle: true }, { t: `${soit}.${corps ? `\n\n${corps}` : ''}\n\n` },
    { t: resa, cle: true }, { t: legal ? `\n\n${legal}` : '' },
  ].filter(x => x.t)
}
export const message = (l: LogementMessage, n: Nuits | null, style: Style, statut: Statut | null) => morceaux(l, n, style, statut).map(x => x.t).join('')

/** « en janvier dernier », « en août 2024 » */
export function venuEn(depart: string, today: string): string {
  const mois = new Date(`${depart}T12:00:00Z`).toLocaleDateString('fr-FR', { month: 'long', timeZone: 'UTC' })
  const age = (Number(today.slice(0, 4)) - Number(depart.slice(0, 4))) * 12 + Number(today.slice(5, 7)) - Number(depart.slice(5, 7))
  return age <= 0 ? 'ce mois-ci' : age < 12 ? `en ${mois} dernier` : `en ${mois} ${depart.slice(0, 4)}`
}

/** Message à un ancien voyageur : toujours avec la possibilité de refuser les suivants */
export function messageAncien(prenom: string, sejour: { logement: string | null; depart: string }, l: Pick<LogementMessage, 'nom' | 'lien'>, n: Nuits | null, today: string): string {
  const chez = sejour.logement ? ` (${sejour.logement})` : ''
  const meme = !l.nom || (!!sejour.logement && sejour.logement.trim().toLowerCase() === l.nom.trim().toLowerCase())
  const libre = n ? `${meme ? 'Le logement' : `« ${l.nom} »`} est libre ${duAuCourt(n, true)}, si l’envie vous prend de revenir.` : 'Si l’envie vous prend de revenir, dites-moi vos dates.'
  const resa = l.lien ? `Pour réserver directement avec moi : ${l.lien}` : 'Pour réserver, répondez simplement à ce message.'
  return `Bonjour ${prenom},\n\nJ’ai eu plaisir à vous accueillir${chez} ${venuEn(sejour.depart, today)}. ${libre}\n\n${resa}\n\nSi vous préférez que je ne vous écrive plus, dites-le-moi simplement.`
}

/** Lien donné par l'hôte : https seulement, jamais une plateforme à commission */
export function lienPropre(brut: string): { lien: string; driing: boolean } | { erreur: string } {
  const s = brut.trim()
  let u: URL
  try { u = new URL(/^https?:\/\//i.test(s) ? s : `https://${s}`) } catch { return { erreur: 'Ce lien ne semble pas complet.' } }
  if (!/^https?:$/.test(u.protocol) || !/\.[a-z]{2,}$/i.test(u.hostname) || s.length > 500 || /\s/.test(s)) return { erreur: 'Ce lien ne semble pas complet.' }
  if (/(^|\.)(airbnb|booking|abritel|vrbo|expedia)\./i.test(u.hostname)) return { erreur: 'Ce lien mène à une plateforme à commission. Mets ta page de réservation en direct, ou choisis « Par message privé ».' }
  return { lien: u.toString(), driing: /(^|\.)driing\.co$/i.test(u.hostname) }
}
