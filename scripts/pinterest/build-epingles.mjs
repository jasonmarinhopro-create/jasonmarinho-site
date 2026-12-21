// Épingles Pinterest de Guidhôte (21/12/2026, demande de Jason : Pinterest par
// le flux RSS). Pour les 50 articles les plus récents du blog : une image
// verticale 1000 x 1500 (format 2:3 conseillé par Pinterest) au style
// « Éditorial » des réseaux sociaux, dans img/pinterest/<slug>.jpg, et le flux
// rss-pinterest.xml (RSS 2.0, image en <enclosure> et <media:content>) que
// Pinterest lit pour publier tout seul (compte pro, site guidhote.fr revendiqué).
// Seules les images manquantes sont dessinées (option --tout pour tout refaire).
//   node scripts/pinterest/build-epingles.mjs [--tout] [--rss-seulement]
// Chromium : Playwright (require('playwright'), NODE_PATH en workflow).

import fs from 'node:fs'
import path from 'node:path'
import http from 'node:http'
import { createRequire } from 'node:module'
import { fileURLToPath, pathToFileURL } from 'node:url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const OUT_DIR = path.join(ROOT, 'img/pinterest')
const FEED = path.join(ROOT, 'rss-pinterest.xml')
const SITE = 'https://guidhote.fr'
const N = 50
const W = 1000, H = 1500

const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
const escXml = s => esc(s).replace(/'/g, '&apos;')
// Typographie française : espaces insécables avant : ; ? ! et après «
const fr = s => String(s ?? '').replace(/«\s*/g, '«\u00A0').replace(/\s*»/g, '\u00A0»').replace(/\s+([?!;])/g, '\u202F$1').replace(/\s+:/g, '\u00A0:')

/** Articles les plus récents (même tri que le blog). */
export async function latestArticles(n = N) {
  const { articles, CATEGORIES } = await import(`${pathToFileURL(path.join(ROOT, 'blog/articles-data.mjs')).href}?t=${Date.now()}`)
  const sorted = [...articles].sort((a, b) => b.date !== a.date ? b.date.localeCompare(a.date) : a.slug.localeCompare(b.slug))
  return sorted.slice(0, n).map(a => ({ ...a, category: CATEGORIES[a.categorySlug]?.label ?? 'Location courte durée' }))
}

/** Titre de l'épingle : les premiers mots de la promesse après « : » sont surlignés en jaune (4 mots au plus). */
export function pinTitle(title) {
  const t = esc(fr(title))
  const i = t.indexOf('\u00A0: ')
  if (i < 0) return t
  const words = t.slice(i + 3).split(' ')
  const n = Math.min(words.length, words.length > 6 ? 3 : 4)
  return `${t.slice(0, i + 2)} <mark>${words.slice(0, n).join(' ')}</mark>${n < words.length ? ' ' + words.slice(n).join(' ') : ''}`
}

// Trois fonds en alternance pour un tableau qui ne soit pas une suite d'images identiques
const THEMES = ['clair', 'vert', 'jaune']

export function pinHtml(a, k) {
  const theme = THEMES[k % THEMES.length]
  const logo = theme === 'vert' ? '/marque/guidhote-logo-blanc.svg' : theme === 'jaune' ? '/scripts/social/marque/guidhote-logo-sur-jaune.svg' : '/marque/guidhote-logo-clair.svg'
  const len = a.title.length
  const size = len > 95 ? 74 : len > 75 ? 82 : len > 55 ? 92 : 104
  return `<!doctype html><html lang="fr"><head><meta charset="utf-8"><style>
@import url('/fonts/site-fonts.css');
*{box-sizing:border-box;margin:0;padding:0}
html,body{width:${W}px;height:${H}px;overflow:hidden}
body{font-family:'Outfit',sans-serif;-webkit-font-smoothing:antialiased}
.s{width:${W}px;height:${H}px;display:flex;flex-direction:column;padding:90px 84px 84px;background:#F6F5F1;color:#0E1A14;position:relative;overflow:hidden}
.vert{background:#004C3F;color:#fff}
.jaune{background:#F2BE3D}
.logo{height:56px;align-self:flex-start}
.body{flex:1;display:flex;flex-direction:column;justify-content:center;gap:44px}
.kick{display:flex;align-items:center;gap:16px;font-size:30px;font-weight:600;letter-spacing:4px;text-transform:uppercase;color:#004C3F}
.kick::before{content:'';width:18px;height:18px;border-radius:4px;background:#F2BE3D}
.vert .kick{color:#F2BE3D}.vert .kick::before{background:#fff}
.jaune .kick{color:#0E1A14}.jaune .kick::before{background:#fff}
h1{font-weight:600;font-size:${size}px;line-height:1.04;letter-spacing:-3px}
mark{background:linear-gradient(transparent 58%,#F2BE3D 58%,#F2BE3D 92%,transparent 92%);color:inherit;padding:0 4px}
.vert mark{background:linear-gradient(transparent 60%,rgba(242,190,61,.9) 60%,rgba(242,190,61,.9) 92%,transparent 92%)}
.jaune mark{background:linear-gradient(transparent 58%,#fff 58%,#fff 92%,transparent 92%)}
.desc{font-size:36px;line-height:1.45;font-weight:300;max-width:820px;opacity:.85}
.foot{display:flex;align-items:center;justify-content:space-between;padding-top:34px;border-top:3px solid rgba(14,26,20,.12)}
.vert .foot{border-color:rgba(255,255,255,.2)}
.cta{display:inline-flex;align-items:center;gap:14px;background:#0E1A14;color:#F6F5F1;font-size:32px;font-weight:600;padding:24px 38px;border-radius:999px}
.vert .cta{background:#F2BE3D;color:#0E1A14}
.url{font-size:30px;font-weight:600;opacity:.8}
.read{font-size:28px;opacity:.65}
</style></head><body><div class="s ${theme}">
<img class="logo" src="${logo}" alt="">
<div class="body">
  <div class="kick">${esc(a.category)}</div>
  <h1>${pinTitle(a.title)}</h1>
  <p class="desc">${esc(fr(a.description))}</p>
  <span class="read">Guide pratique · ${Number(a.readTime) || 5} min de lecture</span>
</div>
<div class="foot"><span class="cta">Lire l’article</span><span class="url">guidhote.fr</span></div>
</div></body></html>`
}

/** Flux RSS 2.0 pour Pinterest : lien suivi, image de l'épingle en enclosure. */
export function feedXml(list, sizeOf) {
  const items = list.map(a => {
    const img = `${SITE}/img/pinterest/${a.slug}.jpg`
    const link = `${SITE}/blog/${a.slug}?utm_source=pinterest&utm_medium=social&utm_campaign=${a.slug}`
    return `    <item>
      <title>${escXml(a.title)}</title>
      <link>${escXml(link)}</link>
      <guid isPermaLink="false">guidhote-pin-${a.slug}</guid>
      <pubDate>${new Date(a.date + 'T08:00:00Z').toUTCString()}</pubDate>
      <description>${escXml(a.description)}</description>
      <category>${escXml(a.category)}</category>
      <enclosure url="${img}" length="${sizeOf(a.slug)}" type="image/jpeg"/>
      <media:content url="${img}" medium="image" type="image/jpeg" width="${W}" height="${H}"/>
    </item>`
  }).join('\n')
  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:media="http://search.yahoo.com/mrss/">
  <channel>
    <title>Guidhôte : conseils pour la location courte durée</title>
    <link>${SITE}/blog</link>
    <atom:link href="${SITE}/rss-pinterest.xml" rel="self" type="application/rss+xml"/>
    <description>Réglementation, taxe de séjour, ménage, déco, réservation directe : les guides pratiques de Guidhôte pour les hôtes en location courte durée.</description>
    <language>fr-FR</language>
    <lastBuildDate>${new Date((list[0]?.date ?? '2026-01-01') + 'T08:00:00Z').toUTCString()}</lastBuildDate>
${items}
  </channel>
</rss>
`
}

const TYPES = { '.css': 'text/css', '.woff2': 'font/woff2', '.svg': 'image/svg+xml' }

async function render(list) {
  const { chromium } = createRequire(import.meta.url)('playwright')
  let current = ''
  const server = http.createServer((req, res) => {
    const url = decodeURIComponent((req.url || '/').split('?')[0])
    if (url === '/__pin') { res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }); return res.end(current) }
    const file = path.join(ROOT, path.normalize(url))
    if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); return res.end() }
    res.writeHead(200, { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream' })
    fs.createReadStream(file).pipe(res)
  })
  await new Promise(r => server.listen(0, '127.0.0.1', r))
  const base = `http://127.0.0.1:${server.address().port}`
  const browser = await chromium.launch(process.env.PW_CHROMIUM ? { executablePath: process.env.PW_CHROMIUM } : {})
  const page = await browser.newPage({ viewport: { width: W, height: H } })
  try {
    for (const { a, k } of list) {
      current = pinHtml(a, k)
      await page.goto(`${base}/__pin`, { waitUntil: 'networkidle' })
      await page.evaluate(() => document.fonts.ready)
      // Titre trop long pour la place : on le réduit jusqu'à ce que tout tienne
      await page.evaluate(() => {
        const h = document.querySelector('h1'); const s = document.querySelector('.s')
        let px = parseFloat(getComputedStyle(h).fontSize)
        while (s.scrollHeight > s.clientHeight + 1 && px > 56) { px -= 4; h.style.fontSize = `${px}px` }
      })
      await page.screenshot({ path: path.join(OUT_DIR, `${a.slug}.jpg`), type: 'jpeg', quality: 86 })
    }
  } finally { await browser.close(); server.close() }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const all = process.argv.includes('--tout')
  const list = await latestArticles()
  fs.mkdirSync(OUT_DIR, { recursive: true })
  if (!process.argv.includes('--rss-seulement')) {
    // Thème fixé par la date de l'article (stable d'un passage à l'autre)
    const todo = list.map(a => ({ a, k: Math.floor(Date.parse(a.date) / 86_400_000) + a.slug.length }))
      .filter(({ a }) => all || !fs.existsSync(path.join(OUT_DIR, `${a.slug}.jpg`)))
    if (todo.length) await render(todo)
    console.log(`Épingles dessinées : ${todo.length}`)
  }
  const ready = list.filter(a => fs.existsSync(path.join(OUT_DIR, `${a.slug}.jpg`)))
  fs.writeFileSync(FEED, feedXml(ready, slug => fs.statSync(path.join(OUT_DIR, `${slug}.jpg`)).size))
  console.log(`rss-pinterest.xml : ${ready.length} épingles`)
}
