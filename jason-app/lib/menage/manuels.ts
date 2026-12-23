// Ménages notés à la main par une équipe (23/12/2026) : un jour précis, ou
// chaque semaine le même jour. Calcul pur, testé ; la table ne garde qu'une
// ligne par série (migration 20261223_231).

export interface MenageManuel {
  id: string; date: string; heure: string; hebdo: boolean
  fin: string | null; faits: string[] | null; exclus: string[] | null
}

const JOUR = 86_400_000
const ms = (d: string) => Date.parse(`${d}T00:00:00Z`)

/** Jours d'un ménage dans la période, bornes comprises */
export function joursManuels(m: MenageManuel, from: string, to: string): Array<{ date: string; done: boolean }> {
  const faits = new Set(m.faits ?? [])
  if (!m.hebdo) return m.date >= from && m.date <= to ? [{ date: m.date, done: faits.has(m.date) }] : []
  const exclus = new Set(m.exclus ?? [])
  const dernier = m.fin && m.fin < to ? m.fin : to
  // Premier jour de la série à partir du début de la période, sans remonter toute la série
  const sauts = Math.max(0, Math.ceil((ms(from) - ms(m.date)) / (7 * JOUR)))
  const out: Array<{ date: string; done: boolean }> = []
  for (let t = ms(m.date) + sauts * 7 * JOUR; t <= ms(dernier); t += 7 * JOUR) {
    const date = new Date(t).toISOString().slice(0, 10)
    if (!exclus.has(date)) out.push({ date, done: faits.has(date) })
  }
  return out
}

/** Ce jour appartient-il bien au ménage (contrôle avant d'écrire) ? */
export function estJourManuel(m: MenageManuel, date: string): boolean {
  return joursManuels(m, date, date).length === 1
}

export interface SaisieManuelle { date: string; heure: string; logement: string; client: string; adresse: string; hebdo: boolean }

/** Saisie nettoyée, ou le message à afficher */
export function verifierSaisie(s: SaisieManuelle): { ok: SaisieManuelle } | { error: string } {
  const net = (v: unknown, n: number) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, n)
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s.date) || Number.isNaN(ms(s.date))) return { error: 'Choisis le jour du ménage.' }
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(s.heure)) return { error: 'Choisis l’heure du ménage.' }
  const logement = net(s.logement, 120)
  if (!logement) return { error: 'Écris le nom du logement.' }
  return { ok: { date: s.date, heure: s.heure, logement, client: net(s.client, 120), adresse: net(s.adresse, 200), hebdo: !!s.hebdo } }
}
