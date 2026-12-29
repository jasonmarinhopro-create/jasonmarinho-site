// Calculs de l'espace investisseur (25/12/2026). Purs et testés.
// Toujours des estimations : la banque décide. Ne jamais écrire « accordé »,
// « éligible » ou « score » dans les textes qui s'en servent.

export const REGLES = {
  /** Plafond d'effort et durée, règle du HCSF, assurance comprise */
  effort: 0.35, dureeMax: 25,
  /** Valeurs de départ, modifiables ou annoncées comme telles à l'écran */
  taux: 3.7, assurance: 0.3, frais: 0.08,
  /** Part d'un loyer longue durée retenue par beaucoup de banques : un usage, pas une règle */
  partLoyer: 0.7,
  /** Commission Airbnb, TVA comprise, depuis le 13/10/2026 */
  commission: 0.186,
} as const

export const ONGLETS = ['projet', 'budget', 'biens', 'revenus'] as const
export type Onglet = typeof ONGLETS[number]

export interface Situation {
  statut: 'salarie' | 'independant'; a_deux: boolean
  revenus: number; credits: number; loyer: number; epargne: number; a_garder: number
  duree: number; taux: number | null
}

export type Points = Partial<Record<'mairie' | 'copro', boolean>>

export interface Bien {
  id: string; nom: string; ville: string; code_insee: string | null
  type: 'appartement' | 'maison'; chambres: number; surface: number | null; dpe: string | null
  prix: number; travaux: number; charges: number | null
  prix_nuit: number | null; nuits_an: number | null; loyer_lld: number | null
  points: Points; vise: boolean; logement_id: string | null
  /** Prêt essayé sur guidhote.fr, utilisé tant que la situation n'est pas remplie */
  pret?: PretEssaye | null
}

export interface PretEssaye { apport: number; duree: number; taux: number }

export interface Marche {
  insee: string; nom: string; dep: string
  /** Loyers d'annonce au m2, charges comprises */
  loyerM2: { petit: number | null; grand: number | null; maison: number | null }
  /** Prix d'achat des appartements au m2 */
  prixM2: number | null
  nuit: { prix: number; bas: number | null; haut: number | null; source: string; date: string; releve: boolean } | null
  /** Nuits louées par an : un logement sur deux, la moyenne, le quart le mieux loué */
  nuits: [number, number, number]; nuitsRelevees: boolean
  menage: number
  saison: { region: string; part: number[]; sejour: number }
}

export type Scenario = 'prudent' | 'moyen' | 'bon'
const RANG: Record<Scenario, number> = { prudent: 0, moyen: 1, bon: 2 }

/** Mensualité, assurance comprise */
export function mensualite(capital: number, taux: number, annees: number): number {
  if (capital <= 0 || annees <= 0) return 0
  const n = annees * 12, r = taux / 1200
  const hors = r === 0 ? capital / n : capital * r / (1 - (1 + r) ** -n)
  return hors + capital * REGLES.assurance / 1200
}

export function budget(s: Situation, loyerLld = 0) {
  const u = mensualite(1, s.taux ?? REGLES.taux, s.duree)
  const apport = Math.max(0, s.epargne - s.a_garder)
  const de = (revenus: number) => {
    const max = Math.max(0, revenus * REGLES.effort - s.credits), pret = max / u
    // Rien à emprunter : l'apport seul reste un budget
    return { mensualite: max, pret, prix: (pret + apport) / (1 + REGLES.frais) }
  }
  const seul = de(s.revenus), avecLoyer = de(s.revenus + loyerLld * REGLES.partLoyer)
  return { ...seul, apport, prixAvecLoyer: avecLoyer.prix, resteAVivre: s.revenus - s.credits - s.loyer - seul.mensualite }
}

export function loyerMarche(b: Pick<Bien, 'type' | 'chambres' | 'surface'>, m: Marche | null): number | null {
  if (!m || !b.surface) return null
  const auM2 = b.type === 'maison' ? m.loyerM2.maison : b.chambres <= 1 ? m.loyerM2.petit : m.loyerM2.grand
  return auM2 ? Math.round(auM2 * b.surface / 10) * 10 : null
}

/** Écart du prix demandé avec les ventes de la commune. Appartements seulement : pas de prix des maisons. */
export function ecartPrix(b: Pick<Bien, 'type' | 'prix' | 'surface'>, m: Marche | null) {
  if (!m?.prixM2 || !b.surface || b.type !== 'appartement' || b.prix <= 0) return null
  const auM2 = b.prix / b.surface
  return { auM2: Math.round(auM2), marche: m.prixM2, pct: Math.round((auM2 / m.prixM2 - 1) * 100) }
}

/** Taux et durée retenus : la situation d'abord, sinon le prêt essayé sur le site */
export const pretRetenu = (b: Bien, s: Situation | null) => ({ taux: (s ? s.taux : b.pret?.taux) ?? REGLES.taux, duree: (s ? s.duree : b.pret?.duree) ?? REGLES.dureeMax })

export function financer(b: Bien, s: Situation | null, m: Marche | null) {
  const frais = b.prix * REGLES.frais, total = b.prix + frais + b.travaux
  const apport = Math.min(total, Math.max(0, s ? s.epargne - s.a_garder : b.pret?.apport ?? 0)), p = pretRetenu(b, s)
  const pret = total - apport
  const mens = mensualite(pret, p.taux, p.duree)
  const lld = b.loyer_lld ?? loyerMarche(b, m)
  const revenus = s ? s.revenus + (lld ?? 0) * REGLES.partLoyer : 0
  return {
    total, frais, apport, pret, mensualite: mens, lld,
    epargneRestante: s ? s.epargne - apport : null,
    effort: s && revenus > 0 ? (s.credits + mens) / revenus * 100 : null,
    resteLld: lld === null ? null : lld - mens - (b.charges ?? 0),
  }
}

export function revenus(b: Bien, s: Situation | null, m: Marche | null, sc: Scenario = 'moyen') {
  const prix = b.prix_nuit ?? m?.nuit?.prix ?? null
  if (!prix) return null
  const table = m?.nuits ?? null
  const nuits = b.nuits_an ?? table?.[RANG[sc]] ?? null
  if (nuits === null) return null
  const f = financer(b, s, m)
  // Prix relevés ménage compris : le ménage est donc une dépense, un par séjour
  const menageParNuit = m ? m.menage / m.saison.sejour : 0
  const an = prix * nuits, mois = an / 12
  const l = {
    loyers: Math.round(mois), commission: Math.round(mois * REGLES.commission), menage: Math.round(nuits / 12 * menageParNuit),
    charges: Math.round(b.charges ?? 0), mensualite: Math.round(f.mensualite),
  }
  const parNuit = prix * (1 - REGLES.commission) - menageParNuit
  return {
    prix, nuits, an, ...l,
    reste: l.loyers - l.commission - l.menage - l.charges - l.mensualite,
    /** Nuits à louer par an pour tout payer, null si une nuit ne rapporte rien */
    seuil: parNuit > 0 ? Math.ceil((f.mensualite + (b.charges ?? 0)) * 12 / parNuit) : null,
    parMois: m ? m.saison.part.map(p => Math.round(an * p / 100)) : null,
  }
}

export type EtatPoint = 'ok' | 'non' | 'voir'
/** Les quatre vérifications avant une offre. « Non » = le projet ne tient pas en l'état. */
export function verifier(b: Bien, s: Situation | null, m: Marche | null): Record<'mairie' | 'copro' | 'dpe' | 'planb', EtatPoint> {
  const de = (v: boolean | undefined): EtatPoint => v === undefined ? 'voir' : v ? 'ok' : 'non'
  const f = financer(b, s, m)
  return {
    mairie: de(b.points.mairie),
    copro: b.type === 'maison' && b.points.copro === undefined ? 'ok' : de(b.points.copro),
    dpe: !b.dpe ? 'voir' : 'ABCD'.includes(b.dpe) ? 'ok' : b.dpe === 'E' ? 'voir' : 'non',
    planb: f.resteLld === null || b.charges === null ? 'voir' : f.resteLld >= 0 ? 'ok' : 'non',
  }
}
