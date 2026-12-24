/**
 * Requêtes globales cachées via unstable_cache.
 *
 * Usage : uniquement pour les données partagées entre tous les utilisateurs
 * (ex: liste des groupes communauté, roadmap publique, contributeurs).
 *
 * Les mutations DOIVENT appeler revalidateTag(<tag>) pour invalider le cache.
 * Tags exportés depuis CACHE_TAGS.
 */

import { unstable_cache } from 'next/cache'
import { dedupeActualites } from '@/lib/actualites/dedup'
import { annoterSujets, type Etape } from '@/lib/actualites/journal'
import { createClient as createSupabaseClient } from '@supabase/supabase-js'

export const CACHE_TAGS = {
  COMMUNITY_GROUPS:      'community-groups',
  ROADMAP_ITEMS:         'roadmap-items',
  ROADMAP_COMMENTS:      'roadmap-comments',
  ROADMAP_VOTES:         'roadmap-votes',
  CONTRIBUTORS:          'contributors',
  ACTUALITES_PUBLISHED:  'actualites-published',
  FORMATIONS_PUBLISHED:  'formations-published',
  TEMPLATES_CATALOG:     'templates-catalog',
} as const

function getServiceClient() {
  return createSupabaseClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { persistSession: false, autoRefreshToken: false } },
  )
}

// ─── Communauté ────────────────────────────────────────────────────────────

export const getCachedCommunityGroups = unstable_cache(
  async () => {
    const db = getServiceClient()
    const base = 'id, name, platform, description, members_count, url, category, tag, sort_order'
    // audiences (migration 180, 07/11/2026) : à qui s'adresse le groupe (hôtes, pros, recrutement)
    const run = (cols: string) => db.from('community_groups').select(cols).order('category').order('sort_order').order('name')
    let res = await run(`${base}, audiences`)
    if (res.error) res = await run(base)
    return (res.data ?? []) as unknown as Array<{ id: string; name: string; platform: 'facebook' | 'whatsapp'; description: string; members_count: number; url: string; category: string; tag: string | null; sort_order: number; audiences?: string[] | null }>
  },
  ['community-groups-v2'],
  { tags: [CACHE_TAGS.COMMUNITY_GROUPS], revalidate: 3600 },
)

// ─── Roadmap ───────────────────────────────────────────────────────────────

export const getCachedRoadmapItems = unstable_cache(
  async () => {
    const db = getServiceClient()
    // espace, reponse, status_changed_at : migration 20261013_134 (repli sans elles)
    const full = await db
      .from('roadmap_items')
      .select('id, title, description, status, author_id, author_name, created_at, espace, reponse, status_changed_at')
      .order('created_at', { ascending: false })
      .limit(300)
    if (!full.error) return full.data ?? []
    const { data } = await db
      .from('roadmap_items')
      .select('id, title, description, status, author_id, author_name, created_at')
      .order('created_at', { ascending: false })
      .limit(300)
    return (data ?? []).map(r => ({ ...r, espace: null, reponse: null, status_changed_at: null }))
  },
  ['roadmap-items-v2'],
  { tags: [CACHE_TAGS.ROADMAP_ITEMS], revalidate: 300 },
)

export const getCachedRoadmapComments = unstable_cache(
  async () => {
    const db = getServiceClient()
    const { data } = await db
      .from('roadmap_comments')
      .select('id, item_id, author_id, author_name, content, created_at')
      .order('created_at', { ascending: true })
      .limit(500)
    return data ?? []
  },
  ['roadmap-comments-v1'],
  { tags: [CACHE_TAGS.ROADMAP_COMMENTS], revalidate: 300 },
)

export const getCachedRoadmapVotes = unstable_cache(
  async () => {
    const db = getServiceClient()
    const { data } = await db
      .from('roadmap_votes')
      .select('item_id')
    return data ?? []
  },
  ['roadmap-votes-v1'],
  { tags: [CACHE_TAGS.ROADMAP_VOTES], revalidate: 120 },
)

// ─── Actualités publiées (catalogue public partagé) ───────────────────────
// Données identiques pour tous les users : 1 query DB par fenêtre de cache,
// pas 1 query par visite. Invalidé via revalidateTag dans les server actions
// admin (addActualite/updateActualite/deleteActualite/togglePublish).

export interface CachedActualite {
  id: string
  title: string
  summary: string
  source_url: string | null
  category: string
  published_at: string | null
  created_at: string
  deadline_date?: string | null
  is_pinned?: boolean | null
  regions?: string[] | null
  read_time_minutes?: number | null
  /** Public : hôtes, photographes, ménage (absent = hôtes) */
  audience?: string[] | null
  /** Journal des hôtes (lib/actualites/journal.ts, migration 20261224_236) */
  fait?: string | null
  action?: string | null
  ville?: string | null
  sujet?: string | null
  fiche?: string | null
  deadline_texte?: string | null
  deadline_note?: string | null
  detail?: unknown
  histoire?: Etape[]
}

export const getCachedPublishedActualites = unstable_cache(
  async (): Promise<CachedActualite[]> => {
    const db = getServiceClient()
    const cols = 'id, title, summary, source_url, category, published_at, created_at, deadline_date, is_pinned, regions, read_time_minutes'
    const query = (select: string) => db
      .from('actualites')
      .select(select)
      .eq('is_published', true)
      .order('is_pinned', { ascending: false, nullsFirst: false })
      .order('published_at', { ascending: false, nullsFirst: false })
    // Colonne audience (migration 20261017_137) : sans elle, tout est pour les hôtes
    // Champs du journal des hôtes : migration 20261224_236
    let { data, error } = await query(`${cols}, audience, fait, action, ville, sujet, fiche, deadline_texte, deadline_note, detail`) // detail : 20261224_239
    if (error) ({ data, error } = await query(`${cols}, audience, fait, action, ville, sujet, fiche, deadline_texte, deadline_note`))
    if (error) ({ data, error } = await query(`${cols}, audience`))
    if (error) ({ data } = await query(cols))
    // Une seule actu par sujet à l'affichage (épinglées puis plus récentes
    // gardées) : filet de sécurité contre les reformulations de la veille
    // quotidienne, même si le nettoyage en base n'a pas été appliqué.
    // Avant cela, chaque actualité d'un feuilleton (même `sujet`) reçoit son histoire.
    return dedupeActualites(annoterSujets((data ?? []) as unknown as CachedActualite[]))
  },
  ['actualites-published-v5'],
  { tags: [CACHE_TAGS.ACTUALITES_PUBLISHED], revalidate: 1800 },
)

// ─── Formations publiées (catalogue public) ───────────────────────────────
// Liste partagée entre tous les utilisateurs : 1 query DB par fenêtre de
// cache. Invalidé via revalidateTag dans les actions admin (toggle publié,
// republish, delete).

export interface CachedFormation {
  id: string
  slug: string
  title: string
  description: string | null
  duration: string | null
  level: string | null
  modules_count: number | null
  lessons_count: number | null
  created_at: string
}

export const getCachedPublishedFormations = unstable_cache(
  async (): Promise<CachedFormation[]> => {
    const db = getServiceClient()
    const { data } = await db
      .from('formations')
      .select('id, slug, title, description, duration, level, modules_count, lessons_count, created_at')
      .eq('is_published', true)
      .order('created_at', { ascending: true })
    return (data ?? []) as CachedFormation[]
  },
  ['formations-published-v1'],
  { tags: [CACHE_TAGS.FORMATIONS_PUBLISHED], revalidate: 3600 },
)

// ─── Catalogue gabarits (templates de messages) ───────────────────────────
// Identique pour tous les utilisateurs hors copy_count (compteur d'usage
// purement décoratif, accepté en gel court). Invalidé via revalidateTag
// dans les server actions admin (add/update/delete).

export interface CachedTemplate {
  id: string
  title: string
  content: string
  corps_en: string | null
  category: string
  timing: string | null
  variante: string | null
  variables: string[] | null
  tags: string[] | null
  copy_count: number | null
  created_at: string
}

export const getCachedTemplatesCatalog = unstable_cache(
  async (): Promise<CachedTemplate[]> => {
    const db = getServiceClient()
    const { data } = await db
      .from('templates')
      .select('id, title, content, corps_en, category, timing, variante, variables, tags, copy_count, created_at')
      .order('category')
      .order('title')
      .limit(500)
    return (data ?? []) as CachedTemplate[]
  },
  ['templates-catalog-v1'],
  { tags: [CACHE_TAGS.TEMPLATES_CATALOG], revalidate: 1800 },
)

