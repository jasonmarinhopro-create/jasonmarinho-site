import { describe, expect, it } from 'vitest'
import { LANGUES_LIEN, joursAvant, langueDe, messageDeclaration } from './message-lien'

const base = { prenom: 'Emma', logement: 'Maison test', pays: 'PT', arrivee: '2027-02-21', aujourdhui: '2026-12-28', url: 'https://app.guidhote.fr/checkin/abc', hote: 'Jason' }

describe('messageDeclaration', () => {
  it('dit la réservation, les jours qui restent, la loi portugaise et le lien', () => {
    const m = messageDeclaration(base, 'fr')
    expect(m).toContain('Bonjour Emma,')
    expect(m).toContain('dimanche 21 février, dans 55 jours')
    expect(m).toContain('loi portugaise')
    expect(m).toContain(base.url)
    expect(m).toContain('je ne pourrai pas vous accueillir')
    expect(m.endsWith('À bientôt,\nJason')).toBe(true)
  })
  it('demain, aujourd’hui, et arrivée passée sans compte à rebours', () => {
    expect(messageDeclaration({ ...base, aujourdhui: '2027-02-20' }, 'fr')).toContain('demain')
    expect(messageDeclaration({ ...base, aujourdhui: '2027-02-21' }, 'en')).toContain('today')
    const passe = messageDeclaration({ ...base, aujourdhui: '2027-02-22' }, 'fr')
    expect(passe).toContain('était prévue')
    expect(passe).not.toMatch(/dans -?\d+ jours|avant votre arrivée/)
  })
  it('chaque langue a le lien, sans tiret cadratin ni valeur vide', () => {
    for (const { key } of LANGUES_LIEN) for (const pays of ['PT', 'FR', 'ES', 'IT', 'BE']) {
      const m = messageDeclaration({ ...base, pays, prenom: null, logement: null, hote: null }, key)
      expect(m).toContain(base.url)
      expect(m).not.toMatch(/—|undefined|null|\(\)/)
    }
  })
  it('jours et langue de départ', () => {
    expect(joursAvant('2027-02-21', '2026-12-28')).toBe(55)
    expect([langueDe('BE'), langueDe('BR'), langueDe('ES'), langueDe('DE'), langueDe(null)]).toEqual(['fr', 'pt', 'es', 'en', 'fr'])
  })
})
