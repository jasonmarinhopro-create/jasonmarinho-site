// Règles pures du changement de SIRET ou de téléphone depuis « Ma fiche » (testées).
import { nettoyerSiret, normaliserTelephone } from './identite'

export type ChangementIdentite =
  | { error: string }
  | {
      /** null : SIRET inchangé ; '' : SIRET retiré ; sinon le nouveau SIRET (14 chiffres) */
      siret: string | null
      /** null : numéro inchangé ; sinon le nouveau numéro (affiché et normalisé) */
      telephone: { brut: string; e164: string | null } | null
    }

const chiffres = (s: string | null | undefined) => String(s ?? '').replace(/[^0-9]/g, '')

/**
 * Compare la saisie à la fiche. Une fiche soumise à la règle « fiche complète »
 * (pas les fondateurs dispensés) garde un SIRET et un téléphone valables.
 */
export function changementIdentite(
  avant: { siret: string | null; telephone: string | null; telephone_e164: string | null; dispense: boolean },
  saisie: { siret?: string | null; telephone?: string | null },
): ChangementIdentite {
  let siret: string | null = null
  if (saisie.siret !== undefined) {
    const brut = String(saisie.siret ?? '').trim()
    if (chiffres(brut) !== chiffres(avant.siret)) {
      if (!brut) {
        if (!avant.dispense) return { error: 'Le SIRET est obligatoire pour être visible dans l’annuaire.' }
        siret = ''
      } else {
        const s = nettoyerSiret(brut)
        if (!s) return { error: 'Le SIRET doit faire 14 chiffres.' }
        siret = s
      }
    }
  }
  let telephone: { brut: string; e164: string | null } | null = null
  if (saisie.telephone !== undefined) {
    const brut = String(saisie.telephone ?? '').trim().slice(0, 30)
    const e164 = normaliserTelephone(brut)
    const avantE164 = avant.telephone_e164 ?? normaliserTelephone(avant.telephone)
    if (brut && !e164) return { error: 'Ce numéro de téléphone n’est pas valable. Exemple : 06 12 34 56 78.' }
    if (!brut && !avant.dispense) return { error: 'Le téléphone est obligatoire pour être visible dans l’annuaire.' }
    if (e164 !== avantE164 || brut !== String(avant.telephone ?? '').trim()) telephone = { brut, e164 }
  }
  return { siret, telephone }
}
