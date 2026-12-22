// Accueil des pros en grille (22/12/2026, maquettes validées par Jason) :
// calculs purs. Testé dans accueil.test.ts.
import { DEFAULT_DEROULE, type Etape, type ProMetier } from './fiche-vitrine'
import { readOptions, readMetier } from './visuel'
import type { CompletudeInput } from './completude'

/** Ligne d'une fiche (photographe, ménage ou dépannage) → entrée de la jauge, comme dans Ma fiche */
export function completudeDeFiche(metier: ProMetier, r: Record<string, unknown>): CompletudeInput {
  const list = (v: unknown) => (Array.isArray(v) ? v : [])
  const text = (v: unknown) => (typeof v === 'string' ? v : '')
  const num = (v: unknown) => (typeof v === 'number' ? v : null)
  const deroule = list(r.deroule).length === 3
    ? (r.deroule as Array<Record<string, unknown>>).map(e => ({ titre: text(e?.titre), texte: text(e?.texte) }))
    : (DEFAULT_DEROULE[metier] as Etape[])
  const base: CompletudeInput = {
    photos: list(r.portfolio_photos).map(String),
    bio: text(r.bio),
    formules: (list(r.formules) as Array<Record<string, unknown>>).map(f => ({ nom: text(f?.nom), prix: f?.prix ? String(f.prix) : '' })),
    prixMin: null,
    deroule,
    villes: list(r.villes_couvertes).map(String),
    zone: text(r.zone_couverte),
    logo: !!text(r.logo_url),
  }
  if (metier === 'photographe') {
    return { ...base, prixMin: num(r.tarif_min), options: readOptions(r.options as never).length, metierVideo: readMetier(r.metier as never) !== 'photo' }
  }
  if (metier === 'menage') {
    return { ...base, prixMin: num(r.tarif_forfait_min), prestations: list(r.prestations).length, capacite: !!(text(r.equipe_type) || text(r.delai_reservation)) }
  }
  return { ...base, prixMin: num(r.tarif_heure), prestations: list(r.specialites).length, capacite: !!(text(r.delai_intervention) || list(r.disponibilites).length) }
}

/** Vues des 14 derniers jours, total des 7 derniers et des 7 précédents */
export function viewsWindow(daily: Array<{ day: string; views: number }>) {
  const days = daily.slice(-14)
  const sum = (l: Array<{ views: number }>) => l.reduce((a, x) => a + x.views, 0)
  return { days, last7: sum(days.slice(-7)), prev7: sum(days.slice(0, -7)) }
}

export const AGENDA_START = 8
export const AGENDA_END = 20

/** Position d'un ménage dans l'agenda de la semaine, en % (8 h à 20 h) */
export function agendaPos(start: string, end: string): { top: number; height: number } {
  const hours = (t: string) => { const [h, m] = t.split(':').map(Number); return (h || 0) + (m || 0) / 60 }
  const span = AGENDA_END - AGENDA_START
  const a = Math.min(AGENDA_END - 1.5, Math.max(AGENDA_START, hours(start)))
  const b = Math.min(AGENDA_END, Math.max(a + 1.5, hours(end)))
  return { top: ((a - AGENDA_START) / span) * 100, height: ((b - a) / span) * 100 }
}

export const heureFr = (t: string) => {
  const [h, m] = t.split(':')
  return `${Number(h)} h${m && m !== '00' ? ` ${m}` : ''}`
}
