// Rendu d'une vidéo longue YouTube (22/12/2026) : page pilotée image par
// image (templates.mjs), 4 navigateurs en parallèle, voix de voix.py, musique
// de la marque très basse, son à -14 LUFS (niveau de YouTube).
//   node scripts/youtube/render.mjs <video.json> <dossier avec voix.wav et temps.json> [--apercu]
// --apercu : une image par scène, sans vidéo.
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import http from 'node:http'
import { execFileSync, spawn } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { createRequire } from 'node:module'
import { pageVideo, chapitres, srt } from './templates.mjs'
import { MUSIQUES, ANCIENNES_MUSIQUES } from '../social/spec.mjs'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const FPS = 30
const MIME = { '.css': 'text/css', '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.jpg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp' }
const [fichier, dossier, ...opts] = process.argv.slice(2)
const v = JSON.parse(fs.readFileSync(fichier, 'utf8'))
const court = v.format === 'short', W = court ? 1080 : 1920, H = court ? 1920 : 1080
const temps = JSON.parse(fs.readFileSync(path.join(dossier, 'temps.json'), 'utf8'))
const pages = { '/__video': pageVideo(v, temps) }

const srv = http.createServer((req, res) => {
  const u = decodeURIComponent(req.url.split('?')[0])
  if (pages[u]) { res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }); return res.end(pages[u]) }
  const f = path.join(ROOT, path.normalize(u).replace(/^(\.\.[/\\])+/, ''))
  if (!f.startsWith(ROOT + path.sep) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end() }
  res.writeHead(200, { 'content-type': MIME[path.extname(f)] ?? 'application/octet-stream' }); fs.createReadStream(f).pipe(res)
})
await new Promise(r => srv.listen(0, '127.0.0.1', r))
const base = `http://127.0.0.1:${srv.address().port}`
const { chromium } = createRequire(import.meta.url)('playwright')
const nav = () => chromium.launch(process.env.PW_CHROMIUM ? { executablePath: process.env.PW_CHROMIUM } : {})
const ouvre = async (b, u, w, h) => { const p = await b.newPage({ viewport: { width: w, height: h } }); await p.goto(base + u, { waitUntil: 'networkidle' }); await p.evaluate(() => document.fonts.ready); return p }

try {
  // Contrôle : à la fin de chaque scène, rien ne déborde, rien ne se chevauche avec la barre
  const b = await nav()
  const p = await ouvre(b, '/__video', W, H)
  const soucis = []
  for (const [i, s] of temps.scenes.entries()) {
    const t = Math.max(s.debut, s.fin - 0.1)
    await p.evaluate(t => window.aller(t), t)
    soucis.push(...await p.evaluate(([i, W, H]) => {
      const sc = document.querySelectorAll('.sc')[i], out = [], q = e => e.getBoundingClientRect()
      const bas = sc.classList.contains('barre') ? (H > W ? q(document.getElementById('barre')) : q(sc.querySelector('.src') ?? document.getElementById('barre'))).top : H - 70
      for (const e of sc.querySelectorAll('.in *:not(.photo)')) { const r = q(e); if (r.width && (r.right > W - 70 || r.left < 70 || r.bottom > bas + 2 || r.top < 104)) out.push(`scène ${i + 1} : « ${e.textContent.trim().slice(0, 40)} » hors cadre (${Math.round(r.left)},${Math.round(r.top)},${Math.round(r.right)},${Math.round(r.bottom)})`) }
      return out
    }, [i, W, H]))
    if (opts.includes('--apercu')) await p.screenshot({ path: path.join(dossier, `scene-${String(i + 1).padStart(2, '0')}.png`) })
  }
  await b.close()
  if (soucis.length) { console.error(soucis.join('\n')); process.exitCode = 1 }
  fs.writeFileSync(path.join(dossier, 'chapitres.txt'), chapitres(v, temps).join('\n') + '\n')
  fs.writeFileSync(path.join(dossier, 'sous-titres.srt'), srt(temps))

  if (!opts.includes('--apercu') && !soucis.length) {
    const total = Math.ceil(temps.duree * FPS), n = Math.min(4, os.cpus().length)
    const parts = await Promise.all(Array.from({ length: n }, async (_, k) => {
      const de = Math.floor(total * k / n), a = Math.floor(total * (k + 1) / n)
      const out = path.join(dossier, `part-${k}.mp4`)
      const ff = spawn('ffmpeg', ['-loglevel', 'error', '-y', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', '-', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '18', '-pix_fmt', 'yuv420p', '-g', '60', '-threads', '1', out], { stdio: ['pipe', 'inherit', 'inherit'] })
      const fini = new Promise((ok, ko) => ff.on('close', c => c ? ko(new Error(`ffmpeg ${c}`)) : ok()))
      const nv = await nav(), pg = await ouvre(nv, '/__video', W, H)
      let avant = '', img = null
      for (let f = de; f < a; f++) {
        // Image identique à la précédente (hors barre de progression) : reprise 5 fois au plus
        const cle = await pg.evaluate(t => { window.aller(t); const c = document.getElementById('scene').cloneNode(true); c.querySelector('#prog').remove(); return c.innerHTML }, f / FPS)
        if (cle !== avant || !img || f % 6 === 0) img = await pg.screenshot({ type: 'jpeg', quality: 93 })
        avant = cle
        if (!ff.stdin.write(img)) await new Promise(r => ff.stdin.once('drain', r))
      }
      ff.stdin.end(); await fini; await nv.close(); return out
    }))
    fs.writeFileSync(path.join(dossier, 'liste.txt'), parts.map(f => `file '${path.resolve(f)}'`).join('\n'))
    // Sous la voix : un morceau posé, différent d'une vidéo à l'autre
    const DOUCES = ['comptoir', 'terrasse', 'horizon', 'minuit'], nom = ANCIENNES_MUSIQUES[v.musique] ?? v.musique
    const piste = path.join(ROOT, 'data/social/musique', `${MUSIQUES.includes(nom) ? nom : DOUCES[[...v.slug].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 0) % 4]}.m4a`), d = temps.duree
    execFileSync('ffmpeg', ['-loglevel', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', path.join(dossier, 'liste.txt'), '-i', path.join(dossier, 'voix.wav'), '-stream_loop', '-1', '-i', piste,
      '-filter_complex', `[1:a]aresample=48000,aformat=channel_layouts=stereo,asplit[vx][cle];[2:a]aresample=48000,volume=0.16,afade=t=in:d=1.5,afade=t=out:st=${(d - 3).toFixed(2)}:d=3[mu];[mu][cle]sidechaincompress=threshold=0.03:ratio=5:attack=40:release=500[bas];[vx][bas]amix=inputs=2:duration=first:normalize=0,loudnorm=I=-14:TP=-1.5:LRA=11[a]`,
      '-map', '0:v', '-map', '[a]', '-c:v', 'copy', '-c:a', 'aac', '-ar', '48000', '-b:a', '192k', '-t', d.toFixed(2), '-movflags', '+faststart', path.join(dossier, `${v.slug}.mp4`)])
    for (const f of [...parts, path.join(dossier, 'liste.txt')]) fs.rmSync(f)
    console.log(`vidéo : ${path.join(dossier, `${v.slug}.mp4`)} (${d.toFixed(0)} s)`)
  }
} finally { srv.close() }
