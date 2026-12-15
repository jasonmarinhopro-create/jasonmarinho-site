#!/usr/bin/env node
// Titre (balise title et og:title) et sous-titre des pages de ville listées
// dans scripts/data/seo-villes-cibles.mjs (audit SEO du 14/12/2026). Les
// descriptions passent par inject-desc-villes.mjs, qui lit la même liste.
//   node scripts/inject-seo-villes-cibles.mjs          écrit
//   node scripts/inject-seo-villes-cibles.mjs --check  échoue si une page diffère
// Idempotent. À relancer après build-pages-pros-villes.mjs (docs/claude/villes.md).
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { CIBLES } from './data/seo-villes-cibles.mjs'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const CHECK = process.argv.includes('--check')
const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

let ecrites = 0
const ecarts = []
for (const [page, c] of Object.entries(CIBLES)) {
  const file = path.join(ROOT, page, 'index.html')
  const html = fs.readFileSync(file, 'utf8')
  if (!/<title>[^<]*<\/title>/.test(html)) throw new Error(`Pas de titre : ${page}`)
  let out = html
    .replace(/<title>[^<]*<\/title>/, `<title>${esc(c.title)}</title>`)
    .replace(/<meta property="og:title" content="[^"]*">/, `<meta property="og:title" content="${esc(c.title)} | Guidhôte">`)
    .replace(/<meta name="twitter:title" content="[^"]*">/, `<meta name="twitter:title" content="${esc(c.title)}">`)
  if (c.h2) {
    const [avant, apres] = c.h2
    if (!out.includes(`<h2>${apres}</h2>`)) {
      if (!out.includes(`<h2>${avant}</h2>`)) throw new Error(`Sous-titre introuvable : ${page}`)
      out = out.replace(`<h2>${avant}</h2>`, `<h2>${apres}</h2>`)
    }
  }
  if (out === html) continue
  if (CHECK) ecarts.push(page)
  else { fs.writeFileSync(file, out); ecrites++ }
}
if (CHECK && ecarts.length) { console.error(`Pages à mettre à jour : ${ecarts.join(', ')} (node scripts/inject-seo-villes-cibles.mjs)`); process.exit(1) }
console.log(`Pages ciblées : ${Object.keys(CIBLES).length}, écrites : ${ecrites}`)
