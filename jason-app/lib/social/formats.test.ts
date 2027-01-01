import { describe, it, expect } from 'vitest'
import { mkdtempSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { FORMATS_ENVOI, dimensions, verifieImages, verifieDocument, pagesPdf, titreDocument } from '../../../scripts/social/formats.mjs'
import { SIZES, slideHtml, normalizeSlides } from '../../../scripts/social/templates.mjs'

const png = (w: number, h: number) => { const b = Buffer.alloc(32); b.writeUInt32BE(0x89504e47, 0); b.writeUInt32BE(w, 16); b.writeUInt32BE(h, 20); return b }
const jpg = (w: number, h: number) => { const b = Buffer.alloc(32); b.set([0xff, 0xd8, 0xff, 0xe0, 0, 4, 0, 0, 0xff, 0xc0, 0, 17, 8]); b.writeUInt16BE(h, 13); b.writeUInt16BE(w, 15); return b }
const fichier = (b: Buffer) => { const f = join(mkdtempSync(join(tmpdir(), 'fmt-')), 'x'); writeFileSync(f, b); return f }
const pdf = (...pages: Array<[number, number]>) => Buffer.from(`%PDF-1.4 ${pages.map(([w, h]) => `/MediaBox [0 0 ${w} ${h}]`).join(' ')}`)

describe('aucun visuel ne part aux mauvaises dimensions', () => {
  it('lit la taille d’un PNG et d’un JPEG', () => {
    expect(dimensions(png(1080, 1350))).toEqual({ w: 1080, h: 1350 })
    expect(dimensions(jpg(1080, 1920))).toEqual({ w: 1080, h: 1920 })
    expect(dimensions(Buffer.from('rien'))).toBeNull()
  })
  it('refuse une autre taille, accepte la bonne', () => {
    expect(() => verifieImages([fichier(png(1080, 1350))], 'carre')).toThrow('1080 x 1350 au lieu de 1350 x 1350')
    expect(() => verifieImages([fichier(png(1350, 1350))], 'carre')).not.toThrow()
  })
  it('les gabarits rendent les tailles annoncées', () => {
    expect([SIZES.feed, SIZES.carre, SIZES.reel]).toEqual([FORMATS_ENVOI.feed, FORMATS_ENVOI.carre, FORMATS_ENVOI.vertical])
  })
  it('document : une page par diapositive, toutes pareilles et en 4:5', () => {
    expect(pagesPdf(pdf([810, 1012.5], [810, 1012.5]))).toHaveLength(2)
    expect(verifieDocument(pdf([810, 1012.5], [810, 1012.5]), 2)).toBe(2)
    expect(() => verifieDocument(pdf([810, 1012.5]), 2)).toThrow('1 pages au lieu de 2')
    expect(() => verifieDocument(pdf([810, 1012.5], [612, 792]), 2)).toThrow('tailles différentes')
  })
  it('titre du document : la couverture, sans étoiles', () => {
    expect(titreDocument({ slides: [{ titre: 'Plus de *23 000 €* ?' }] })).toBe('Plus de 23 000 € ?')
    expect(titreDocument({ slides: [{ titre: 'mot '.repeat(40) }] }).length).toBeLessThanOrEqual(100)
  })
})

it('version carrée de Facebook : ni « Glisse », ni flèche, ni « Lien en bio »', () => {
  for (const theme of ['editorial', 'carte', 'magazine']) {
    const spec = { format: 'carrousel', theme, sansGlisse: true, slides: [{ type: 'couverture', titre: 'A' }, { type: 'point', titre: 'B' }, { type: 'point', titre: 'C' }] }
    const slides = normalizeSlides(spec)
    const html = slides.map((_: unknown, i: number) => slideHtml(spec, slides, i, SIZES.carre)).join('').replace(/<style>[\s\S]*?<\/style>/g, '')
    expect(html, theme).not.toMatch(/Glisse|ph-arrow-right"|Lien en bio/)
    expect(html, theme).toContain('Lien en commentaire')
  }
})
