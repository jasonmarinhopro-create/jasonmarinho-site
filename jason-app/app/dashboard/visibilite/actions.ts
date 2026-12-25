'use server'

// Trouver des voyageurs (25/12/2026). Rien n'est envoyé d'ici : l'hôte copie,
// publie ou écrit lui-même, puis dit que c'est fait.
import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import { fetchPlaceFromMapsUrl } from '@/lib/audit-gbp/places-api'
import { auditExpress, isGoogleMapsUrl } from '@/lib/audit-gbp/express'
import { PlacesBudgetError } from '@/lib/google/places-budget'
import { rateLimit } from '@/lib/security/rate-limit'
import { logger } from '@/lib/logger'
import { parisToday } from '@/lib/stripe/deposit-window'
import { cleanSuivi, type Suivi } from '@/lib/voyageurs/fiche'
import { lienPropre, type Statut } from '@/lib/voyageurs-direct/message'
import { estTrouve } from '@/lib/voyageurs-direct/plan'
import { cleanReglages, pointsDe, TYPES_GOOGLE, type FicheGoogle, type Reglages, type TypeGoogle } from '@/lib/voyageurs-direct/google'
import { lireReglages } from './_ui/donnees'

const log = logger('visibilite')
type Res = { error?: string }
const RATE = 'Pas enregistré. Réessaie dans un instant.'
const UUID = /^[0-9a-f-]{36}$/i
const JOUR = /^\d{4}-\d{2}-\d{2}$/
const frais = () => revalidatePath('/dashboard/visibilite', 'layout')

async function compte() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  return { supabase, user }
}
type Supabase = Awaited<ReturnType<typeof createClient>>
async function ecrireReglages(supabase: Supabase, userId: string, patch: Partial<Reglages>): Promise<Res> {
  // Lecture ratée : on n'écrit rien, sinon les autres réglages seraient effacés
  const lu = await supabase.from('visibilite_reglages').select('reglages').eq('user_id', userId).maybeSingle()
  if (lu.error) { log.error('réglages, lecture', { msg: lu.error.message }); return { error: RATE } }
  const reglages = cleanReglages({ ...cleanReglages(lu.data?.reglages), ...patch })
  const { error } = await supabase.from('visibilite_reglages').upsert({ user_id: userId, reglages, updated_at: new Date().toISOString() }, { onConflict: 'user_id' })
  if (!error) return {}
  log.error('réglages', { msg: error.message })
  return { error: RATE }
}

/** « Oui, c'est fait » : l'hôte a publié dans un groupe ou écrit à un ancien voyageur */
export async function noterFait(o: { type: 'groupe' | 'voyageur'; id: string; logementId: string | null; du: string | null; au: string | null }): Promise<Res> {
  const { supabase, user } = await compte()
  if (!user) return { error: 'Reconnecte-toi pour continuer.' }
  if (!UUID.test(o.id) || (o.type !== 'groupe' && o.type !== 'voyageur')) return { error: RATE }
  const logementId = o.logementId && UUID.test(o.logementId) ? o.logementId : null
  // Le logement et le voyageur doivent être ceux de l'hôte
  const [l, v] = await Promise.all([
    logementId ? supabase.from('logements').select('id').eq('id', logementId).eq('user_id', user.id).maybeSingle() : null,
    o.type === 'voyageur' ? supabase.from('voyageurs').select('id, suivi').eq('id', o.id).eq('user_id', user.id).maybeSingle() : null,
  ])
  if (o.type === 'voyageur' && !v?.data) return { error: 'Voyageur introuvable.' }
  const { error } = await supabase.from('visibilite_actions').insert({
    user_id: user.id, type: o.type, logement_id: l?.data?.id ?? null, group_id: o.type === 'groupe' ? o.id : null, voyageur_id: o.type === 'voyageur' ? o.id : null,
    du: o.du && JOUR.test(o.du) ? o.du : null, au: o.au && JOUR.test(o.au) ? o.au : null,
  })
  if (error) { log.error('action', { msg: error.message }); return { error: RATE } }
  if (o.type === 'groupe') await supabase.from('user_community_memberships').upsert({ user_id: user.id, group_id: o.id, status: 'joined' }, { onConflict: 'user_id,group_id' })
  else {
    // Même date que l'invitation de la fiche du voyageur : pas de relance deux fois
    await supabase.from('voyageurs').update({ suivi: { ...((v!.data!.suivi ?? {}) as Suivi), ...cleanSuivi({ invite_le: parisToday() }) } }).eq('id', o.id).eq('user_id', user.id)
    revalidatePath(`/dashboard/voyageurs/${o.id}`)
  }
  frais()
  return {}
}

/** « Ne plus me le proposer » */
export async function nePlusProposer(voyageurId: string): Promise<Res> {
  const { supabase, user } = await compte()
  if (!user) return { error: 'Reconnecte-toi pour continuer.' }
  const { data } = await supabase.from('voyageurs').select('suivi').eq('id', voyageurId).eq('user_id', user.id).maybeSingle()
  if (!data) return { error: 'Voyageur introuvable.' }
  const { error } = await supabase.from('voyageurs').update({ suivi: { ...((data.suivi ?? {}) as Suivi), jamais: true } }).eq('id', voyageurId).eq('user_id', user.id)
  if (error) return { error: RATE }
  revalidatePath(`/dashboard/voyageurs/${voyageurId}`)
  frais()
  return {}
}

/** Où réserver : la page Driing ou le lien de l'hôte, gardé sur la fiche du logement */
export async function garderLien(logementId: string, brut: string): Promise<Res & { lien?: string }> {
  const { supabase, user } = await compte()
  if (!user) return { error: 'Reconnecte-toi pour continuer.' }
  const r = lienPropre(brut)
  if ('erreur' in r) return { error: r.erreur }
  if (logementId) {
    const { data, error } = await supabase.from('logements').update(r.driing ? { lien_driing: r.lien } : { lien_site_direct: r.lien }).eq('id', logementId).eq('user_id', user.id).select('id').maybeSingle()
    if (error || !data) return { error: RATE }
    revalidatePath(`/dashboard/logements/${logementId}`)
    frais()
  }
  return { lien: r.lien }
}

/** « Par message privé » : pas besoin de lien pour ce logement */
export async function reserverParMessage(logementId: string): Promise<Res> {
  const { supabase, user } = await compte()
  if (!user) return { error: 'Reconnecte-toi pour continuer.' }
  if (!UUID.test(logementId)) return {}
  const { mp = [] } = await lireReglages(supabase, user.id)
  const r = await ecrireReglages(supabase, user.id, { mp: [...new Set([...mp, logementId])] })
  if (!r.error) frais()
  return r
}

export async function garderStatut(statut: Statut): Promise<Res> {
  const { supabase, user } = await compte()
  if (!user) return { error: 'Reconnecte-toi pour continuer.' }
  const r = await ecrireReglages(supabase, user.id, { statut })
  if (!r.error) frais()
  return r
}

export async function direTrouve(sejourId: string, trouve: string): Promise<Res> {
  const { supabase, user } = await compte()
  if (!user) return { error: 'Reconnecte-toi pour continuer.' }
  if (!estTrouve(trouve)) return { error: RATE }
  const { error } = await supabase.from('sejours').update({ trouve_par: trouve }).eq('id', sejourId).eq('user_id', user.id)
  if (error) return { error: RATE }
  frais()
  return {}
}

// ─── Google ───────────────────────────────────────────────────────────────

export async function choisirTypeGoogle(type: TypeGoogle): Promise<Res> {
  const { supabase, user } = await compte()
  if (!user) return { error: 'Reconnecte-toi pour continuer.' }
  if (!TYPES_GOOGLE.some(t => t.v === type)) return { error: RATE }
  return ecrireReglages(supabase, user.id, { google_type: type })
}

/** Lit la fiche une fois (deux appels Google au plus, comptés par takePlacesCall) et garde les points à corriger */
export async function verifierFiche(brut: string, type: TypeGoogle): Promise<Res & { fiche?: FicheGoogle }> {
  const { supabase, user } = await compte()
  if (!user) return { error: 'Reconnecte-toi pour continuer.' }
  const url = String(brut ?? '').trim().slice(0, 600)
  if (!isGoogleMapsUrl(url)) return { error: 'Colle le lien « Partager » de ta fiche sur Google Maps.' }
  const cle = process.env.GOOGLE_PLACES_API_KEY
  if (!cle) return { error: 'La vérification est indisponible pour le moment.' }
  // Part gratuite de Google partagée par tous les comptes
  const rl = await rateLimit('placesAudit', user.id, 10, 60 * 60 * 1000)
  if (!rl.allowed) return { error: 'Tu as vérifié beaucoup de fiches : réessaie dans une heure.' }
  try {
    const r = auditExpress(await fetchPlaceFromMapsUrl(url, cle))
    const fiche: FicheGoogle = { nom: r.fiche.nom, url, le: parisToday(), points: pointsDe(r.conseils, type), faits: [] }
    const garde = await ecrireReglages(supabase, user.id, { fiche, google_type: type })
    if (!garde.error) frais()
    return { fiche }
  } catch (e) {
    if (e instanceof PlacesBudgetError) return { error: 'La vérification est en pause jusqu’au 1er du mois prochain (limite gratuite de Google atteinte).' }
    const msg = e instanceof Error ? e.message : ''
    if (msg.includes('Aucun établissement') || msg.includes('Impossible d\'extraire')) return { error: 'Je ne trouve pas de fiche derrière ce lien. Ouvre ta fiche sur Google Maps, touche « Partager » et copie le lien.' }
    log.error('Places API', { msg: msg.slice(0, 600) })
    return { error: 'Google ne répond pas pour le moment. Réessaie dans quelques minutes.' }
  }
}

/** « C'est corrigé » : on passe au point suivant */
export async function pointCorrige(titre: string): Promise<Res> {
  const { supabase, user } = await compte()
  if (!user) return { error: 'Reconnecte-toi pour continuer.' }
  const { fiche } = await lireReglages(supabase, user.id)
  if (!fiche) return { error: RATE }
  const r = await ecrireReglages(supabase, user.id, { fiche: { ...fiche, faits: [...new Set([...fiche.faits, String(titre).slice(0, 200)])] } })
  if (!r.error) frais()
  return r
}
