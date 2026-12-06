// Suppression d'un compte qui a une fiche pro (06/12/2026, solution B validée
// par Jason : « arrêt immédiat sans remboursement ») : la fiche et son
// abonnement s'arrêtent avec le compte. Avant, la fiche restait en ligne, sans
// propriétaire et toujours prélevée (cas de l'équipe de ménage fondatrice).
// Si l'arrêt Stripe échoue, le compte n'est pas supprimé.
import 'server-only'
import type { SupabaseClient } from '@supabase/supabase-js'
import { KINDS, METIERS, type ProKind } from '@/lib/pros/metiers'
import { abonnementAArreter } from '@/lib/pros/fiches-du-compte-regles'

export interface FicheDuCompte {
  kind: ProKind
  id: string
  nom: string
  metier: string
  enLigne: boolean
  abonnementId: string | null
  abonnementStatut: string | null
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Db = SupabaseClient<any, 'public', any>

/** Fiches pro rattachées à ce compte (tous métiers), sauf celles déjà arrêtées sans abonnement. */
export async function fichesDuCompte(db: Db, userId: string): Promise<FicheDuCompte[] | null> {
  const res = await Promise.all(KINDS.map(kind => db.from(METIERS[kind].table)
    .select('id, full_name, pseudo, status, is_public, stripe_subscription_id, stripe_subscription_status')
    .eq('user_id', userId)))
  if (res.some(r => r.error)) return null
  return res.flatMap((r, i) => (r.data ?? []).map(f => ({
    kind: KINDS[i],
    id: String(f.id),
    nom: String(f.pseudo || f.full_name || ''),
    metier: METIERS[KINDS[i]].pro,
    enLigne: !!f.is_public && f.status === 'active',
    abonnementId: f.stripe_subscription_id ?? null,
    abonnementStatut: f.stripe_subscription_status ?? null,
  })))
}

/**
 * Arrête chaque fiche du compte : abonnement Stripe annulé tout de suite (sans
 * remboursement), fiche retirée de l'annuaire, coordonnées d'hôtes en attente
 * effacées. Renvoie une erreur (et ne va pas plus loin) si Stripe refuse.
 */
export async function arreterFichesDuCompte(
  db: Db,
  fiches: FicheDuCompte[],
  annuler: (subscriptionId: string) => Promise<unknown>,
): Promise<{ ok: true; retireesDuSite: number } | { ok: false; error: string }> {
  for (const f of fiches) {
    if (f.abonnementId && abonnementAArreter(f.abonnementStatut)) {
      try {
        await annuler(f.abonnementId)
      } catch (e) {
        const code = (e as { code?: string })?.code
        if (code !== 'resource_missing') {
          return { ok: false, error: 'L’abonnement de ta fiche n’a pas pu être arrêté. Ton compte n’a pas été supprimé : réessaie dans un instant ou écris à contact@jasonmarinho.com.' }
        }
      }
    }
  }
  let retireesDuSite = 0
  for (const f of fiches) {
    const M = METIERS[f.kind]
    const { error } = await db.from(M.table).update({
      status: 'cancelled', is_public: false,
      ...(f.abonnementId ? { stripe_subscription_status: 'canceled' } : {}),
      updated_at: new Date().toISOString(),
    }).eq('id', f.id)
    if (error) return { ok: false, error: 'Ta fiche n’a pas pu être retirée de l’annuaire. Ton compte n’a pas été supprimé : réessaie dans un instant.' }
    if (f.enLigne) retireesDuSite++
    // Coordonnées d'hôtes en attente de déblocage (migration 206) : sans objet désormais
    const { data: contacts } = await db.from(M.contactsTable).select('id').eq(M.idColumn, f.id).eq('verrouillee', true)
    const ids = (contacts ?? []).map(c => String(c.id))
    if (ids.length) await db.from('contacts_coordonnees').delete().eq('kind', f.kind).in('contact_id', ids)
  }
  return { ok: true, retireesDuSite }
}
