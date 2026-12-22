import { describe, it, expect } from 'vitest'
import { chemin, conseils, etatGeneral, raisonPlafond, pct, type ContactLite, type Chemin } from './overview'
import type { Stage } from './engine'

const c = (audience: ContactLite['audience'], stage: Stage, extra: Partial<ContactLite> = {}): ContactLite => ({ audience, stage, last_contacted_at: null, replied_at: null, ...extra })
const ch = (p: Partial<Chemin>): Chemin => ({ aTrouver: 0, aContacter: 0, contactes: 0, repondu: 0, nonMerci: 0, gagnes: 0, clients: 0, desinscrits: 0, sansSuite: 0, ...p })
// Chiffres de Jason au 22/12/2026
const chemins = {
  photographe: ch({ aContacter: 1493, contactes: 257, repondu: 25, gagnes: 1, clients: 1, desinscrits: 13, sansSuite: 24 }),
  menage: ch({ aContacter: 1055, contactes: 249, repondu: 8, desinscrits: 17, sansSuite: 5 }),
  depannage: ch({ aContacter: 7, contactes: 51, repondu: 7, sansSuite: 4 }),
}

describe('chemin', () => {
  it('compte chaque étape en cumulé, par métier', () => {
    const r = chemin([
      c('photographe', 'a_contacter'), c('photographe', 'a_trouver'),
      c('photographe', 'contacte', { last_contacted_at: 'x' }),
      c('photographe', 'a_repondu', { last_contacted_at: 'x', replied_at: 'y' }),
      c('photographe', 'client', { last_contacted_at: 'x', replied_at: 'y' }),
      c('photographe', 'desinscrit', { last_contacted_at: 'x', replied_at: 'y' }),
      c('photographe', 'pas_interesse', { last_contacted_at: 'x', replied_at: 'y' }),
      c('menage', 'contacte'), c('hote', 'contacte'),
    ], 'photographe')
    expect(r).toEqual({ aTrouver: 1, aContacter: 1, contactes: 5, repondu: 2, nonMerci: 1, gagnes: 1, clients: 1, desinscrits: 1, sansSuite: 1 })
  })
  it('pct', () => { expect(pct(25, 257)).toBe(10); expect(pct(1, 0)).toBeNull() })
})

describe('raison du plafond et état', () => {
  const orange = { level: 'orange' as const, action: 'garder' as const, cap: 50, reasons: ['désinscriptions à 2,5 %', 'plafond gardé tant que ça ne s\'améliore pas'] }
  it('dit le maximum et la raison du blocage', () => {
    const r = raisonPlafond({ cap: 50, ceiling: 50, preview: orange })
    expect(r.titre).toBe('Maximum atteint')
    expect(r.detail).toContain('désinscriptions à 2,5 %')
    expect(r.detail).not.toContain('plafond gardé')
  })
  it('voyant orange quand la hausse est bloquée', () => {
    const e = etatGeneral({ configured: true, paused: false, cap: 50, ceiling: 50, sentToday: 50, errors7: 0, preview: orange })
    expect(e.niveau).toBe('warn')
    expect(e.titre).toBe('Envois normaux, plafond bloqué à 50')
    expect(e.detail).toContain('50 e-mails partis')
  })
  it('boîte non branchée = rouge, pause = orange', () => {
    expect(etatGeneral({ configured: false, paused: false, cap: 50, ceiling: 50, sentToday: 0, errors7: 0, preview: null }).niveau).toBe('error')
    expect(etatGeneral({ configured: true, paused: true, cap: 50, ceiling: 50, sentToday: 0, errors7: 0, preview: null }).niveau).toBe('warn')
  })
})

describe('conseils', () => {
  const list = conseils({ chemins, cap: 50, ceiling: 50, configured: true, paused: false, fiches: { visibles: 119, revendiquees: 1, sequencesActives: false } })
  const ids = list.map(x => x.id)
  it('relance des réponses sans suite, sur le métier qui en a le plus', () => {
    const s = list.find(x => x.id === 'suite-photographe')!
    expect(s.niveau).toBe('premier')
    expect(s.titre).toContain('24 photographes')
    expect(list.find(x => x.id === 'suite-menage')!.niveau).toBe('ensuite')
    expect(s.action?.metier).toBe('photographe')
  })
  it('réserve dépannage en premier (meilleur taux, réserve basse)', () => {
    const r = list.find(x => x.id === 'reserve-depannage')!
    expect(r.niveau).toBe('premier')
    expect(r.texte).toContain('14 %')
    expect(ids).not.toContain('reserve-photographe')
  })
  it('premier e-mail ménage à revoir', () => { expect(ids).toContain('message-menage'); expect(ids).not.toContain('message-photographe') })
  it('fiches : décision de Jason, jamais activées', () => { expect(list.find(x => x.id === 'fiches')!.niveau).toBe('decision') })
  it('rappels du plafond et de la réserve, triés à la fin', () => {
    expect(list.at(-1)!.niveau).toBe('info')
    expect(list.find(x => x.id === 'stock')!.titre).toContain('52 jours')
  })
  it('aucun tiret cadratin ni « nous »', () => {
    for (const x of list) { expect(`${x.titre} ${x.texte}`).not.toMatch(/—|\bnous\b|\bnotre\b/i) }
  })
})
