// Marque Guidhôte : images PNG / ICO / WEBP tirées des SVG (svg/).
// Écrit dans fichiers/, avec les chemins du dépôt : le changement de nom les
// recopie par-dessus les anciens (rebrand.mjs). Prérequis : build-logo.py,
// Playwright et ImageMagick. Lancer : node deploy/guidhote/marque/raster.mjs
import { createRequire } from 'node:module'
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

const require = createRequire(import.meta.url)
const { chromium } = require('playwright')
const HERE = path.dirname(new URL(import.meta.url).pathname)
const SVG = path.join(HERE, 'svg')
const OUT = path.join(HERE, 'fichiers')
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'guidhote-'))
const GREEN = '#004C3F'
// Contour visible de l'icône dans son cadre 10 0 40 57.5 (voir build-logo.py)
const BOX = { x0: 11.3, y0: 0.6, x1: 48.7, y1: 56.5, vx: 10, vy: 0, vw: 40, vh: 57.5 }

const ecrire = (dest) => { const p = path.join(OUT, dest); fs.mkdirSync(path.dirname(p), { recursive: true }); return p }
const browser = await chromium.launch()
const page = await browser.newPage({ deviceScaleFactor: 1 })

/** PNG carré : icône dont la hauteur occupe `ratio` du carré, centrée. */
async function render(size, { variant, ratio, bg }) {
  const svg = fs.readFileSync(path.join(SVG, `guidhote-icone-${variant}.svg`), 'utf8')
  const h = BOX.y1 - BOX.y0, w = BOX.x1 - BOX.x0
  const scale = (size * ratio) / h
  const left = (size - w * scale) / 2 - (BOX.x0 - BOX.vx) * scale
  const top = (size - h * scale) / 2 - (BOX.y0 - BOX.vy) * scale
  await page.setViewportSize({ width: size, height: size })
  await page.setContent(`<html><body style="margin:0;background:transparent"><div style="position:relative;width:${size}px;height:${size}px;overflow:hidden;background:${bg || 'transparent'}">
<img src="data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}" style="position:absolute;left:${left}px;top:${top}px;width:${BOX.vw * scale}px;height:${BOX.vh * scale}px"></div></body></html>`)
  await page.waitForFunction(() => [...document.images].every((i) => i.complete))
  const out = path.join(TMP, `${variant}-${size}-${ratio}-${bg ? 'bg' : 'tr'}.png`)
  await page.screenshot({ path: out, omitBackground: !bg, clip: { x: 0, y: 0, width: size, height: size } })
  return out
}
const tile = (size, ratio = 0.62) => render(size, { variant: 'blanc', ratio, bg: GREEN })
const im = (...a) => execFileSync('convert', a)
const copy = (src, dest) => fs.copyFileSync(src, ecrire(dest))
const webp = (src, dest, q = 90) => im(src, '-quality', String(q), '-define', 'webp:alpha-quality=100', ecrire(dest))
const ico = (srcs, dest) => im(...srcs, ecrire(dest))

const t16 = await tile(16, 0.86), t32 = await tile(32, 0.82), t48 = await tile(48, 0.78)
const t96 = await tile(96, 0.7), t150 = await tile(150, 0.66), t180 = await tile(180, 0.64)
const t192 = await tile(192), t512 = await tile(512)

// SVG de marque, pour le site et l'app
for (const f of fs.readdirSync(SVG)) {
  copy(path.join(SVG, f), `marque/${f}`)
  copy(path.join(SVG, f), `jason-app/public/marque/${f}`)
}
// Site statique
ico([t16, t32, t48], 'favicon.ico')
copy(t48, 'icon-48.png'); copy(t96, 'icon-96.png'); copy(t192, 'icon-192.png'); copy(t512, 'icon-512.png')
copy(t180, 'apple-touch-icon.png')
webp(t150, 'favicon-jason.webp')
webp(await render(1600, { variant: 'clair', ratio: 0.84 }), 'logo.webp', 92)
// Dashboard
ico([t16, t32, t48], 'jason-app/app/favicon.ico')
copy(t32, 'jason-app/app/icon.png')
copy(t180, 'jason-app/app/apple-icon.png')
copy(t192, 'jason-app/public/icon-192.png'); copy(t512, 'jason-app/public/icon-512.png')
webp(t150, 'jason-app/public/favicon-jason.webp')
copy(await render(180, { variant: 'blanc', ratio: 0.9 }), 'jason-app/public/logo.png')

// Écrans de démarrage iPhone : fond vert, icône au-dessus du nom, en blanc et doré
const SPLASH = [
  [440, 956, 3], [402, 874, 3], [420, 912, 3], [430, 932, 3], [393, 852, 3], [428, 926, 3],
  [390, 844, 3], [375, 812, 3], [414, 896, 3], [414, 896, 2], [414, 736, 3], [375, 667, 2],
]
const icone = fs.readFileSync(path.join(SVG, 'guidhote-icone-blanc.svg')).toString('base64')
const texte = fs.readFileSync(path.join(SVG, 'guidhote-texte-blanc.svg')).toString('base64')
for (const [w, h, r] of SPLASH) {
  const pg = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: r })
  await pg.setContent(`<html><body style="margin:0;width:${w}px;height:${h}px;background:${GREEN};display:flex;flex-direction:column;align-items:center;justify-content:center;gap:${Math.round(w * 0.06)}px">
<img src="data:image/svg+xml;base64,${icone}" style="width:${Math.round(w * 0.2)}px;height:auto;margin-top:-6vh"><img src="data:image/svg+xml;base64,${texte}" style="width:${Math.round(w * 0.46)}px;height:auto"></body></html>`)
  await pg.waitForFunction(() => [...document.images].every((i) => i.complete))
  await pg.screenshot({ path: ecrire(`jason-app/public/splash/apple-splash-${w * r}x${h * r}.png`) })
  await pg.close()
}
await browser.close()
fs.rmSync(TMP, { recursive: true, force: true })
console.log('Images écrites dans', path.relative(process.cwd(), OUT))
