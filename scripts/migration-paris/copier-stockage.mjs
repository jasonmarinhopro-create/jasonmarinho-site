// Migration Londres -> Paris : copie les compartiments (buckets) et tous les fichiers
// du stockage Supabase. Liste lue dans objets.tsv (bucket, chemin, type, cache), produite
// par psql sur la base de Londres. Journaux : des nombres seulement.
import { readFileSync } from 'node:fs'

const SRC = process.env.NEXT_PUBLIC_SUPABASE_URL
const SRC_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY
const DST = process.env.PARIS_URL
const DST_KEY = process.env.PARIS_SERVICE_KEY
if (!SRC || !SRC_KEY || !DST || !DST_KEY) { console.error('Variables manquantes.'); process.exit(1) }
const h = (key) => ({ apikey: key, Authorization: `Bearer ${key}` })
const pause = (ms) => new Promise((r) => setTimeout(r, ms))

async function essai(fn, n = 5) {
  for (let i = 1; ; i++) {
    try {
      const r = await fn()
      if (r.status >= 500 && i < n) { await pause(1000 * i); continue }
      return r
    } catch (e) { if (i >= n) throw e; await pause(1000 * i) }
  }
}

const buckets = await (await essai(() => fetch(`${SRC}/storage/v1/bucket`, { headers: h(SRC_KEY), cache: 'no-store' }))).json()
const deja = await (await essai(() => fetch(`${DST}/storage/v1/bucket`, { headers: h(DST_KEY), cache: 'no-store' }))).json()
const dejaIds = new Set(deja.map((b) => b.id))
for (const b of buckets) {
  const corps = { id: b.id, name: b.name, public: b.public, file_size_limit: b.file_size_limit ?? null, allowed_mime_types: b.allowed_mime_types ?? null }
  const r = dejaIds.has(b.id)
    ? await essai(() => fetch(`${DST}/storage/v1/bucket/${encodeURIComponent(b.id)}`, { method: 'PUT', headers: { ...h(DST_KEY), 'content-type': 'application/json' }, body: JSON.stringify(corps) }))
    : await essai(() => fetch(`${DST}/storage/v1/bucket`, { method: 'POST', headers: { ...h(DST_KEY), 'content-type': 'application/json' }, body: JSON.stringify(corps) }))
  if (!r.ok) { console.error(`Compartiment ${b.id} : erreur ${r.status}`); process.exit(1) }
}
console.log(`Compartiments : ${buckets.length} prêts à Paris.`)

const lignes = readFileSync(process.argv[2], 'utf8').split('\n').filter(Boolean).map((l) => l.split('\t'))
const enc = (p) => p.split('/').map(encodeURIComponent).join('/')
let ok = 0, ko = 0, octets = 0
async function copier([bucket, nom, type, cache]) {
  const g = await essai(() => fetch(`${SRC}/storage/v1/object/authenticated/${bucket}/${enc(nom)}`, { headers: h(SRC_KEY), cache: 'no-store' }))
  if (!g.ok) { ko++; return }
  const corps = Buffer.from(await g.arrayBuffer())
  const p = await essai(() => fetch(`${DST}/storage/v1/object/${bucket}/${enc(nom)}`, {
    method: 'POST',
    headers: { ...h(DST_KEY), 'content-type': type || g.headers.get('content-type') || 'application/octet-stream', 'cache-control': cache ? (/^\d+$/.test(cache) ? `max-age=${cache}` : cache) : 'max-age=3600', 'x-upsert': 'true' },
    body: corps,
  }))
  if (p.ok) { ok++; octets += corps.length } else ko++
}
for (let i = 0; i < lignes.length; i += 8) await Promise.all(lignes.slice(i, i + 8).map(copier))
console.log(`Fichiers : ${ok} copiés (${Math.round(octets / 1048576)} Mo), ${ko} en échec, ${lignes.length} au total.`)
if (ko > 0) process.exit(1)
