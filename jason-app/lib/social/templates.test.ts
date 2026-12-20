import { describe, it, expect } from 'vitest'
import { storyFrameHtml, slideHtml, storyHtml, normalizeSlides, assertNoBlank, SIZES, THEMES, themeOf } from '../../../scripts/social/templates.mjs'

// 27/10/2026 : les stories du jour affichaient « undefined » à la place du
// numéro des écrans « point ». Chaque type d'écran, avec ses seuls champs
// obligatoires, doit donner un visuel sans undefined / null / NaN.
const minimal = [
  { type: 'couverture', titre: 'Titre' },
  { type: 'point', titre: 'Point' },
  { type: 'liste', titre: 'Liste', items: ['Un'] },
  { type: 'chiffre', valeur: '12 %', label: 'Label' },
  { type: 'astuce', texte: 'Texte' },
  { type: 'question', titre: 'Question ?' },
  { type: 'fin' },
]

describe('visuels des réseaux sociaux', () => {
  it('stories : les écrans « point » sont numérotés', () => {
    const frames = [{ type: 'point', titre: 'A' }, { type: 'astuce', texte: 'B' }, { type: 'point', titre: 'C' }]
    expect(storyFrameHtml({ format: 'stories' }, frames, 0)).toContain('>01<small>')
    expect(storyFrameHtml({ format: 'stories' }, frames, 2)).toContain('>02<small>')
  })
  it('aucun type d’écran ne laisse passer undefined, dans chaque thème, en story, carrousel et Reel', () => {
    for (const theme of THEMES) {
      for (let i = 0; i < minimal.length; i++) {
        expect(() => assertNoBlank(storyFrameHtml({ format: 'stories', theme }, minimal, i))).not.toThrow()
      }
      const spec = { format: 'carrousel', theme, slides: minimal }
      const slides = normalizeSlides(spec)
      for (let i = 0; i < slides.length; i++) {
        expect(() => assertNoBlank(slideHtml(spec, slides, i, SIZES.feed))).not.toThrow()
        expect(() => assertNoBlank(slideHtml({ ...spec, format: 'reel' }, slides, i, SIZES.reel, { reel: true }))).not.toThrow()
      }
      expect(() => assertNoBlank(storyHtml(spec, '/__cover'))).not.toThrow()
    }
  })
  it('thème éditorial par défaut, valeur inconnue ramenée au défaut', () => {
    expect(themeOf({})).toBe('editorial')
    expect(themeOf({ theme: 'carte' })).toBe('carte')
    expect(themeOf({ theme: 'autre' })).toBe('editorial')
  })
  it('le Reel a ses barres de progression animées', () => {
    const spec = { format: 'reel', slides: minimal.slice(0, 3) }
    const slides = normalizeSlides(spec)
    for (const theme of THEMES) expect(slideHtml({ ...spec, theme }, slides, 1, SIZES.reel, { reel: true })).toContain('data-bar="1"')
  })
  it('le garde-fou refuse un visuel avec undefined', () => {
    expect(() => assertNoBlank('<style>.a{}</style><h2>undefined</h2>')).toThrow(/undefined/)
    expect(() => assertNoBlank('<p>Taxe de séjour</p>')).not.toThrow()
  })
})

describe('typographie des visuels (19/11/2026)', () => {
  it('espaces insécables avant : ; ? ! » et entre un nombre et son unité', async () => {
    const { fr } = await import('../../../scripts/social/templates.mjs')
    expect(fr('« Superhost » : 10 séjours ?')).toBe('« Superhost » : 10 séjours ?')
    expect(fr('1 000 €')).toBe('1 000 €')
  })
})

describe('contraste des visuels (20/12/2026)', () => {
  it('le bloc astuce garde un texte foncé, même sur photo', () => {
    const html = storyFrameHtml({ format: 'stories', photo: 'img/x.jpg' }, [{ type: 'astuce', titre: 'Les *droits*', texte: 'Texte' }], 0)
    expect(html).toContain('class="s photo"')
    expect(html).toContain('.s .box,.s .box h2{color:#0E1A14}')
  })
})
