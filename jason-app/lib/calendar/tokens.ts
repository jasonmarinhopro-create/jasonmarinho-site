// Codes des liens de calendrier (24/12/2026) :
//   - menage_token : lien de l'équipe (/api/calendar/menage-feed), ménages seuls
//   - ical_token   : export de l'hôte (/api/calendar/feed), avec les voyageurs
//   - ical_token_partage : ancien code commun aux deux, donc peut-être entre les
//     mains d'une équipe → l'export reste ouvert (dates bloquées ailleurs) mais
//     sans aucun nom, voir exportSansNoms.
// Tant que la migration 237 manque : ancien fonctionnement, export sans noms.
import type { SupabaseClient } from '@supabase/supabase-js'

/** Colonne absente en base (migration pas encore passée) */
export const colonneAbsente = (e: { code?: string } | null): boolean => e?.code === '42703' || e?.code === 'PGRST204'

export interface CodesHote { export: string | null; menage: string | null; partage: boolean }

/** Codes d'un hôte, lus avec son propre client (RLS) */
export async function codesHote(db: SupabaseClient, userId: string): Promise<CodesHote> {
  const { data, error } = await db.from('profiles').select('ical_token, menage_token, ical_token_partage').eq('id', userId).maybeSingle()
  if (!colonneAbsente(error)) return { export: data?.ical_token ?? null, menage: data?.menage_token ?? null, partage: !!data?.ical_token_partage }
  const { data: old } = await db.from('profiles').select('ical_token').eq('id', userId).maybeSingle()
  return { export: old?.ical_token ?? null, menage: old?.ical_token ?? null, partage: true }
}

/** Hôte dont c'est le lien d'équipe, null si le code ne vaut rien */
export async function hoteParCodeMenage(db: SupabaseClient, code: string): Promise<{ id: string; full_name: string | null } | null> {
  const { data, error } = await db.from('profiles').select('id, full_name').eq('menage_token', code).maybeSingle()
  if (!colonneAbsente(error)) return data
  return (await db.from('profiles').select('id, full_name').eq('ical_token', code).maybeSingle()).data
}

/** Code d'équipe en cours de chaque hôte */
export async function codesMenage(db: SupabaseClient, hostIds: string[]): Promise<Map<string, string | null>> {
  if (hostIds.length === 0) return new Map()
  const { data, error } = await db.from('profiles').select('id, menage_token').in('id', hostIds)
  if (!colonneAbsente(error)) return new Map((data ?? []).map(h => [h.id as string, h.menage_token as string | null]))
  const { data: old } = await db.from('profiles').select('id, ical_token').in('id', hostIds)
  return new Map((old ?? []).map(h => [h.id as string, h.ical_token as string | null]))
}

/** Hôte dont c'est le lien d'export, et si ce code a aussi servi de lien d'équipe */
export async function hoteParCodeExport(db: SupabaseClient, code: string): Promise<{ id: string; full_name: string | null; partage: boolean } | null> {
  const { data, error } = await db.from('profiles').select('id, full_name, ical_token_partage').eq('ical_token', code).maybeSingle()
  if (!colonneAbsente(error)) return data ? { id: data.id, full_name: data.full_name, partage: !!data.ical_token_partage } : null
  const { data: old } = await db.from('profiles').select('id, full_name').eq('ical_token', code).maybeSingle()
  return old ? { ...old, partage: true } : null
}

const PLATEFORME: Record<string, string> = { airbnb: 'Airbnb', booking: 'Booking', vrbo: 'Vrbo' }

/** Titre d'une réservation dans l'export. Sans noms : jamais le titre d'origine,
 *  où Booking et Vrbo écrivent le voyageur. */
export function titreExport(o: { voyageur?: string | null; plateforme?: string | null; logement?: string | null; sansNoms: boolean }): string {
  const plateforme = o.plateforme ? PLATEFORME[o.plateforme] : null
  const quoi = o.sansNoms ? (plateforme ? `Réservation ${plateforme}` : 'Séjour') : o.voyageur
  return [quoi, o.logement].filter(Boolean).join(' · ')
}
