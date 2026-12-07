import { describe, it, expect } from 'vitest'
import { signerLien, verifierLien, emailVersPart, partVersEmail } from './liens-signes'

const S = 'secret-test'
const now = new Date('2026-12-06T10:00:00Z')
const plus = (j: number) => new Date(now.getTime() + j * 86_400_000)

describe('liens signés', () => {
  it('relit les valeurs signées', () => {
    const t = signerLien('relance-hote', ['a', 'b'], plus(3), S)
    expect(verifierLien('relance-hote', t, 2, S, now)).toEqual({ ok: true, parts: ['a', 'b'] })
  })
  it('refuse une autre portée, un autre secret, une valeur changée', () => {
    const t = signerLien('avis', ['a'], plus(3), S)
    expect(verifierLien('relance-hote', t, 1, S, now).ok).toBe(false)
    expect(verifierLien('avis', t, 1, 'autre', now).ok).toBe(false)
    expect(verifierLien('avis', t.replace(/^a/, 'b'), 1, S, now).ok).toBe(false)
  })
  it('expire', () => {
    const t = signerLien('avis', ['a'], plus(1), S)
    expect(verifierLien('avis', t, 1, S, plus(2))).toEqual({ ok: false, raison: 'expire' })
  })
  it('refuse une valeur avec un point et un secret vide', () => {
    expect(() => signerLien('x', ['a.b'], plus(1), S)).toThrow()
    expect(() => signerLien('x', ['a'], plus(1), '')).toThrow()
  })
  it('e-mail aller-retour', () => {
    expect(partVersEmail(emailVersPart(' Marie@Exemple.fr '))).toBe('marie@exemple.fr')
  })
})
