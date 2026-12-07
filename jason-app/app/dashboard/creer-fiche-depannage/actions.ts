'use server'

// Créer ma fiche Dépannage depuis l'app (compte déjà connecté), 31/10/2026.
// Même parcours que le ménage : fiche enregistrée en attente de paiement, puis
// Stripe Checkout (place Fondateur tant qu'il en reste). Fermé tant que le
// métier n'est pas ouvert (METIERS.depannage.ouvert), sauf pour l'admin qui teste.
import { getServiceClient } from '@/lib/supabase/service'
import { createClient } from '@/lib/supabase/server'
import { logger } from '@/lib/logger'
import { creerFicheAvecOffre } from '@/lib/pros/offre-serveur'
import { METIERS, SPECIALITES_DEPANNAGE } from '@/lib/pros/metiers'
import { DELAIS_DEPANNAGE } from '@/lib/pros/depannage'

const log = logger('creer-fiche-depannage/actions')
const M = METIERS.depannage
const ALLOWED_SPECIALITES = new Set<string>(SPECIALITES_DEPANNAGE.map(s => s.id))
const ALLOWED_DELAI = new Set<string>(DELAIS_DEPANNAGE.map(d => d.id))

export interface DepannageSignupPayload {
  fullName: string
  pseudo: string
  ville: string
  zoneCouverte: string
  telephone: string
  siret: string
  tarifHeure: number | null
  deplacementPrix: number | null
  delaiIntervention: string
  specialites: string[]
  bio: string
  /** Offre des pros (06/12/2026) : identité vérifiée et formule */
  prenom?: string
  nom?: string
  formule?: string
  /** Code de parrainage saisi (facultatif) */
  parrain?: string
}

const intOrNull = (v: unknown, max: number) => (typeof v === 'number' && Number.isFinite(v) && v >= 0 && v <= max ? Math.round(v) : null)

export async function submitDepannageSignup(payload: DepannageSignupPayload): Promise<{ checkoutUrl?: string; redirect?: string; error?: string; champ?: string | null }> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'Non authentifié.' }

  const admin = getServiceClient()
  if (!M.ouvert) {
    const { data: profile } = await admin.from('profiles').select('role').eq('id', user.id).maybeSingle()
    if (profile?.role !== 'admin') return { error: 'Les inscriptions ouvrent très bientôt.' }
  }

  const fullName = (String(payload.fullName || '').trim() || `${String(payload.prenom || '').trim()} ${String(payload.nom || '').trim()}`.trim()).slice(0, 100)
  const ville = String(payload.ville || '').trim().slice(0, 80)
  if (!fullName || !ville) return { error: 'Nom et ville sont obligatoires.' }
  if (payload.delaiIntervention && !ALLOWED_DELAI.has(payload.delaiIntervention)) return { error: 'Délai d\'intervention invalide.' }
  const specialites = Array.from(new Set((payload.specialites || []).filter(s => ALLOWED_SPECIALITES.has(s)))).slice(0, 9)
  if (!specialites.length) return { error: 'Coche au moins une spécialité.' }

  const { data: existing } = await admin.from(M.table).select('id, status').eq('user_id', user.id).maybeSingle()
  if (existing) {
    return { error: existing.status === 'pending_payment' || existing.status === 'approved_pending_payment'
      ? 'Ta fiche est déjà enregistrée : finalise le paiement depuis Ma fiche.'
      : 'Une fiche est déjà rattachée à ce compte.' }
  }

  // Offre des pros (06/12/2026) : Fondateur ou Gratuit, identité vérifiée (lib/pros/offre-serveur.ts)
  const pseudo = String(payload.pseudo || '').trim().slice(0, 100)
  return creerFicheAvecOffre({
    kind: 'depannage', user: { id: user.id, email: user.email },
    row: {
      full_name: fullName,
      pseudo: pseudo || null,
      ville,
      zone_couverte: String(payload.zoneCouverte || '').trim().slice(0, 200) || null,
      tarif_heure: intOrNull(payload.tarifHeure, 500),
      deplacement_prix: intOrNull(payload.deplacementPrix, 500),
      delai_intervention: payload.delaiIntervention || null,
      specialites,
      langues: ['fr'],
      bio: String(payload.bio || '').trim().slice(0, 600) || null,
    },
    saisie: { prenom: payload.prenom ?? '', nom: payload.nom ?? '', telephone: payload.telephone, siret: payload.siret },
    formule: payload.formule, parrain: payload.parrain, nomAffiche: pseudo || fullName, ville,
  })
}
