// Trouver des voyageurs, onglet Google (25/12/2026) : ce que tu loues change la
// mise en garde, pas l'accès à l'outil. Règle de Google : REGLE_GOOGLE. Pur, testé.
import type { ExpressConseil } from '@/lib/audit-gbp/express'

export const REGLE_GOOGLE = 'https://support.google.com/business/answer/13763036?hl=fr'
export type TypeGoogle = 'entier' | 'chambre' | 'agence'
export const TYPES_GOOGLE: Array<{ v: TypeGoogle; t: string }> = [
  { v: 'entier', t: 'Maison ou appartement entier' }, { v: 'chambre', t: 'Chambres d’hôtes, je suis sur place' }, { v: 'agence', t: 'Conciergerie avec un bureau' },
]
/** Réponse de départ, tirée du type de logement */
export const typeDepart = (types: Array<string | null>): TypeGoogle => (types.length > 0 && types.every(t => t === 'chambres-hotes') ? 'chambre' : 'entier')

export interface PointGoogle { titre: string; texte: string; lien?: { href: string; label: string } }
export interface FicheGoogle { nom: string; url: string; le: string; points: PointGoogle[]; faits: string[] }

/** Conseils de l'audit express, sans ceux qui n'ont pas de sens pour un bureau */
export function pointsDe(conseils: ExpressConseil[], type: TypeGoogle): PointGoogle[] {
  return conseils
    .filter(c => type !== 'agence' || !/cat[ée]gorie/i.test(c.titre))
    .map(({ titre, texte, lien }) => ({ titre, texte: type === 'agence' ? texte.replace('chaque pièce, l’extérieur, la vue', 'le bureau, l’équipe, la devanture') : texte,
      ...(lien ? { lien: lien.href.startsWith('/') ? { ...lien, href: `https://guidhote.fr${lien.href}` } : lien.href.includes('driing') ? { href: `${lien.href}?utm_source=guidhote.fr&utm_medium=app&utm_campaign=google`, label: 'Créer ma page sur Driing (je suis co-fondateur)' } : lien } : {}) }))
}
export const restants = (f: FicheGoogle) => f.points.filter(p => !f.faits.includes(p.titre))

export interface Reglages {
  /** Logements dont l'hôte prend les réservations par message privé */
  mp?: string[]
  statut?: 'particulier' | 'professionnel'
  google_type?: TypeGoogle
  fiche?: FicheGoogle | null
}
const texte = (v: unknown, max: number) => (typeof v === 'string' ? v.slice(0, max) : '')
/** Garde seulement ce qui est attendu */
export function cleanReglages(raw: unknown): Reglages {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>
  const out: Reglages = {}
  if (Array.isArray(r.mp)) out.mp = r.mp.filter((x): x is string => typeof x === 'string').map(x => x.slice(0, 60)).slice(0, 200)
  if (r.statut === 'particulier' || r.statut === 'professionnel') out.statut = r.statut
  if (TYPES_GOOGLE.some(t => t.v === r.google_type)) out.google_type = r.google_type as TypeGoogle
  const f = r.fiche as Record<string, unknown> | null | undefined
  if (f && typeof f === 'object' && Array.isArray(f.points)) {
    out.fiche = {
      nom: texte(f.nom, 200), url: texte(f.url, 600), le: texte(f.le, 10), faits: Array.isArray(f.faits) ? f.faits.map(x => texte(x, 200)).filter(Boolean).slice(0, 30) : [],
      points: (f.points as Array<Record<string, unknown>>).slice(0, 20).map(p => {
        const l = p?.lien as { href?: unknown; label?: unknown } | undefined, href = texte(l?.href, 400)
        return { titre: texte(p?.titre, 200), texte: texte(p?.texte, 800), ...(/^https:\/\//.test(href) ? { lien: { href, label: texte(l?.label, 120) } } : {}) }
      }).filter(p => p.titre),
    }
  }
  return out
}
