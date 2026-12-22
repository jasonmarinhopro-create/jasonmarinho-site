// Lisibilité des thèmes clair et sombre (22/12/2026) : textes et tons à 4,5 de
// contraste au moins sur tous les fonds opaques. Lit globals.css.
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

const css = readFileSync('app/globals.css', 'utf8').replace(/\/\*[\s\S]*?\*\//g, '')
function jetons(selecteur: string) {
  const out: Record<string, string> = {}
  for (const m of css.matchAll(/(^|\n)([^\n{}]+)\{([^{}]*)\}/g)) {
    if (m[2].trim() !== selecteur) continue
    for (const d of m[3].matchAll(/(--[\w-]+):\s*([^;]+);/g)) out[d[1]] = d[2].trim()
  }
  return out
}
const lum = (h: string) => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255)
  .map(x => (x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4))
  .reduce((s, x, i) => s + x * [0.2126, 0.7152, 0.0722][i], 0)
const contraste = (a: string, b: string) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05) }

const sombre = jetons(':root')
const themes = { sombre, clair: { ...sombre, ...jetons('[data-theme="light"]') } }
const FONDS = ['--frame-bg', '--panel-bg', '--tile-bg', '--bg']
const TEXTES = ['--ton-ambre', '--text', '--text-2', '--text-3', '--text-muted', '--nav-item', '--accent-text', '--ton-ambre-fonce', '--ton-brun', '--ton-rose', '--ton-rouge', '--ton-vert']

describe('contraste des thèmes', () => {
  for (const [nom, t] of Object.entries(themes)) {
    const val = (k: string): string => { const v = t[k]; const m = /^var\((--[\w-]+)\)$/.exec(v); return m ? val(m[1]) : v }
    it(`${nom} : tous les textes se lisent sur tous les fonds`, () => {
      const faibles = FONDS.flatMap(f => TEXTES.map(x => ({ x, f, c: contraste(val(x), val(f)) }))).filter(r => !(r.c >= 4.5))
      expect(faibles).toEqual([])
    })
  }
})
