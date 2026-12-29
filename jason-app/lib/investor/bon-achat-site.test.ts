import { createRequire } from 'node:module'
import { describe, expect, it, vi } from 'vitest'
vi.mock('server-only', () => ({}))
import { ecartPrix, financer, REGLES, revenus, type Bien, type Situation } from './calcul'
import { marcheDe } from './marche'
import { lireBien } from './bien-lien'
import { lireRisques } from './risques'

const site = createRequire(import.meta.url)('../../../services/simulateurs/bon-achat/calcul.js')
const cas = (x: object) => ({ prix: 95000, surface: 40, chambres: 1, type: 'appartement', dpe: 'D', charges: 90 as number | null, travaux: 4000, apport: 25000, duree: 20, taux: REGLES.taux, prixNuit: null, ...x })

describe('page publique « bon achat »', () => {
  it('donne les mêmes montants que « Mon achat »', () => {
    for (const insee of ['76351', '33063', '69123', '06088', '67482']) for (const x of [{}, { prix: 240000, chambres: 3, surface: 82, charges: null, duree: 25 }, { type: 'maison', chambres: 2, surface: 70, prixNuit: 120 }, { chambres: 0, surface: 22, apport: 0 }]) {
      const b = cas(x), m = marcheDe(insee, b.chambres)!
      const bien = { ...b, prix_nuit: b.prixNuit, nuits_an: null, loyer_lld: null } as unknown as Bien
      const s = { epargne: b.apport, a_garder: 0, revenus: 0, credits: 0, loyer: 0, duree: b.duree, taux: b.taux } as Situation
      const f = financer(bien, s, m), g = site.financer(b, m)
      expect(g.mensualite).toBeCloseTo(f.mensualite, 6); expect(g.loyer).toBe(f.lld)
      expect(g.resteAn === null ? null : Math.round(g.resteAn)).toBe(f.resteLld === null ? null : Math.round(f.resteLld))
      expect(site.ecart(b, m)).toEqual(ecartPrix(bien, m))
      for (const r of ['prudent', 'moyen', 'bon'] as const) {
        const a = revenus(bien, s, m, r), z = site.nuit(b, m, r)
        if (!a) { expect(z).toBeNull(); continue }
        for (const k of ['prix', 'nuits', 'loyers', 'commission', 'menage', 'charges', 'mensualite', 'reste', 'seuil'] as const) expect(z[k], `${insee} ${r} ${k}`).toBe(a[k])
      }
    }
    expect(site.REGLES).toMatchObject({ taux: REGLES.taux, assurance: REGLES.assurance, frais: REGLES.frais, commission: REGLES.commission, duree: REGLES.dureeMax })
  })

  it('propose un prix que le loyer à l’année couvre vraiment', () => {
    const m = marcheDe('76351', 1)!, p = site.prixPlanB(cas({}), m)
    expect(p).toBe(90000)
    expect(site.financer(cas({ prix: p }), m).resteAn).toBeGreaterThanOrEqual(0)
    expect(site.financer(cas({ prix: p + 1000 }), m).resteAn).toBeLessThan(0)
    expect(site.prixPlanB(cas({ charges: null }), m)).toBeGreaterThan(p)
    expect(site.prixPlanB(cas({}), { ...m, loyerM2: { petit: null, grand: null, maison: null } })).toBeNull()
  })

  it('donne le bon verdict', () => {
    const m = marcheDe('76351', 1)!
    expect(site.verdict(cas({}), m, null)).toBe('non')
    expect(site.verdict(cas({ prix: 90000 }), m, null)).toBe('annee')
    expect(site.verdict(cas({ prix: 80000 }), m, null)).toBe('bon')
    expect(site.verdict(cas({ prix: 80000, dpe: 'F' }), m, null)).toBe('dpe')
    expect(site.verdict(cas({ prix: 80000 }), m, 'bloquant')).toBe('ville')
    expect(site.verdict(cas({}), { ...m, nuit: null }, null)).toBe('sansprix')
  })

  it('relit le bien transmis par le site et refuse le reste', () => {
    expect(lireBien('76351_95000_40_1_a_D_90_4000__Le Havre')).toEqual({ insee: '76351', prix: 95000, surface: 40, chambres: 1, type: 'appartement', dpe: 'D', charges: 90, travaux: 4000, nuit: null, ville: 'Le Havre', pret: { apport: 7600, duree: 25, taux: 3.7 } })
    expect(lireBien('76351_95000_40_1_m_____Le Havre')).toMatchObject({ type: 'maison', dpe: null, charges: null, travaux: 0 })
    for (const t of [null, '', 'x', '76351_0_40_1_a_D____X', '<b>_1_1_1_a_D____X']) expect(lireBien(t)).toBeNull()
  })

  it('retrouve dans l’app les montants vus sur le site, sans situation remplie', () => {
    const r = lireBien('76351_95000_40_1_a_D_90_4000__Le Havre_25000_20_3.7')!, m = marcheDe('76351', 1)!
    const bien = { ...r, prix_nuit: null, nuits_an: null, loyer_lld: null } as unknown as Bien
    expect(revenus(bien, null, m)!.reste).toBe(-224)
    expect(Math.round(financer(bien, null, m).resteLld!)).toBe(-32)
    // La situation, une fois remplie, passe avant
    expect(financer(bien, { epargne: 10000, a_garder: 0, duree: 25, taux: null } as Situation, m).apport).toBe(10000)
  })

  it('garde les familles de risques, null si la réponse est inattendue', () => {
    expect(lireRisques({ data: [{ risques_detail: [{ num_risque: '11', libelle_risque_long: 'Inondation' }, { num_risque: '112', libelle_risque_long: 'Crue' }] }] })).toEqual(['Inondation'])
    expect(lireRisques({ data: [] })).toEqual([])
    expect(lireRisques({})).toBeNull()
  })
})
