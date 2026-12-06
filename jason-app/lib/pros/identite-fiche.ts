import 'server-only'
// Changement de SIRET ou de téléphone depuis « Ma fiche » (06/12/2026) : mêmes
// contrôles qu'à l'inscription. Avant, la fiche enregistrait n'importe quel
// numéro, sans INSEE ni registre, et gardait sa date de vérification.
//  - SIRET nouveau : clé, INSEE 3.11, nom pour un entrepreneur individuel,
//    libre au registre (un SIRET = un compte) ;
//  - téléphone nouveau : valable et libre au registre (un numéro = un compte) ;
//  - l'ancien numéro quitte le registre, sauf s'il a servi à la demande offerte.
import { getServiceClient } from '@/lib/supabase/service'
import { logger } from '@/lib/logger'
import { METIERS, type ProKind } from './metiers'
import { verifierSiret, MESSAGES_SIRET } from './identite'
import { changementIdentite } from './identite-fiche-regles'
import { identifiantLibre, reserverIdentifiant, messageChamp } from './offre-serveur'

const log = logger('pros/identite-fiche')

export async function colonnesIdentiteFiche(
  kind: ProKind,
  proId: string,
  saisie: { siret?: string | null; telephone?: string | null },
): Promise<{ error: string } | { cols: Record<string, unknown> }> {
  const db = getServiceClient()
  const { data: f, error } = await db.from(METIERS[kind].table)
    .select('id, user_id, full_name, prenom, nom, siret, telephone, telephone_e164, dispense_fiche_complete, demande_offerte_at')
    .eq('id', proId).maybeSingle()
  if (error || !f) {
    log.error('lecture', { msg: error?.message })
    return { error: 'Erreur lors de la sauvegarde, réessaie dans un instant.' }
  }
  const ch = changementIdentite({
    siret: f.siret ?? null, telephone: f.telephone ?? null, telephone_e164: f.telephone_e164 ?? null,
    dispense: !!f.dispense_fiche_complete,
  }, saisie)
  if ('error' in ch) return ch

  const userId = (f.user_id as string | null) ?? null
  const cols: Record<string, unknown> = {}
  let offre: string | null = null

  const remplacer = async (type: 'siret' | 'telephone', valeur: string | null): Promise<string | null> => {
    if (userId && valeur) {
      const libre = await identifiantLibre(type, valeur, userId).catch(() => null)
      if (!libre) return 'Service indisponible, réessaie dans un instant.'
      if (!libre.libre) return messageChamp(type)
      offre = offre ?? libre.offre
    }
    return null
  }
  const inscrire = async (type: 'siret' | 'telephone', valeur: string | null): Promise<string | null> => {
    if (userId && valeur) {
      const r = await reserverIdentifiant(kind, proId, userId, type, valeur)
      if (!r.ok) return messageChamp(type)
    }
    // Ancien numéro de cette fiche retiré du registre (gardé s'il a servi à la demande offerte)
    let q = db.from('pro_identifiants').delete().eq('fiche_kind', kind).eq('fiche_id', proId).eq('type', type).is('offre_utilisee_at', null)
    if (valeur) q = q.neq('valeur', valeur)
    await q
    return null
  }

  if (ch.siret !== null) {
    if (ch.siret === '') {
      Object.assign(cols, { siret: null, siret_verifie_at: null, siret_infos: null })
    } else {
      const err = await remplacer('siret', ch.siret)
      if (err) return { error: err }
      const mots = String(f.full_name ?? '').trim().split(/\s+/)
      const declare = { prenom: String(f.prenom || mots[0] || ''), nom: String(f.nom || mots.slice(1).join(' ') || '') }
      const v = await verifierSiret(kind, ch.siret, declare, process.env.INSEE_API_KEY)
      if (!v.ok) return { error: MESSAGES_SIRET[v.refus] }
      Object.assign(cols, {
        siret: ch.siret, siret_verifie_at: new Date().toISOString(),
        siret_infos: { ...v.infos, activiteCoherente: v.activiteCoherente, aRevoir: v.aRevoir },
      })
    }
  }
  if (ch.telephone !== null && ch.telephone.e164 !== (f.telephone_e164 ?? null)) {
    const err = await remplacer('telephone', ch.telephone.e164)
    if (err) return { error: err }
  }
  // Registre mis à jour une fois tous les contrôles passés
  if (ch.siret !== null) {
    const err = await inscrire('siret', ch.siret || null)
    if (err) return { error: err }
  }
  if (ch.telephone !== null) {
    if (ch.telephone.e164 !== (f.telephone_e164 ?? null)) {
      const err = await inscrire('telephone', ch.telephone.e164)
      if (err) return { error: err }
    }
    Object.assign(cols, { telephone: ch.telephone.brut || null, telephone_e164: ch.telephone.e164 })
  }
  if (offre && !f.demande_offerte_at) cols.demande_offerte_at = offre
  return { cols }
}
