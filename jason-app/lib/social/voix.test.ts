import { describe, it, expect } from 'vitest'
import { TONS, VOIX_TEXTES, cheminPrise, estCheminPrise, typeAudio } from './voix'

describe('voix', () => {
  it('ramène les types des navigateurs et de WhatsApp à un type accepté', () => {
    expect(typeAudio('audio/webm;codecs=opus')).toBe('audio/webm')
    expect(typeAudio('video/mp4')).toBe('audio/mp4')
    expect(typeAudio('text/html')).toBeNull()
  })
  it('fabrique un chemin que la suppression accepte, et refuse les autres', () => {
    const p = cheminPrise('enjoue', 'audio/webm', new Date('2026-12-22T17:00:00.123Z'))
    expect(p).toBe('enjoue/2026-12-22T17-00-00-123Z.webm')
    expect(estCheminPrise(p!)).toBe(true)
    expect(estCheminPrise('../autre/x.webm')).toBe(false)
    expect(cheminPrise('pose', 'image/png', new Date())).toBeNull()
  })
  it('chaque texte se lit en 15 à 25 secondes et sans tiret cadratin', () => {
    for (const t of TONS) {
      const mots = VOIX_TEXTES[t].texte.split(/\s+/).length
      expect(mots).toBeGreaterThan(35); expect(mots).toBeLessThan(65)
      expect(VOIX_TEXTES[t].texte).not.toMatch(/—/)
    }
  })
})
