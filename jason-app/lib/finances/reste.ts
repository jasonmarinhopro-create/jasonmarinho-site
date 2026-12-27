// Ce qu'il reste vraiment (25/12/2026) : commissions estimées, crédit entier,
// impôts, logements gérés pour un propriétaire, trois prochains mois, prix
// plancher d'une nuit, alertes. Calculs purs, testés dans reste.test.ts.
import {
  addDays, addMonthsIso, daysBetween, inRange, monthKey, normName, round2,
  type Canal, type ChargeLine, type LogementFin, type OccupationStay, type RevenueLine,
} from './engine'
import { ABATTEMENT, PLAFOND_MICRO, PLAFOND_NON_CLASSE, PRELEVEMENTS_SOCIAUX, SEUIL_LMP, fiscalCategory, type FiscalFR } from './fiscal'
import { ADULTES_DEPART, tauxDe, type Reglages, type ReglagesLogement } from './reglages'
import { computeTaxeSejour } from '@/lib/lcd/taxe-sejour'
import { additionnellesDe } from '@/lib/lcd/taxe-communes'

const memeLieu = (a: { logementId: string | null; logementNom: string }, b: { logementId: string | null; logementNom: string }) =>
  (!!a.logementId && a.logementId === b.logementId) || normName(a.logementNom) === normName(b.logementNom)

/** Fiche d'une ligne : par id, sinon par nom */
export function ficheDe(row: { logementId: string | null; logementNom: string }, logements: LogementFin[]): LogementFin | undefined {
  return (row.logementId ? logements.find(l => l.id === row.logementId) : undefined) ?? logements.find(l => normName(l.nom) === normName(row.logementNom))
}

// ─── Commissions ────────────────────────────────────────────────────────────

/**
 * Remplit la commission des séjours où elle manque, au taux de la plateforme.
 * Une commission déjà notée comme dépense n'est pas comptée une 2e fois :
 * même logement et même date (import d'un relevé), sinon facture du mois ou du
 * mois suivant (Booking facture au mois).
 */
export function estimerCommissions(lines: RevenueLine[], charges: ChargeLine[], r: Reglages): RevenueLine[] {
  const notees = charges.filter(c => c.categorie === 'commissions_plateforme')
  const prises = new Set<string>()
  const couvertes = new Set<string>()
  const manque = lines.filter(l => l.commission == null && !l.horsRevenus)
  for (const l of manque) {
    const c = notees.find(x => !prises.has(x.id) && x.date === l.date && memeLieu(x, l) && x.montant < l.brut * 0.4)
    if (c) { prises.add(c.id); couvertes.add(l.id) }
  }
  for (const c of notees) {
    if (prises.has(c.id)) continue
    for (const decalage of [0, -1]) {
      const mois = monthKey(addMonthsIso(c.date, decalage))
      const cibles = manque.filter(l => !couvertes.has(l.id) && monthKey(l.date) === mois && memeLieu(c, l))
      if (!cibles.length) continue
      cibles.forEach(l => couvertes.add(l.id))
      break
    }
  }
  return lines.map(l => {
    if (l.commission != null || l.horsRevenus) return l
    if (couvertes.has(l.id)) return { ...l, commission: 0, commissionNotee: true }
    const t = tauxDe(r, l.canal)
    return t == null ? l : { ...l, commission: round2(l.brut * t / 100), commissionEstimee: true }
  })
}

// ─── Logements gérés pour un propriétaire ───────────────────────────────────

/** La fiche porte un autre nom que celui de l'hôte. Sert SEULEMENT à poser la
 *  question : un parent, un conjoint ou une société ne sont pas des clients.
 *  Seul `gere_conciergerie = true` fait un logement géré (Jason, 25/12/2026). */
export function autreProprietaire(proprietaire: string | null | undefined, hote: string | null | undefined): boolean {
  const mots = (s: string | null | undefined) => normName(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').split(/[^a-z0-9]+/).filter(Boolean).sort().join(' ')
  const p = mots(proprietaire)
  return !!p && p !== mots(hote)
}

/** Honoraires d'une ligne : % de ce qui reste après la plateforme */
export function honoraires(lines: RevenueLine[], logements: LogementFin[], start: string, end: string, today: string): number {
  let n = 0
  for (const l of lines) {
    if (l.horsRevenus || l.date > today || !inRange(l.date, start, end)) continue
    const f = ficheDe(l, logements)
    if (f?.gere) n += (l.brut - (l.commission ?? 0)) * ((f.honorairesPct ?? 0) / 100)
  }
  return round2(n)
}

// ─── Crédit et dépenses ─────────────────────────────────────────────────────

const estAchatEtale = (c: ChargeLine) => c.categorie === 'amortissement' || c.dureeAmortissement != null
export const totalCharge = (c: ChargeLine) => c.montant + (c.capital ?? 0)

/**
 * Ménages que l'hôte n'a pas notés, au coût écrit une fois : un par départ,
 * moins les ménages déjà notés ce mois-là. Un ménage répété couvre tout.
 */
export function menagesEstimes(occupation: OccupationStay[], charges: ChargeLine[], logements: LogementFin[], r: Reglages, start: string, end: string, today: string): { nb: number; montant: number } {
  const groupes = new Map<string, { n: number; cout: number; ex: OccupationStay }>()
  for (const o of occupation) {
    if (o.depart > today || !inRange(o.depart, start, end)) continue
    const f = ficheDe(o, logements), cout = f ? r.logements[f.id]?.menage : undefined
    if (!f || !cout) continue
    const k = `${f.id}|${monthKey(o.depart)}`, g = groupes.get(k)
    if (g) g.n += 1; else groupes.set(k, { n: 1, cout, ex: { ...o, logementId: f.id, logementNom: f.nom } })
  }
  let nb = 0, montant = 0
  for (const g of groupes.values()) {
    const notes = charges.filter(c => c.categorie === 'menage' && monthKey(c.date) === monthKey(g.ex.depart) && memeLieu(c, g.ex))
    const n = notes.some(c => c.frequence) ? 0 : Math.max(0, g.n - notes.length)
    nb += n; montant += n * g.cout
  }
  return { nb, montant: round2(montant) }
}

export interface Argent {
  recu: number; plateformes: number; depenses: number
  interets: number; capital: number; credit: number
  parCanal: Array<{ canal: Canal; brut: number; commission: number; estimee: boolean; inconnue: number }>
  parCategorie: Array<{ categorie: string; montant: number }>
  /** Crédit noté sans sa part de capital : le reste affiché est trop haut */
  capitalInconnu: boolean
  avantImpots: number
}

export function argentDe(lines: RevenueLine[], charges: ChargeLine[], start: string, end: string, today: string, menages = 0): Argent {
  let recu = 0, plateformes = 0, depenses = 0, interets = 0, capital = 0, capitalInconnu = false
  const canaux = new Map<Canal, { canal: Canal; brut: number; commission: number; estimee: boolean; inconnue: number }>()
  const cats = new Map<string, number>()
  if (menages > 0) { depenses += menages; cats.set('menage', menages) }
  for (const l of lines) {
    if (l.horsRevenus || l.date > today || !inRange(l.date, start, end)) continue
    recu += l.brut
    plateformes += l.commission ?? 0
    const c = canaux.get(l.canal) ?? { canal: l.canal, brut: 0, commission: 0, estimee: false, inconnue: 0 }
    c.brut += l.brut; c.commission += l.commission ?? 0
    if (l.commissionEstimee) c.estimee = true
    if (l.commission == null) c.inconnue += 1
    canaux.set(l.canal, c)
  }
  for (const c of charges) {
    if (estAchatEtale(c) || c.date > today || !inRange(c.date, start, end)) continue
    if (c.categorie === 'commissions_plateforme') { plateformes += c.montant; continue }
    if (c.categorie === 'credit') {
      interets += c.montant; capital += c.capital ?? 0
      if (c.capital == null && c.deductible) capitalInconnu = true
      continue
    }
    depenses += c.montant
    cats.set(c.categorie, (cats.get(c.categorie) ?? 0) + c.montant)
  }
  return {
    recu: round2(recu), plateformes: round2(plateformes), depenses: round2(depenses),
    interets: round2(interets), capital: round2(capital), credit: round2(interets + capital), capitalInconnu,
    parCanal: [...canaux.values()].map(c => ({ ...c, brut: round2(c.brut), commission: round2(c.commission) })).sort((a, b) => b.brut - a.brut),
    parCategorie: [...cats].map(([categorie, montant]) => ({ categorie, montant: round2(montant) })).sort((a, b) => b.montant - a.montant),
    avantImpots: round2(recu - plateformes - depenses - interets - capital),
  }
}

// ─── Impôts ─────────────────────────────────────────────────────────────────

/**
 * Le micro s'applique tant que la limite n'a pas été dépassée pendant les DEUX
 * années d'avant (entreprendre.service-public.gouv.fr, F23267 et F39451, lues
 * le 25/12/2026) : un premier dépassement ne change pas le calcul de l'année.
 */
export function microApplicable(lines: RevenueLine[], logements: LogementFin[], year: number): boolean {
  const depasse = (y: number) => {
    let total = 0, nonClasse = 0
    for (const l of lines) {
      if (l.horsRevenus || !l.aDeclarer || !l.date.startsWith(String(y))) continue
      const f = ficheDe(l, logements)
      if (f?.gere || (f?.pays ?? 'FR').toUpperCase() !== 'FR') continue
      total += l.brut
      if (fiscalCategory(f) === 'nonClasse') nonClasse += l.brut
    }
    return total > PLAFOND_MICRO || nonClasse > PLAFOND_NON_CLASSE
  }
  return !(depasse(year - 1) && depasse(year - 2))
}

/** Base imposée de l'année. null au-dessus de 23 000 € : l'Urssaf remplace les 18,6 %, le montant dépend du statut. */
export function baseImposee(fr: FiscalFR, micro: boolean): number | null {
  if (fr.recettesAnnee > SEUIL_LMP) return null
  if (!micro) return fr.baseReel
  // Moins de 305 € de recettes au micro : pas d'impôt (service-public, F32744)
  return fr.recettesAnnee < 305 ? 0 : fr.baseMicro
}

/** Part de la base de l'année qui revient à des lignes déjà reçues sur une période */
export function basePeriode(input: { base: number; annee: RevenueLine[]; vue: RevenueLine[]; logements: LogementFin[]; year: number; start: string; end: string; today: string }): number {
  const poids = (l: RevenueLine) => {
    if (l.horsRevenus || !l.aDeclarer || !l.date.startsWith(String(input.year))) return 0
    const f = ficheDe(l, input.logements)
    if (f?.gere || (f?.pays ?? 'FR').toUpperCase() !== 'FR') return 0
    return l.brut * (1 - ABATTEMENT[fiscalCategory(f)])
  }
  const total = input.annee.reduce((n, l) => n + poids(l), 0)
  if (total <= 0) return 0
  const part = input.vue.reduce((n, l) => n + (l.date <= input.today && inRange(l.date, input.start, input.end) ? poids(l) : 0), 0)
  return round2(input.base * part / total)
}

export const impotsSur = (base: number, tmi: number) => round2(base * (tmi + PRELEVEMENTS_SOCIAUX))

// ─── Trois prochains mois ───────────────────────────────────────────────────

export interface MoisAVenir {
  mois: string; sejours: number; sansPrix: number; reserve: number; plateformes: number; depenses: number; credit: number; reste: number
}

export function prochainsMois(input: {
  lines: RevenueLine[]; charges: ChargeLine[]; occupation: OccupationStay[]; logements: LogementFin[]; reglages: Reglages; today: string
}): MoisAVenir[] {
  const { today, logements, reglages } = input
  return [1, 2, 3].map(n => {
    const mois = monthKey(addMonthsIso(`${monthKey(today)}-01`, n))
    const lignes = input.lines.filter(l => !l.horsRevenus && monthKey(l.date) === mois)
    const occ = input.occupation.filter(o => monthKey(o.arrivee) === mois)
    const reserve = lignes.reduce((s, l) => s + l.brut, 0)
    const plateformes = lignes.reduce((s, l) => s + (l.commission ?? 0), 0)
    let depenses = 0, credit = 0
    // Un ménage déjà noté comme dépense répétée n'est pas ajouté à chaque départ
    const menageRepete = input.charges.filter(c => c.categorie === 'menage' && c.frequence)
    for (const c of input.charges) {
      if (estAchatEtale(c) || monthKey(c.date) !== mois) continue
      if (c.categorie === 'credit') credit += totalCharge(c); else depenses += c.montant
    }
    for (const o of occ) {
      if (menageRepete.some(c => memeLieu(c, o))) continue
      const f = ficheDe(o, logements)
      depenses += (f && reglages.logements[f.id]?.menage) || 0
    }
    return {
      mois, sejours: Math.max(occ.length, lignes.length), sansPrix: occ.filter(o => !o.avecMontant).length,
      reserve: round2(reserve), plateformes: round2(plateformes), depenses: round2(depenses), credit: round2(credit),
      reste: round2(reserve - plateformes - depenses - credit),
    }
  })
}

/** Nuits à louer en plus pour combler un manque, au prix habituel */
export function nuitsPourCombler(manque: number, resteParNuit: number): number | null {
  return manque > 0 && resteParNuit > 0 ? Math.ceil(manque / resteParNuit) : null
}

// ─── Ce qu'une nuit laisse ──────────────────────────────────────────────────

const FIXES = ['assurance', 'abonnement', 'taxe_fonciere', 'comptabilite', 'banque', 'credit']

export interface CoutsNuit {
  prix: number | null; nuitsSejour: number
  /** Ménage écrit par l'hôte, sinon moyenne de ses dépenses de ménage */
  menage: number | null; menageDeduit: boolean
  energie: number; fixes: number
  nuitsLouees: number
}

/** Coûts d'un logement sur les 12 derniers mois, ramenés à une nuit louée */
export function coutsNuit(lines: RevenueLine[], charges: ChargeLine[], occupation: OccupationStay[], reglage: ReglagesLogement | undefined, today: string): CoutsNuit {
  const debut = addDays(today, -365)
  const avecNuits = lines.filter(l => !l.horsRevenus && (l.nuits ?? 0) > 0 && l.date > debut)
  const nuits = avecNuits.reduce((n, l) => n + (l.nuits ?? 0), 0)
  const passees = occupation.filter(o => o.arrivee <= today && o.arrivee > debut)
  const nuitsLouees = passees.reduce((n, o) => n + Math.max(0, daysBetween(o.arrivee, o.depart < today ? o.depart : today)), 0)
  let menage = 0, nbMenage = 0, energie = 0, fixes = 0
  for (const c of charges) {
    if (estAchatEtale(c) || c.date > today || c.date <= debut) continue
    if (c.categorie === 'menage') { menage += c.montant; if (!c.frequence) nbMenage += 1 }
    else if (c.categorie === 'energie') energie += c.montant
    else if (FIXES.includes(c.categorie)) fixes += totalCharge(c)
  }
  const deduit = nbMenage >= 3 && passees.length >= 3 ? round2(menage / passees.length) : null
  return {
    prix: nuits > 0 ? Math.round(avecNuits.reduce((n, l) => n + l.brut, 0) / nuits) : null,
    nuitsSejour: avecNuits.length ? Math.min(14, Math.max(1, Math.round(nuits / avecNuits.length))) : 2,
    menage: reglage?.menage ?? deduit, menageDeduit: reglage?.menage == null && deduit != null,
    energie: nuitsLouees >= 10 ? round2(energie / nuitsLouees) : 0,
    fixes: nuitsLouees >= 10 ? round2(fixes / nuitsLouees) : 0,
    nuitsLouees,
  }
}

export interface Nuit { paye: number; plateforme: number; couts: number; reste: number; parNuit: number; plancher: number; couvert: number }

export function calculNuit(i: { prix: number; nuits: number; tauxPct: number; menage: number; energie: number; fixes: number }): Nuit {
  const n = Math.max(1, i.nuits), t = Math.min(0.9, Math.max(0, i.tauxPct / 100))
  const paye = i.prix * n, plateforme = paye * t, couts = i.menage + i.energie * n
  const reste = paye - plateforme - couts
  return {
    paye: round2(paye), plateforme: round2(plateforme), couts: round2(couts), reste: round2(reste), parNuit: round2(reste / n),
    plancher: Math.ceil(couts / (1 - t) / n - 1e-9),
    couvert: Math.ceil((couts + i.fixes * n) / (1 - t) / n - 1e-9),
  }
}

// ─── Taxe de séjour des séjours en direct ───────────────────────────────────

export interface SejourTaxe { id: string; arrivee: string; depart: string; nuits: number; adultes: number; montant: number; label: string }

/**
 * Séjours en direct terminés, pas encore reversés. Logement classé : tarif
 * écrit par l'hôte. Non classé : taux de la commune, avec les taxes
 * additionnelles, par le calcul officiel (lib/lcd/taxe-sejour.ts).
 */
export function taxeAReverser(lines: RevenueLine[], logement: LogementFin, reglages: Reglages, today: string): { sejours: SejourTaxe[]; total: number } {
  const r = reglages.logements[logement.id]
  const depuis = r?.taxeReversee ?? `${Number(today.slice(0, 4)) - 1}-12-31`
  const sejours = lines
    .filter(l => !l.horsRevenus && (l.canal === 'direct' || l.canal === 'driing') && l.kind !== 'saisie' && l.dateDepart && l.dateDepart <= today && l.dateDepart > depuis && (l.nuits ?? 0) > 0
      && ((!!l.logementId && l.logementId === logement.id) || normName(l.logementNom) === normName(logement.nom)))
    .map(l => {
      const nuits = l.nuits ?? 0, adultes = reglages.adultes[l.id] ?? ADULTES_DEPART
      const montant = !r?.taxe ? 0 : r.taxeMode === 'pct'
        ? computeTaxeSejour({ categorie: 'nc', tarifCommune: 0, taux: r.taxe / 100, plafondCommune: 4.9, prixNuit: l.brut / nuits, adultes, mineurs: 0, nuits, departementale: true, ileDeFrance: !!logement.ileDeFrance, additionnelles: logement.dep ? additionnellesDe(logement.dep).plus : undefined }).total
        : round2(r.taxe * adultes * nuits)
      return { id: l.id, arrivee: l.date, depart: l.dateDepart!, nuits, adultes, montant, label: l.label }
    })
    .sort((a, b) => a.arrivee.localeCompare(b.arrivee))
  return { sejours, total: round2(sejours.reduce((n, s) => n + s.montant, 0)) }
}

// ─── Alertes ────────────────────────────────────────────────────────────────

/** Dernière dépense d'un type au moins 1,5 fois plus haute que d'habitude (et 20 € de plus) */
export function depenseInhabituelle(charges: ChargeLine[], today: string, fermees: string[]): { cle: string; categorie: string; montant: number; habitude: number; date: string } | null {
  const groupes = new Map<string, ChargeLine[]>()
  for (const c of charges) {
    if (c.date > today || c.frequence || !['menage', 'energie', 'assurance', 'abonnement', 'banque'].includes(c.categorie)) continue
    const k = `${c.categorie}|${normName(c.logementNom)}`
    groupes.set(k, [...(groupes.get(k) ?? []), c])
  }
  let pire: { cle: string; categorie: string; montant: number; habitude: number; date: string; ratio: number } | null = null
  for (const g of groupes.values()) {
    const [derniere, ...avant] = g.sort((a, b) => b.date.localeCompare(a.date))
    if (avant.length < 3 || daysBetween(derniere.date, today) > 60) continue
    const m = avant.slice(0, 12).map(c => c.montant).sort((a, b) => a - b)
    const habitude = m.length % 2 ? m[(m.length - 1) / 2] : (m[m.length / 2 - 1] + m[m.length / 2]) / 2
    const cle = `depense:${derniere.id}`
    if (derniere.montant < habitude * 1.5 || derniere.montant - habitude < 20 || fermees.includes(cle)) continue
    const ratio = derniere.montant / habitude
    if (!pire || ratio > pire.ratio) pire = { cle, categorie: derniere.categorie, montant: derniere.montant, habitude: round2(habitude), date: derniere.date, ratio }
  }
  if (!pire) return null
  const { ratio: _, ...reste } = pire
  return reste
}

/** Prochaine limite de l'année : la première pas encore dépassée */
export function prochaineLimite(fr: FiscalFR): { cle: 'nonClasse' | 'urssaf' | 'micro'; montant: number; plafond: number } | null {
  const l = [
    { cle: 'nonClasse' as const, montant: fr.parCat.nonClasse, plafond: PLAFOND_NON_CLASSE },
    { cle: 'urssaf' as const, montant: fr.recettesAnnee, plafond: SEUIL_LMP },
    { cle: 'micro' as const, montant: fr.recettesAnnee, plafond: PLAFOND_MICRO },
  ].filter(x => x.montant > 0 && x.montant <= x.plafond)
  return l.sort((a, b) => b.montant / b.plafond - a.montant / a.plafond)[0] ?? null
}

/** Dépense payée dont la facture serait utile, et qui n'en a pas */
export const sansFacture = (c: { categorie?: string; frequence?: unknown; prevue?: boolean; facture?: string | null }) =>
  !c.facture && !c.frequence && !c.prevue && !['commissions_plateforme', 'credit'].includes(c.categorie ?? '')
