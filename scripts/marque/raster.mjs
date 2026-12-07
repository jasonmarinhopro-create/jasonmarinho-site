// Logo JM (07/12/2026) : images PNG / ICO / WEBP tirées des SVG de marque/.
// Prérequis : python3 scripts/marque/build-logo.py, Playwright (Chromium) et
// ImageMagick (`convert`). Lancer à la racine : node scripts/marque/raster.mjs
//
// Icônes (favicon, application, écran d'accueil) : carré vert du site, logo
// blanc et doré. Logo du JSON-LD (logo.webp) : logo vert sur fond transparent.
import { createRequire } from 'node:module'
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

const require = createRequire(import.meta.url)
const { chromium } = require('playwright')

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..')
const MARQUE = path.join(ROOT, 'marque')
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'jm-logo-'))
const GREEN = '#004C3F'

// Contour visible du logo dans son cadre 100 x 100 (voir build-logo.py).
const BOX = { x0: 36.5, y0: 43.5, x1: 120.5, y1: 115.3, vx: 28.5, vy: 27 }

const browser = await chromium.launch()
const page = await browser.newPage({ deviceScaleFactor: 1 })

/** PNG carré de `size` px : logo occupant `ratio` de la largeur, centré. */
async function render(size, { variant, ratio, bg }) {
  const svg = fs.readFileSync(path.join(MARQUE, `logo-jm-${variant}.svg`), 'utf8')
  const w = (BOX.x1 - BOX.x0), h = (BOX.y1 - BOX.y0)
  const scale = (size * ratio) / w // px par unité
  const left = (size - w * scale) / 2 - (BOX.x0 - BOX.vx) * scale
  const top = (size - h * scale) / 2 - (BOX.y0 - BOX.vy) * scale
  const html = `<html><body style="margin:0;background:transparent">
<div style="position:relative;width:${size}px;height:${size}px;overflow:hidden;background:${bg || 'transparent'}">
<img src="data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}" style="position:absolute;left:${left}px;top:${top}px;width:${100 * scale}px;height:${100 * scale}px">
</div></body></html>`
  await page.setViewportSize({ width: size, height: size })
  await page.setContent(html)
  await page.waitForFunction(() => [...document.images].every((i) => i.complete))
  const out = path.join(TMP, `${variant}-${size}-${ratio}-${bg ? 'bg' : 'tr'}.png`)
  await page.screenshot({ path: out, omitBackground: !bg, clip: { x: 0, y: 0, width: size, height: size } })
  return out
}

const tile = (size, ratio = 0.56) => render(size, { variant: 'blanc', ratio, bg: GREEN })
const im = (...args) => execFileSync('convert', args)
const copy = (src, dest) => { fs.copyFileSync(src, path.join(ROOT, dest)); console.log('écrit', dest) }
const webp = (src, dest, q = 90) => { im(src, '-quality', String(q), '-define', 'webp:alpha-quality=100', path.join(ROOT, dest)); console.log('écrit', dest) }
const ico = (srcs, dest) => { im(...srcs, path.join(ROOT, dest)); console.log('écrit', dest) }

// Petites tailles : logo plus grand dans le carré, sinon illisible.
const t16 = await tile(16, 0.8), t32 = await tile(32, 0.78), t48 = await tile(48, 0.72)
const t96 = await tile(96, 0.62), t150 = await tile(150, 0.6), t180 = await tile(180, 0.58)
const t192 = await tile(192), t512 = await tile(512)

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

// Écrans de démarrage iPhone (SPLASH_SIZES de jason-app/app/layout.tsx) :
// fond vert, signature empilée blanche et dorée au centre.
const SPLASH = [
  [440, 956, 3], [402, 874, 3], [420, 912, 3], [430, 932, 3], [393, 852, 3], [428, 926, 3],
  [390, 844, 3], [375, 812, 3], [414, 896, 3], [414, 896, 2], [414, 736, 3], [375, 667, 2],
]
const sig = fs.readFileSync(path.join(MARQUE, 'signature-jm-v-blanc.svg'))
for (const [w, h, r] of SPLASH) {
  const pg = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: r })
  await pg.setContent(`<html><body style="margin:0;width:${w}px;height:${h}px;background:${GREEN};display:flex;align-items:center;justify-content:center">
<img src="data:image/svg+xml;base64,${sig.toString('base64')}" style="width:${Math.round(w * 0.46)}px;height:auto;margin-top:-4vh"></body></html>`)
  await pg.waitForFunction(() => [...document.images].every((i) => i.complete))
  const dest = `jason-app/public/splash/apple-splash-${w * r}x${h * r}.png`
  await pg.screenshot({ path: path.join(ROOT, dest) })
  await pg.close()
  console.log('écrit', dest)
}

await browser.close()
fs.rmSync(TMP, { recursive: true, force: true })
