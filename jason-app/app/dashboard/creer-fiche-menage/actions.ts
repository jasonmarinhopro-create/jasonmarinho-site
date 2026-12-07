'use server'

import { getServiceClient } from '@/lib/supabase/service'
import { createClient } from '@/lib/supabase/server'
import { logger } from '@/lib/logger'
import { normSiteUrl, siteUrlOk, SITE_URL_ERROR } from '@/lib/pros/site-url'
import { creerFicheAvecOffre } from '@/lib/pros/offre-serveur'
import { instaHandle } from '@/lib/pros/reseaux'

const log = logger('creer-fiche-menage/actions')

const ALLOWED_PRESTATIONS = new Set([
  'menage_standard', 'gestion_linge', 'repassage', 'reapprovisionnement',
  'etat_des_lieux_photo', 'petite_maintenance', 'nettoyage_exterieur', 'gestion_dechets',
])
const ALLOWED_EQUIPE = new Set(['solo', 'duo', 'equipe_3_5', 'equipe_6_plus'])
const ALLOWED_DELAI = new Set(['jour_meme', '24h', '48h', '72h'])
const ALLOWED_LANGUES = new Set(['fr', 'en', 'es', 'it', 'de', 'pt', 'ar', 'zh'])

export interface CleanerSignupPayload {
  fullName: string
  pseudo: string
  ville: string
  zoneCouverte: string
  siteUrl: string
  instagramHandle: string
  telephone: string
  tarifForfaitMin: number | null
  tarifForfaitMax: number | null
  tarifHeure: number | null
  equipeType: string
  logementsGeres: number | null
  delaiReservation: string
  assuranceRcPro: boolean
  siret: string
  bio: string
  prestations: string[]
  langues: string[]
  /** Offre des pros (06/12/2026) : identité vérifiée et formule */
  prenom?: string
  nom?: string
  formule?: string
  /** Code de parrainage saisi (facultatif) */
  parrain?: string
}

export async function submitCleanerSignup(
  payload: CleanerSignupPayload,
): Promise<{ checkoutUrl?: string; redirect?: string; error?: string; champ?: string | null }> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'Non authentifié.' }

  const fullName = (String(payload.fullName || '').trim() || `${String(payload.prenom || '').trim()} ${String(payload.nom || '').trim()}`.trim()).slice(0, 100)
  const pseudo = String(payload.pseudo || '').trim().slice(0, 100)
  const ville = String(payload.ville || '').trim().slice(0, 80)
  const siteUrl = normSiteUrl(payload.siteUrl)
  if (!fullName || !ville) {
    return { error: 'Nom et ville sont obligatoires.' }
  }
  if (siteUrl && !siteUrlOk(siteUrl)) {
    return { error: `Ton site : ${SITE_URL_ERROR}.` }
  }
  if (payload.equipeType && !ALLOWED_EQUIPE.has(payload.equipeType)) {
    return { error: 'Type d\'équipe invalide.' }
  }
  if (payload.delaiReservation && !ALLOWED_DELAI.has(payload.delaiReservation)) {
    return { error: 'Délai de réservation invalide.' }
  }

  const prestations = (payload.prestations || []).filter(p => ALLOWED_PRESTATIONS.has(p)).slice(0, 12)
  const langues = (payload.langues || []).filter(l => ALLOWED_LANGUES.has(l)).slice(0, 8)

  const admin = getServiceClient()

  const { data: existing } = await admin
    .from('cleaners')
    .select('id, status, stripe_subscription_id')
    .eq('user_id', user.id)
    .maybeSingle()
  if (existing) {
    return { error: existing.status === 'pending_payment' || existing.status === 'approved_pending_payment'
      ? 'Ta fiche est déjà enregistrée : finalise le paiement depuis Ma fiche.'
      : 'Une fiche est déjà rattachée à ce compte.' }
  }

  // Offre des pros (06/12/2026) : Fondateur ou Gratuit, identité vérifiée (lib/pros/offre-serveur.ts)
  return creerFicheAvecOffre({
    kind: 'cleaner', user: { id: user.id, email: user.email },
    row: {
      full_name: fullName,
      pseudo: pseudo || null,
      ville,
      zone_couverte: String(payload.zoneCouverte || '').trim().slice(0, 200) || null,
      site_url: siteUrl || null,
      instagram_handle: instaHandle(payload.instagramHandle) || null,
      tarif_forfait_min: payload.tarifForfaitMin ?? null,
      tarif_forfait_max: payload.tarifForfaitMax ?? null,
      tarif_heure: payload.tarifHeure ?? null,
      prestations: prestations.length ? prestations : null,
      equipe_type: payload.equipeType || null,
      logements_geres: payload.logementsGeres ?? null,
      delai_reservation: payload.delaiReservation || null,
      langues: langues.length ? langues : null,
      assurance_rc_pro: !!payload.assuranceRcPro,
      bio: String(payload.bio || '').trim().slice(0, 600) || null,
    },
    saisie: { prenom: payload.prenom ?? '', nom: payload.nom ?? '', telephone: payload.telephone, siret: payload.siret },
    formule: payload.formule, parrain: payload.parrain, nomAffiche: pseudo || fullName, ville,
  })
}
