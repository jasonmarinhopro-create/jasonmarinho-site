// Catalogue partenaires (tous les outils du site), lu depuis
// la même source que la page publique /partenaires : scripts/data/partenaires.mjs,
// copiée en JSON par `node scripts/build-partenaires.mjs` (projet Vercel séparé).
// Ne pas éditer partenaires-data.json à la main.
import data from './partenaires-data.json'

export type PartnerBadge = 'affilie' | 'parrainage' | 'membre' | 'fondateur'

export interface PartnerLink { label: string; href: string; sponsored?: boolean; externe?: boolean }

export interface PartnerEntry {
  nom: string
  mono: string
  couleur: string
  cats: string[]
  desc: string
  liens: PartnerLink[]
  badge?: PartnerBadge
  offre?: string
}

export const PARTNER_CATEGORIES = data.categories as Array<{ id: string; label: string; icon: string; mots?: string[] }>
export const PARTNERS = data.outils as PartnerEntry[]

/** Offres (affiliation, parrainage, réduction membre), hors Driing présenté à part. */
export const PARTNER_OFFERS = PARTNERS.filter(p => p.badge && p.badge !== 'fondateur')
