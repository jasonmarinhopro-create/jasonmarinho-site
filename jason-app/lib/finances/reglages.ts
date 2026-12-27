// Réglages de Mes finances (table finances_reglages, migration 20261225_240) :
// ce que l'hôte écrit une seule fois. Lecture tolérante : une valeur absente
// ou abîmée est ignorée, jamais devinée.
import type { Canal } from './engine'

export interface ReglagesLogement {
  /** Coût d'un passage (ménage et linge), payé par l'hôte */
  menage?: number
  /** Prix d'achat du logement, pour la rentabilité */
  achat?: number
  /** Taxe de séjour : € par adulte et par nuit (logement classé) ou % du prix (non classé) */
  taxe?: number
  taxeMode?: 'euro' | 'pct'
  /** Prochaine date de reversement, écrite par l'hôte */
  taxeDate?: string
  /** Taxe reversée pour les séjours terminés jusqu'à ce jour */
  taxeReversee?: string
}

export interface Reglages {
  /** Taux gardé par chaque plateforme, en % du prix payé */
  taux: Partial<Record<Canal, number>>
  logements: Record<string, ReglagesLogement>
  /** Alertes fermées par l'hôte : elles ne reviennent pas */
  fermees: string[]
  /** Adultes par séjour en direct (id de la ligne), pour la taxe de séjour */
  adultes: Record<string, number>
}

/**
 * Taux de départ, modifiables par l'hôte. Airbnb : 15,5 % en frais uniques,
 * plus 20 % de TVA pour l'hôte sans numéro de TVA, soit 18,6 % (Jason,
 * 27/12/2026 : « 18,6 par défaut dans toute l'app »).
 * Booking : 15 %, le taux le plus courant en France. Vrbo et les autres : pas
 * de taux connu, la commission reste à écrire.
 */
export const TAUX_DEPART: Partial<Record<Canal, number>> = { airbnb: 18.6, booking: 15 }
/** Airbnb pour un hôte qui a un numéro de TVA */
export const AIRBNB_AVEC_TVA = 15.5
export const ADULTES_DEPART = 2
const MAX_FERMEES = 200, MAX_ADULTES = 400
const JOUR = /^\d{4}-\d{2}-\d{2}$/

const nombre = (v: unknown, min: number, max: number): number | undefined => {
  const n = typeof v === 'number' ? v : NaN
  return Number.isFinite(n) && n >= min && n <= max ? Math.round(n * 100) / 100 : undefined
}
const objet = (v: unknown): Record<string, unknown> => (v && typeof v === 'object' && !Array.isArray(v) ? v as Record<string, unknown> : {})

export function lireReglages(brut: unknown): Reglages {
  const b = objet(brut), out: Reglages = { taux: {}, logements: {}, fermees: [], adultes: {} }
  for (const c of ['airbnb', 'booking', 'vrbo', 'autre'] as const) {
    const n = nombre(objet(b.taux)[c], 0, 60)
    if (n !== undefined) out.taux[c] = n
  }
  for (const [id, v] of Object.entries(objet(b.logements))) {
    const o = objet(v), r: ReglagesLogement = {}
    const menage = nombre(o.menage, 0, 5000), achat = nombre(o.achat, 1000, 100_000_000), taxe = nombre(o.taxe, 0, 50)
    if (menage !== undefined) r.menage = menage
    if (achat !== undefined) r.achat = achat
    if (taxe !== undefined && taxe > 0) { r.taxe = taxe; r.taxeMode = o.taxeMode === 'pct' ? 'pct' : 'euro' }
    if (typeof o.taxeDate === 'string' && JOUR.test(o.taxeDate)) r.taxeDate = o.taxeDate
    if (typeof o.taxeReversee === 'string' && JOUR.test(o.taxeReversee)) r.taxeReversee = o.taxeReversee
    if (Object.keys(r).length) out.logements[id] = r
  }
  if (Array.isArray(b.fermees)) out.fermees = b.fermees.filter((x): x is string => typeof x === 'string' && x.length <= 120).slice(-MAX_FERMEES)
  for (const [id, v] of Object.entries(objet(b.adultes)).slice(-MAX_ADULTES)) {
    const n = nombre(v, 0, 30)
    if (n !== undefined) out.adultes[id] = Math.floor(n)
  }
  return out
}

export function tauxDe(r: Reglages, canal: Canal): number | null {
  if (canal === 'direct' || canal === 'driing') return 0
  return r.taux[canal] ?? TAUX_DEPART[canal] ?? null
}
