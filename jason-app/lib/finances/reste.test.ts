import { describe, it, expect } from 'vitest'
import { buildChargeLines, buildOccupation, buildRevenueLines, type ChargeIn, type LogementFin, type SejourIn } from './engine'
import { estimerFR, paysDesRecettes } from './fiscal'
import { lireReglages } from './reglages'
import {
  argentDe, baseImposee, basePeriode, calculNuit, coutsNuit, depenseInhabituelle, autreProprietaire, estimerCommissions, honoraires, impotsSur, menagesEstimes, microApplicable,
  nuitsPourCombler, prochaineLimite, prochainsMois, taxeAReverser,
} from './reste'

const T = '2026-12-25'
const lg = (id: string, nom: string, x: Partial<LogementFin> = {}): LogementFin => ({ id, nom, pays: 'FR', ville: null, typeLogement: 'appartement', classementEtoiles: null, objectif: null, ...x })
const sj = (id: string, date: string, montant: number, plateforme: string | null = 'airbnb', x: Partial<SejourIn> = {}): SejourIn =>
  ({ id, logement: 'Gîte', date_arrivee: date, date_depart: date.slice(0, 8) + String(Number(date.slice(8)) + 2).padStart(2, '0'), montant, contrat_plateforme: plateforme, ...x })
const lignes = (sejours: SejourIn[]) => buildRevenueLines({ sejours, contracts: [], entries: [], today: T })
const ch = (id: string, date: string, montant: number, categorie: string, x: Partial<ChargeIn> = {}): ChargeIn => ({ id, logement_nom: 'Gîte', montant, date_charge: date, categorie, ...x })
const R = lireReglages({})

describe('réglages', () => {
  it('ignore ce qui est abîmé, garde le reste', () => {
    const r = lireReglages({ taux: { airbnb: 14, booking: 'x', vrbo: 900 }, logements: { a: { menage: 42, taxeDate: 'demain' }, b: 3 }, fermees: ['k', 4], adultes: { s: 3.7 } })
    expect(r).toEqual({ taux: { airbnb: 14 }, logements: { a: { menage: 42 } }, fermees: ['k'], adultes: { s: 3 } })
    expect(lireReglages(null)).toEqual({ taux: {}, logements: {}, fermees: [], adultes: {} })
  })
})

describe('commissions estimées', () => {
  const l = lignes([sj('a', '2026-05-02', 100), sj('b', '2026-05-10', 200, 'booking'), sj('c', '2026-05-12', 300, null), sj('d', '2026-05-14', 100, 'airbnb', { commission_montant: 12 }), sj('v', '2026-05-16', 100, 'vrbo')])
  it('au taux de la plateforme, sans toucher au montant réel ni au direct, inconnue pour Vrbo', () => {
    const e = Object.fromEntries(estimerCommissions(l, [], R).map(x => [x.sourceId, x]))
    expect([e.a.commission, e.b.commission, e.c.commission, e.d.commission, e.v.commission]).toEqual([15.5, 30, 0, 12, null])
    expect(e.a.commissionEstimee).toBe(true)
    expect(e.d.commissionEstimee).toBeUndefined()
    expect(estimerCommissions(l, [], lireReglages({ taux: { airbnb: 3 } })).find(x => x.sourceId === 'a')?.commission).toBe(3)
  })
  it('jamais deux fois : même jour, ou facture du mois', () => {
    const jour = estimerCommissions(l, buildChargeLines([ch('k', '2026-05-02', 15, 'commissions_plateforme')]), R)
    expect(jour.find(x => x.sourceId === 'a')).toMatchObject({ commission: 0, commissionNotee: true })
    expect(jour.find(x => x.sourceId === 'b')?.commission).toBe(30)
    const mois = estimerCommissions(l, buildChargeLines([ch('k', '2026-06-03', 60, 'commissions_plateforme')]), R)
    expect(mois.filter(x => x.commissionNotee).map(x => x.sourceId).sort()).toEqual(['a', 'b', 'v'])
  })
})

describe('ce qu’il reste', () => {
  const charges = buildChargeLines([ch('c', '2026-01-05', 165, 'credit', { capital: 375, frequence: 'mensuelle' }), ch('m', '2026-05-04', 40, 'menage'), ch('p', '2026-05-02', 15, 'commissions_plateforme')], T)
  it('compte le capital du crédit', () => {
    const a = argentDe(estimerCommissions(lignes([sj('a', '2026-05-02', 1000)]), charges, R), charges, '2026-05-01', '2026-05-31', T)
    expect(a).toMatchObject({ recu: 1000, plateformes: 15, depenses: 40, interets: 165, capital: 375, credit: 540, capitalInconnu: false, avantImpots: 405 })
  })
  it('compte les ménages pas notés, une seule fois', () => {
    const l = lignes([sj('a', '2026-05-02', 100), sj('b', '2026-05-10', 100), sj('c', '2026-06-10', 100)]), occ = buildOccupation(l, [])
    const r = lireReglages({ logements: { g: { menage: 40 } } }), G = [lg('g', 'Gîte')]
    const m = (c: ChargeIn[]) => menagesEstimes(occ, buildChargeLines(c, T), G, r, '2026-05-01', '2026-12-31', T)
    expect(m([])).toEqual({ nb: 3, montant: 120 })
    expect(m([ch('m', '2026-05-04', 38, 'menage')])).toEqual({ nb: 2, montant: 80 })
    expect(m([ch('m', '2026-05-04', 38, 'menage', { frequence: 'mensuelle' })])).toEqual({ nb: 0, montant: 0 })
    expect(menagesEstimes(occ, [], G, R, '2026-05-01', '2026-12-31', T).nb).toBe(0)
    expect(argentDe(l, [], '2026-05-01', '2026-05-31', T, 80)).toMatchObject({ depenses: 80, parCategorie: [{ categorie: 'menage', montant: 80 }] })
  })
  it('dit quand le capital manque, et ne devine rien', () => {
    expect(argentDe([], buildChargeLines([ch('c', '2026-05-05', 165, 'credit')]), '2026-05-01', '2026-05-31', T)).toMatchObject({ capitalInconnu: true, credit: 165 })
    expect(argentDe([], buildChargeLines([ch('c', '2026-05-05', 540, 'credit', { deductible: false })]), '2026-05-01', '2026-05-31', T).capitalInconnu).toBe(false)
  })
})

describe('impôts', () => {
  const G = [lg('g', 'Gîte')]
  const an = (y: number, montant: number) => sj(`s${y}`, `${y}-05-02`, montant)
  it('sort du micro après deux années au-dessus, pas une', () => {
    expect(microApplicable(lignes([an(2026, 16000), an(2025, 16000), an(2024, 9000)]), G, 2026)).toBe(true)
    expect(microApplicable(lignes([an(2025, 16000), an(2024, 16000)]), G, 2026)).toBe(false)
  })
  it('pas de montant au-dessus de 23 000 €, zéro sous 305 €', () => {
    const fr = (m: number) => estimerFR({ lines: lignes([an(2026, m)]), charges: [], logements: G, year: 2026, today: T })
    expect(baseImposee(fr(24000), true)).toBeNull()
    expect(baseImposee(fr(16000), true)).toBe(11200)
    expect(baseImposee(fr(300), true)).toBe(0)
    expect(impotsSur(1000, 0.11)).toBe(296)
  })
  it('répartit la base sur la période vue', () => {
    const l = lignes([sj('a', '2026-03-02', 1000), sj('b', '2026-05-02', 3000)])
    expect(basePeriode({ base: 2800, annee: l, vue: l, logements: G, year: 2026, start: '2026-05-01', end: '2026-05-31', today: T })).toBe(2100)
  })
  it('prochaine limite : la plus proche pas encore dépassée', () => {
    const fr = (m: number) => estimerFR({ lines: lignes([an(2026, m)]), charges: [], logements: G, year: 2026, today: T })
    expect(prochaineLimite(fr(9000))?.cle).toBe('nonClasse')
    expect(prochaineLimite(fr(19000))?.cle).toBe('urssaf')
    expect(prochaineLimite(fr(30000))?.cle).toBe('micro')
  })
})

describe('logements gérés', () => {
  const L = [lg('g', 'Gîte', { gere: true, honorairesPct: 20 }), lg('s', 'Studio')]
  const l = lignes([sj('a', '2026-05-02', 1000, 'airbnb', { commission_montant: 100 }), sj('b', '2026-05-02', 500, null, { logement: 'Studio' })])
  it('un propriétaire qui est l’hôte ne compte pas', () => {
    expect(autreProprietaire('Léa Martin', 'martin lea')).toBe(false)
    expect(autreProprietaire('Jean Dupont', 'Léa Martin')).toBe(true)
    expect(autreProprietaire('  ', 'Léa')).toBe(false)
  })
  it('honoraires après commission, recettes hors impôts de l’hôte', () => {
    expect(honoraires(l, L, '2026-01-01', '2026-12-31', T)).toBe(180)
    const fr = estimerFR({ lines: l, charges: buildChargeLines([ch('m', '2026-05-04', 40, 'menage')]), logements: L, year: 2026, today: T })
    expect(fr.recettesAnnee).toBe(500)
    expect(fr.charges).toBe(0)
    expect(paysDesRecettes(l, [lg('g', 'Gîte', { gere: true, pays: 'PT' }), lg('s', 'Studio')], 2026)).toEqual(['FR'])
  })
})

describe('trois prochains mois', () => {
  it('passe la fin d’année, crédit et ménage compris', () => {
    const brutes = [ch('c', '2026-01-05', 165, 'credit', { capital: 375, frequence: 'mensuelle' }), ch('a', '2026-01-03', 49, 'assurance', { frequence: 'mensuelle' })]
    expect(buildChargeLines(brutes, T).every(c => c.date <= '2026-12-31')).toBe(true)
    const lines = estimerCommissions(lignes([sj('j', '2027-01-08', 1000)]), [], R)
    const m = prochainsMois({ lines, charges: buildChargeLines(brutes, T, '2027-03-31'), occupation: buildOccupation(lines, []), logements: [lg('g', 'Gîte')], reglages: lireReglages({ logements: { g: { menage: 42 } } }), today: T })
    expect(m.map(x => x.mois)).toEqual(['2027-01', '2027-02', '2027-03'])
    expect(m[0]).toMatchObject({ sejours: 1, reserve: 1000, plateformes: 155, depenses: 91, credit: 540, reste: 214 })
    expect(m[1]).toMatchObject({ sejours: 0, reste: -589 })
    expect(nuitsPourCombler(589, 90)).toBe(7)
    expect(nuitsPourCombler(589, 0)).toBeNull()
  })
})

describe('ce qu’une nuit laisse', () => {
  it('plancher et prix qui couvre tout', () => {
    const n = calculNuit({ prix: 117, nuits: 2, tauxPct: 15.5, menage: 42, energie: 4, fixes: 49.3 })
    expect(n).toMatchObject({ paye: 234, plateforme: 36.27, couts: 50, plancher: 30, couvert: 88 })
    // Au plancher on ne perd plus, un euro dessous on perd
    expect(calculNuit({ prix: 30, nuits: 2, tauxPct: 15.5, menage: 42, energie: 4, fixes: 0 }).reste).toBeGreaterThanOrEqual(0)
    expect(calculNuit({ prix: 29, nuits: 2, tauxPct: 15.5, menage: 42, energie: 4, fixes: 0 }).reste).toBeLessThan(0)
  })
  it('déduit les coûts des dépenses notées, sinon les laisse vides', () => {
    const l = lignes(['02', '06', '10', '14', '18', '22'].map((d, i) => sj(`s${i}`, `2026-05-${d}`, 200)))
    const occ = buildOccupation(l, [])
    const c = coutsNuit(l, buildChargeLines([...['04', '08', '12'].map((d, i) => ch(`m${i}`, `2026-05-${d}`, 40, 'menage')), ch('e', '2026-05-20', 60, 'energie'), ch('k', '2026-05-20', 100, 'credit', { capital: 140 })], T), occ, undefined, T)
    expect(c).toMatchObject({ prix: 100, nuitsSejour: 2, menage: 20, menageDeduit: true, energie: 5, fixes: 20, nuitsLouees: 12 })
    expect(coutsNuit(l, [], occ, undefined, T).menage).toBeNull()
    expect(coutsNuit(l, [], occ, { menage: 42 }, T)).toMatchObject({ menage: 42, menageDeduit: false })
  })
})

describe('taxe de séjour', () => {
  const L = lg('g', 'Gîte')
  const l = lignes([sj('a', '2026-05-02', 200, null), sj('b', '2026-06-02', 200, null), sj('c', '2026-06-02', 200, 'airbnb')])
  it('séjours en direct terminés, pas encore reversés', () => {
    const r = lireReglages({ logements: { g: { taxe: 1.32, taxeReversee: '2026-05-31' } }, adultes: { 'sejour:b': 3 } })
    const t = taxeAReverser(l, L, r, T)
    expect(t.sejours.map(s => [s.id, s.nuits, s.adultes])).toEqual([['sejour:b', 2, 3]])
    expect(t.total).toBe(7.92)
  })
  it('non classé : pourcentage du prix, taxe du département comprise', () => {
    // 100 € la nuit / 2 adultes x 5 % = 2,50 €, x 2 adultes x 2 nuits + 10 %
    expect(taxeAReverser(l.filter(x => x.sourceId === 'a'), L, lireReglages({ logements: { g: { taxe: 5, taxeMode: 'pct' } } }), T).total).toBe(11)
  })
})

describe('dépense inhabituelle', () => {
  const c = buildChargeLines([55, 54, 58].map((m, i) => ch(`e${i}`, `2026-0${i + 7}-10`, m, 'energie')).concat(ch('n', '2026-12-10', 118, 'energie')), T)
  it('repère le saut, une seule fois', () => {
    expect(depenseInhabituelle(c, T, [])).toMatchObject({ categorie: 'energie', montant: 118, habitude: 55, cle: 'depense:n' })
    expect(depenseInhabituelle(c, T, ['depense:n'])).toBeNull()
    expect(depenseInhabituelle(c.slice(0, 3), T, [])).toBeNull()
  })
})
