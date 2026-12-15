#!/usr/bin/env node
// Blocs « pratique » propres à une page de ville (scripts/data/villes-pratique.mjs),
// posés après le bloc des quartiers (QUARTIERS:END), ou avant les chiffres du
// tourisme si la page n'a pas de quartiers. Idempotent (PRATIQUE:START/END).
// À relancer après build-pages-pros-villes.mjs (docs/claude/villes.md).
//   node scripts/inject-pratique-villes.mjs [--check]
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { PRATIQUE } from './data/villes-pratique.mjs'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const CHECK = process.argv.includes('--check')
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

function bloc(p) {
  const cartes = p.cartes.map(c => `<div class="loc-card"><h3><i class="ph-bold ph-${c.icone}"></i> ${esc(c.titre)}</h3><p>${c.html}</p></div>`).join('')
  const conseils = p.conseils.map(c => `<li><i class="ph-bold ph-check-circle"></i><span>${c}</span></li>`).join('')
  const modele = p.modele
    ? `<div style="margin-top:22px;max-width:760px;background:#fff;border:1px solid var(--bd);border-left:3px solid var(--g);border-radius:12px;padding:16px 20px"><p style="font-size:12px;font-weight:600;letter-spacing:1px;text-transform:uppercase;color:var(--g);margin:0 0 6px">Message à copier dans ton livret d’accueil</p><p style="font-size:14.5px;line-height:1.65;color:var(--td);margin:0">${esc(p.modele)}</p></div>`
    : ''
  const sources = p.sources.map(s => `<a href="${esc(s.url)}" target="_blank" rel="nofollow noopener">${esc(s.label)}</a>`).join(' · ')
  return `<!-- PRATIQUE:START -->
<section class="sec cr">
  <div class="s-in">
    <span class="lbl dk">${esc(p.label)}</span>
    <h2>${p.titre}</h2>
    <p>${p.intro}</p>
    <div class="loc-grid">${cartes}</div>
    <h3 style="font-size:17px;font-weight:600;color:var(--td);margin:30px 0 4px">${esc(p.conseilsTitre)}</h3>
    <ul class="check-list">${conseils}</ul>
    ${modele}
    <p class="loc-src">Vérifié en ${esc(p.verifie)}. Sources : ${sources}</p>
  </div>
</section>
<!-- PRATIQUE:END -->
`
}

const RE = /<!-- PRATIQUE:START -->[\s\S]*?<!-- PRATIQUE:END -->\n?/
let ecrites = 0
const ecarts = []
for (const [page, p] of Object.entries(PRATIQUE)) {
  const file = path.join(ROOT, page, 'index.html')
  const html = fs.readFileSync(file, 'utf8')
  if (!html.includes('.loc-card{')) throw new Error(`Styles du bloc local absents : ${page}`)
  const sans = html.replace(RE, '')
  let out
  if (sans.includes('<!-- QUARTIERS:END -->')) out = sans.replace(/<!-- QUARTIERS:END -->\n?/, m => m.endsWith('\n') ? m + bloc(p) : m + '\n' + bloc(p))
  else if (sans.includes('<!-- CHIFFRES-VILLE:START -->')) out = sans.replace('<!-- CHIFFRES-VILLE:START -->', bloc(p) + '<!-- CHIFFRES-VILLE:START -->')
  else throw new Error(`Point d'insertion introuvable : ${page}`)
  if (out === html) continue
  if (CHECK) ecarts.push(page)
  else { fs.writeFileSync(file, out); ecrites++ }
}
if (CHECK && ecarts.length) { console.error(`Blocs pratiques à mettre à jour : ${ecarts.join(', ')} (node scripts/inject-pratique-villes.mjs)`); process.exit(1) }
console.log(`Blocs pratiques : ${Object.keys(PRATIQUE).length} pages, ${ecrites} écrites`)
