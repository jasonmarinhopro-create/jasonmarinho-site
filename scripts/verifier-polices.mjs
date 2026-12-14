#!/usr/bin/env node
// Polices du site verrouillées (14/12/2026, Jason : « bloque une seule police
// d'écriture »). Règle : docs/claude/design-site.md, partie « Polices ».
// Chaque page HTML du site qui utilise Fraunces ou Outfit doit charger
// /fonts/site-fonts.css (déclarations @font-face auto-hébergées). Sans elle,
// le navigateur affiche une police de secours : c'est arrivé aux 2 pages
// « Formations obligatoires » du 14/12/2026. Interdit aussi toute autre police
// web (Google Fonts, Inter, Roboto…) dans les pages.
// Menu (14/12/2026) : nav.js pose sur nav#nav les classes d'état « sc »
// (menu défilé), « nv-light », « open »… Une page qui stylait « .sc » (pastilles
// Source, bloc de lecture) colorait ou rétrécissait le menu : l'icône de « Mon
// espace » devenait invisible. Interdit : un sélecteur CSS de page qui vise ces
// classes seules (« a.sc » reste permis, il ne peut pas toucher le menu).
// Usage : node scripts/verifier-polices.mjs (échoue s'il trouve un écart). Lancé par la CI du site.
import fs from 'node:fs'
import path from 'node:path'

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..')
const IGNORE = new Set(['node_modules', '.git', 'jason-app', 'deploy', 'docs', 'data', 'scripts'])
const AUTRES = /fonts\.googleapis\.com|fonts\.gstatic\.com|font-family:\s*['"]?(Inter|Roboto|Poppins|Montserrat|Lato|Open Sans|Playfair|Raleway|Nunito)\b/i

const pages = []
;(function walk(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (e.name.startsWith('.') || IGNORE.has(e.name)) continue
    const p = path.join(dir, e.name)
    if (e.isDirectory()) walk(p)
    else if (e.name.endsWith('.html')) pages.push(p)
  }
})(ROOT)

const ETATS_MENU = /(?<![\w-])\.(sc|nv-light|open|mob-lock|n-boot)(?![\w-])/
const sansFeuille = [], autres = [], menu = []
for (const p of pages) {
  const html = fs.readFileSync(p, 'utf8')
  if (/Fraunces|Outfit/.test(html) && !html.includes('/fonts/site-fonts.css')) sansFeuille.push(path.relative(ROOT, p))
  if (AUTRES.test(html)) autres.push(path.relative(ROOT, p))
  const css = (html.match(/<style[^>]*>[\s\S]*?<\/style>/g) || []).join('')
  const selecteurs = css.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\{[^{}]*\}/g, '\n').split(/[\n,]/)
  // classe d'état en tête d'un sélecteur simple (« .sc i », « .x .sc ») : touche aussi le menu ; « a.sc » non
  if (selecteurs.some(x => x.split(/[\s>+~]+/).some(t => /^\.(sc|nv-light|open|mob-lock|n-boot)(?![\w-])/.test(t)))) menu.push(path.relative(ROOT, p))
}
console.log(`verifier-polices : ${pages.length} pages lues`)
if (sansFeuille.length) console.log(`Pages qui utilisent Fraunces ou Outfit sans /fonts/site-fonts.css (${sansFeuille.length}) :\n  ${sansFeuille.join('\n  ')}`)
if (autres.length) console.log(`Pages qui chargent une autre police (${autres.length}) :\n  ${autres.join('\n  ')}`)
if (menu.length) console.log(`Pages dont le CSS vise une classe d'état du menu (.sc, .nv-light, .open…) (${menu.length}) :\n  ${menu.join('\n  ')}`)
if (sansFeuille.length || autres.length || menu.length) process.exitCode = 1
else console.log('Polices conformes : Fraunces (titres) et Outfit (texte), auto-hébergées.')
