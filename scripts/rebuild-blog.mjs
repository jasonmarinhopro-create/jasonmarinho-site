#!/usr/bin/env node
// Régénère blog/index.html (cartes + compteurs filtres + total), sitemap.xml,
// rss.xml et les pages catégories /blog/categorie/{slug}/ depuis
// blog/articles-data.mjs (source de vérité unique).
//
// Usage : node scripts/rebuild-blog.mjs   (ou : npm run blog:rebuild)
//
// Idempotent. Aucune action manuelle ailleurs n'est nécessaire après modif de articles-data.mjs.

import { existsSync, readFileSync, writeFileSync, mkdirSync } from 'fs'
import { resolve, dirname } from 'path'
import { fileURLToPath, pathToFileURL } from 'url'
import { DESCRIPTION as DESC_CONSEILS, pageConseils } from './lib/page-conseils.mjs'
import { pageBlog, pageSujet } from './lib/page-blog.mjs'

const __dirname = dirname(fileURLToPath(import.meta.url))
const ROOT = resolve(__dirname, '..')

const dataPath  = resolve(ROOT, 'blog/articles-data.mjs')
const indexPath = resolve(ROOT, 'blog/index.html')
const sitePath  = resolve(ROOT, 'sitemap.xml')

const { articles, CATEGORIES } = await import(`${pathToFileURL(dataPath).href}?t=${Date.now()}`)

// ─── Helpers ──────────────────────────────────────────────────────────────────

function escAttr(s) {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
}

// Tri descendant par date : articles les plus récents en premier
function sortArticles(arr) {
  return [...arr].sort((a, b) => {
    if (b.date !== a.date) return b.date.localeCompare(a.date)
    return a.slug.localeCompare(b.slug)
  })
}

// ─── Page /blog (scripts/lib/page-blog.mjs) ───────────────────────────────────

function rebuildIndex() {
  for (const a of articles) if (!CATEGORIES[a.categorySlug]) throw new Error(`Catégorie inconnue : ${a.categorySlug} (slug=${a.slug})`)
  writeFileSync(indexPath, pageBlog({ articles, categories: CATEGORIES, photo, esc: escAttr }), 'utf8')
  console.log(`✓ blog/index.html : ${articles.length} articles`)
}

// ─── Régénération sitemap.xml (section Blog uniquement) ───────────────────────

function rebuildSitemap() {
  const sorted = sortArticles(articles)
  let xml = readFileSync(sitePath, 'utf8')

  // Pages catégories en tête de section blog
  const catEntries = Object.keys(CATEGORIES)
    .filter(slug => articles.some(a => a.categorySlug === slug))
    .map(slug => `  <url>
    <loc>https://guidhote.fr/blog/categorie/${slug}</loc>
    <lastmod>${sortArticles(articles.filter(a => a.categorySlug === slug))[0].date}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.75</priority>
  </url>`)
    .join('\n')

  // Date de mise à jour déjà posée par sitemap-lastmod.mjs (article modifié
  // après sa parution) : gardée si elle est plus récente que la date de l'article
  const lastmodActuel = new Map([...xml.matchAll(/<loc>([^<]+)<\/loc>\s*<lastmod>([^<]+)<\/lastmod>/g)].map(m => [m[1].trim(), m[2].trim()]))
  const blogEntries = sorted.map(art => {
    const avant = lastmodActuel.get(`https://guidhote.fr/blog/${art.slug}`)
    const lastmod = avant && avant > art.date ? avant : art.date
    return `  <url>
    <loc>https://guidhote.fr/blog/${art.slug}</loc>
    <lastmod>${lastmod}</lastmod>
    <changefreq>monthly</changefreq>
    <priority>0.8</priority>
  </url>`
  }).join('\n')

  // La section Blog va de <!-- ── Blog ── --> jusqu'à la fin de </urlset>
  const blogSectionRegex = /(  <!-- ── Blog ── -->\n)[\s\S]*?(\n<\/urlset>\s*)$/
  if (!blogSectionRegex.test(xml)) {
    throw new Error('Section Blog introuvable dans sitemap.xml')
  }
  // Page d'accueil du blog : elle vivait dans cette section et disparaissait à chaque régénération
  const blogIndex = `  <url>
    <loc>https://guidhote.fr/blog</loc>
    <lastmod>${sorted[0].date}</lastmod>
    <changefreq>daily</changefreq>
    <priority>0.9</priority>
  </url>`
  // Une page hors blog ajoutée en fin de fichier (ex. creer-ville.mjs avant le 20/10/2026)
  // tombe dans cette section : la remonter avant le blog au lieu de l'effacer
  // (Roanne, Québec et le guide des Sables-d'Olonne avaient ainsi disparu le 19/10/2026).
  const section = xml.match(blogSectionRegex)[0]
  const strays = [...section.matchAll(/  <url>\n[\s\S]*?<\/url>/g)].map(m => m[0])
    .filter(u => !/<loc>https:\/\/guidhote\.fr\/blog(?:[\/<])/.test(u))
  if (strays.length) {
    xml = xml.replace(section, section.replace(/  <url>\n[\s\S]*?<\/url>\n?/g, u => strays.includes(u.trimEnd()) ? '' : u))
    xml = xml.replace('  <!-- ── Blog ── -->\n', `${strays.join('\n')}\n  <!-- ── Blog ── -->\n`)
    console.log(`✓ sitemap.xml : ${strays.length} page(s) hors blog remontée(s) avant la section Blog`)
  }
  xml = xml.replace(blogSectionRegex, `$1${blogIndex}\n${catEntries}\n${blogEntries}\n</urlset>\n`)

  writeFileSync(sitePath, xml, 'utf8')
  console.log(`✓ sitemap.xml : ${sorted.length} URLs blog + pages catégories`)
}

// ─── Flux RSS (/rss.xml) : 50 derniers articles ───────────────────────────────

function escXml(s) {
  return String(s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&apos;')
}

function rebuildRss() {
  const sorted = sortArticles(articles).slice(0, 50)
  const items = sorted.map(art => `    <item>
      <title>${escXml(art.title)}</title>
      <link>https://guidhote.fr/blog/${art.slug}</link>
      <guid isPermaLink="true">https://guidhote.fr/blog/${art.slug}</guid>
      <pubDate>${new Date(art.date + 'T08:00:00Z').toUTCString()}</pubDate>
      <description>${escXml(art.description)}</description>
      <category>${escXml(CATEGORIES[art.categorySlug].label)}</category>
    </item>`).join('\n')

  const rss = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>Guidhôte : Blog location courte durée</title>
    <link>https://guidhote.fr/blog</link>
    <atom:link href="https://guidhote.fr/rss.xml" rel="self" type="application/rss+xml"/>
    <description>Conseils pratiques pour hôtes et conciergeries LCD : revenus, visibilité, réservation directe, fiscalité, expérience voyageur. Par Jason Marinho, expert LCD et co-fondateur de Driing.</description>
    <language>fr-FR</language>
    <lastBuildDate>${new Date(sorted[0].date + 'T08:00:00Z').toUTCString()}</lastBuildDate>
${items}
  </channel>
</rss>
`
  writeFileSync(resolve(ROOT, 'rss.xml'), rss, 'utf8')
  console.log(`✓ rss.xml : ${sorted.length} items`)
}

// ─── Pages catégories statiques /blog/categorie/{slug}/ ───────────────────────

// Photo d'un article (600 x 315), null s'il n'en a pas
const photo = slug => existsSync(resolve(ROOT, 'img/blog', `${slug}-600.webp`)) ? `/img/blog/${slug}-600.webp` : null

function buildCategoryPage(slug, cat, arts) {
  if (slug !== 'visibilite') return pageSujet({ slug, categories: CATEGORIES, articles, photo, esc: escAttr })
  const url = `https://guidhote.fr/blog/categorie/${slug}`
  const desc = DESC_CONSEILS

  const otherCats = Object.entries(CATEGORIES)
    .filter(([s]) => s !== slug && articles.some(a => a.categorySlug === s))
    .map(([s, c]) => `<a href="/blog/categorie/${s}">${c.label}</a>`)
    .join('')

  const jsonLd = JSON.stringify([
    {
      '@context': 'https://schema.org',
      '@type': 'CollectionPage',
      name: `${cat.label} : Blog location courte durée`,
      description: desc,
      url,
      inLanguage: 'fr-FR',
      isPartOf: { '@type': 'Blog', name: 'Blog Guidhôte', url: 'https://guidhote.fr/blog' },
    },
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Accueil', item: 'https://guidhote.fr/' },
        { '@type': 'ListItem', position: 2, name: 'Blog', item: 'https://guidhote.fr/blog' },
        { '@type': 'ListItem', position: 3, name: cat.label, item: url },
      ],
    },
  ])

  // « Tous les conseils » du menu : page rangée par thème, pas une simple liste
  return pageConseils({ url, arts, tous: articles, autres: otherCats, photo, esc: escAttr, jsonLd })
}

function rebuildCategoryPages() {
  let count = 0
  for (const [slug, cat] of Object.entries(CATEGORIES)) {
    const arts = sortArticles(articles.filter(a => a.categorySlug === slug))
    if (arts.length === 0) continue
    const dir = resolve(ROOT, 'blog', 'categorie', slug)
    mkdirSync(dir, { recursive: true })
    writeFileSync(resolve(dir, 'index.html'), buildCategoryPage(slug, cat, arts), 'utf8')
    count++
  }
  console.log(`✓ blog/categorie/ : ${count} pages catégories`)
}

// ─── Run ──────────────────────────────────────────────────────────────────────

rebuildIndex()
rebuildSitemap()
rebuildRss()
rebuildCategoryPages()

console.log(`\n🎉 Blog régénéré depuis articles-data.mjs (${articles.length} articles)`)
