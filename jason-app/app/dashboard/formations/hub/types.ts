// Données de l'espace Formations (calculées côté serveur, page.tsx).
import type { Signal } from '@/lib/formations/signals'

export type HubTab = 'aujourdhui' | 'catalogue' | 'moi'
export const HUB_TABS: Array<{ key: HubTab; label: string }> = [
  { key: 'aujourdhui', label: "Aujourd'hui" },
  { key: 'catalogue', label: 'Formations' },
  { key: 'moi', label: 'Moi' },
]

/** Onglet d'après l'adresse. `parcours` (ancien onglet) mène aux formations. */
export function tabFrom(v: string | null | undefined): HubTab {
  if (v === 'parcours') return 'catalogue'
  return HUB_TABS.find(t => t.key === v)?.key ?? 'aujourdhui'
}

export interface HubFormation {
  slug: string
  title: string
  duration: string
  lessons: number
  done: number              // leçons faites
  progress: number          // 0 à 100, -1 = jamais ouverte
  completedAt: string | null
  locked: boolean           // formule Découverte, places épuisées
  isNew: boolean
  objectif: string          // libellé
  objectifKey: string       // clé (ObjectifKey)
  description: string       // promesse de la formation (content.ts)
  next: { id: number; title: string; duration: string; index: number } | null
}

export interface HubAction { title: string; href: string | null; dueAt: string | null; doneAt: string | null; formationTitle: string }
export interface HubSaved { kind: 'lecon' | 'formation' | 'note'; label: string; sub: string; href: string }

export interface HubData {
  firstName: string
  plan: string
  /** Aucune leçon faite : écran de bienvenue */
  isNewMember: boolean
  hasLogement: boolean
  formations: HubFormation[]
  /** Formation à reprendre, ou à commencer */
  heroSlug: string | null
  /** Livres proposés ensuite (en cours d'abord, puis recommandés) */
  nextSlugs: string[]
  signal: Signal | null
  actions: HubAction[]
  stats: { lessons: number; actionsDone: number; goodPct: number | null; prixMinimum: number | null }
  saved: HubSaved[]
}
