import { describe, it, expect } from 'vitest'
import { proposerMessageLien, CATEGORIES, emailDuSite, domaineRacine, statutDepuisStage } from './liens'

describe('proposerMessageLien', () => {
  it('chaque catégorie donne un texte propre, au vouvoiement, sans tiret cadratin ni « nous »', () => {
    for (const categorie of Object.keys(CATEGORIES)) {
      const m = proposerMessageLien({ categorie })
      expect(m.objet.length).toBeGreaterThan(10)
      expect(m.texte).toContain('Bien à vous,')
      expect(`${m.objet} ${m.texte}`).not.toMatch(/—|\bnous\b|\bnotre\b|\btu\b/i)
    }
  })
})

describe('automatisation des liens', () => {
  it('domaine racine', () => {
    expect(domaineRacine('www.blog.exemple.fr')).toBe('exemple.fr')
    expect(domaineRacine('exemple.co.uk')).toBe('exemple.co.uk')
    expect(domaineRacine('shop.exemple.co.uk')).toBe('exemple.co.uk')
  })
  it('adresse gardée seulement si elle est du site', () => {
    expect(emailDuSite('Info@Tendancehotellerie.fr', 'tendancehotellerie.fr')).toBe('info@tendancehotellerie.fr')
    expect(emailDuSite('contact@redaction.exemple.fr', 'www.exemple.fr')).toBe('contact@redaction.exemple.fr')
    expect(emailDuSite('support@wix.com', 'exemple.fr')).toBeNull()
    expect(emailDuSite('dpo@exemple.fr', 'exemple.fr')).toBeNull()
    expect(emailDuSite(null, 'exemple.fr')).toBeNull()
  })
  it('statut suivi depuis la prospection', () => {
    expect(statutDepuisStage('a_repondu', true)).toBe('a_repondu')
    expect(statutDepuisStage('pas_interesse', false)).toBe('sans_reponse')
    expect(statutDepuisStage('pas_interesse', true)).toBe('refuse')
    expect(statutDepuisStage('a_contacter', false)).toBeNull()
  })
})
