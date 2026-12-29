'use server'

// Espace investisseur (25/12/2026) : ma situation, mes biens étudiés, passage
// en hôte. Tout passe par le client de l'utilisateur (RLS). Tolérant tant que
// la migration 245 n'est pas appliquée.
import { revalidatePath, revalidateTag } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import { createLogement } from '@/app/dashboard/logements/actions'
import { chercherCommunes, marcheDe, marchesDe, type CommuneTrouvee } from './marche'
import type { Bien, Marche, Points, Situation } from './calcul'

type Res = { error?: string; id?: string }
const PAGE = '/dashboard/investir'
const ERR = 'Enregistrement impossible pour le moment. Réessaie dans un instant.'

async function moi() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  return { supabase, id: user?.id ?? null }
}
/** Entier borné, null si vide ou absurde */
const ent = (v: unknown, max: number, min = 0): number | null => {
  const n = typeof v === 'number' && Number.isFinite(v) ? Math.round(v) : null
  return n === null || n < min || n > max ? null : n
}

export async function trouverCommune(q: string): Promise<CommuneTrouvee[]> {
  const { id } = await moi()
  return id ? chercherCommunes(String(q).slice(0, 60)) : []
}

export async function marchesCommune(insee: string): Promise<Marche[] | null> {
  const { id } = await moi()
  return id ? marchesDe(String(insee).slice(0, 5)) : null
}

export async function enregistrerSituation(s: Situation): Promise<Res> {
  const { supabase, id } = await moi()
  if (!id) return { error: 'Reconnecte-toi pour continuer.' }
  const taux = typeof s.taux === 'number' && s.taux >= 0 && s.taux <= 15 ? Math.round(s.taux * 100) / 100 : null
  const now = new Date().toISOString()
  const { error } = await supabase.from('investor_situation').upsert({
    user_id: id, statut: s.statut === 'independant' ? 'independant' : 'salarie', a_deux: !!s.a_deux,
    revenus: ent(s.revenus, 1e6) ?? 0, credits: ent(s.credits, 1e6) ?? 0, loyer: ent(s.loyer, 1e6) ?? 0,
    epargne: ent(s.epargne, 1e8) ?? 0, a_garder: ent(s.a_garder, 1e8) ?? 0,
    duree: ent(s.duree, 25, 5) ?? 25, taux, vu_le: now, updated_at: now,
  })
  if (error) return { error: ERR }
  revalidatePath(PAGE)
  return {}
}

export type BienSaisi = Omit<Bien, 'id' | 'ville' | 'vise' | 'logement_id' | 'points'> & { id?: string }

export async function enregistrerBien(b: BienSaisi): Promise<Res> {
  const { supabase, id } = await moi()
  if (!id) return { error: 'Reconnecte-toi pour continuer.' }
  const nom = b.nom.trim().slice(0, 80), prix = ent(b.prix, 1e8, 1), chambres = ent(b.chambres, 20) ?? 1
  const m = marcheDe(b.code_insee, chambres)
  if (!nom) return { error: 'Donne un nom à ce bien.' }
  if (!m) return { error: 'Choisis la commune dans la liste.' }
  if (!prix) return { error: 'Indique le prix demandé.' }
  const ligne = {
    nom, pays: 'FR', ville: m.nom, code_insee: m.insee, type_logement: b.type === 'maison' ? 'maison' : 'appartement', nb_chambres: chambres,
    prix_achat: prix, surface_m2: ent(b.surface, 5000, 5), dpe: b.dpe && /^[A-G]$/.test(b.dpe) ? b.dpe : null,
    travaux: ent(b.travaux, 1e8) ?? 0, charges_mois: ent(b.charges, 1e5), loyer_lld: ent(b.loyer_lld, 1e5, 1),
    prix_nuit: ent(b.prix_nuit, 1e4, 1), nuits_an: ent(b.nuits_an, 365), updated_at: new Date().toISOString(),
  }
  if (b.id) {
    const { error } = await supabase.from('investor_projects').update(ligne).eq('id', b.id).eq('user_id', id)
    if (error) return { error: ERR }
    revalidatePath(PAGE)
    return { id: b.id }
  }
  // Prêt essayé sur le site : gardé avec le bien, pour retrouver les mêmes montants
  const p = b.pret, taux = p && p.taux >= 0 && p.taux <= 15 ? Math.round(p.taux * 100) / 100 : null
  const pret = p && taux !== null ? { apport: ent(p.apport, 1e8) ?? 0, duree: ent(p.duree, 30, 1) ?? 25, taux } : null
  const { data, error } = await supabase.from('investor_projects').insert({ ...ligne, user_id: id, ...(pret ? { snapshot: { pret } } : {}) }).select('id').single()
  if (error || !data) return { error: ERR }
  await supabase.from('profiles').update({ is_investor: true }).eq('id', id).eq('is_investor', false)
  revalidateTag(`spaces:${id}`)
  return viserBien(data.id as string)
}

export async function viserBien(bien: string): Promise<Res> {
  const { supabase, id } = await moi()
  if (!id) return { error: 'Reconnecte-toi pour continuer.' }
  const { data, error } = await supabase.from('investor_projects').update({ vise: true }).eq('id', bien).eq('user_id', id).select('id')
  if (error || !data?.length) return { error: ERR }
  await supabase.from('investor_projects').update({ vise: false }).eq('user_id', id).neq('id', bien).eq('vise', true)
  revalidatePath(PAGE)
  return { id: bien }
}

export async function noterPoints(bien: string, p: Points): Promise<Res> {
  const { supabase, id } = await moi()
  if (!id) return { error: 'Reconnecte-toi pour continuer.' }
  const points = Object.fromEntries((['mairie', 'copro'] as const).filter(k => typeof p[k] === 'boolean').map(k => [k, p[k]]))
  const { error } = await supabase.from('investor_projects').update({ points }).eq('id', bien).eq('user_id', id)
  if (error) return { error: ERR }
  revalidatePath(PAGE)
  return {}
}

export async function noterHypotheses(bien: string, prixNuit: number | null, nuitsAn: number | null): Promise<Res> {
  const { supabase, id } = await moi()
  if (!id) return { error: 'Reconnecte-toi pour continuer.' }
  const { error } = await supabase.from('investor_projects').update({ prix_nuit: ent(prixNuit, 1e4, 1), nuits_an: ent(nuitsAn, 365) }).eq('id', bien).eq('user_id', id)
  if (error) return { error: ERR }
  revalidatePath(PAGE)
  return {}
}

export async function supprimerBien(bien: string): Promise<Res> {
  const { supabase, id } = await moi()
  if (!id) return { error: 'Reconnecte-toi pour continuer.' }
  const { error } = await supabase.from('investor_projects').delete().eq('id', bien).eq('user_id', id)
  if (error) return { error: ERR }
  revalidatePath(PAGE)
  return {}
}

/** Efface la situation et tous les biens. Les logements déjà créés côté hôte restent. */
export async function toutEffacer(): Promise<Res> {
  const { supabase, id } = await moi()
  if (!id) return { error: 'Reconnecte-toi pour continuer.' }
  const a = await supabase.from('investor_situation').delete().eq('user_id', id)
  const b = await supabase.from('investor_projects').delete().eq('user_id', id)
  revalidatePath(PAGE)
  return a.error || b.error ? { error: 'Tout n’a pas pu être effacé. Réessaie dans un instant.' } : {}
}

/** Le bien acheté devient un logement de l'espace hôte, sans rien ressaisir */
export async function devenirLogement(bien: string, garderSituation: boolean): Promise<Res> {
  const { supabase, id } = await moi()
  if (!id) return { error: 'Reconnecte-toi pour continuer.' }
  const { data: b } = await supabase.from('investor_projects')
    .select('nom, ville, type_logement, nb_chambres, surface_m2, dpe, logement_id').eq('id', bien).eq('user_id', id).maybeSingle()
  if (!b) return { error: 'Ce bien est introuvable. Recharge la page.' }
  if (b.logement_id) return { id: b.logement_id as string }
  const chambres = Number(b.nb_chambres) || 0
  const r = await createLogement({
    nom: b.nom as string, adresse: (b.ville as string | null) ?? '', pays: 'FR',
    type_logement: b.type_logement === 'maison' ? 'maison' : chambres === 0 ? 'studio' : 'appartement',
    surface_m2: b.surface_m2 as number | null, nb_chambres: chambres, dpe: b.dpe as string | null,
    capacite_max: Math.max(2, chambres * 2), animaux_acceptes: false, fumeur_accepte: false,
  })
  if (r.error || !r.id) return { error: r.error ?? ERR }
  await supabase.from('investor_projects').update({ logement_id: r.id }).eq('id', bien).eq('user_id', id)
  if (!garderSituation) await supabase.from('investor_situation').delete().eq('user_id', id)
  revalidateTag(`spaces:${id}`)
  revalidatePath(PAGE)
  return { id: r.id }
}
