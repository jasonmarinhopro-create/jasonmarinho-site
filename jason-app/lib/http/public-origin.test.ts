import { describe, it, expect } from 'vitest'
import { publicOrigin } from './public-origin'

const req = (headers: Record<string, string>, url = 'http://0.0.0.0:3000/auth/callback') => new Request(url, { headers })

describe('publicOrigin', () => {
  it('prend le Host du domaine public', () => {
    expect(publicOrigin(req({ host: 'app.guidhote.fr' }))).toBe('https://app.guidhote.fr')
    expect(publicOrigin(req({ host: 'app.jasonmarinho.com' }))).toBe('https://app.jasonmarinho.com')
  })
  it('ignore un Host inconnu ou interne', () => {
    process.env.NEXT_PUBLIC_APP_URL = 'https://app.guidhote.fr'
    expect(publicOrigin(req({ host: '0.0.0.0:3000' }))).toBe('https://app.guidhote.fr')
    expect(publicOrigin(req({ host: 'pirate.example' }))).toBe('https://app.guidhote.fr')
  })
  it('accepte x-forwarded-host quand Host est interne', () => {
    expect(publicOrigin(req({ host: '0.0.0.0:3000', 'x-forwarded-host': 'app.guidhote.fr' }))).toBe('https://app.guidhote.fr')
  })
  it('localhost en http', () => {
    expect(publicOrigin(req({ host: 'localhost:3000' }))).toBe('http://localhost:3000')
  })
})
