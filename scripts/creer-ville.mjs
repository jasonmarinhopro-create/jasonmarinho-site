#!/usr/bin/env node
// Créer une ville, pour tout le monde (17/10/2026, décision de Jason : « quand
// on crée une nouvelle ville, on la crée pour tout le monde » : photographe,
// ménage ET devenir hôte, au même niveau).
//
// Avant de lancer (seule partie manuelle, faits vérifiés par recherche web) :
//  1. footer.js, tableau CITIES : { slug, name, adr, occ, ann, desc } ;
//  2. scripts/data/villes-local.mjs : bloc de la ville (réglementation, taxe,
//     saisons, conseils ménage et photo, sources) avec `marche` (source et mois
//     des chiffres adr / occ / ann).
// Puis : node scripts/creer-ville.mjs <slug> "<commune officielle>"
// (la commune sert à la réserve de prospection OpenStreetMap, ex. « Sarlat-la-Canéda »).
//
// Le script, dans l'ordre :
//  - génère les pages photographe et ménage de la ville (build-pages-pros-villes,
//    pour cette ville seulement) et le guide hôte (build-guide-hote, sans écraser
//    un guide écrit à la main) ;
//  - relance toutes les injections (idempotentes) : contenu local, taxe de
//    séjour, estimation, liens entre les 3 pages, chiffres Google, demande
//    inversée ;
//  - ajoute la ville au sitemap (l'app la lit dans le registre géographique), aux
//    libellés des fiches pros, à la réserve de prospection, et met à jour les
//    compteurs « N villes » ;
//  - régénère les pages Pour qui (compteur de villes) ;
//  - vérifie le tout (verifier-villes.mjs).
// Ensuite : lancer les tests de l'app, relire les 3 pages, pousser.

import fs from 'node:fs'
import path from 'node:path'
import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { VILLES_LOCAL } from './data/villes-local.mjs'
import { loadCities, checkVilles, PAGE_PREFIXES } from './verifier-villes.mjs'
import { VILLES as VILLES_REGISTRE } from './data/registre-geo.mjs'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
// Plusieurs villes d'un coup : node scripts/creer-ville.mjs blois,valence (les injections ne passent qu'une fois)
const [slugsArg, communeArg] = process.argv.slice(2)
if (!slugsArg) throw new Error('Usage : node scripts/creer-ville.mjs <slug[,slug…]> ["<commune officielle>"]')

const read = p => fs.readFileSync(path.join(ROOT, p), 'utf8')
const write = (p, s) => fs.writeFileSync(path.join(ROOT, p), s)
const run = (...args) => execFileSync('node', args, { cwd: ROOT, stdio: 'inherit' })
const step = s => console.log(`\n── ${s}`)

// 0. Données préalables
// Toutes les données sont contrôlées avant d'écrire la moindre page
const villes = slugsArg.split(',').map(slug => {
  const city = loadCities().find(c => c.slug === slug)
  if (!city) throw new Error(`${slug} : ajoute d'abord la ville au tableau CITIES de footer.js`)
  if (city.prosOnly) throw new Error(`${slug} : retire « prosOnly » dans footer.js (une ville = 3 pages)`)
  // Registre géographique (09/11/2026) : code INSEE vérifié, d'où viennent le département et la région
  const reg = VILLES_REGISTRE.find(v => v.slug === slug)
  if (!reg) throw new Error(`${slug} : ajoute d'abord la ville au registre scripts/data/registre-geo.mjs (slug, nom, code INSEE, pages: LES_4)`)
  const L = VILLES_LOCAL[slug]
  if (!L) throw new Error(`${slug} : ajoute d'abord son bloc vérifié dans scripts/data/villes-local.mjs`)
  if (!L.marche?.sources?.length) throw new Error(`${slug} : indique dans villes-local.mjs la source des chiffres du marché (marche.sources, marche.releve)`)
  return { slug, commune: (slugsArg.includes(',') ? null : communeArg) || (slug === 'alpe-d-huez' ? 'Huez' : city.name) }
})

// 1. Pages

step('Pages photographe et ménage')
// Jamais de régénération d'une page existante (elles reçoivent des injections et des retouches en place)
for (const { slug } of villes) {
  for (const metier of ['photographe', 'menage', 'depannage']) {
    if (fs.existsSync(path.join(ROOT, `${metier}-lcd-${slug}`, 'index.html'))) console.log(`${metier}-lcd-${slug} déjà présente, gardée`)
    else run('scripts/build-pages-pros-villes.mjs', slug, `--metier=${metier}`)
  }
  run('scripts/build-guide-hote.mjs', slug)
}

for (const s of ['inject-local-villes', 'inject-taxe-villes', 'inject-estimate-cta', 'inject-pros-links', 'inject-villes-voisines', 'inject-chiffres-ville', 'inject-demande-cta', 'inject-hotel-villes', 'inject-metiers-ville-links', 'inject-desc-villes', 'inject-seo-villes-cibles', 'inject-quartiers-villes', 'inject-chiffres-villes', 'inject-pratique-villes', 'inject-reperes-locaux', 'inject-faq-villes']) {
  step(s)
  run(`scripts/${s}.mjs`)
}

// 3. Sitemap
step('Sitemap')
let sitemap = read('sitemap.xml')
const today = new Date().toISOString().slice(0, 10)
for (const { slug } of villes) for (const p of PAGE_PREFIXES) {
  const loc = `https://guidhote.fr/${p}-${slug}`
  if (sitemap.includes(`<loc>${loc}</loc>`)) continue
  // Avant la section Blog : rebuild-blog.mjs réécrit tout ce qui la suit
  const anchor = sitemap.includes('  <!-- ── Blog ── -->') ? '  <!-- ── Blog ── -->' : '</urlset>'
  sitemap = sitemap.replace(anchor, `  <url>\n    <loc>${loc}</loc>\n    <lastmod>${today}</lastmod>\n    <changefreq>monthly</changefreq>\n    <priority>0.7</priority>\n  </url>\n${anchor}`)
  console.log(`+ ${loc}`)
}
write('sitemap.xml', sitemap)

// 4. App et fiches : villes et noms lus dans le registre géographique
// (copie de l'app écrite par build-registre-geo.mjs à l'étape 7)

// 5. Réserve de prospection
step('Réserve de prospection')
let wf = read('.github/workflows/prospection-reserve.yml')
for (const { commune } of villes) {
  const block = wf.match(/CITIES=\(([\s\S]*?)\)\n/)
  if (block && !block[1].includes(`"${commune}"`)) {
    wf = wf.replace(block[0], `CITIES=(${block[1]} \\\n            "${commune}")\n`)
    write('.github/workflows/prospection-reserve.yml', wf)
    console.log(`+ ${commune}`)
  }

  // 6. Compteurs « N villes » : comptés depuis CITIES par sync-counts (aussi
  // lancé à chaque build du site et de l'app), plus rien à changer à la main
}

step('Compteurs')
run('scripts/sync-counts.mjs')
run('scripts/build-pour-qui-pros.mjs')

// 7. Vérification
step('Vérification')
run('scripts/build-registre-geo.mjs')
run('scripts/build-villes-regions.mjs')
run('scripts/inject-fil-ariane.mjs')
run('scripts/inject-chiffres-villes.mjs')
run('scripts/inject-photos-villes.mjs')
run('scripts/build-footer.mjs')
run('scripts/inject-ressources-ville.mjs')
run('scripts/build-images-partage.mjs', `--seul=${villes.flatMap(v => PAGE_PREFIXES.map(p => `${p}-${v.slug}/index.html`)).join(',')}`)
run('scripts/inject-images-partage.mjs')
run('scripts/build-taxe-app.mjs')
run('scripts/inject-font-loading.mjs')
run('scripts/inject-mise-en-page.mjs') // mise en page commune (15/12/2026)
const { count, problems } = checkVilles()
if (problems.length) { console.error(problems.join('\n')); process.exit(1) }
console.log(`\n${villes.map(v => v.commune).join(', ')} : ${PAGE_PREFIXES.length} pages chacune, ${count} villes en tout. Reste à lancer les tests de l'app (npx vitest run) et à relire les pages.`)
