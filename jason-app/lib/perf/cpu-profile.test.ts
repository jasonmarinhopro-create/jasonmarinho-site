import { describe, it, expect } from 'vitest'
import { topFonctions } from './cpu-profile'

describe('topFonctions', () => {
  it('additionne le temps propre et ignore le repos', () => {
    const r = topFonctions({
      nodes: [
        { id: 1, callFrame: { functionName: '(idle)', url: '', lineNumber: -1 } },
        { id: 2, callFrame: { functionName: 'lourd', url: 'file:///app/.next/server/chunks/1.js', lineNumber: 9 } },
        { id: 3, callFrame: { functionName: 'leger', url: '/app/node_modules/x/y.js', lineNumber: 0 } },
      ],
      samples: [1, 2, 2, 3], timeDeltas: [5000, 3000, 3000, 1000], startTime: 0, endTime: 12000,
    })
    expect(r.occupeMs).toBe(7)
    expect(r.top[0]).toEqual({ ms: 6, f: 'lourd .next/server/chunks/1.js:10' })
    expect(r.top[1].f).toBe('leger node_modules/x/y.js:1')
  })
})
