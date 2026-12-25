import { describe, expect, it, vi } from 'vitest'
vi.mock('server-only', () => ({}))
import { budget, ecartPrix, financer, loyerMarche, mensualite, revenus, verifier, type Bien, type Situation } from './calcul'
import { ailleurs, chercherCommunes, marcheDe } from './marche'
import { NUTS2, REPERES_2024, VILLE_MERE } from './geo'
import communes from './data/communes.json'
import saisons from './data/saisons.json'
import { allCityBenchmarks } from '@/lib/lcd/market-benchmarks'

const S: Situation = { statut: 'salarie', a_deux: false, revenus: 2900, credits: 120, loyer: 780, epargne: 32000, a_garder: 9000, duree: 25, taux: 3.7 }
const B: Bien = { id: 'b', nom: 'T2', ville: 'Carcassonne', code_insee: '11069', type: 'appartement', chambres: 1, surface: 42, dpe: 'D', prix: 90000, travaux: 5000, charges: 150, prix_nuit: null, nuits_an: null, loyer_lld: null, points: {}, vise: true, logement_id: null }

describe('emprunt', () => {
  it('mensualité, assurance comprise', () => {
    expect(mensualite(100000, 3.7, 25)).toBeCloseTo(511.41 + 25, 0)
    expect(mensualite(12000, 0, 10)).toBeCloseTo(103, 0)
    expect(mensualite(0, 3.7, 25)).toBe(0)
  })
  it('budget au plafond de 35 %, crédits retirés, jamais négatif', () => {
    const b = budget(S)
    expect(b.mensualite).toBeCloseTo(895)
    expect(mensualite(b.pret, 3.7, 25)).toBeCloseTo(895)
    expect(b.prixAvecLoyer).toBe(b.prix)
    expect(budget(S, 600).prixAvecLoyer).toBeGreaterThan(b.prix)
    expect(budget({ ...S, credits: 5000 }).pret).toBe(0)
  })
  it('n’emprunte que ce que l’apport ne couvre pas, et garde l’épargne à garder', () => {
    const f = financer(B, S, null)
    expect(f.total).toBeCloseTo(102200)
    expect(f.pret).toBeCloseTo(79200)
    expect(f.epargneRestante).toBe(9000)
    expect(financer(B, null, null)).toMatchObject({ apport: 0, effort: null, epargneRestante: null })
    expect(financer({ ...B, prix: 10000 }, S, null).pret).toBe(0)
  })
})

describe('marché', () => {
  const m = marcheDe('11069', 1)!
  it('loyer et prix de la commune', () => {
    expect(loyerMarche(B, m)).toBe(550)
    expect(loyerMarche({ ...B, surface: null }, m)).toBeNull()
    expect(ecartPrix({ ...B, prix: 42 * 1241 }, m)?.pct).toBe(0)
    expect(ecartPrix({ ...B, type: 'maison' }, m)).toBeNull()
  })
  it('relevé, repère ou rien : jamais un prix inventé', () => {
    expect(marcheDe('69381', 1)!.nuit).toMatchObject({ prix: 110, releve: true })
    expect(m.nuit).toMatchObject({ prix: 88, releve: false })
    expect(m.nuitsRelevees).toBe(false)
    const petite = marcheDe('01004', 1)!
    expect(petite.nuit).toBeNull()
    expect(revenus({ ...B, code_insee: '01004' }, S, petite)).toBeNull()
    expect(revenus({ ...B, prix_nuit: 70 }, S, petite)).not.toBeNull()
  })
  it('recherche : la grande ville d’abord, accents et « st » acceptés', () => {
    expect(chercherCommunes('rennes')[0].insee).toBe('35238')
    expect(chercherCommunes('st malo')[0].insee).toBe('35288')
    expect(chercherCommunes('nimes')[0].insee).toBe('30189')
    expect(chercherCommunes('a')).toEqual([])
  })
  it('chaque repère 2024 pointe vers la bonne commune, chaque commune a sa région', () => {
    const nom = new Map((communes as unknown as Array<[string, string]>).map(c => [c[0], c[1]]))
    for (const b of allCityBenchmarks().filter(x => x.pays === 'FR')) {
      const c = REPERES_2024[b.ville]
      expect(c, b.ville).toBeTruthy()
      if (!['75056', '69123', '13055'].includes(c)) expect(nom.get(c)?.startsWith(b.ville), `${b.ville} ${nom.get(c)}`).toBe(true)
    }
    for (const c of nom.keys()) expect(NUTS2[c.startsWith('97') ? c.slice(0, 3) : c.slice(0, 2)], c).toBeTruthy()
    for (const s of Object.values(saisons)) expect(s.part.reduce((a, x) => a + x)).toBeCloseTo(100, 0)
    expect(VILLE_MERE('13212')).toBe('13055')
  })
  it('les autres villes excluent la sienne', () => expect(ailleurs('69381', 1).some(v => v.nom === 'Lyon')).toBe(false))
})

describe('revenus', () => {
  const m = marcheDe('11069', 1)!
  it('la somme affichée tombe juste et les scénarios se suivent', () => {
    const r = revenus(B, S, m)!
    expect(r.reste).toBe(r.loyers - r.commission - r.menage - r.charges - r.mensualite)
    expect(revenus(B, S, m, 'prudent')!.reste).toBeLessThan(r.reste)
    expect(revenus(B, S, m, 'bon')!.reste).toBeGreaterThan(r.reste)
  })
  it('au seuil, tout est payé ; une nuit de moins, non', () => {
    const { seuil } = revenus(B, S, m)!
    expect(revenus({ ...B, nuits_an: seuil }, S, m)!.reste).toBeGreaterThanOrEqual(-3)
    expect(revenus({ ...B, nuits_an: seuil! - 4 }, S, m)!.reste).toBeLessThan(0)
    expect(revenus({ ...B, prix_nuit: 5 }, S, m)!.seuil).toBeNull()
  })
})

describe('vérifications', () => {
  it('rien n’est vert sans réponse', () => {
    expect(verifier({ ...B, dpe: null, charges: null }, S, null)).toEqual({ mairie: 'voir', copro: 'voir', dpe: 'voir', planb: 'voir' })
    expect(verifier({ ...B, dpe: 'G', points: { mairie: false, copro: true } }, S, null)).toMatchObject({ mairie: 'non', copro: 'ok', dpe: 'non' })
  })
})
