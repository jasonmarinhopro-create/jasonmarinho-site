import { describe, it, expect } from 'vitest'
import { relanceFicheEmail, relanceTropTot } from './relance-fiche'

describe('relance fiche incomplète', () => {
  it('bloque une deuxième relance dans les 24 h', () => {
    const now = Date.parse('2026-12-09T12:00:00Z')
    expect(relanceTropTot(null, now)).toBe(false)
    expect(relanceTropTot('2026-12-09T08:00:00Z', now)).toBe(true)
    expect(relanceTropTot('2026-12-08T11:00:00Z', now)).toBe(false)
  })
  it('liste ce qui manque dans le texte, sans tiret cadratin', () => {
    const m = relanceFicheEmail({ prenom: 'Adrienne', nomFiche: 'ADRIELLA SERVICES', manques: ['une photo ou ton logo', 'une présentation (20 caractères au moins)'], lien: 'https://app.jasonmarinho.com/dashboard/ma-fiche-menage' })
    expect(m.text).toContain('Bonjour Adrienne')
    expect(m.text).toContain('une photo ou ton logo et une présentation (20 caractères au moins)')
    expect(m.html).toContain('Compléter ma fiche')
    expect(m.html + m.text + m.subject).not.toContain('—')
  })
})
