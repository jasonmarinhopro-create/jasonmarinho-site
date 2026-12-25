// Le journal de l'hôte (page Actualités des hôtes, 24/12/2026, maquette validée
// par Jason) : composition à partir des actualités publiées. Pur et testé.
//
// Champs ajoutés par la migration 20261224_236 : `fait` (le texte sans le
// conseil), `action` (« Ce que tu fais »), `ville`, `sujet` (feuilleton : une
// seule nouvelle affichée, la plus récente, avec son histoire), `fiche` (fiche
// du Guide), `deadline_texte` et `deadline_note` (« Dates à retenir »).
// `summary` reste le texte complet : lettre, espaces des pros, favoris.

import { lireDetail, sansMotSeul, type Detail, type DetailLu, type Pourquoi } from './detail'
import { datesFixes, type DateFixe } from './dates-fixes'

/** Nouvelles lisibles en formule gratuite */
export const NOUVELLES_GRATUITES = 3

export type Rubrique = 'Impôts' | 'Règles' | 'Plateformes' | 'Marché'
export const RUBRIQUES: Rubrique[] = ['Impôts', 'Règles', 'Plateformes', 'Marché']
/** Journal des pros (lib/actualites/journal-pro.ts) */
export type RubriquePro = 'Ton métier' | 'Chez tes clients' | 'Ton entreprise'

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
  /** Page de la nouvelle (lib/actualites/detail.ts, migration 20261224_239) */
  detail?: unknown
  histoire?: Etape[]
  /** Journal des pros : rubrique imposée, et nouvelle écrite pour les hôtes */
  rubrique?: RubriquePro
  pourHotes?: boolean
}

export interface Nouvelle {
  id: string
  titre: string
  texte: string
  action: string | null
  rubrique: Rubrique | RubriquePro
  /** Journal des pros : écrite pour les hôtes, leurs clients */
  pourHotes: boolean
  date: string
  source: string | null
  taVille: boolean
  /** Étapes précédentes affichées (5 au plus) */
  histoire: Etape[]
  /** Toutes les actualités précédentes du même sujet : liens et favoris anciens */
  avant: string[]
  fiche: string | null
  detail: Detail | null
  /** Date à venir liée à cette nouvelle : ses étapes toutes cochées la cochent aussi */
  echeance: string | null
  /** Réservée aux abonnés : `texte` ne contient alors que la première phrase */
  ferme: boolean
}

export interface DateRetenue {
  /** Clé de la coche : « date:<actualité> » ou « date:<code>-<année> » */
  cle: string
  date: string
  /** Jours restants (0 : aujourd'hui) */
  jours: number
  texte: string
  qui: string | null
  detail: Pourquoi
  /** Actualité à ouvrir, sinon page officielle */
  actu: string | null
  source: string | null
}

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

/** Espaces insécables : « 4 m² », « 19 h », « ? » et « € » ne passent pas seuls à la ligne, « 2026-2027 » ne se coupe pas */
export const insecables = (s: string) => s.replace(/ ([?!:;»%€])/g, '\u00a0$1').replace(/(\d)-(?=\d)/g, '$1\u2060-\u2060').replace(/« /g, '«\u00a0').replace(/(\d) (?=\d{3}(?!\d)|m²|h\b|m\b)/g, '$1\u00a0')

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
      rubrique: a.rubrique ?? rubriqueDe(a.category), pourHotes: !!a.pourHotes, date: dateDe(a), source: ferme ? null : a.source_url,
      taVille: !gratuit && memeVille(a.ville, adresses), histoire: ferme ? [] : (a.histoire ?? []).slice(0, 5), avant, fiche: a.fiche ?? null,
      detail: ferme ? null : soigner(lireDetail(a.detail)), echeance: ferme ? null : a.deadline_date?.slice(0, 10) ?? null, ferme,
    }
  })
  if (gratuit) return nouvelles
  if (nouvelles.slice(0, 3).some(n => n.taVille)) return nouvelles
  const i = nouvelles.findIndex(n => n.taVille && maintenant - Date.parse(n.date) < 30 * 86_400_000)
  if (i > 0) nouvelles.splice(1, 0, ...nouvelles.splice(i, 1))
  return nouvelles
}

/** Espaces insécables et dernier mot jamais seul, dans tous les textes de la page */
function soigner(lu: DetailLu | null): Detail | null {
  if (!lu) return null
  // Les versions des pros ne partent jamais vers le navigateur
  const { pros: _pros, ...d } = lu
  const t = (s: string) => sansMotSeul(insecables(s)), n = (s: string | null) => (s ? t(s) : null)
  return {
    ...d, accroche: n(d.accroche), oui: n(d.oui), non: n(d.non), etapes: d.etapes.map(t),
    chiffres: d.chiffres.map(c => ({ valeur: insecables(c.valeur).replace(/ /g, '\u00a0'), texte: t(c.texte) })),
    points: d.points.map(p => ({ ...p, titre: t(p.titre), texte: t(p.texte) })),
  }
}

const JOUR = 86_400_000
export const joursEntre = (de: string, a: string) => Math.round((Date.parse(`${a.slice(0, 10)}T00:00:00Z`) - Date.parse(`${de.slice(0, 10)}T00:00:00Z`)) / JOUR)

/** Au-delà, une date qui revient chaque année n'est montrée que s'il en manque */
const HORIZON_FIXES = 150
const DATES_MIN = 3

/**
 * Dates à retenir : celles des actualités (partout, ou sa ville), complétées par
 * celles qui reviennent chaque année. Une date annuelle déjà traitée par une
 * actualité (mêmes mots, à 3 jours près) ne s'affiche pas deux fois.
 */
export function datesARetenir(liste: ActuBrute[], adresses: string[], aujourdhui: string, annuelles: DateFixe[] = datesFixes(aujourdhui), min = DATES_MIN): DateRetenue[] {
  const t = (s: string) => sansMotSeul(insecables(s))
  const actus = liste
    .filter(a => a.deadline_date && a.deadline_date.slice(0, 10) >= aujourdhui && (!a.ville || memeVille(a.ville, adresses)))
    .map((a): DateRetenue => {
      const d = lireDetail(a.detail)?.date
      const date = a.deadline_date!.slice(0, 10)
      return {
        cle: `date:${a.id}`, date, jours: joursEntre(aujourdhui, date), texte: t(a.deadline_texte?.trim() || titreNet(a.title)), qui: a.deadline_note?.trim() ? t(a.deadline_note.trim()) : null,
        detail: { pourquoi: t(d?.pourquoi ?? `${premierePhrase(a.fait?.trim() || a.summary)}.`), risque: d?.risque ? t(d.risque) : null, aide: d?.aide ? t(d.aide) : null },
        actu: a.id, source: null,
      }
    })
  const fixes = annuelles
    .filter(f => !actus.some(a => Math.abs(joursEntre(a.date, f.date)) <= 3 && f.mots.every(m => normaliser(a.texte).split(' ').includes(m))))
    .map((f): DateRetenue => ({
      cle: `date:${f.cle}`, date: f.date, jours: joursEntre(aujourdhui, f.date), texte: t(f.texte), qui: t(f.qui),
      detail: { pourquoi: t(f.detail.pourquoi!), risque: t(f.detail.risque!), aide: t(f.detail.aide!) }, actu: null, source: f.source,
    }))
  const proches = [...actus, ...fixes.filter(f => f.jours <= HORIZON_FIXES)]
  const loin = fixes.filter(f => f.jours > HORIZON_FIXES).slice(0, Math.max(0, min - proches.length))
  return [...proches, ...loin].sort((a, b) => a.date.localeCompare(b.date)).slice(0, 8)
}

/** Clés enregistrées dans `journal_coches` : une date, l'étape d'une nouvelle, ou un réglage (rappels, Urssaf par trimestre) */
export const CLE_COCHE = /^(date:[a-z0-9-]{3,60}|etape:[0-9a-f-]{36}:[0-3]|rappel|urssaf-trimestre)$/
export const cleEtape = (id: string, k: number) => `etape:${id}:${k}`

/** Mois présents dans la liste (« 2026-12 »), du plus récent au plus ancien, heure de Paris */
export const moisDe = (iso: string) => new Date(iso).toLocaleDateString('sv-SE', { timeZone: 'Europe/Paris' }).slice(0, 7)

/** Nom de site lisible d'une source */
export function siteDe(url: string | null): string | null {
  if (!url || !/^https?:\/\//.test(url)) return null
  try { return new URL(url).hostname.replace(/^(www|entreprendre)\./, '') } catch { return null }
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
    detail: lireDetail(o.detail),
    deadline_date: date, deadline_texte: date ? txt(o.deadline_texte, 60) : null, deadline_note: date ? txt(o.deadline_note, 80) : null,
  }
}
