import { describe, it, expect } from 'vitest'
import { createHmac } from 'node:crypto'
import { createRequire } from 'node:module'
import { lireJetonInscription } from './jeton-inscription'

const site = createRequire(import.meta.url)('../../../scripts/lib/pro-offre.cjs')
const SECRET = 'secret-de-test'
const signer = (m: string) => createHmac('sha256', SECRET).update(m).digest('base64url')
const USER = '0a3f1ec7-7f02-4725-a789-9048f2ae56bb'

describe('jeton de connexion après une inscription gratuite', () => {
  it('le jeton fabriqué par le site est accepté par l’app', () => {
    const t = site.jetonConnexion({ userId: USER, kind: 'cleaner', secret: SECRET })
    expect(lireJetonInscription(t, signer)).toEqual({ userId: USER, kind: 'cleaner' })
  })
  it('refusé après 15 minutes', () => {
    const t = site.jetonConnexion({ userId: USER, kind: 'cleaner', secret: SECRET, now: Date.now() - 16 * 60_000 })
    expect(lireJetonInscription(t, signer)).toBeNull()
  })
  it('refusé s’il est modifié ou signé avec un autre secret', () => {
    const t: string = site.jetonConnexion({ userId: USER, kind: 'cleaner', secret: SECRET })
    expect(lireJetonInscription(t.replace('cleaner', 'depannage'), signer)).toBeNull()
    expect(lireJetonInscription(site.jetonConnexion({ userId: USER, kind: 'cleaner', secret: 'autre' }), signer)).toBeNull()
    expect(lireJetonInscription('', signer)).toBeNull()
    expect(lireJetonInscription('a.b.c.d', signer)).toBeNull()
  })
  it('le lien pointe vers l’app', () => {
    expect(site.lienConnexion({ userId: USER, kind: 'photographer', secret: SECRET })).toMatch(/^https:\/\/app\.jasonmarinho\.com\/apres-inscription\?t=/)
  })
})
