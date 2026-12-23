import { describe, it, expect } from 'vitest'
import { FORMATION_CONTENT_MAP } from '@/app/dashboard/admin/formations/[slug]/contentMap'
import { COUVERTURES, couvertureDe } from './couvertures'

describe('couvertures des formations', () => {
  it.each(Object.keys(FORMATION_CONTENT_MAP))('%s a son livre', slug => {
    const c = COUVERTURES[slug]
    expect(c, 'à dessiner dans lib/formations/couvertures.ts').toBeTruthy()
    expect(c.titre.length).toBeLessThanOrEqual(30)
    expect(c.resultat.length).toBeGreaterThan(5)
    expect(c.scene).not.toMatch(/undefined|NaN|<script|<image/)
    expect(`${c.titre}${c.resultat}`).not.toContain('—')
  })
  it('une formation sans dessin reçoit une couverture de secours', () => {
    const c = couvertureDe('nouvelle-formation', 'Un titre vraiment très long qui ne tiendrait pas sur la couverture')
    expect(c.scene).toContain('<path')
    expect(c.titre.length).toBeLessThanOrEqual(41)
  })
})
