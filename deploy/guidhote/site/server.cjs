// Serveur du site statique sur le VPS (remplace Vercel, 13/12/2026).
// Reproduit ce que Vercel faisait avec vercel.json :
//   - cleanUrls : /page sert page.html ou page/index.html ; /page.html → 308 /page
//   - trailingSlash false : /page/ → 308 /page
//   - redirects, rewrites et headers de vercel.json (même syntaxe path-to-regexp)
//   - fonctions api/*.js (signature Vercel : req.query, req.body, res.status().json())
// Caddy est devant (HTTPS, compression) ; ce serveur n'écoute qu'à l'intérieur de Docker.
'use strict'

const http = require('node:http')
const fs = require('node:fs')
const path = require('node:path')
const { match, compile } = require('path-to-regexp')

const ROOT = process.env.SITE_ROOT || '/site/public'
const API_ROOT = process.env.API_ROOT || '/site'
const PORT = Number(process.env.PORT || 8080)
const MAX_BODY = 10 * 1024 * 1024

const config = JSON.parse(fs.readFileSync(path.join(API_ROOT, 'vercel.json'), 'utf8'))

const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.xml': 'application/xml; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png',
  '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.avif': 'image/avif',
  '.gif': 'image/gif', '.ico': 'image/x-icon', '.woff2': 'font/woff2', '.woff': 'font/woff',
  '.ttf': 'font/ttf', '.pdf': 'application/pdf', '.mp4': 'video/mp4', '.webm': 'video/webm',
  '.webmanifest': 'application/manifest+json', '.map': 'application/json', '.csv': 'text/csv; charset=utf-8',
}

// ── Règles de vercel.json ────────────────────────────────────────────────
function hasOk(has, query) {
  if (!Array.isArray(has)) return true
  return has.every(h => h.type === 'query' ? (h.value === undefined ? query.has(h.key) : query.get(h.key) === h.value) : true)
}
const redirects = (config.redirects || []).map(r => ({ ...r, m: match(r.source, { decode: decodeURIComponent }) }))
const rewrites = (config.rewrites || []).map(r => ({ ...r, m: match(r.source, { decode: decodeURIComponent }) }))
const headerRules = (config.headers || []).map(r => ({ ...r, m: match(r.source, { decode: decodeURIComponent }) }))

function fill(dest, params) {
  // Destination absolue (https://…) ou relative, avec :param et :param*
  const u = dest.match(/^(https?:\/\/[^/]+)(.*)$/)
  const origin = u ? u[1] : ''
  const p = u ? (u[2] || '/') : dest
  const qIdx = p.indexOf('?')
  const pathPart = qIdx >= 0 ? p.slice(0, qIdx) : p
  const qs = qIdx >= 0 ? p.slice(qIdx) : ''
  const out = compile(pathPart, { encode: encodeURIComponent, validate: false })(params)
  return origin + out + qs
}
function withQuery(target, search) {
  if (!search) return target
  return target + (target.includes('?') ? '&' + search.slice(1) : search)
}

// ── Fonctions api/ ────────────────────────────────────────────────────────
const apiCache = new Map()
function findApi(pathname) {
  // api/a/b → api/a/b.js, api/a/[x].js, api/[x]/[y].js…
  const parts = pathname.replace(/^\/api\/?/, '').split('/').filter(Boolean)
  function walk(dir, i, params) {
    if (i === parts.length - 1) {
      const exact = path.join(dir, parts[i] + '.js')
      if (fs.existsSync(exact)) return { file: exact, params }
      for (const f of safeList(dir)) {
        const mm = f.match(/^\[(\w+)\]\.js$/)
        if (mm) return { file: path.join(dir, f), params: { ...params, [mm[1]]: parts[i] } }
      }
      return null
    }
    const sub = path.join(dir, parts[i])
    if (fs.existsSync(sub) && fs.statSync(sub).isDirectory()) { const r = walk(sub, i + 1, params); if (r) return r }
    for (const f of safeList(dir)) {
      const mm = f.match(/^\[(\w+)\]$/)
      if (mm) { const r = walk(path.join(dir, f), i + 1, { ...params, [mm[1]]: parts[i] }); if (r) return r }
    }
    return null
  }
  if (!parts.length) return null
  return walk(path.join(API_ROOT, 'api'), 0, {})
}
function safeList(dir) { try { return fs.readdirSync(dir) } catch { return [] } }

function readBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = []; let size = 0
    req.on('data', c => { size += c.length; if (size > MAX_BODY) { reject(new Error('trop gros')); req.destroy() } else chunks.push(c) })
    req.on('end', () => resolve(Buffer.concat(chunks)))
    req.on('error', reject)
  })
}

// ── Pays du visiteur (remplace la géolocalisation de Vercel) ──────────────
// Base gratuite DB-IP « IP to Country Lite » (CC BY 4.0), téléchargée à chaque
// construction de l'image. Seul le pays est déduit ; l'IP n'est jamais gardée.
let paysDb = null
try {
  const { Reader } = require('mmdb-lib')
  const fichier = path.join(__dirname, 'pays.mmdb')
  if (fs.existsSync(fichier)) paysDb = new Reader(fs.readFileSync(fichier))
} catch (e) { console.error('[site] base des pays illisible', e && e.message) }

function poserPays(req) {
  // En-têtes de géolocalisation envoyés par le visiteur : jamais crus
  for (const k of Object.keys(req.headers)) if (k.startsWith('x-vercel-')) delete req.headers[k]
  if (!paysDb) return
  const ip = String(req.headers['x-real-ip'] || '').trim()
  if (!ip) return
  try {
    const r = paysDb.get(ip)
    const code = r && r.country && r.country.iso_code
    if (code) req.headers['x-vercel-ip-country'] = code
  } catch { /* IP invalide */ }
}

async function runApi(req, res, found, url) {
  poserPays(req)
  let mod = apiCache.get(found.file)
  if (!mod) { mod = require(found.file); apiCache.set(found.file, mod) }
  const handler = typeof mod === 'function' ? mod : mod.default
  const query = Object.fromEntries(url.searchParams)
  Object.assign(query, found.params)
  req.query = query
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    const raw = await readBody(req)
    const type = String(req.headers['content-type'] || '')
    const text = raw.toString('utf8')
    if (type.includes('application/json')) { try { req.body = text ? JSON.parse(text) : {} } catch { req.body = text } }
    else if (type.includes('application/x-www-form-urlencoded')) req.body = Object.fromEntries(new URLSearchParams(text))
    else req.body = text
  }
  res.status = code => { res.statusCode = code; return res }
  res.json = obj => { if (!res.getHeader('Content-Type')) res.setHeader('Content-Type', 'application/json; charset=utf-8'); res.end(JSON.stringify(obj)); return res }
  res.send = body => { if (typeof body === 'object' && !Buffer.isBuffer(body)) return res.json(body); res.end(body); return res }
  res.redirect = (a, b) => { const [code, loc] = typeof a === 'number' ? [a, b] : [307, a]; res.statusCode = code; res.setHeader('Location', loc); res.end(); return res }
  await handler(req, res)
}

// ── Fichiers ──────────────────────────────────────────────────────────────
function resolveFile(pathname) {
  let p
  try { p = decodeURIComponent(pathname) } catch { return null }
  if (p.includes('\0')) return null
  const abs = path.normalize(path.join(ROOT, p))
  if (!abs.startsWith(ROOT)) return null
  const tries = p.endsWith('/') ? [path.join(abs, 'index.html')] : [abs, abs + '.html', path.join(abs, 'index.html')]
  for (const t of tries) {
    try { const st = fs.statSync(t); if (st.isFile()) return { file: t, st } } catch { /* suivant */ }
  }
  return null
}

function applyHeaders(res, pathname, query) {
  for (const r of headerRules) {
    if (r.m(pathname) && hasOk(r.has, query)) for (const h of r.headers) res.setHeader(h.key, h.value)
  }
}

// Versions Brotli préparées à la construction (precompresser.mjs)
const avecBrotli = new Set()
;(function lister(dir) {
  try {
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      const p = path.join(dir, e.name)
      if (e.isDirectory()) lister(p)
      else if (e.name.endsWith('.br')) avecBrotli.add(p.slice(0, -3))
    }
  } catch { /* dossier absent */ }
})(ROOT)

function sendFile(req, res, found, status = 200) {
  const ext = path.extname(found.file).toLowerCase()
  res.statusCode = status
  res.setHeader('Content-Type', MIME[ext] || 'application/octet-stream')
  let fichier = found.file, taille = found.st.size, suffixe = ''
  if (avecBrotli.has(found.file)) {
    res.setHeader('Vary', 'Accept-Encoding')
    if (/\bbr\b/.test(String(req.headers['accept-encoding'] || ''))) {
      try {
        const st = fs.statSync(`${found.file}.br`)
        fichier = `${found.file}.br`; taille = st.size; suffixe = '-br'
        res.setHeader('Content-Encoding', 'br')
      } catch { /* version non compressée */ }
    }
  }
  res.setHeader('Content-Length', taille)
  const etag = `W/"${found.st.size.toString(16)}-${Math.floor(found.st.mtimeMs).toString(16)}${suffixe}"`
  res.setHeader('ETag', etag)
  if (status === 200 && req.headers['if-none-match'] === etag) { res.statusCode = 304; res.removeHeader('Content-Length'); return res.end() }
  if (req.method === 'HEAD') return res.end()
  fs.createReadStream(fichier).pipe(res)
}

function redirect(res, code, location) {
  res.statusCode = code
  res.setHeader('Location', location)
  res.setHeader('Content-Type', 'text/plain; charset=utf-8')
  res.end(`Redirection vers ${location}`)
}

// Ancien domaine (jasonmarinho.com, audit SEO du 14/12/2026) : Caddy transmet
// les adresses hors /api/ avec l'en-tête X-Ancien-Domaine. On calcule ici
// l'adresse finale sur guidhote.fr (slash final, .html et redirections de
// vercel.json compris) pour n'envoyer qu'UNE redirection 301, sans chaîne.
function cibleAncienDomaine(pathname, search, query) {
  let p = pathname.length > 1 ? pathname.replace(/\/+$/, '') : pathname
  if (config.cleanUrls && /\.html$/.test(p)) p = p.replace(/(\/index)?\.html$/, '') || '/'
  for (const r of redirects) {
    const m = r.m(p)
    if (m && hasOk(r.has, query)) {
      const dest = withQuery(fill(r.destination, m.params), search)
      return { code: r.permanent === false ? 307 : 301, location: /^https?:\/\//.test(dest) ? dest : 'https://guidhote.fr' + dest }
    }
  }
  return { code: 301, location: 'https://guidhote.fr' + withQuery(p, search) }
}

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, 'http://localhost')
    let pathname = url.pathname
    const query = url.searchParams

    if (pathname === '/__sante') { res.setHeader('Content-Type', 'text/plain'); return res.end('ok') }

    if (req.headers['x-ancien-domaine'] === '1' && !pathname.startsWith('/api/')) {
      const { code, location } = cibleAncienDomaine(pathname, url.search, query)
      return redirect(res, code, location)
    }

    // trailingSlash: false
    if (pathname.length > 1 && pathname.endsWith('/')) return redirect(res, 308, withQuery(pathname.replace(/\/+$/, ''), url.search))
    // cleanUrls : /x.html → /x, /x/index → /x
    if (config.cleanUrls && /\.html$/.test(pathname)) {
      const clean = pathname.replace(/(\/index)?\.html$/, '') || '/'
      return redirect(res, 308, withQuery(clean, url.search))
    }

    for (const r of redirects) {
      const m = r.m(pathname)
      if (m && hasOk(r.has, query)) {
        const code = r.statusCode || (r.permanent === false ? 307 : 308)
        return redirect(res, code, withQuery(fill(r.destination, m.params), url.search))
      }
    }
    for (const r of rewrites) {
      const m = r.m(pathname)
      if (m && hasOk(r.has, query)) { pathname = fill(r.destination, m.params); break }
    }

    applyHeaders(res, url.pathname, query)

    if (pathname.startsWith('/api/')) {
      const found = findApi(pathname)
      if (found) return await runApi(req, res, found, url)
    }
    if (req.method !== 'GET' && req.method !== 'HEAD') { res.statusCode = 405; return res.end() }

    const found = resolveFile(pathname)
    if (found) return sendFile(req, res, found)
    const nf = resolveFile('/404.html')
    res.setHeader('Cache-Control', 'no-store')
    if (nf) return sendFile(req, res, nf, 404)
    res.statusCode = 404; res.end('Page introuvable')
  } catch (e) {
    console.error('[site] erreur', req.method, req.url, e && e.message)
    if (!res.headersSent) { res.statusCode = 500; res.setHeader('Content-Type', 'text/plain; charset=utf-8') }
    res.end('Erreur serveur')
  }
})
server.keepAliveTimeout = 65_000
server.listen(PORT, () => console.log(`[site] prêt sur le port ${PORT}`))
for (const sig of ['SIGTERM', 'SIGINT']) process.on(sig, () => server.close(() => process.exit(0)))
