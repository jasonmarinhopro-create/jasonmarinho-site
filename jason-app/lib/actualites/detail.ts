// La page d'une nouvelle (24/12/2026, maquette validée par Jason) : chiffres
// clés, « Ça te concerne ? », « Ce qui change », étapes à cocher, et le pourquoi
// d'une date. Rangé dans `actualites.detail` (jsonb, migration 20261224_239),
// écrit par la veille du matin. Vérifié à l'écriture ET à la lecture : un champ
// mal formé est ignoré, la page s'affiche avec ce qui reste.

/** Pictogrammes permis dans « Ce qui change » (dessinés par ArticleView) */
export const ICONES = ['horloge', 'argent', 'maison', 'menage', 'document', 'loi', 'attente', 'hausse', 'baisse', 'question', 'alerte', 'calendrier', 'voyageurs', 'interdit', 'lieu', 'ok'] as const
export type Icone = typeof ICONES[number]

export interface Chiffre { valeur: string; texte: string }
export interface Point { titre: string; texte: string; icone: Icone }
export interface Pourquoi { pourquoi: string | null; risque: string | null; aide: string | null }
export interface Detail {
  accroche: string | null
  chiffres: Chiffre[]
  /** Les deux chiffres sont un avant et un après */
  evolution: boolean
  points: Point[]
  oui: string | null
  non: string | null
  etapes: string[]
  date: Pourquoi | null
}

const txt = (v: unknown, max: number): string | null => (typeof v === 'string' && v.trim() ? v.trim().slice(0, max) : null)
const objet = (v: unknown): Record<string, unknown> => (v && typeof v === 'object' && !Array.isArray(v) ? v as Record<string, unknown> : {})
const liste = (v: unknown): unknown[] => (Array.isArray(v) ? v : [])

/** `null` si rien d'utilisable */
export function lireDetail(v: unknown): Detail | null {
  const o = objet(v), d = objet(o.date)
  const chiffres = liste(o.chiffres).map(objet).map(c => ({ valeur: txt(c.valeur, 12), texte: txt(c.texte, 60) }))
    .filter((c): c is Chiffre => !!c.valeur && !!c.texte).slice(0, 2)
  const points = liste(o.points).map(objet).map(p => ({
    titre: txt(p.titre, 80), texte: txt(p.texte, 320), icone: (ICONES as readonly unknown[]).includes(p.icone) ? p.icone as Icone : 'ok' as Icone,
  })).filter((p): p is Point => !!p.titre && !!p.texte).slice(0, 4)
  const etapes = liste(o.etapes).map(e => txt(e, 160)).filter((e): e is string => !!e).slice(0, 4)
  const date = { pourquoi: txt(d.pourquoi, 240), risque: txt(d.risque, 240), aide: txt(d.aide, 240) }
  const r: Detail = {
    accroche: txt(o.accroche, 240), chiffres, evolution: o.evolution === true && chiffres.length === 2, points,
    oui: txt(o.oui, 160), non: txt(o.non, 160), etapes, date: date.pourquoi || date.risque || date.aide ? date : null,
  }
  return r.accroche || chiffres.length || points.length || r.oui || etapes.length || r.date ? r : null
}

/** Le dernier mot, s'il est court, reste avec celui d'avant : jamais seul sur sa ligne */
export const sansMotSeul = (s: string): string => s.replace(/ (\S{1,12})$/, '\u00a0$1')
