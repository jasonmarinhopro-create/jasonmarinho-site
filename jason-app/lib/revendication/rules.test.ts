import { describe, expect, it } from 'vitest'
import { contactEligible, extraireSirets, lienInscription, lienRetrait, lienRevendication, lireIdentifiant, nomAffiche, sequenceDuTest, versionDe } from './rules'

describe('fiches non revendiquées : règles', () => {
  it('SIRET trouvé dans des mentions légales, groupé ou non, clé de Luhn vérifiée', () => {
    // 73282932000074 : SIRET valide (clé de Luhn) ; 73282932000075 : clé fausse
    expect(extraireSirets('<p>SIRET : 732 829 320 00074</p>')).toEqual(['73282932000074'])
    expect(extraireSirets('Siret 73282932000074 - TVA')).toEqual(['73282932000074'])
    expect(extraireSirets('Siret 73282932000075')).toEqual([])
    expect(extraireSirets('Tél 0612345678, SIREN 732829320')).toEqual([])
    expect(extraireSirets('00000000000000')).toEqual([])
  })

  it('identifiant de la page : jeton d\'e-mail ou identifiant court, rien d\'autre', () => {
    expect(lireIdentifiant('3f1c2a4e-1b2c-4d5e-8f90-0123456789ab')).toEqual({ kind: 'jeton', value: '3f1c2a4e-1b2c-4d5e-8f90-0123456789ab' })
    expect(lireIdentifiant('a1b2c3d4e5f6')).toEqual({ kind: 'public', value: 'a1b2c3d4e5f6' })
    expect(lireIdentifiant('../admin')).toBeNull()
    expect(lireIdentifiant('')).toBeNull()
  })

  it('liens de l\'e-mail sur l\'app', () => {
    expect(lienRevendication('t')).toBe('https://app.guidhote.fr/fiche-pro/t')
    expect(lienRetrait('t')).toBe('https://app.guidhote.fr/fiche-pro/t?retirer=1')
  })

  it('test des e-mails : une moitié A, une moitié B, comptées à part de l’ancien texte', () => {
    const cles = [0, 1, 2, 3].map(n => sequenceDuTest('photographe', n))
    expect(cles).toEqual(['revendication_photographe_a', 'revendication_photographe_b', 'revendication_photographe_a', 'revendication_photographe_b'])
    expect(cles.map(versionDe)).toEqual(['a', 'b', 'a', 'b'])
    expect(versionDe('revendication_menage')).toBe('avant')
  })
  it('nom affiché sans forme juridique', () => {
    expect(nomAffiche('Studio Lumière SARL', null)).toBe('Studio Lumière')
    expect(nomAffiche(null, 'Net Clair')).toBe('Net Clair')
    expect(nomAffiche('', ' ')).toBeNull()
  })

  it('contact éligible : site et adresse présents, jamais un contact sorti ou inscrit', () => {
    const c = { stage: 'contacte', site_web: 'https://a.fr', email: 'contact@a.fr' }
    expect(contactEligible(c, false)).toBe(true)
    expect(contactEligible(c, true)).toBe(false)
    expect(contactEligible({ ...c, stage: 'desinscrit' }, false)).toBe(false)
    expect(contactEligible({ ...c, stage: 'inscrit' }, false)).toBe(false)
    expect(contactEligible({ ...c, site_web: null }, false)).toBe(false)
  })
})

describe('lien de l’inscription', () => {
  const f = { nom: 'Net & Clair', ville: 'Saint-Étienne' }
  it('sans jeton : ni SIRET ni e-mail', () => {
    expect(lienInscription('https://x/i', f)).toBe('https://x/i?ville=Saint-%C3%89tienne&nom=Net%20%26%20Clair')
  })
  it('avec jeton : SIRET et e-mail après le #, jamais dans la requête', () => {
    const u = new URL(lienInscription('https://x/i', f, { jeton: 'j', siret: '12345678900012', email: 'a+b@x.fr' }))
    expect(u.search).not.toMatch(/siret|email/)
    expect(new URLSearchParams(u.hash.slice(1)).get('email')).toBe('a+b@x.fr')
    expect(new URLSearchParams(u.hash.slice(1)).get('siret')).toBe('12345678900012')
  })
})
