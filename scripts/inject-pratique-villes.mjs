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

const LOC_CSS = '.loc-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:14px;margin-top:22px;max-width:1000px}.loc-card{background:#fff;border:1px solid var(--bd);border-radius:14px;padding:18px 20px}.loc-card h3{font-size:15px;font-weight:600;color:var(--td);margin:0 0 10px;display:flex;align-items:center;gap:8px}.loc-card h3 i{color:var(--g)}.loc-card p{font-size:14px;line-height:1.65;color:var(--tm);margin:0 0 8px}.loc-src{font-size:12.5px!important;color:var(--tl)!important;margin-top:16px!important;line-height:1.7!important}'
const RE = /<!-- PRATIQUE:START -->[\s\S]*?<!-- PRATIQUE:END -->\n?/
let ecrites = 0
const ecarts = []
for (const [page, p] of Object.entries(PRATIQUE)) {
  const file = path.join(ROOT, page, 'index.html')
  const html = fs.readFileSync(file, 'utf8')
  // Pages sans les styles du bloc local (pages dépannage, 20/12/2026) : on les ajoute dans le <head>
  const base = html.includes('.loc-card{') ? html : html.replace('</head>', `<style id="loc-css">${LOC_CSS}</style>\n</head>`)
  if (!base.includes('.loc-card{')) throw new Error(`Styles du bloc local absents : ${page}`)
  const sans = base.replace(RE, '')
  let out
  if (sans.includes('<!-- QUARTIERS:END -->')) out = sans.replace(/<!-- QUARTIERS:END -->\n?/, m => m.endsWith('\n') ? m + bloc(p) : m + '\n' + bloc(p))
  else if (sans.includes('<!-- REPERES:START -->')) out = sans.replace('<!-- REPERES:START -->', bloc(p) + '<!-- REPERES:START -->')
  else if (sans.includes('<!-- CHIFFRES-VILLE:START -->')) out = sans.replace('<!-- CHIFFRES-VILLE:START -->', bloc(p) + '<!-- CHIFFRES-VILLE:START -->')
  else throw new Error(`Point d'insertion introuvable : ${page}`)
  if (out === html) continue
  if (CHECK) ecarts.push(page)
  else { fs.writeFileSync(file, out); ecrites++ }
}
if (CHECK && ecarts.length) { console.error(`Blocs pratiques à mettre à jour : ${ecarts.join(', ')} (node scripts/inject-pratique-villes.mjs)`); process.exit(1) }
console.log(`Blocs pratiques : ${Object.keys(PRATIQUE).length} pages, ${ecrites} écrites`)
