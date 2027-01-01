// Calendrier des publications automatiques, côté app (02/01/2027). Copie des
// créneaux de scripts/social/spec.mjs (test d'égalité à côté) : l'alerte de
// l'accueil Réseaux sociaux ne parle que d'un créneau réellement manqué.

export interface Creneau { type: 'post' | 'story' | 'threads' | 'linkedin'; quand: Date }

export const CRENEAUX: Array<{ type: Creneau['type']; jours: number[]; heure: number; minute: number }> = [
  { type: 'threads', jours: [1, 2, 3, 4, 5], heure: 7, minute: 30 },
  { type: 'linkedin', jours: [2, 3, 4], heure: 8, minute: 0 },
  { type: 'story', jours: [2, 4], heure: 11, minute: 0 },
  { type: 'post', jours: [1, 3, 5, 0], heure: 17, minute: 0 },
]
/** La routine dépose la veille vers 11 h 40 (Paris) : passé 13 h UTC, le créneau du lendemain est en retard. */
const DEPOT_LIMITE_UTC = 13
const JOUR = 86_400_000
const RESEAUX: Record<Creneau['type'], string[]> = { post: ['facebook', 'instagram'], story: ['facebook_story', 'instagram_story'], threads: ['threads'], linkedin: ['linkedin'] }

/** Créneaux prévus, des dernières 24 h aux prochaines 48 h, dont le dépôt devrait déjà être fait. */
export function creneauxAttendus(now: Date): Creneau[] {
  const t = now.getTime()
  const out: Creneau[] = []
  for (let j = -1; j <= 2; j++) {
    const minuit = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + j)
    for (const c of CRENEAUX) {
      if (!c.jours.includes(new Date(minuit).getUTCDay())) continue
      const quand = minuit + (c.heure * 60 + c.minute) * 60_000
      if (quand < t - JOUR || t < minuit - JOUR + DEPOT_LIMITE_UTC * 3_600_000) continue
      out.push({ type: c.type, quand: new Date(quand) })
    }
  }
  return out.sort((a, b) => a.quand.getTime() - b.quand.getTime())
}

/** Créneaux attendus sans aucune publication, programmée ou passée. */
export function creneauxManquants(posts: Array<{ status: string; scheduled_at: string | null; platforms: string[]; targets: Array<{ platform: string }> }>, now: Date): Creneau[] {
  return creneauxAttendus(now).filter(c => !posts.some(p => {
    if (!p.scheduled_at || p.status === 'draft') return false
    const d = new Date(p.scheduled_at)
    // Une story « Nouvelle demande » peut sortir le même jour : seule l'heure du créneau compte
    const proche = c.type === 'story' ? Math.abs(d.getTime() - c.quand.getTime()) <= 90 * 60_000 : d.toISOString().slice(0, 10) === c.quand.toISOString().slice(0, 10)
    return proche && [...p.platforms, ...p.targets.map(x => x.platform)].some(x => RESEAUX[c.type].includes(x))
  }))
}

const NOM: Record<Creneau['type'], string> = { post: 'le post Facebook et Instagram', story: 'la story', threads: 'le post Threads', linkedin: 'le post LinkedIn' }

export function texteManquant(c: Creneau, now: Date): string {
  const p = Object.fromEntries(new Intl.DateTimeFormat('fr-FR', { timeZone: 'Europe/Paris', weekday: 'long', day: 'numeric', hour: 'numeric', minute: '2-digit', hourCycle: 'h23' }).formatToParts(c.quand).map(x => [x.type, x.value]))
  const heure = `${Number(p.hour)} h${p.minute === '00' ? '' : ` ${p.minute}`}`
  return `Il manque ${NOM[c.type]} ${c.quand > now ? 'prévu' : 'qui devait partir'} ${p.weekday} ${p.day} à ${heure}`.replace('la story prévu', 'la story prévue')
}
