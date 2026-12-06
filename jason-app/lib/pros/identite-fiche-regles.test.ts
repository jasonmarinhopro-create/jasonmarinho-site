import { describe, it, expect } from 'vitest'
import { changementIdentite } from './identite-fiche-regles'

const fiche = { siret: '732 829 320 00074', telephone: '06 12 34 56 78', telephone_e164: '+33612345678', dispense: false }

describe('changementIdentite', () => {
  it('rien ne change : ni SIRET ni téléphone à vérifier', () => {
    expect(changementIdentite(fiche, { siret: '73282932000074', telephone: '06 12 34 56 78' })).toEqual({ siret: null, telephone: null })
    expect(changementIdentite(fiche, {})).toEqual({ siret: null, telephone: null })
  })
  it('nouveau SIRET : à vérifier', () => {
    expect(changementIdentite(fiche, { siret: '552 100 554 00025' })).toEqual({ siret: '55210055400025', telephone: null })
  })
  it('SIRET mal formé ou retiré : refusé hors dispense', () => {
    expect(changementIdentite(fiche, { siret: '1234' })).toEqual({ error: 'Le SIRET doit faire 14 chiffres.' })
    expect('error' in changementIdentite(fiche, { siret: '' })).toBe(true)
    expect(changementIdentite({ ...fiche, dispense: true }, { siret: '' })).toEqual({ siret: '', telephone: null })
  })
  it('téléphone : même numéro écrit autrement = mise en forme seule', () => {
    expect(changementIdentite(fiche, { telephone: '0612345678' })).toEqual({ siret: null, telephone: { brut: '0612345678', e164: '+33612345678' } })
  })
  it('téléphone : nouveau, invalide ou retiré', () => {
    expect(changementIdentite(fiche, { telephone: '07 00 00 00 01' })).toEqual({ siret: null, telephone: { brut: '07 00 00 00 01', e164: '+33700000001' } })
    expect('error' in changementIdentite(fiche, { telephone: '12' })).toBe(true)
    expect('error' in changementIdentite(fiche, { telephone: '' })).toBe(true)
    expect(changementIdentite({ ...fiche, dispense: true }, { telephone: '' })).toEqual({ siret: null, telephone: { brut: '', e164: null } })
  })
})
