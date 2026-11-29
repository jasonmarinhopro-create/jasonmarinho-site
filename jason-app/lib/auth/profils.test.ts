import { describe, expect, it } from 'vitest'
import { GROUPES, PROFILS, compteDansLApp, pastilleDuGroupe, profil, profilDepuisRole } from './profils'

describe('profils d’inscription', () => {
  it('chaque profil a un groupe connu et un identifiant unique', () => {
    const groupes = new Set(GROUPES.map(g => g.id))
    expect(PROFILS.every(p => groupes.has(p.groupe))).toBe(true)
    expect(new Set(PROFILS.map(p => p.id)).size).toBe(PROFILS.length)
  })

  it('les pros ouverts vont sur l’inscription du site', () => {
    for (const p of PROFILS.filter(x => x.groupe === 'pro' && !x.bientot)) {
      expect(p.inscriptionPro).toMatch(/^https:\/\/jasonmarinho\.com\/annuaires\/.+\/inscription$/)
    }
  })

  it('lit les anciens liens ?role=', () => {
    expect(profilDepuisRole('host')).toBe('host')
    expect(profilDepuisRole('investor')).toBe('investor')
    expect(profilDepuisRole('photographe')).toBe('photo')
    expect(profilDepuisRole('menage')).toBe('menage')
    expect(profilDepuisRole('maintenance')).toBe('maintenance')
    expect(profilDepuisRole('depannage')).toBe('maintenance')
    expect(profilDepuisRole(null)).toBeNull()
  })

  it('seuls hôte et investisseur créent leur compte dans l’app', () => {
    expect(compteDansLApp(profil('host'))).toBe(true)
    expect(compteDansLApp(profil('investor'))).toBe(true)
    expect(compteDansLApp(profil('photo'))).toBe(false)
    expect(compteDansLApp(profil('maintenance'))).toBe(false)
    expect(compteDansLApp(null)).toBe(false)
  })

  it('aucun tiret cadratin dans les textes', () => {
    const textes = PROFILS.flatMap(p => [p.titre, p.ligne, p.titreCourt ?? '', p.ligneCourte ?? '', p.accroche, p.pastille, ...p.points])
    expect(textes.some(t => t.includes('—'))).toBe(false)
  })

  it('pastille commune du groupe (téléphone), sinon rien', () => {
    expect(pastilleDuGroupe('loue')).toBe('Gratuit')
    expect(pastilleDuGroupe('pro')).toBe('Annuaire')
    const melange = [{ ...PROFILS[0] }, { ...PROFILS[1], pastille: 'Bientôt' }]
    expect(pastilleDuGroupe('loue', melange)).toBeNull()
    // Un métier annoncé (bientôt) ne compte pas
    expect(pastilleDuGroupe('loue', [{ ...PROFILS[0] }, { ...PROFILS[1], pastille: 'Bientôt', bientot: true }])).toBe('Gratuit')
  })

  it('versions courtes du téléphone : une ligne (40 caractères au plus)', () => {
    for (const p of PROFILS) {
      expect((p.titreCourt ?? p.titre).length).toBeLessThanOrEqual(26)
      expect((p.ligneCourte ?? p.ligne).length).toBeLessThanOrEqual(40)
    }
  })
})
