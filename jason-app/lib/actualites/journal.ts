// Le journal de l'hôte (page Actualités des hôtes, 24/12/2026, maquette validée
// par Jason) : composition à partir des actualités publiées. Pur et testé.
//
// Champs ajoutés par la migration 20261224_236 : `fait` (le texte sans le
// conseil), `action` (« Ce que tu fais »), `ville`, `sujet` (feuilleton : une
// seule nouvelle affichée, la plus récente, avec son histoire), `fiche` (fiche
// du Guide), `deadline_texte` et `deadline_note` (« Dates à retenir »).
// `summary` reste le texte complet : lettre, espaces des pros, favoris.

/** Nouvelles lisibles en formule gratuite */
export const NOUVELLES_GRATUITES = 3

export type Rubrique = 'Impôts' | 'Règles' | 'Plateformes' | 'Marché'
export const RUBRIQUES: Rubrique[] = ['Impôts', 'Règles', 'Plateformes', 'Marché']

const PAR_CATEGORIE: Record<string, Rubrique> = {
  fiscalite: 'Impôts',
  reglementation: 'Règles', juridique: 'Règles', communes: 'Règles', gites: 'Règles', 'chambres-hotes': 'Règles',
  plateformes: 'Plateformes', 'reservation-directe': 'Plateformes', driing: 'Plateformes',
}
export const rubriqueDe = (categorie: string): Rubrique => PAR_CATEGORIE[categorie] ?? 'Marché'

export interface Etape { id: string; date: string; titre: string }

export interface ActuBrute {
  id: string
  title: string
  summary: string
  source_url: string | null
  category: string
  published_at: string | null
  created_at: string
  is_pinned?: boolean | null
  deadline_date?: string | null
  fait?: string | null
  action?: string | null
  ville?: string | null
  sujet?: string | null
  fiche?: string | null
  deadline_texte?: string | null
  deadline_note?: string | null
  histoire?: Etape[]
}

export interface Nouvelle {
  id: string
  titre: string
  texte: string
  action: string | null
  rubrique: Rubrique
  date: string
  source: string | null
  taVille: boolean
  /** Étapes précédentes affichées (5 au plus) */
  histoire: Etape[]
  /** Toutes les actualités précédentes du même sujet : liens et favoris anciens */
  avant: string[]
  fiche: string | null
  /** Réservée aux abonnés : `texte` ne contient alors que la première phrase */
  ferme: boolean
}

export interface DateRetenue { id: string; date: string; texte: string; note: string | null }

const dateDe = (a: { published_at: string | null; created_at: string }) => a.published_at ?? a.created_at
const majuscule = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)

/** « Mise à jour : le Sénat… » → « Le Sénat… », « Mise à jour Nice : … » → « Nice : … » */
export const titreNet = (titre: string) => majuscule(titre.replace(/^mise à jour\s*:?\s*/i, '').trim()) || titre

/** Minuscules sans accents, tirets et apostrophes en espaces */
export const normaliser = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[-'’]/g, ' ').replace(/\s+/g, ' ').trim()

/**
 * Feuilletons, 1re étape (avant le tri des doublons, qui en retirerait) :
 * chaque actualité d'un `sujet` reçoit les étapes précédentes, de la plus
 * récente à la plus ancienne.
 */
export function annoterSujets<T extends ActuBrute>(liste: T[]): T[] {
  return liste.map(a => {
    if (!a.sujet) return a
    const histoire = liste.filter(b => b !== a && b.sujet === a.sujet && dateDe(b) < dateDe(a))
      .sort((x, y) => dateDe(y).localeCompare(dateDe(x)))
      .map(b => ({ id: b.id, date: dateDe(b), titre: titreNet(b.title) }))
    return { ...a, histoire }
  })
}

/** 2e étape, dans l'espace hôte : une seule actualité par `sujet`, la plus récente */
export function reunirSujets<T extends { sujet?: string | null; published_at: string | null; created_at: string }>(liste: T[]): T[] {
  const derniere = new Map<string, T>()
  for (const a of liste) if (a.sujet && (!derniere.has(a.sujet) || dateDe(a) > dateDe(derniere.get(a.sujet)!))) derniere.set(a.sujet, a)
  return liste.filter(a => !a.sujet || derniere.get(a.sujet) === a)
}

/** Première phrase, sans son point (« 83 600 € », « 15.5 » ne coupent pas) */
export function premierePhrase(texte: string): string {
  return texte.split(/(?<=[.!?])\s+(?=[A-ZÀ-Ý«])/)[0].replace(/\.$/, '')
}

/** Espaces insécables : « 4 m² », « 19 h », « ? » et « € » ne passent pas seuls à la ligne */
export const insecables = (s: string) => s.replace(/ ([?!:;»%€])/g, '\u00a0$1').replace(/« /g, '«\u00a0').replace(/(\d) (?=\d{3}(?!\d)|m²|h\b|m\b)/g, '$1\u00a0')

export const memeVille = (ville: string | null | undefined, adresses: string[]): boolean => {
  if (!ville?.trim()) return false
  const v = ` ${normaliser(ville)} `
  return adresses.some(a => ` ${normaliser(a).replace(/[^a-z0-9]+/g, ' ')} `.includes(v))
}

/**
 * Les nouvelles dans l'ordre du journal : les trois premières forment la une.
 * Gratuit : les 3 dernières (et celles déjà gardées) en entier, les autres sans
 * leur contenu, qui ne part jamais vers le navigateur. Abonné : une nouvelle de
 * sa ville de moins de 30 jours remonte juste après la grande nouvelle.
 */
export function composerJournal(liste: ActuBrute[], opts: { gratuit: boolean; gardees: Set<string>; adresses: string[]; maintenant: number }): Nouvelle[] {
  const { gratuit, gardees, adresses, maintenant } = opts
  const nouvelles = liste.map((a, i): Nouvelle => {
    const avant = (a.histoire ?? []).map(e => e.id)
    const ferme = gratuit && i >= NOUVELLES_GRATUITES && ![a.id, ...avant].some(id => gardees.has(id))
    const texte = a.fait?.trim() || a.summary
    return {
      id: a.id, titre: insecables(titreNet(a.title)), texte: insecables(ferme ? premierePhrase(texte) : texte),
      action: ferme || !a.action?.trim() ? null : insecables(a.action.trim()),
      rubrique: rubriqueDe(a.category), date: dateDe(a), source: ferme ? null : a.source_url,
      taVille: !gratuit && memeVille(a.ville, adresses), histoire: ferme ? [] : (a.histoire ?? []).slice(0, 5), avant, fiche: a.fiche ?? null, ferme,
    }
  })
  if (gratuit) return nouvelles
  if (nouvelles.slice(0, 3).some(n => n.taVille)) return nouvelles
  const i = nouvelles.findIndex(n => n.taVille && maintenant - Date.parse(n.date) < 30 * 86_400_000)
  if (i > 0) nouvelles.splice(1, 0, ...nouvelles.splice(i, 1))
  return nouvelles
}

/** Dates à retenir : à venir, propres à sa ville ou valables partout, 4 au plus */
export function datesARetenir(liste: ActuBrute[], adresses: string[], aujourdhui: string): DateRetenue[] {
  return liste
    .filter(a => a.deadline_date && a.deadline_date.slice(0, 10) >= aujourdhui && (!a.ville || memeVille(a.ville, adresses)))
    .sort((a, b) => a.deadline_date!.localeCompare(b.deadline_date!))
    .slice(0, 4)
    .map(a => ({ id: a.id, date: a.deadline_date!.slice(0, 10), texte: a.deadline_texte?.trim() || titreNet(a.title), note: a.deadline_note?.trim() || null }))
}

/** Mois présents dans la liste (« 2026-12 »), du plus récent au plus ancien, heure de Paris */
export const moisDe = (iso: string) => new Date(iso).toLocaleDateString('sv-SE', { timeZone: 'Europe/Paris' }).slice(0, 7)

/** Nom de site lisible d'une source */
export function siteDe(url: string | null): string | null {
  if (!url || !/^https?:\/\//.test(url)) return null
  try { return new URL(url).hostname.replace(/^www\./, '') } catch { return null }
}

/** Nom de code d'un feuilleton, à partir d'un titre */
export const codeSujet = (titre: string) => normaliser(titreNet(titre)).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60)

/** Champs facultatifs envoyés par la veille, vérifiés */
export function lireChamps(o: Record<string, unknown>) {
  const txt = (v: unknown, max: number) => (typeof v === 'string' && v.trim() ? v.trim().slice(0, max) : null)
  const d = txt(o.deadline_date, 10)
  const date = d && /^\d{4}-\d{2}-\d{2}$/.test(d) && !Number.isNaN(Date.parse(d)) ? d : null
  return {
    action: txt(o.action, 400), ville: txt(o.ville, 80), fiche: txt(o.fiche, 60),
    sujet: o.sujet ? codeSujet(String(o.sujet)) || null : null,
    deadline_date: date, deadline_texte: date ? txt(o.deadline_texte, 60) : null, deadline_note: date ? txt(o.deadline_note, 80) : null,
  }
}
