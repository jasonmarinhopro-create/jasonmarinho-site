// La page d'une nouvelle (24/12/2026, maquette validée par Jason) : chiffres
// clés, « Ça te concerne ? », « Ce qui change », étapes à cocher, et le pourquoi
// d'une date. Rangé dans `actualites.detail` (jsonb, migration 20261224_239),
// écrit par la veille du matin. Vérifié à l'écriture ET à la lecture : un champ
// mal formé est ignoré, la page s'affiche avec ce qui reste.
//
// Journal des pros (25/12/2026) : `message` = le message prêt à envoyer aux
// clients du pro ; `pros` = la même nouvelle racontée à un métier, quand elle
// est partagée avec les hôtes (lib/actualites/journal-pro.ts).

export type MetierJournal = 'photographe' | 'menage' | 'depannage'
export const METIERS_JOURNAL: MetierJournal[] = ['photographe', 'menage', 'depannage']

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
  message: string | null
}
/** Une nouvelle réécrite pour un métier : ce qui manque n'est pas affiché */
export interface VersionPro extends Detail { titre: string | null; texte: string | null; action: string | null; date_texte: string | null; date_note: string | null }
export interface DetailLu extends Detail { pros: Partial<Record<MetierJournal, VersionPro>> | null }

const txt = (v: unknown, max: number): string | null => (typeof v === 'string' && v.trim() ? v.trim().slice(0, max) : null)
const objet = (v: unknown): Record<string, unknown> => (v && typeof v === 'object' && !Array.isArray(v) ? v as Record<string, unknown> : {})
const liste = (v: unknown): unknown[] => (Array.isArray(v) ? v : [])

function lireBase(v: unknown): Detail {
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
    message: txt(o.message, 700),
  }
  return r
}

const rempli = (r: Detail) => !!(r.accroche || r.chiffres.length || r.points.length || r.oui || r.etapes.length || r.date || r.message)

function lirePros(v: unknown): DetailLu['pros'] {
  const o = objet(v), r: Partial<Record<MetierJournal, VersionPro>> = {}
  for (const m of METIERS_JOURNAL) {
    const p = objet(o[m]), base = lireBase(p)
    const plus = { titre: txt(p.titre, 120), texte: txt(p.texte, 500), action: txt(p.action, 400), date_texte: txt(p.date_texte, 60), date_note: txt(p.date_note, 80) }
    if (rempli(base) || plus.titre || plus.texte || plus.action) r[m] = { ...base, ...plus }
  }
  return Object.keys(r).length ? r : null
}

/** `null` si rien d'utilisable */
export function lireDetail(v: unknown): DetailLu | null {
  const base = lireBase(v), pros = lirePros(objet(v).pros)
  return rempli(base) || pros ? { ...base, pros } : null
}

/** Le dernier mot, s'il est court, reste avec celui d'avant : jamais seul sur sa ligne */
export const sansMotSeul = (s: string): string => s.replace(/ (\S{1,12})$/, '\u00a0$1')
