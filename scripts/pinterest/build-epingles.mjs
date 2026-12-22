// Épingles Pinterest de Guidhôte.
// 21/12/2026, 1re version : épingles typographiques (fonds vert ou jaune, long texte).
// Jason les a jugées difficiles à lire et trop chargées : refonte le jour même
// d'après les conseils de Pinterest (business.pinterest.com/creative-best-practices :
// format 2:3 en 1000 x 1500, texte court et lisible sur téléphone).
//   - la photo de l'article (img/blog/<slug>.webp) occupe le haut de l'épingle ;
//   - dessous, sur fond clair, une accroche de quelques mots et une ligne de sous-titre
//     (data/pinterest/accroches.json, sinon tirées du titre), texte foncé seulement ;
//   - contraste vérifié à chaque image (lowContrast du rendu des réseaux sociaux).
// Cadence : une épingle par jour ouvré (du lundi au vendredi). Le flux
// rss-pinterest.xml ne contient que les épingles dont la date est arrivée
// (data/pinterest/calendrier.json), pour que Pinterest ne publie pas tout d'un coup.
//   node scripts/pinterest/build-epingles.mjs [--planifier] [--tout] [--rss-seulement]
//   --planifier : donne la place du jour (jour ouvré, heure de Paris) au prochain article
//   --tout : redessine toutes les épingles ; --rss-seulement : flux seul, sans dessin

import fs from 'node:fs'
import path from 'node:path'
import http from 'node:http'
import { createRequire } from 'node:module'
import { fileURLToPath, pathToFileURL } from 'node:url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const OUT_DIR = path.join(ROOT, 'img/pinterest')
const FEED = path.join(ROOT, 'rss-pinterest.xml')
const ACCROCHES = path.join(ROOT, 'data/pinterest/accroches.json')
const CALENDRIER = path.join(ROOT, 'data/pinterest/calendrier.json')
const SITE = 'https://guidhote.fr'
const N = 50
const FEED_MAX = 30
// Tableaux thématiques (22/12/2026, audit : 5 à 10 tableaux aux noms riches en
// mots-clés, Tailwind) : un flux par tableau. Les épingles diffusées à partir de
// BOARDS_FROM vont dans le flux de leur tableau ; rss-pinterest.xml (tableau
// « Location courte durée : conseils d'hôte ») garde seulement les plus anciennes.
export const BOARDS_FROM = '2026-12-22'
export const BOARDS = [
  { key: 'calendrier', nom: 'Remplir son calendrier Airbnb', description: 'Prix, saisons, annonce, avis et réservation directe : les conseils pour remplir ta location courte durée toute l’année.', categories: ['revenus', 'visibilite'] },
  { key: 'accueil', nom: 'Accueil voyageurs et expérience Airbnb', description: 'Check-in, équipement, déco, imprévus et avis 5 étoiles : bien accueillir tes voyageurs en location saisonnière.', categories: ['experience'] },
  { key: 'reglementation', nom: 'Réglementation et fiscalité meublé de tourisme', description: 'Taxe de séjour, déclaration, LMNP, classement, numéro d’enregistrement : les règles de la location meublée de tourisme, sourcées.', categories: ['reglementation', 'fiscalite'] },
  { key: 'gestion', nom: 'Gestion location courte durée : outils et ménage', description: 'Ménage, conciergerie, outils, automatisation et prestataires : gérer sa location courte durée sans y passer ses journées.', categories: ['automatisation', 'ressources', 'conciergerie', 'driing'] },
]
export const boardOf = categorySlug => BOARDS.find(b => b.categories.includes(categorySlug)) ?? BOARDS[3]
// Articles publiés après ce jour : prioritaires (nouveaux, absents de la liste écrite à la main)
const DEPART = '2026-12-21'
const W = 1000, H = 1500

const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
const escXml = s => esc(s).replace(/'/g, '&apos;')
const fr = s => String(s ?? '').replace(/«\s*/g, '«\u00A0').replace(/\s*»/g, '\u00A0»').replace(/\s+([?!;])/g, '\u202F$1').replace(/\s+:/g, '\u00A0:').replace(/'/g, '’')

/** Articles les plus récents (même tri que le blog). */
export async function latestArticles(n = N) {
  const { articles, CATEGORIES } = await import(`${pathToFileURL(path.join(ROOT, 'blog/articles-data.mjs')).href}?t=${Date.now()}`)
  const sorted = [...articles].sort((a, b) => b.date !== a.date ? b.date.localeCompare(a.date) : a.slug.localeCompare(b.slug))
  return sorted.slice(0, n).map(a => ({ ...a, category: CATEGORIES[a.categorySlug]?.label ?? 'Location courte durée' }))
}

const MOTS_VIDES = new Set(['pour', 'ton', 'ta', 'tes', 'de', 'du', 'des', 'd', 'le', 'la', 'les', 'l', 'à', 'au', 'aux', 'et', 'en', 'sans', 'avant', 'avec', 'un', 'une', 'ou', 'dans', 'sur', 'qui', 'que'])

/** Coupe une phrase à `max` caractères au plus, sans finir sur un petit mot. */
export function couper(s, max) {
  const words = String(s).split(/\s+/)
  const out = []
  for (const w of words) { if ([...out, w].join(' ').length > max) break; out.push(w) }
  while (out.length > 1 && MOTS_VIDES.has(out[out.length - 1].toLowerCase().replace(/[’']$/, ''))) out.pop()
  return out.join(' ')
}

/** Accroche et sous-titre d'un article : liste écrite à la main, sinon tirés du titre (« Sujet : promesse »). */
export function accrocheOf(a, table = {}) {
  const t = table[a.slug]
  if (t) return { accroche: t.accroche, sous: t.sous }
  const [avant, ...reste] = a.title.split(/\s:\s/)
  const promesse = reste.join(' : ')
  const accroche = couper(avant.replace(/\s(en|pour|dans)\sLCD$/i, '').replace(/\sLCD$/, ''), 30)
  return { accroche, sous: promesse ? couper(promesse, 48) : '' }
}

const parisDay = (d = new Date()) => new Intl.DateTimeFormat('fr-CA', { timeZone: 'Europe/Paris', year: 'numeric', month: '2-digit', day: '2-digit' }).format(d)
const weekday = day => new Date(`${day}T12:00:00Z`).getUTCDay()

/**
 * Donne la place du jour au prochain article (un par jour ouvré).
 * Ordre : nouveaux articles (publiés depuis DEPART, du plus récent au plus ancien),
 * puis la liste écrite à la main. Articles exclus, déjà planifiés ou sans photo : ignorés.
 */
export function planifier(cal, { articles, ordre, exclus = {}, today, hasPhoto = () => true }) {
  const d = weekday(today)
  if (d === 0 || d === 6) return cal
  if (Object.values(cal).includes(today)) return cal
  const libre = s => !cal[s] && !exclus[s] && hasPhoto(s)
  const known = new Set(ordre.map(o => o.slug))
  const nouveaux = articles.filter(a => a.date >= DEPART && !known.has(a.slug)).map(a => a.slug)
  const next = [...nouveaux, ...ordre.map(o => o.slug)].find(libre)
  return next ? { ...cal, [next]: today } : cal
}

/** Épingles dont la date est arrivée, de la plus ancienne à la plus récente. */
export function diffusees(cal, today) {
  return Object.entries(cal).filter(([, d]) => d <= today).sort((a, b) => a[1].localeCompare(b[1]) || a[0].localeCompare(b[0]))
}

export function pinHtml(a, { accroche, sous }) {
  const len = accroche.length
  const size = len > 24 ? 84 : len > 18 ? 96 : len > 12 ? 108 : 122
  return `<!doctype html><html lang="fr"><head><meta charset="utf-8"><style>
@import url('/fonts/site-fonts.css');
*{box-sizing:border-box;margin:0;padding:0}
html,body{width:${W}px;height:${H}px;overflow:hidden;background:#F6F5F1}
body{font-family:'Outfit',sans-serif;-webkit-font-smoothing:antialiased}
.s{width:${W}px;height:${H}px;position:relative;overflow:hidden;background:#F6F5F1;color:#0E1A14;display:flex;flex-direction:column}
.photo{height:980px;flex:none;background:#DDD8CC url('/img/blog/${esc(a.slug)}.webp') center/cover no-repeat}
.chip{position:absolute;top:48px;left:48px;background:#fff;border-radius:999px;padding:18px 28px;display:flex;align-items:center;box-shadow:0 8px 30px rgba(14,26,20,.18)}
.chip img{height:40px;display:block}
.panel{flex:1;margin-top:-64px;position:relative;background:#F6F5F1;border-radius:56px 56px 0 0;padding:60px 76px 56px;display:flex;flex-direction:column}
.kick{font-size:27px;font-weight:600;letter-spacing:3.5px;text-transform:uppercase;color:#00594A;display:flex;align-items:center;gap:14px}
.kick::before{content:'';width:16px;height:16px;border-radius:4px;background:#F2BE3D}
h1{font-weight:700;font-size:${size}px;line-height:1.02;letter-spacing:-3px;margin-top:22px}
h1 span{background:linear-gradient(transparent 64%,#F2BE3D 64%,#F2BE3D 90%,transparent 90%);padding:0 6px;margin:0 -6px}
.sous{font-size:44px;line-height:1.22;font-weight:500;color:#2E3B33;margin-top:24px;letter-spacing:-.5px}
.foot{margin-top:auto;display:flex;align-items:center;justify-content:space-between}
.url{font-size:30px;font-weight:600;color:#0E1A14}
.go{background:#0E1A14;color:#fff;font-size:28px;font-weight:600;padding:20px 34px;border-radius:999px}
</style></head><body><div class="s">
<div class="photo"></div>
<div class="chip"><img src="/marque/guidhote-logo-clair.svg" alt=""></div>
<div class="panel">
  <div class="kick">${esc(a.category)}</div>
  <h1><span>${esc(fr(accroche))}</span></h1>
  ${sous ? `<p class="sous">${esc(fr(sous))}</p>` : ''}
  <div class="foot"><span class="url">guidhote.fr</span><span class="go">Lire le guide</span></div>
</div>
</div></body></html>`
}

/** Flux RSS 2.0 pour Pinterest : seulement les épingles diffusées, lien suivi, image en enclosure. */
export function feedXml(list, sizeOf, board = null) {
  const items = list.map(({ a, day }) => {
    const img = `${SITE}/img/pinterest/${a.slug}.jpg`
    const link = `${SITE}/blog/${a.slug}?utm_source=pinterest&utm_medium=social&utm_campaign=${a.slug}`
    const title = a.title.length > 100 ? couper(a.title, 99) : a.title
    return `    <item>
      <title>${escXml(title)}</title>
      <link>${escXml(link)}</link>
      <guid isPermaLink="false">guidhote-pin-${a.slug}</guid>
      <pubDate>${new Date(day + 'T07:00:00Z').toUTCString()}</pubDate>
      <description>${escXml(`${a.description} Guide gratuit sur guidhote.fr.`)}</description>
      <category>${escXml(a.category)}</category>
      <enclosure url="${img}" length="${sizeOf(a.slug)}" type="image/jpeg"/>
      <media:content url="${img}" medium="image" type="image/jpeg" width="${W}" height="${H}"/>
    </item>`
  }).join('\n')
  const last = list[list.length - 1]?.day ?? DEPART
  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:media="http://search.yahoo.com/mrss/">
  <channel>
    <title>${board ? escXml(`Guidhôte : ${board.nom}`) : 'Guidhôte : conseils pour la location courte durée'}</title>
    <link>${SITE}/blog</link>
    <atom:link href="${SITE}/${board ? `rss-pinterest-${board.key}.xml` : 'rss-pinterest.xml'}" rel="self" type="application/rss+xml"/>
    <description>${board ? escXml(board.description) : 'Réglementation, taxe de séjour, ménage, déco, réservation directe : les guides pratiques de Guidhôte pour les hôtes en location courte durée.'}</description>
    <language>fr-FR</language>
    <lastBuildDate>${new Date(last + 'T07:00:00Z').toUTCString()}</lastBuildDate>
${items}
  </channel>
</rss>
`
}

const TYPES = { '.css': 'text/css', '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.webp': 'image/webp' }

async function render(list) {
  const { chromium } = createRequire(import.meta.url)('playwright')
  const { lowContrast } = await import('../social/render.mjs')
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
    for (const { a, txt } of list) {
      current = pinHtml(a, txt)
      await page.goto(`${base}/__pin`, { waitUntil: 'networkidle' })
      await page.evaluate(() => document.fonts.ready)
      // Accroche trop longue pour la place : on la réduit jusqu'à ce que tout tienne
      const fits = await page.evaluate(() => {
        const h = document.querySelector('h1'); const p = document.querySelector('.panel')
        let px = parseFloat(getComputedStyle(h).fontSize)
        while (p.scrollHeight > p.clientHeight + 1 && px > 64) { px -= 4; h.style.fontSize = `${px}px` }
        return p.scrollHeight <= p.clientHeight + 1
      })
      if (!fits) throw new Error(`Épingle ${a.slug} : texte trop long pour la place`)
      const bad = await page.evaluate(lowContrast)
      if (bad.length) throw new Error(`Épingle ${a.slug} refusée, texte illisible : ${bad.join(', ')}`)
      await page.screenshot({ path: path.join(OUT_DIR, `${a.slug}.jpg`), type: 'jpeg', quality: 86 })
    }
  } finally { await browser.close(); server.close() }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2)
  const today = process.env.PIN_TODAY || parisDay()
  const { ordre, exclus } = JSON.parse(fs.readFileSync(ACCROCHES, 'utf8'))
  const table = Object.fromEntries(ordre.map(o => [o.slug, o]))
  let cal = fs.existsSync(CALENDRIER) ? JSON.parse(fs.readFileSync(CALENDRIER, 'utf8')) : {}
  const list = await latestArticles(200)
  const bySlug = new Map(list.map(a => [a.slug, a]))
  const hasPhoto = s => fs.existsSync(path.join(ROOT, 'img/blog', `${s}.webp`))
  if (args.includes('--planifier')) {
    const next = planifier(cal, { articles: list, ordre, exclus, today, hasPhoto })
    if (next !== cal) { cal = next; fs.writeFileSync(CALENDRIER, JSON.stringify(cal, null, 2) + '\n'); console.log(`Épingle du ${today} planifiée`) }
    else console.log(`Rien à planifier le ${today}`)
  }
  fs.mkdirSync(OUT_DIR, { recursive: true })
  if (!args.includes('--rss-seulement')) {
    // Épingles dessinées : toute la liste à venir, plus les articles déjà planifiés
    const slugs = [...new Set([...ordre.map(o => o.slug), ...Object.keys(cal)])].filter(s => bySlug.has(s) && hasPhoto(s))
    const todo = slugs.filter(s => args.includes('--tout') || !fs.existsSync(path.join(OUT_DIR, `${s}.jpg`)))
      .map(s => ({ a: bySlug.get(s), txt: accrocheOf(bySlug.get(s), table) }))
    if (todo.length) await render(todo)
    console.log(`Épingles dessinées : ${todo.length}`)
  }
  const all = diffusees(cal, today).map(([s, day]) => ({ a: bySlug.get(s), day }))
    .filter(x => x.a && fs.existsSync(path.join(OUT_DIR, `${x.a.slug}.jpg`)))
  const size = slug => fs.statSync(path.join(OUT_DIR, `${slug}.jpg`)).size
  const out = all.filter(x => x.day < BOARDS_FROM).slice(-FEED_MAX)
  fs.writeFileSync(FEED, feedXml(out, size))
  console.log(`rss-pinterest.xml : ${out.length} épingle(s) diffusée(s)`)
  for (const b of BOARDS) {
    // Toutes les épingles diffusées du thème (aussi celles d avant BOARDS_FROM : une même épingle dans un second tableau est une bonne pratique)
    const items = all.filter(x => boardOf(x.a.categorySlug) === b).slice(-FEED_MAX)
    fs.writeFileSync(path.join(ROOT, `rss-pinterest-${b.key}.xml`), feedXml(items, size, b))
    console.log(`rss-pinterest-${b.key}.xml : ${items.length} épingle(s)`)
  }
}
