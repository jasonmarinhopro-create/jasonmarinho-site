import { describe, it, expect } from 'vitest'
import { cachedLookup } from './keep-alive'

describe('cachedLookup', () => {
  it('résout puis répond depuis la mémoire', async () => {
    const one = () => new Promise<string>((res, rej) => cachedLookup('localhost', {}, (e, a) => (e ? rej(e) : res(String(a)))))
    const a = await one()
    expect(a).toMatch(/127\.0\.0\.1|::1/)
    const t = performance.now(); expect(await one()).toBe(a); expect(performance.now() - t).toBeLessThan(5)
  })
  it('all: true rend une liste', async () => {
    const list = await new Promise<unknown>((res, rej) => cachedLookup('localhost', { all: true }, (e, a) => (e ? rej(e) : res(a))))
    expect(Array.isArray(list)).toBe(true)
  })
})
