// Photos Pexels des études de revenus, lancé par le workflow « Couvertures blog »
// (modes etudes-chercher et etudes-prendre, secret PEXELS_API_KEY).
//   etudes-chercher tout | clé,clé…  ou  clé=autre recherche;…  → planches dans .github/blog-covers/
//   etudes-prendre clé=id,…                                     → img/etudes/<clé>.webp + data/photos-etudes.json
import fs from 'node:fs'
import { execFileSync } from 'node:child_process'
import { RECHERCHES } from './data/photos-etudes-recherches.mjs'

const [mode, arg = ''] = process.argv.slice(2)
const KEY = process.env.PEXELS_API_KEY, OUT = '.github/blog-covers', IMG = 'img/etudes', DATA = 'data/photos-etudes.json'
if (!KEY) throw new Error('PEXELS_API_KEY manquante')
const wait = ms => new Promise(r => setTimeout(r, ms))
const lire = (f, d) => fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : d
fs.mkdirSync(OUT, { recursive: true })

async function api(url) {
  for (let i = 0; i < 9; i++) {
    await wait(2500) // 200 requêtes par heure au plus : au-delà, on attend que le compteur se vide
    const r = await fetch(url, { headers: { Authorization: KEY }, signal: AbortSignal.timeout(20000) }).catch(() => null)
    if (r?.ok) return r.json()
    if (r && r.status !== 429 && r.status < 500) throw new Error(`Pexels ${r.status}`)
    await wait(r?.status === 429 ? 420000 : 10000 * (i + 1))
  }
  throw new Error('Pexels indisponible')
}
async function charger(url, f) {
  for (let i = 0; i < 4; i++) {
    const r = await fetch(url, { signal: AbortSignal.timeout(30000) }).catch(() => null)
    const b = r?.ok ? await r.arrayBuffer().catch(() => null) : null
    if (b) { fs.writeFileSync(f, Buffer.from(b)); return }
    await wait(3000 * (i + 1))
  }
  throw new Error('téléchargement impossible')
}

if (mode === 'etudes-chercher') {
  const liste = arg.includes('=') ? arg.split(';').map(x => x.split('=')) : (arg === 'tout' ? Object.keys(RECHERCHES) : arg.split(',')).map(k => [k, RECHERCHES[k]])
  const planches = {}, alts = {}
  for (const [k, q] of liste) {
    const d = await api(`https://api.pexels.com/v1/search?${new URLSearchParams({ query: q, orientation: 'landscape', per_page: '8' })}`)
    alts[k] = d.photos.map(p => ({ id: p.id, alt: p.alt }))
    for (const p of d.photos) {
      const f = `${OUT}/v-${p.id}.jpg`
      // Une miniature en échec ne fait pas tomber toute la recherche
      if (!await charger(p.src.medium, f).then(() => true, () => false)) { console.log('miniature sautée'); continue }
      ;(planches[k.split('-')[0]] ??= []).push('-label', `${k} = ${p.id}`, f)
    }
  }
  for (const [g, a] of Object.entries(planches)) for (let i = 0, n = 1; i < a.length; i += 120, n++) execFileSync('montage', [...a.slice(i, i + 120), '-tile', '8x', '-geometry', '230x150+4+4', '-pointsize', '12', `${OUT}/etudes-${g}-${n}.jpg`])
  fs.readdirSync(OUT).filter(f => f.startsWith('v-')).forEach(f => fs.rmSync(`${OUT}/${f}`))
  fs.writeFileSync(`${OUT}/etudes-alts-${liste[0][0]}.json`, JSON.stringify(alts, null, 1))
} else if (mode === 'etudes-prendre') {
  fs.mkdirSync(IMG, { recursive: true })
  const data = lire(DATA, {})
  for (const x of arg.split(',')) {
    const [k, id] = x.trim().split('=')
    const p = await api(`https://api.pexels.com/v1/photos/${id}`), tmp = `${OUT}/tmp.src`
    await charger(`${p.src.original}?auto=compress&cs=tinysrgb&w=1400`, tmp)
    execFileSync('convert', [tmp, '-auto-orient', '-resize', '960x640^', '-gravity', 'center', '-extent', '960x640', '-strip', '-quality', '66', `${IMG}/${k}.webp`])
    execFileSync('convert', [tmp, '-auto-orient', '-resize', '480x320^', '-gravity', 'center', '-extent', '480x320', '-strip', '-quality', '64', `${IMG}/${k}-480.webp`])
    fs.rmSync(tmp)
    data[k] = { id: p.id, auteur: p.photographer, page: p.url }
  }
  fs.writeFileSync(DATA, JSON.stringify(data, null, 1) + '\n')
} else throw new Error('mode inconnu')
