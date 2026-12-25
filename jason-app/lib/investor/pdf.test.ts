import { describe, expect, it, vi } from 'vitest'
vi.mock('server-only', () => ({}))
import type { Bien, Situation } from './calcul'
import { comparer } from './comparer'
import { marcheDe, villesComparables } from './marche'
import { construirePdf, nomPdf } from './pdf'

const S: Situation = { statut: 'salarie', a_deux: false, revenus: 2917, credits: 123, loyer: 780, epargne: 32111, a_garder: 9000, duree: 25, taux: null }
const B: Bien = { id: 'b', nom: 'T2 d’Honoré', ville: 'Paris 1er Arrondissement', code_insee: '75101', type: 'appartement', chambres: 1, surface: 42, dpe: 'D', prix: 420000, travaux: 6000, charges: 130, prix_nuit: null, nuits_an: null, loyer_lld: null, points: { mairie: true }, vise: true, logement_id: null }
const texte = (d: NonNullable<ReturnType<typeof construirePdf>>) => d.output()

describe('prévisionnel PDF', () => {
  it('deux pages, y compris avec le plus de lignes possible', () => {
    expect(construirePdf(B, S, marcheDe('75101', 1), { porteur: 'Camille', financement: true })!.getNumberOfPages()).toBe(2)
  })
  it('ni revenus, ni crédits, ni épargne dedans ; apport seulement sur demande', () => {
    const avec = texte(construirePdf(B, S, marcheDe('75101', 1), { porteur: '', financement: true })!)
    expect(avec).toContain('Apport'); expect(avec).toContain('23 111')
    for (const x of ['2 917', '32 111', '123 ']) expect(avec).not.toContain(`(${x}`)
    expect(texte(construirePdf(B, S, marcheDe('75101', 1), { porteur: '', financement: false })!)).not.toContain('Apport')
  })
  it('sans prix par nuit : pas de PDF', () => expect(construirePdf({ ...B, code_insee: '01004' }, S, marcheDe('01004', 1), { porteur: '', financement: true })).toBeNull())
  it('nom de fichier', () => expect(nomPdf('T2 d’Honoré')).toBe('previsionnel-t2-d-honore.pdf'))
})

describe('comparateur', () => {
  it('le budget passe d’abord, puis ce qu’il reste', () => {
    const l = comparer(villesComparables(), 1, 42, S, 150000), i = l.findIndex(v => !v.dansBudget)
    expect(i).toBeGreaterThan(0)
    expect(l.slice(i).every(v => !v.dansBudget)).toBe(true)
    for (let k = 1; k < i; k++) expect(l[k].reste!).toBeLessThanOrEqual(l[k - 1].reste!)
  })
})
