// « Fiche complète » (offre du 06/12/2026) : ce qui manque pour être visible dans
// l'annuaire. Même règle que la colonne calculée fiche_complete (migration 205),
// lue ici pour l'expliquer au pro. Testé (fiche-visible.test.ts).

export interface FicheIdentiteRow {
  logo_url?: string | null
  portfolio_photos?: string[] | null
  bio?: string | null
  ville?: string | null
  prenom?: string | null
  nom?: string | null
  telephone_e164?: string | null
  siret_verifie_at?: string | null
  dispense_fiche_complete?: boolean | null
  fiche_complete?: boolean | null
}

const plein = (s: string | null | undefined) => !!String(s ?? '').trim()

/** Points manquants, dans l'ordre où le pro les règle dans Ma fiche. */
export function manquesFiche(f: FicheIdentiteRow): string[] {
  const m: string[] = []
  // Une photo de son travail (18/12/2026) : le logo seul ne suffit plus (migration 218)
  if (!(f.portfolio_photos?.length)) m.push('au moins une photo de ton travail')
  if (String(f.bio ?? '').trim().length < 20) m.push('une présentation (20 caractères au moins)')
  if (!plein(f.ville)) m.push('ta ville')
  if (!plein(f.prenom) || !plein(f.nom)) m.push('ton prénom et ton nom')
  if (!f.telephone_e164) m.push('ton numéro de téléphone')
  if (!f.siret_verifie_at) m.push('ton SIRET vérifié')
  return m
}

export type EtatVisibilite =
  | { etat: 'visible' }
  | { etat: 'invisible'; manques: string[] }
  | { etat: 'rappel'; manques: string[] }

/** Fondateur dispensé : rappel en douceur, la fiche reste en ligne. */
export function etatVisibilite(f: FicheIdentiteRow): EtatVisibilite {
  if (f.fiche_complete === undefined || f.fiche_complete === null) return { etat: 'visible' } // migration 205 absente
  const manques = manquesFiche(f)
  if (f.dispense_fiche_complete) return manques.length ? { etat: 'rappel', manques } : { etat: 'visible' }
  if (f.fiche_complete) return { etat: 'visible' }
  return { etat: 'invisible', manques: manques.length ? manques : ['quelques informations'] }
}

/** « a, b et c » */
export function liste(xs: string[]): string {
  return xs.length <= 1 ? (xs[0] ?? '') : `${xs.slice(0, -1).join(', ')} et ${xs[xs.length - 1]}`
}
