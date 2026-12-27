import { describe, expect, it } from 'vitest'
import { afficheDeDepart, decorPour, relireAffiche, type LogementAffiche } from './types'

const L: LogementAffiche = { id: '1', nom: 'Le Canut', ville: 'Lyon', dep: '69', pays: 'FR', grandeVille: true, wifiNom: 'LeCanut', wifiMdp: 'x', depart: '10:30:00', hote: null, tel: null, fumeur: false, animaux: true, parking: null, poubelles: null, chauffage: null, adresse: null }
describe('affiche du logement', () => {
  it('se remplit avec la fiche', () => {
    const a = afficheDeDepart(L)
    expect(a.blocks.checkout.time).toBe('10 h 30')
    expect(a.blocks.host.enabled).toBe(false)
    expect(a.selectedRules).toEqual(['no-smoking', 'quiet-hours', 'no-parties', 'pets-ok', 'recycling', 'lock-up'])
    expect(a.decor).toBe('ville')
  })
  it('choisit un décor', () => {
    expect(decorPour({ ...L, grandeVille: false, dep: '64' })).toBe('mer')
    expect(decorPour({ ...L, grandeVille: false, dep: '74' })).toBe('montagne')
    expect(decorPour({ ...L, grandeVille: false, dep: '46' })).toBe('campagne')
  })
  it('relit une ancienne affiche', () => {
    const a = relireAffiche({ logementNom: 'Vieux nom', accentColor: '#374151', blocks: { checkout: { enabled: false } }, selectedRules: ['no-pets', 'inconnu'] }, afficheDeDepart(L))
    expect(a.logementNom).toBe('Vieux nom')
    expect(a.accentColor).toBe('#004C3F')
    expect(a.blocks.checkout).toMatchObject({ enabled: false, time: '10 h 30' })
    expect(a.blocks.parking.enabled).toBe(false)
    expect(a.selectedRules).toEqual(['no-pets'])
    expect(relireAffiche(null, afficheDeDepart(L)).logementNom).toBe('Le Canut')
  })
})
