import { describe, it, expect } from 'vitest'
import { buildPartnerRows, partnerKey } from './partners-table'

describe('buildPartnerRows', () => {
  it('rapproche clics et programmes, donne un statut', () => {
    const rows = buildPartnerRows({
      clicks: [{ partner: 'indy', count: 42 }, { partner: 'lodgify', count: 31 }, { partner: 'legalplace', count: 18 }, { partner: 'affilae', count: 2 }],
      affilae: [
        { name: 'Indy - Compta', status: 'actif', conversions: 2, commissionCents: 4000 },
        { name: 'LegalPlace', status: 'actif', conversions: 0, commissionCents: 0 },
        { name: 'Tiime', status: 'actif', conversions: 0, commissionCents: 0 },
        { name: 'Autre', status: 'en_attente', conversions: 0, commissionCents: 0 },
      ],
      partnerstack: [],
    })
    expect(rows.map(r => [r.name, r.status, r.clicks])).toEqual([
      ['Indy', 'rapporte', 42],
      ['LegalPlace', 'surveiller', 18],
      ['Lodgify', 'non_suivi', 31],
      ['Brevo', 'inactif', 0],
      ['Tiime', 'inactif', 0],
    ])
    expect(rows[0].verdict).toBe('2 ventes : à garder en avant')
  })
  it('réseau indisponible : pas de ligne inventée', () => {
    const rows = buildPartnerRows({ clicks: [{ partner: 'shine-facture', count: 3 }], affilae: null, partnerstack: null })
    expect(rows).toEqual([expect.objectContaining({ name: 'Shine Facture', status: 'non_suivi', sales: null })])
  })
  it('clé commune', () => {
    expect(partnerKey('Shine Facture - Offre')).toBe('shinefacture')
    expect(partnerKey('shine-facture')).toBe('shinefacture')
  })
})
