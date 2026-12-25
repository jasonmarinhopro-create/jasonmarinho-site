import { describe, expect, it } from 'vitest'
import { estFacture, texteACopier, type DevisAFacturer } from './a-facturer'

const d: DevisAFacturer = {
  id: '1', number: 'D-2026-004', title: 'Ménages de décembre', client_name: 'Camille Roux', client_address: '3 rue des Pins, 33000 Bordeaux',
  client_is_pro: false, client_siren: null, vat_mode: 'franchise', vat_rate: 0, total_ht: 360, total_tva: 0, total_ttc: 360, accepted_at: '2026-12-22T10:00:00Z', facture_at: null,
  lines: [{ label: 'Ménage', detail: '2 pièces', qty: 4, unit: 'forfait', unit_price: 70 }, { label: 'Linge', detail: '', qty: 1, unit: 'forfait', unit_price: 80 }] as never,
}
const sp = (s: string) => s.replace(/[\u00a0\u202f]/g, ' ')

describe('devis à facturer', () => {
  it('facturé, puis accepté de nouveau : à refaire', () => {
    expect(estFacture(d)).toBe(false)
    expect(estFacture({ ...d, facture_at: '2026-12-23T10:00:00Z' })).toBe(true)
    expect(estFacture({ ...d, facture_at: '2026-12-20T10:00:00Z' })).toBe(false)
  })
  it('texte copié sans TVA', () => {
    const t = sp(texteACopier(d))
    expect(t).toContain('Camille Roux\n3 rue des Pins, 33000 Bordeaux\nDevis D-2026-004, Ménages de décembre')
    expect(t).toMatch(/Ménage \(2 pièces\) : 4 forfaits x 70(,00)? € = 280(,00)? €/)
    expect(t).not.toContain('TVA')
  })
  it('texte copié avec TVA et client pro', () => {
    const t = sp(texteACopier({ ...d, client_is_pro: true, client_siren: '123456789', vat_mode: 'tva', vat_rate: 5.5, total_tva: 19.8, total_ttc: 379.8 }))
    expect(t).toContain('SIREN 123456789')
    expect(t).toContain('TVA 5,5 %')
  })
})
