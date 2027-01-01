// Rendu des visuels d'une publication (24/10/2026) : PNG 1080 x 1350 pour le
// carrousel et la photo simple, MP4 1080 x 1920 (30 i/s, piste son muette)
// pour le Reel (musique depuis le 19/11/2026, voir musiqueDuReel). Chromium (Playwright) rend les gabarits de templates.mjs,
// servis depuis la racine du dépôt (polices et logo du site), ffmpeg assemble
// les images du Reel.
//   node scripts/social/render.mjs <spec.json> <dossier de sortie>

import fs from 'node:fs'
import path from 'node:path'
import http from 'node:http'
import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { createRequire } from 'node:module'
import { SIZES, normalizeSlides, slideHtml, sceneDuration, storyHtml, storyFrameHtml, assertNoBlank } from './templates.mjs'
import { ANCIENNES_MUSIQUES } from './spec.mjs'
import { DOCUMENT, verifieImages, verifieDocument } from './formats.mjs'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const FPS = 30
const MUSIQUE = path.join(ROOT, 'data/social/musique')

/**
 * Musique du Reel : huit compositions originales de la marque, jouées par de
 * vrais instruments (scripts/social/musique-source/compositions.py), donc sans
 * licence à citer ni signalement de droits. Chacune son tour (29/12/2026,
 * Jason : « toujours répétitif ») : la moins récemment utilisée, d'après
 * `utilisees` ({ nom: date }, data/social/musiques-utilisees.json). `musique`
 * dans le fichier : un nom, respecté sauf s'il a servi au Reel précédent, ou false.
 */
export function musiqueDuReel(spec, pistes = fs.existsSync(MUSIQUE) ? fs.readdirSync(MUSIQUE).filter(f => f.endsWith('.m4a')).sort() : [], utilisees = {}) {
  if (spec.musique === false || !pistes.length) return null
  const noms = pistes.map(f => f.replace(/\.m4a$/, '')), quand = n => utilisees[n] ?? ''
  const derniere = Object.keys(utilisees).sort((a, b) => quand(b).localeCompare(quand(a)))[0]
  const voulue = ANCIENNES_MUSIQUES[spec.musique] ?? spec.musique
  if (noms.includes(voulue) && voulue !== derniere) return path.join(MUSIQUE, `${voulue}.m4a`)
  let h = 0
  for (const c of String(spec.slug ?? '')) h = (h * 31 + c.charCodeAt(0)) >>> 0
  const plusAncien = noms.map(quand).sort()[0], choix = noms.filter(n => quand(n) === plusAncien)
  return path.join(MUSIQUE, `${choix[h % choix.length]}.m4a`)
}
const TYPES = { '.css': 'text/css', '.woff2': 'font/woff2', '.woff': 'font/woff', '.ttf': 'font/ttf', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.jpg': 'image/jpeg', '.png': 'image/png', '.html': 'text/html; charset=utf-8' }

/** Serveur local : /__slide renvoie la page en cours, le reste vient du dépôt. */
function serve(cover = null) {
  let current = ''
  const server = http.createServer((req, res) => {
    const url = decodeURIComponent((req.url || '/').split('?')[0])
    if (url === '/__slide') { res.writeHead(200, { 'content-type': TYPES['.html'] }); return res.end(current) }
    // Couverture du post rendue juste avant (dossier temporaire, hors dépôt)
    if (url === '/__cover' && cover) { res.writeHead(200, { 'content-type': TYPES[path.extname(cover)] || 'image/png' }); return fs.createReadStream(cover).pipe(res) }
    const file = path.join(ROOT, path.normalize(url).replace(/^(\.\.[/\\])+/, ''))
    if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); return res.end() }
    res.writeHead(200, { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream' })
    fs.createReadStream(file).pipe(res)
  })
  return new Promise(resolve => server.listen(0, '127.0.0.1', () => resolve({
    base: `http://127.0.0.1:${server.address().port}`,
    set: html => { current = html },
    close: () => server.close(),
  })))
}

async function launch() {
  const { chromium } = createRequire(import.meta.url)('playwright')
  return chromium.launch(process.env.PW_CHROMIUM ? { executablePath: process.env.PW_CHROMIUM } : {})
}

async function load(page, srv, html) {
  srv.set(assertNoBlank(html))
  await page.goto(`${srv.base}/__slide`, { waitUntil: 'networkidle' })
  await page.evaluate(() => document.fonts.ready)
  await page.evaluate(ajusteChiffre)
  const coupe = await page.evaluate(horsCadre)
  if (coupe.length) throw new Error(`Visuel refusé : texte ou logo coupé par le bord (${coupe.join(' ; ')})`)
  const bad = await page.evaluate(lowContrast)
  if (bad.length) throw new Error(`Visuel refusé : texte illisible sur son fond (${bad.join(' ; ')})`)
}

/**
 * Lisibilité (20/12/2026, story publiée blanc sur blanc) : chaque texte visible
 * est comparé à la couleur de son fond (le premier parent qui en a une ; un
 * parent qui porte une photo `.bg` compte comme sombre). Contraste minimal 3:1
 * (WCAG, grands textes). Exécuté dans la page : pas d'import.
 */
export function lowContrast() {
  const rgb = c => (c.match(/[\d.]+/g) || []).map(Number)
  const lum = ([r, g, b]) => [r, g, b].map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4 })
    .reduce((a, v, i) => a + v * [0.2126, 0.7152, 0.0722][i], 0)
  const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05) }
  const bgOf = el => {
    for (let e = el; e; e = e.parentElement) {
      if ([...e.children].some(c => c.classList?.contains('bg'))) return [14, 26, 20]
      const cs = getComputedStyle(e)
      const c = rgb(cs.backgroundColor)
      if (c.length >= 3 && (c.length < 4 || c[3] > 0.5)) return c.slice(0, 3)
      // Surlignage dessiné en dégradé (mark) : la couleur pleine du dégradé est le fond du texte
      if (e.tagName === 'MARK' && /gradient/.test(cs.backgroundImage)) {
        const solid = (cs.backgroundImage.match(/rgba?\([^)]*\)/g) || []).map(rgb).find(x => x.length === 3 || x[3] > 0.5)
        if (solid) return solid.slice(0, 3)
      }
    }
    return [255, 255, 255]
  }
  const out = []
  for (const el of document.querySelectorAll('.s *')) {
    const own = [...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim())
    if (!own) continue
    const st = getComputedStyle(el)
    if (st.visibility === 'hidden' || st.display === 'none' || Number(st.opacity) === 0) continue
    // mark : surlignage dessiné en dégradé, on juge le texte sur le fond du parent
    const r = ratio(rgb(st.color).slice(0, 3), bgOf(el))
    if (r < 3) out.push(`« ${el.textContent.trim().slice(0, 40)} » ${r.toFixed(1)}:1`)
  }
  return out
}

/** Grand chiffre plus large que son bloc (« 23 000 € ») : police réduite jusqu'à tenir sur sa ligne. Exécuté dans la page. */
export function ajusteChiffre() {
  for (const el of document.querySelectorAll('.stat, .big')) {
    const st = getComputedStyle(el.parentElement)
    const place = el.parentElement.clientWidth - parseFloat(st.paddingLeft) - parseFloat(st.paddingRight)
    const zone = document.createRange()
    zone.selectNodeContents(el)
    for (let t = parseFloat(getComputedStyle(el).fontSize); t > 90 && zone.getBoundingClientRect().width > place; t -= 6) el.style.fontSize = `${t - 6}px`
  }
}

/**
 * Texte ou logo à moins de 36 px d'un bord de côté (la grille Instagram en
 * coupe 34) ou de 20 px du haut ou du bas. Exécuté dans la page : pas d'import.
 */
export function horsCadre() {
  const W = innerWidth, H = innerHeight, out = []
  for (const el of document.querySelectorAll('.s *')) {
    const texte = [...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim())
    if (!texte && !el.classList.contains('logo')) continue
    const st = getComputedStyle(el)
    if (st.visibility === 'hidden' || st.display === 'none') continue
    const zone = document.createRange()
    zone.selectNodeContents(el)
    const r = texte ? zone.getBoundingClientRect() : el.getBoundingClientRect()
    if (r.width && (r.left < 36 || r.right > W - 36 || r.top < 20 || r.bottom > H - 20)) out.push(texte ? `« ${el.textContent.trim().slice(0, 40)} »` : 'logo')
  }
  return out
}

/**
 * Carrousel ou photo simple : une image par diapositive. `carre` : version
 * carrée, sans « Glisse » (carrousel Facebook affiché en mosaïque, image
 * seule LinkedIn).
 */
export async function renderFeed(spec0, outDir, { carre = false } = {}) {
  const spec = carre ? { ...spec0, sansGlisse: true } : spec0
  const slides = normalizeSlides(spec)
  const size = carre ? SIZES.carre : SIZES.feed
  const srv = await serve()
  const browser = await launch()
  const page = await browser.newPage({ viewport: { width: size.w, height: size.h } })
  const files = []
  try {
    const list = spec.format === 'photo' ? [0] : slides.map((_, i) => i)
    for (const i of list) {
      await load(page, srv, slideHtml(spec, slides, i, size))
      const f = path.join(outDir, `${carre ? 'carre' : 'slide'}-${String(i + 1).padStart(2, '0')}.png`)
      await page.screenshot({ path: f })
      files.push(f)
    }
  } finally { await browser.close(); srv.close() }
  return verifieImages(files, carre ? 'carre' : 'feed')
}

/** Carrousel LinkedIn : un PDF, une diapositive par page (c'est lui qu'on fait glisser sur LinkedIn), rendu en double définition. */
export async function renderDocument(spec, outDir) {
  const slides = normalizeSlides(spec)
  const size = SIZES.feed
  const srv = await serve()
  const browser = await launch()
  const pdf = path.join(outDir, 'document.pdf')
  try {
    const page = await browser.newPage({ viewport: { width: size.w, height: size.h }, deviceScaleFactor: 2 })
    const images = []
    for (let i = 0; i < slides.length; i++) {
      await load(page, srv, slideHtml(spec, slides, i, size))
      images.push((await page.screenshot({ type: 'jpeg', quality: 93 })).toString('base64'))
    }
    await page.setContent(`<!doctype html><style>@page{size:${DOCUMENT.w}px ${DOCUMENT.h}px;margin:0}*{margin:0}img{display:block;width:${DOCUMENT.w}px;height:${DOCUMENT.h}px;break-after:page}img:last-child{break-after:auto}</style>${images.map(b => `<img src="data:image/jpeg;base64,${b}">`).join('')}`, { waitUntil: 'load' })
    await page.pdf({ path: pdf, width: `${DOCUMENT.w}px`, height: `${DOCUMENT.h}px`, printBackground: true, preferCSSPageSize: true })
  } finally { await browser.close(); srv.close() }
  verifieDocument(fs.readFileSync(pdf), slides.length)
  return pdf
}

/** Reel : scènes animées (texte qui apparaît, barres de progression, lent zoom de la photo). */
export async function renderReel(spec, outDir, utilisees = {}) {
  const slides = normalizeSlides(spec)
  const size = SIZES.reel
  const frames = fs.mkdtempSync(path.join(outDir, 'frames-'))
  const srv = await serve()
  const browser = await launch()
  const page = await browser.newPage({ viewport: { width: size.w, height: size.h } })
  let n = 0
  try {
    for (let i = 0; i < slides.length; i++) {
      const dur = sceneDuration(slides[i])
      await load(page, srv, slideHtml(spec, slides, i, size, { reel: true }))
      const last = i === slides.length - 1
      for (let f = 0; f < Math.round(dur * FPS); f++) {
        const t = f / FPS
        await page.evaluate(({ t, dur, i, last }) => {
          const clamp = v => Math.max(0, Math.min(1, v))
          const out = last ? 1 : clamp((dur - t) / 0.3)
          document.querySelectorAll('[data-in]').forEach(el => {
            const p = clamp((t - Number(el.dataset.in)) / 0.55)
            const e = 1 - Math.pow(1 - p, 3)
            el.style.opacity = String(e * out)
            el.style.transform = `translateY(${((1 - e) * 36).toFixed(1)}px)`
          })
          document.querySelectorAll('[data-kb]').forEach(el => { el.style.transform = `scale(${(1 + 0.07 * t / dur).toFixed(4)})` })
          document.querySelectorAll('[data-bar]').forEach(el => {
            const k = Number(el.dataset.bar)
            el.style.width = k < i ? '100%' : k > i ? '0%' : `${(100 * t / dur).toFixed(2)}%`
          })
        }, { t, dur, i, last })
        await page.screenshot({ path: path.join(frames, `${String(n++).padStart(5, '0')}.jpg`), type: 'jpeg', quality: 92 })
      }
    }
  } finally { await browser.close(); srv.close() }
  const ffmpeg = process.env.FFMPEG || 'ffmpeg'
  const mp4 = path.join(outDir, 'reel.mp4')
  const sec = n / FPS
  const piste = musiqueDuReel(spec, undefined, utilisees)
  // Piste en boucle si le Reel est plus long, fondu à l'entrée et à la fin ; sans piste : son muet
  const audio = piste
    ? ['-stream_loop', '-1', '-i', piste, '-af', `afade=t=in:d=0.4,afade=t=out:st=${Math.max(0, sec - 1.5).toFixed(2)}:d=1.5`, '-t', sec.toFixed(2)]
    : ['-f', 'lavfi', '-i', 'anullsrc=r=48000:cl=stereo', '-shortest']
  execFileSync(ffmpeg, ['-loglevel', 'error', '-y', '-framerate', String(FPS), '-i', path.join(frames, '%05d.jpg'),
    ...audio,
    '-c:v', 'libx264', '-profile:v', 'high', '-preset', 'medium', '-crf', '20', '-pix_fmt', 'yuv420p', '-r', String(FPS),
    '-c:a', 'aac', '-b:a', '128k', '-movflags', '+faststart', mp4])
  // Couverture : la première scène, une fois le texte affiché
  const cover = path.join(outDir, 'cover.jpg')
  fs.copyFileSync(path.join(frames, `${String(Math.min(n - 1, Math.round(1.8 * FPS))).padStart(5, '0')}.jpg`), cover)
  fs.rmSync(frames, { recursive: true, force: true })
  verifieImages([cover], 'vertical')
  return { mp4, cover, seconds: sec, musique: piste ? path.basename(piste, '.m4a') : null }
}

/** Story qui annonce le post : la couverture (slide-01.png ou cover.jpg du Reel) en carte. */
export async function renderStory(spec, coverFile, outDir) {
  const srv = await serve(coverFile)
  const browser = await launch()
  const page = await browser.newPage({ viewport: { width: 1080, height: 1920 } })
  const f = path.join(outDir, 'story-annonce.png')
  try {
    await load(page, srv, storyHtml(spec, '/__cover'))
    await page.screenshot({ path: f })
  } finally { await browser.close(); srv.close() }
  return verifieImages([f], 'vertical')[0]
}

/** Écrans d'une série de stories (chiffre, astuce, question…) : story-01.png, story-02.png… */
export async function renderStoryFrames(spec, frames, outDir) {
  const srv = await serve()
  const browser = await launch()
  const page = await browser.newPage({ viewport: { width: 1080, height: 1920 } })
  const files = []
  try {
    for (let i = 0; i < frames.length; i++) {
      await load(page, srv, storyFrameHtml(spec, frames, i))
      const f = path.join(outDir, `story-${String(i + 1).padStart(2, '0')}.png`)
      await page.screenshot({ path: f })
      files.push(f)
    }
  } finally { await browser.close(); srv.close() }
  return verifieImages(files, 'vertical')
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [specPath, outDir] = process.argv.slice(2)
  const spec = JSON.parse(fs.readFileSync(specPath, 'utf8'))
  fs.mkdirSync(outDir, { recursive: true })
  if (spec.format === 'stories') {
    console.log(JSON.stringify(await renderStoryFrames(spec, spec.frames, outDir)))
  } else {
    const res = spec.format === 'reel' ? await renderReel(spec, outDir) : await renderFeed(spec, outDir)
    if (spec.reseau === 'linkedin') {
      console.log(JSON.stringify({ res, envoi: spec.format === 'carrousel' ? await renderDocument(spec, outDir) : await renderFeed(spec, outDir, { carre: true }) }))
      process.exit(0)
    }
    if (spec.format === 'carrousel') console.log(JSON.stringify({ facebook: await renderFeed(spec, outDir, { carre: true }) }))
    const frames = spec.story?.frames?.length ? await renderStoryFrames(spec, spec.story.frames, outDir) : []
    const story = spec.story === false ? null : await renderStory(spec, spec.format === 'reel' ? res.cover : res[0], outDir)
    console.log(JSON.stringify({ res, frames, story }))
  }
}
