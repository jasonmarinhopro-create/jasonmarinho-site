// « Messages à envoyer » (08/12/2026, maquette validée par Jason) : à partir
// des réservations, l'app propose chaque jour le message de la séquence à
// envoyer à chaque voyageur. Calcul pur, testé dans sequence.test.ts.
//
// La séquence conseillée est prête dès l'inscription (aucune ligne en base) :
// l'hôte peut couper un moment ou choisir une autre version du message
// (table message_moments).

export type MomentKey = 'avant-arrivee' | 'veille-arrivee' | 'arrivee' | 'veille-depart' | 'avis'
export type Platform = 'airbnb' | 'booking' | 'vrbo' | 'direct'

export interface MomentDef {
  key: MomentKey
  label: string
  /** Quand il part, en clair */
  quand: string
  /** Jour d'envoi : décalage en jours depuis l'arrivée ou le départ */
  from: 'arrivee' | 'depart'
  offset: number
  /** Modèles du catalogue proposés avant le 24/12/2026, le 1er par défaut (textes déjà choisis par des hôtes) */
  titles: string[]
  /** Pour la demande d'avis : modèle par plateforme */
  byPlatform?: Partial<Record<Platform, string>>
}

export const MOMENTS: MomentDef[] = [
  { key: 'avant-arrivee', label: "Avant l'arrivée", quand: "3 jours avant l'arrivée", from: 'arrivee', offset: -3, titles: ['Message pré-arrivée J-3'] },
  { key: 'veille-arrivee', label: "Message d'arrivée", quand: "la veille de l'arrivée", from: 'arrivee', offset: -1, titles: ['Check-in Boîte à clés', 'Check-in Serrure connectée', 'Check-in Accueil physique'] },
  { key: 'arrivee', label: 'Tout va bien ?', quand: "le soir de l'arrivée", from: 'arrivee', offset: 0, titles: ['Bienvenue Court', 'Bienvenue Complet'] },
  { key: 'veille-depart', label: 'Consignes de départ', quand: 'la veille du départ', from: 'depart', offset: -1, titles: ['Check-out Standard', 'Check-out Flexible', 'Check-out Strict'] },
  {
    key: 'avis', label: 'Remerciement', quand: 'le lendemain du départ', from: 'depart', offset: 1,
    titles: ['Demande d\'avis J+1', 'Demande d\'avis Booking', 'Demande d\'avis Google'],
    byPlatform: { airbnb: 'Demande d\'avis J+1', booking: 'Demande d\'avis Booking', direct: 'Demande d\'avis Google' },
  },
]

export const MOMENT_BY_KEY = Object.fromEntries(MOMENTS.map(m => [m.key, m])) as Record<MomentKey, MomentDef>

export interface StayForMessages {
  /** Clé stable du séjour (voir stayKey) */
  key: string
  prenom: string | null
  logementNom: string
  dateArrivee: string
  dateDepart: string
  platform: Platform
  /** Contact connu : pour envoyer sans recopier */
  tel?: string | null
  email?: string | null
}

/** Message ajouté par l'hôte, avec son jour d'envoi */
export interface MomentPerso { key: string; from: 'arrivee' | 'depart'; offset: number }

export interface MomentSetting { moment: string; enabled: boolean; template_id: string | null }

export interface MessageItem {
  /** `${stay.key}|${moment}` */
  id: string
  /** Un des 5 moments, ou la clé d'un message ajouté (`perso-…`) */
  moment: string
  /** Jour d'envoi conseillé (YYYY-MM-DD) */
  date: string
  stay: StayForMessages
}

/** Clé stable d'un séjour : logement + date d'arrivée (même séjour vu par un contrat, un séjour ou le calendrier importé) */
export function stayKey(logementNom: string, dateArrivee: string): string {
  return `${logementNom.trim().toLowerCase().replace(/\s+/g, ' ')}|${dateArrivee}`
}

export function addDays(iso: string, n: number): string {
  const d = new Date(iso + 'T12:00:00Z')
  d.setUTCDate(d.getUTCDate() + n)
  return d.toISOString().slice(0, 10)
}

export function enabledMoments(settings: MomentSetting[]): MomentKey[] {
  const off = new Set(settings.filter(s => !s.enabled).map(s => s.moment))
  return MOMENTS.map(m => m.key).filter(k => !off.has(k))
}

/**
 * Messages à envoyer entre `today - lookback` et `today + horizon` jours.
 * - Un message avant l'arrivée n'est plus proposé une fois le voyageur arrivé.
 * - « Consignes de départ » est sauté quand il tombe le jour de l'arrivée ou
 *   avant (séjour d'une nuit) : le message d'arrivée suffit.
 * - Les messages déjà marqués envoyés sont retirés (comptés à part).
 * - Un message en retard cède la place au suivant s'il est déjà dû.
 */
export function messagesToSend(
  stays: StayForMessages[],
  moments: MomentKey[],
  sent: Set<string>,
  today: string,
  horizon = 7,
  lookback = 2,
  persos: MomentPerso[] = [],
): MessageItem[] {
  const min = addDays(today, -lookback)
  const max = addDays(today, horizon)
  const out: MessageItem[] = []
  for (const stay of stays) {
    if (!stay.dateArrivee || !stay.dateDepart || stay.dateDepart <= stay.dateArrivee) continue
    const forStay: MessageItem[] = []
    for (const m of [...moments.map(k => MOMENT_BY_KEY[k]), ...persos]) {
      const key: string = m.key
      const date = addDays(m.from === 'arrivee' ? stay.dateArrivee : stay.dateDepart, m.offset)
      if (date < min || date > max) continue
      if (m.from === 'arrivee' && m.offset < 0 && stay.dateArrivee < today) continue
      if (key === 'arrivee' && stay.dateArrivee < addDays(today, -1)) continue
      if (key === 'veille-depart' && (date <= stay.dateArrivee || stay.dateDepart < today)) continue
      // « Le lendemain de l'arrivée » n'a pas de sens pour une seule nuit
      if (m.from === 'arrivee' && m.offset > 0 && date >= stay.dateDepart) continue
      const id = `${stay.key}|${key}`
      if (sent.has(id)) continue
      forStay.push({ id, moment: key, date, stay })
    }
    // Un message en retard est remplacé par le suivant déjà dû (pas deux
    // messages d'un coup au même voyageur)
    forStay.sort((a, b) => a.date.localeCompare(b.date))
    forStay.forEach((it, i) => {
      const later = forStay.slice(i + 1).some(n => n.date <= today)
      if (!(it.date < today && later)) out.push(it)
    })
  }
  const order = new Map<string, number>(MOMENTS.map((m, i) => [m.key, i]))
  return out.sort((a, b) => a.date.localeCompare(b.date) || ((order.get(a.moment) ?? 9) - (order.get(b.moment) ?? 9)) || a.stay.logementNom.localeCompare(b.stay.logementNom))
}

/** Regroupe par jour, les jours passés (en retard) fondus dans aujourd'hui */
export function groupByDay(items: MessageItem[], today: string): Array<{ date: string; items: MessageItem[] }> {
  const map = new Map<string, MessageItem[]>()
  for (const it of items) {
    const d = it.date < today ? today : it.date
    if (!map.has(d)) map.set(d, [])
    map.get(d)!.push(it)
  }
  return [...map.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([date, items]) => ({ date, items }))
}

/** Titre du modèle à utiliser : choix de l'hôte, sinon celui de la plateforme, sinon le 1er */
export function defaultTitleFor(moment: MomentKey, platform: Platform): string {
  const m = MOMENT_BY_KEY[moment]
  return m.byPlatform?.[platform] ?? m.titles[0]
}

/** Où en est le séjour, en quelques mots (« arrive demain », « part aujourd'hui »…) */
export function stayStatus(stay: StayForMessages, today: string): string {
  const rel = (d: string) => {
    if (d === today) return 'aujourd’hui'
    if (d === addDays(today, 1)) return 'demain'
    if (d === addDays(today, -1)) return 'hier'
    const n = Math.round((Date.parse(d + 'T12:00:00Z') - Date.parse(today + 'T12:00:00Z')) / 86_400_000)
    return n > 0 ? `dans ${n} jours` : `il y a ${-n} jours`
  }
  if (stay.dateArrivee > today) return `arrive ${rel(stay.dateArrivee)}`
  if (stay.dateDepart > today) return stay.dateArrivee === today ? 'arrive aujourd’hui' : `part ${rel(stay.dateDepart)}`
  if (stay.dateDepart === today) return 'part aujourd’hui'
  return `départ ${rel(stay.dateDepart)}`
}
