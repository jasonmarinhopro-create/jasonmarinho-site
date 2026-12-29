#!/usr/bin/env node
// Navigation et données Google de chaque article du blog (29/12/2026, Jason : « SEO irréprochable,
// maillage interne, toutes les pages se suivent, un bon fil d'Ariane »). Lancé au build, idempotent :
//   1. fil d'Ariane visible (Accueil › Blog › Sujet) à la place de « Retour au blog » ;
//   2. même fil, avec le sujet, dans les données structurées (BreadcrumbList) ;
//   3. questions-réponses (FAQPage) retirées quand elles ne sont pas visibles sur la page : Google l'interdit ;
//   4. « Article précédent / suivant » dans le même sujet, par date, et lien vers tout le sujet.
//   node scripts/inject-blog-navigation.mjs [--check]
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const CHECK = process.argv.includes('--check')
const { articles, CATEGORIES } = await import(pathToFileURL(path.join(ROOT, 'blog/articles-data.mjs')).href)

const esc = s => String(s).replace(/&(?!amp;|#\d+;|[a-z]+;)/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
const nu = s => s.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/g, ' ').replace(/<[^>]+>/g, ' ')
  .replace(/&#39;|&rsquo;|’/g, "'").replace(/&nbsp;|\u00a0|\u202f/g, ' ').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/\s+/g, ' ')
const net = s => s.replace(/’/g, "'").replace(/[\u00a0\u202f]/g, ' ').replace(/\s+/g, ' ').trim()
const SITE = 'https://guidhote.fr'

// <div role=navigation>, pas <nav> : le CSS des articles met tout <nav> en haut de l'écran
const CSS = '<style>.art-suite{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px;margin-top:22px}.art-suite a{display:block;border:1px solid var(--bd,#E3E8E0);background:#fff;border-radius:14px;padding:18px 20px;text-decoration:none;color:var(--td,#0F1A0D);font-size:16px;line-height:1.4}.art-suite a:hover{border-color:var(--g,#004C3F)}.art-suite small{display:block;font-size:13.5px;color:var(--tl,#4A5A47);margin-bottom:4px}.art-suite .v{text-align:right}.art-suite .t{grid-column:1/-1;text-align:center;font-weight:600;color:var(--g,#004C3F)}.related-sec .related-in{max-width:calc(var(--pg-max,1240px) - 2*var(--pg-px,40px))}@media(max-width:640px){.art-suite{grid-template-columns:minmax(0,1fr)}.art-suite .v{text-align:left}}</style>'

function donnees(html, a, cat) {
  const visible = nu(html)
  return html.replace(/<script type="application\/ld\+json">([\s\S]*?)<\/script>\n?/g, (tout, json) => {
    let d
    try { d = JSON.parse(json) } catch { return tout }
    const liste = Array.isArray(d) ? d : [d]
    let touche = false
    const garde = liste.filter(x => {
      if (x['@type'] !== 'FAQPage') return true
      const ok = (x.mainEntity || []).every(q => visible.includes(net(q.name || '')))
      if (!ok) touche = true
      return ok
    }).map(x => {
      if (x['@type'] !== 'BreadcrumbList') return x
      const items = [['Accueil', `${SITE}/`], ['Blog', `${SITE}/blog`], [cat.label, `${SITE}/blog/categorie/${a.categorySlug}`], [a.title.replace(/&amp;/g, '&'), `${SITE}/blog/${a.slug}`]]
        .map(([name, item], i) => ({ '@type': 'ListItem', position: i + 1, name, item }))
      if (JSON.stringify(items) !== JSON.stringify(x.itemListElement)) touche = true
      return { ...x, itemListElement: items }
    })
    if (!touche) return tout
    if (!garde.length) return ''
    return `<script type="application/ld+json">\n${JSON.stringify(Array.isArray(d) ? garde : garde[0], null, 2)}\n</script>\n`
  })
}

const parCat = new Map()
for (const a of [...articles].sort((x, y) => x.date.localeCompare(y.date) || x.slug.localeCompare(y.slug))) {
  if (!fs.existsSync(path.join(ROOT, 'blog', a.slug, 'index.html'))) continue
  if (!parCat.has(a.categorySlug)) parCat.set(a.categorySlug, [])
  parCat.get(a.categorySlug).push(a)
}

let changes = 0, faq = 0, total = 0
const sans = []
for (const [c, liste] of parCat) {
  const cat = CATEGORIES[c]
  liste.forEach((a, i) => {
    const f = path.join(ROOT, 'blog', a.slug, 'index.html'), avant = fs.readFileSync(f, 'utf8')
    total++
    const fil = `<!-- FIL:START --><style>.art-hero .brd{font-size:14px}.art-hero .brd a{text-decoration:none;display:inline-block;padding:4px 0}.art-hero .brd a:hover{text-decoration:underline}</style><div class="brd" role="navigation" aria-label="Fil d'Ariane"><a href="/">Accueil</a> › <a href="/blog">Blog</a> › <a href="/blog/categorie/${c}">${esc(cat.label)}</a></div><!-- FIL:END -->`
    let h = donnees(avant, a, cat)
    if (/"FAQPage"/.test(avant) && !/"FAQPage"/.test(h)) faq++
    if (h.includes('<!-- FIL:START -->')) h = h.replace(/<!-- FIL:START -->[\s\S]*?<!-- FIL:END -->/, () => fil)
    else h = h.replace(/<a href="\/blog"[^>]*>\s*<i class="ph ph-arrow-left"><\/i>\s*Retour au blog\s*<\/a>\s*(<div class="art-cat">[^<]*<\/div>)?/, () => fil)
    // Suite : le plus ancien et le plus récent bouclent, pour qu'aucune page ne soit une impasse
    const n = liste.length, av = liste[(i - 1 + n) % n], ap = liste[(i + 1) % n]
    const tuile = (x, mot, cl) => `<a${cl} href="/blog/${x.slug}"><small>${mot}</small>${esc(x.title)}</a>`
    const suite = `<!-- SUITE:START -->${CSS}<div class="art-suite" role="navigation" aria-label="Articles du même sujet">${n > 1 ? tuile(av, 'Article précédent', '') + (n > 2 ? tuile(ap, 'Article suivant', ' class="v"') : '') : ''}<a class="t" href="${n > 1 ? `/blog/categorie/${c}` : '/blog'}">${n > 1 ? `Tous les articles « ${esc(cat.label)} »` : 'Tous les articles du blog'}</a></div><!-- SUITE:END -->`
    h = h.replace(/\s*<!-- SUITE:START -->[\s\S]*?<!-- SUITE:END -->/, '')
    const m = h.match(/<section class="related-sec">[\s\S]*?<\/section>/)
    if (m) { const k = m.index + m[0].search(/\s*<\/div>\s*<\/section>$/); h = h.slice(0, k) + '\n' + suite + h.slice(k) }
    if (!m || !h.includes('FIL:START')) sans.push(a.slug)
    if (h !== avant) { changes++; if (!CHECK) fs.writeFileSync(f, h) }
  })
}
console.log(`Navigation du blog : ${total} articles, ${changes} ${CHECK ? 'à mettre à jour' : 'mis à jour'}, ${faq} FAQ invisibles retirées, ${sans.length} sans emplacement ${sans.slice(0, 5)}`)
if (sans.length || (CHECK && changes)) process.exitCode = 1
