// Rappels des messages pas encore envoyés (27/12/2026, Jason : « le message est
// toujours pas envoyé ») : ligne « À faire » de l'accueil et notifications du
// matin et du soir. Calcul pur, testé dans rappels.test.ts.
import { MOMENT_BY_KEY, enabledMoments, messagesToSend, stayStatus, type MessageItem, type MomentKey, type MomentPerso, type MomentSetting, type StayForMessages } from './sequence'

interface TexteAjoute { cle: string; titre?: string | null; actif?: boolean | null; ancrage?: 'arrivee' | 'depart' | null; decalage?: number | null }
export interface DonneesRappel { stays: StayForMessages[]; settings: MomentSetting[]; sent: string[]; textes: TexteAjoute[] }

/** Messages du jour et en retard, pas encore notés comme envoyés */
export function messagesDus(d: DonneesRappel, today: string): MessageItem[] {
  const persos: MomentPerso[] = d.textes.flatMap(t => t.cle.startsWith('perso-') && t.actif && t.ancrage && t.decalage !== null && t.decalage !== undefined
    ? [{ key: t.cle, from: t.ancrage, offset: t.decalage }] : [])
  return messagesToSend(d.stays, enabledMoments(d.settings), new Set(d.sent), today, 0, 2, persos)
}

/** « Tout va bien ? » part le soir de l'arrivée : jamais en retard dans la journée */
const duSoir = (i: MessageItem, today: string) => i.moment === 'arrivee' && i.date === today
const nom = (i: MessageItem) => i.stay.prenom ?? 'ton voyageur'
const titreDe = (i: MessageItem, textes: TexteAjoute[]) => MOMENT_BY_KEY[i.moment as MomentKey]?.label ?? textes.find(t => t.cle === i.moment)?.titre ?? 'Message'
const pl = (n: number) => (n > 1 ? 's' : '')

/** Ligne « À faire » de l'accueil (null = rien à envoyer) */
export function ligneAccueil(items: MessageItem[], textes: TexteAjoute[], today: string): { label: string; sub: string; retard: boolean } | null {
  if (!items.length) return null
  const retard = items.some(i => i.date < today)
  if (items.length === 1) {
    const i = items[0]
    return {
      label: retard ? `Message toujours pas envoyé à ${nom(i)}` : `Message à envoyer à ${nom(i)}`,
      sub: `${titreDe(i, textes)}, ${duSoir(i, today) ? 'ce soir' : stayStatus(i.stay, today)}`, retard,
    }
  }
  const noms = [...new Set(items.map(i => i.stay.prenom ?? i.stay.logementNom))]
  return { label: `${items.length} messages à envoyer`, sub: noms.slice(0, 2).join(', ') + (noms.length > 2 ? ` et ${noms.length - 2} autre${pl(noms.length - 2)}` : ''), retard }
}

export type Creneau = 'matin' | 'soir'
/** Heure de Paris : rien avant 8 h, rappel du soir à partir de 18 h */
export const creneauDe = (heure: number): Creneau | null => (heure < 8 ? null : heure < 18 ? 'matin' : 'soir')

/** Une seule notification par créneau, qui réunit tous les messages dus */
export function notificationRappel(items: MessageItem[], textes: TexteAjoute[], today: string, creneau: Creneau): { titre: string; corps: string; ids: string[] } | null {
  const l = creneau === 'matin' ? items.filter(i => !duSoir(i, today)) : items
  if (!l.length) return null
  const oublies = l.filter(i => i.date < today || (creneau === 'soir' && !duSoir(i, today)))
  const ids = l.map(i => i.id)
  if (l.length === 1) {
    const i = l[0]
    return {
      titre: oublies.length ? `Message toujours pas envoyé à ${nom(i)}` : creneau === 'soir' ? `Message à envoyer ce soir à ${nom(i)}` : `Message à envoyer à ${nom(i)}`,
      corps: `${titreDe(i, textes)} : ${i.stay.logementNom}, ${stayStatus(i.stay, today)}. Déjà envoyé ailleurs ? Note-le dans Mes messages et je ne te le rappelle plus.`, ids,
    }
  }
  return {
    titre: oublies.length === l.length ? `${l.length} messages toujours pas envoyés` : `${l.length} messages à envoyer`,
    corps: l.slice(0, 4).map(i => `${titreDe(i, textes)} (${i.stay.prenom ?? i.stay.logementNom})`).join(', ') + (l.length > 4 ? ` et ${l.length - 4} autre${pl(l.length - 4)}` : '') + '.', ids,
  }
}
