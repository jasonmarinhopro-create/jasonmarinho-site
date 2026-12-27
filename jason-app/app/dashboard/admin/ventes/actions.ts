'use server'
// Page Ventes : coûts (admin_couts), factures et versements (admin_pieces,
// fichiers dans le compartiment privé « admin-factures »). Rôle admin vérifié
// avant toute lecture et toute écriture.
import { randomUUID } from 'crypto'
import { revalidatePath } from 'next/cache'
import { getProfile } from '@/lib/queries/profile'
import { getServiceClient } from '@/lib/supabase/service'
import { lireCout } from '@/lib/admin/couts'
import { csv, jourParis, lireFacture, lirePiece } from '@/lib/admin/compta'
import { recettesStripe } from '@/lib/admin/stripe-argent'
import { TYPES_FACTURE } from '@/lib/finances/factures'

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
type Res = { ok: true } | { error: string }
const RATE: Res = { error: 'L’enregistrement n’est pas passé. Essaie encore dans un instant.' }

async function admin(): Promise<boolean> { return (await getProfile())?.role === 'admin' }

export async function enregistrerCout(id: string | null, x: { nom: string; montant: string; periode: string; detail: string }): Promise<Res> {
  if (!(await admin())) return { error: 'Accès refusé.' }
  if (id !== null && !UUID.test(id)) return RATE
  const l = lireCout(x)
  if (!l.ok) return { error: l.erreur }
  const t = getServiceClient().from('admin_couts')
  const { error } = id ? await t.update({ ...l.cout, updated_at: new Date().toISOString() }).eq('id', id) : await t.insert(l.cout)
  if (error) return RATE
  revalidatePath('/dashboard/admin/ventes')
  return { ok: true }
}

export async function supprimerCout(id: string): Promise<Res> {
  if (!(await admin())) return { error: 'Accès refusé.' }
  if (!UUID.test(id)) return RATE
  const { error } = await getServiceClient().from('admin_couts').delete().eq('id', id)
  if (error) return RATE
  revalidatePath('/dashboard/admin/ventes')
  return { ok: true }
}

// ─── Factures ───────────────────────────────────────────────────────────────

const BUCKET = 'admin-factures'
const CHEMIN = /^[0-9a-f-]{36}\.(jpg|png|webp|heic|pdf)$/
const PAS_PRET: { error: string } = { error: 'Les factures arrivent dans quelques minutes. Réessaie un peu plus tard.' }

/** Droit d'envoi direct du navigateur vers le stockage privé, pour un seul fichier */
export async function preparerPiece(type: string): Promise<{ chemin: string; token: string } | { error: string }> {
  if (!(await admin())) return { error: 'Accès refusé.' }
  const ext = TYPES_FACTURE[type]
  if (!ext) return { error: 'Choisis un PDF ou une photo.' }
  const { data, error } = await getServiceClient().storage.from(BUCKET).createSignedUploadUrl(`${randomUUID()}.${ext}`)
  return error || !data ? PAS_PRET : { chemin: data.path, token: data.token }
}

/** Le texte d'un PDF, vide si c'est une photo ou s'il ne se lit pas */
async function texteDe(chemin: string): Promise<string> {
  if (!chemin.endsWith('.pdf')) return ''
  try {
    const { data } = await getServiceClient().storage.from(BUCKET).download(chemin)
    if (!data) return ''
    const { extractText } = await import('unpdf')
    return (await extractText(new Uint8Array(await data.arrayBuffer()), { mergePages: true })).text.slice(0, 60_000)
  } catch { return '' }
}

/** Range une facture envoyée : fournisseur, date et montant lus dans le PDF. La même facture deux fois n'est gardée qu'une fois. */
export async function rangerPiece(chemin: string): Promise<{ ok: true; etat: 'rangee' | 'a_completer' | 'double' } | { error: string }> {
  if (!(await admin())) return { error: 'Accès refusé.' }
  if (!CHEMIN.test(chemin)) return RATE as { error: string }
  const db = getServiceClient()
  const { data: couts } = await db.from('admin_couts').select('id, nom').limit(100)
  const { devise: _, ...lu } = lireFacture(await texteDe(chemin), couts ?? [])
  if (lu.libelle && lu.jour) {
    // Montant en autre monnaie : comparé sans lui, un fournisseur facture une fois par jour
    let q = db.from('admin_pieces').select('id').eq('sens', 'depense').eq('libelle', lu.libelle).eq('jour', lu.jour)
    if (lu.montant !== null) q = q.eq('montant', lu.montant)
    const { data: deja } = await q.limit(1)
    if (deja?.length) { await db.storage.from(BUCKET).remove([chemin]); return { ok: true, etat: 'double' } }
  }
  const { error } = await db.from('admin_pieces').insert({ ...lu, sens: 'depense', chemin })
  if (error) { await db.storage.from(BUCKET).remove([chemin]); return PAS_PRET }
  revalidatePath('/dashboard/admin/ventes')
  return { ok: true, etat: lu.libelle && lu.jour && lu.montant !== null ? 'rangee' : 'a_completer' }
}

/** Corrige une facture, ou ajoute un versement reçu hors Stripe (id null) */
export async function enregistrerPiece(id: string | null, x: { libelle: string; jour: string; montant: string; cout_id: string | null }): Promise<Res> {
  if (!(await admin())) return { error: 'Accès refusé.' }
  if (id !== null && !UUID.test(id)) return RATE
  const l = lirePiece(x)
  if (!l.ok) return { error: l.erreur }
  const t = getServiceClient().from('admin_pieces')
  const { error } = id ? await t.update(l.piece).eq('id', id) : await t.insert({ ...l.piece, cout_id: null, sens: 'recette' })
  if (error) return RATE
  revalidatePath('/dashboard/admin/ventes')
  return { ok: true }
}

/** Lien du fichier, valable 10 minutes */
export async function lienPiece(id: string): Promise<{ url: string } | { error: string }> {
  if (!(await admin())) return { error: 'Accès refusé.' }
  const introuvable = { error: 'La facture ne s’ouvre pas pour le moment.' }
  if (!UUID.test(id)) return introuvable
  const db = getServiceClient()
  const { data } = await db.from('admin_pieces').select('chemin').eq('id', id).maybeSingle()
  if (!data?.chemin || !CHEMIN.test(data.chemin)) return introuvable
  const { data: l } = await db.storage.from(BUCKET).createSignedUrl(data.chemin, 600)
  return l ? { url: l.signedUrl } : introuvable
}

export async function supprimerPiece(id: string): Promise<Res> {
  if (!(await admin())) return { error: 'Accès refusé.' }
  if (!UUID.test(id)) return RATE
  const db = getServiceClient()
  const { data } = await db.from('admin_pieces').select('chemin').eq('id', id).maybeSingle()
  const { error } = await db.from('admin_pieces').delete().eq('id', id)
  if (error) return RATE
  if (data?.chemin && CHEMIN.test(data.chemin)) await db.storage.from(BUCKET).remove([data.chemin])
  revalidatePath('/dashboard/admin/ventes')
  return { ok: true }
}

/** Livre des recettes ou liste des achats d'une année, en tableau CSV */
export async function telechargerCompta(quoi: 'recettes' | 'achats', an: number): Promise<{ nom: string; contenu: string } | { error: string }> {
  if (!(await admin())) return { error: 'Accès refusé.' }
  if (!Number.isInteger(an) || an < 2020 || an > Number(jourParis(new Date()).slice(0, 4))) return RATE as { error: string }
  const { data, error } = await getServiceClient().from('admin_pieces').select('jour, libelle, montant').eq('sens', quoi === 'achats' ? 'depense' : 'recette').gte('jour', `${an}-01-01`).lte('jour', `${an}-12-31`).order('jour').limit(1000)
  if (error) return PAS_PRET
  const fr = (j: string) => j.split('-').reverse().join('/')
  if (quoi === 'achats') return { nom: `achats-${an}.csv`, contenu: csv([['Date', 'Fournisseur', 'Montant TTC en euros'], ...data.map(p => [fr(p.jour), p.libelle, p.montant === null ? 'à compléter' : Number(p.montant)])]) }
  try {
    const s = await recettesStripe(an)
    const l = [...s, ...data.map(p => ({ jour: p.jour as string, client: p.libelle as string, nature: 'Versement hors Stripe', reference: '', montant: Number(p.montant ?? 0), moyen: 'Virement' }))].sort((a, b) => a.jour.localeCompare(b.jour))
    return { nom: `livre-des-recettes-${an}.csv`, contenu: csv([['Date d’encaissement', 'Client', 'Nature', 'Référence', 'Moyen de paiement', 'Montant en euros'], ...l.map(x => [fr(x.jour), x.client, x.nature, x.reference, x.moyen, x.montant])]) }
  } catch { return { error: 'Stripe ne répond pas pour le moment. Réessaie dans quelques minutes.' } }
}
