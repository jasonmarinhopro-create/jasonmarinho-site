'use server'

// Réglages de Mes finances et photos des factures (25/12/2026).
import { randomUUID } from 'node:crypto'
import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import { getServiceClient } from '@/lib/supabase/service'
import { lireReglages, type Reglages, type ReglagesLogement } from '@/lib/finances/reglages'
import { FACTURES_BUCKET, FACTURES_MAX, TYPES_FACTURE, factureDe, supprimerFacture } from '@/lib/finances/factures'

type Retour = { error?: string }
const PAS_PRET = 'Ce réglage arrive dans quelques minutes, réessaie un peu plus tard.'

async function hote() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  return user ? { supabase, userId: user.id } : null
}

async function modifier(fn: (r: Reglages) => void): Promise<Retour> {
  const h = await hote()
  if (!h) return { error: 'Non authentifié' }
  const { data, error } = await h.supabase.from('finances_reglages').select('reglages').eq('user_id', h.userId).maybeSingle()
  // Lecture ratée : ne jamais réécrire par-dessus des réglages qu'on n'a pas lus
  if (error) return { error: PAS_PRET }
  const r = lireReglages(data?.reglages)
  fn(r)
  const { error: e } = await h.supabase.from('finances_reglages')
    .upsert({ user_id: h.userId, reglages: lireReglages(r), updated_at: new Date().toISOString() }, { onConflict: 'user_id' })
  if (e) return { error: PAS_PRET }
  revalidatePath('/dashboard/finances', 'layout')
  return {}
}

/** Taux gardé par une plateforme, en %. null = taux de départ. */
export async function reglerTaux(canal: 'airbnb' | 'booking' | 'vrbo' | 'autre', taux: number | null): Promise<Retour> {
  if (!['airbnb', 'booking', 'vrbo', 'autre'].includes(canal)) return { error: 'Plateforme inconnue.' }
  if (taux !== null && !(taux >= 0 && taux <= 60)) return { error: 'Écris un taux entre 0 et 60 %.' }
  return modifier(r => { if (taux === null) delete r.taux[canal]; else r.taux[canal] = taux })
}

/** Réglages d'un logement ; une valeur null l'efface */
export async function reglerLogement(logementId: string, patch: { [K in keyof ReglagesLogement]?: ReglagesLogement[K] | null }): Promise<Retour> {
  const h = await hote()
  if (!h) return { error: 'Non authentifié' }
  const { data } = await h.supabase.from('logements').select('id').eq('id', logementId).eq('user_id', h.userId).maybeSingle()
  if (!data) return { error: 'Logement introuvable.' }
  return modifier(r => {
    const suite: Record<string, unknown> = { ...r.logements[logementId] }
    for (const [k, v] of Object.entries(patch)) { if (v === null || v === undefined) delete suite[k]; else suite[k] = v }
    r.logements[logementId] = suite as ReglagesLogement
  })
}

/** L'hôte dit s'il gère ce logement en conciergerie (même réglage que sur la fiche) */
export async function repondreConciergerie(logementId: string, oui: boolean): Promise<Retour> {
  const h = await hote()
  if (!h) return { error: 'Non authentifié' }
  const { error } = await h.supabase.from('logements').update({ gere_conciergerie: oui === true }).eq('id', logementId).eq('user_id', h.userId)
  if (error) return { error: PAS_PRET }
  revalidatePath('/dashboard/finances', 'layout')
  revalidatePath('/dashboard')
  return {}
}

export async function fermerAlerte(cle: string): Promise<Retour> {
  if (!cle || cle.length > 120) return { error: 'Alerte inconnue.' }
  return modifier(r => { if (!r.fermees.includes(cle)) r.fermees.push(cle) })
}

export async function reglerAdultes(ligneId: string, adultes: number): Promise<Retour> {
  if (!/^(sejour|contract):[0-9a-f-]{36}$/.test(ligneId) || !(adultes >= 0 && adultes <= 30)) return { error: 'Nombre incorrect.' }
  return modifier(r => { r.adultes[ligneId] = Math.floor(adultes) })
}

// ─── Factures ───────────────────────────────────────────────────────────────

/** Droit d'envoi direct du navigateur vers le stockage privé, pour une seule facture */
export async function preparerFacture(type: string): Promise<{ chemin: string; token: string } | { error: string }> {
  const h = await hote()
  if (!h) return { error: 'Non authentifié' }
  const ext = TYPES_FACTURE[type]
  if (!ext) return { error: 'Choisis une photo ou un PDF.' }
  const db = getServiceClient()
  const { count, error: e0 } = await h.supabase.from('revenus_charges').select('id', { count: 'exact', head: true }).eq('user_id', h.userId).not('facture_chemin', 'is', null)
  if (e0) return { error: 'Les factures arrivent dans quelques minutes, réessaie un peu plus tard.' }
  if ((count ?? 0) >= FACTURES_MAX) return { error: `Tu as déjà ${FACTURES_MAX} factures gardées. Écris-moi pour faire de la place.` }
  const { data, error } = await db.storage.from(FACTURES_BUCKET).createSignedUploadUrl(`${h.userId}/${randomUUID()}.${ext}`)
  if (error || !data) return { error: 'Envoi impossible pour le moment. Réessaie dans un instant.' }
  return { chemin: data.path, token: data.token }
}

/** Range la facture avec la dépense. L'ancienne est supprimée. */
export async function attacherFacture(chargeId: string, chemin: string): Promise<Retour> {
  const h = await hote()
  if (!h) return { error: 'Non authentifié' }
  if (!factureDe(h.userId, chemin)) return { error: 'Fichier inconnu.' }
  const db = getServiceClient()
  const { data } = await h.supabase.from('revenus_charges').select('id, facture_chemin').eq('id', chargeId).eq('user_id', h.userId).maybeSingle()
  const { error } = data
    ? await h.supabase.from('revenus_charges').update({ facture_chemin: chemin }).eq('id', chargeId).eq('user_id', h.userId)
    : { error: { message: 'Dépense introuvable.' } }
  if (error) { await supprimerFacture(db, h.userId, chemin); return { error: 'La facture n’a pas pu être gardée. Réessaie.' } }
  if (data?.facture_chemin && data.facture_chemin !== chemin) await supprimerFacture(db, h.userId, data.facture_chemin)
  revalidatePath('/dashboard/finances', 'layout')
  return {}
}

/** Lien d'une facture, valable 10 minutes, pour son hôte seulement */
export async function lienFacture(chargeId: string): Promise<{ url: string; pdf: boolean } | { error: string }> {
  const h = await hote()
  if (!h) return { error: 'Non authentifié' }
  const { data } = await h.supabase.from('revenus_charges').select('facture_chemin').eq('id', chargeId).eq('user_id', h.userId).maybeSingle()
  if (!factureDe(h.userId, data?.facture_chemin)) return { error: 'Facture introuvable.' }
  const chemin = data!.facture_chemin as string
  const { data: lien, error } = await getServiceClient().storage.from(FACTURES_BUCKET).createSignedUrl(chemin, 600)
  if (error || !lien) return { error: 'La facture ne s’ouvre pas pour le moment.' }
  return { url: lien.signedUrl, pdf: chemin.endsWith('.pdf') }
}

export async function retirerFacture(chargeId: string): Promise<Retour> {
  const h = await hote()
  if (!h) return { error: 'Non authentifié' }
  const { data } = await h.supabase.from('revenus_charges').select('facture_chemin').eq('id', chargeId).eq('user_id', h.userId).maybeSingle()
  const { error } = await h.supabase.from('revenus_charges').update({ facture_chemin: null }).eq('id', chargeId).eq('user_id', h.userId)
  if (error) return { error: error.message }
  await supprimerFacture(getServiceClient(), h.userId, data?.facture_chemin)
  revalidatePath('/dashboard/finances', 'layout')
  return {}
}
