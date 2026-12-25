// Photos des factures (25/12/2026) : compartiment PRIVÉ « factures », un
// dossier par hôte. Aucune règle d'accès côté navigateur : le serveur vérifie
// à qui est le fichier, puis donne un lien qui expire.
import 'server-only'
import type { SupabaseClient } from '@supabase/supabase-js'

export const FACTURES_BUCKET = 'factures'
/** Garde-fou par compte (environ 600 Mo de photos) */
export const FACTURES_MAX = 2000
export const TYPES_FACTURE: Record<string, string> = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/heic': 'heic', 'application/pdf': 'pdf' }

/** Le chemin commence par l'id de l'hôte et n'en sort pas */
export function factureDe(userId: string, chemin: string | null | undefined): chemin is string {
  return !!chemin && new RegExp(`^${userId}/[0-9a-f-]{36}\\.(jpg|png|webp|heic|pdf)$`).test(chemin)
}

export async function supprimerFacture(db: SupabaseClient, userId: string, chemin: string | null | undefined): Promise<void> {
  if (!factureDe(userId, chemin)) return
  const { error } = await db.storage.from(FACTURES_BUCKET).remove([chemin])
  if (error) console.warn('[factures] suppression échouée', error.message)
}

/** Suppression du compte : tous les fichiers de l'hôte. false = il en reste. */
export async function supprimerToutesFactures(db: SupabaseClient, userId: string): Promise<boolean> {
  const bucket = db.storage.from(FACTURES_BUCKET)
  for (let i = 0; i < 30; i++) {
    const { data, error } = await bucket.list(userId, { limit: 100 })
    // Compartiment pas encore créé (migration absente) : rien à supprimer
    if (error) return /not found/i.test(error.message)
    if (!data?.length) return true
    const { error: e } = await bucket.remove(data.map(f => `${userId}/${f.name}`))
    if (e) return false
  }
  return false
}
