#!/usr/bin/env node
// « Pour aller plus loin » des pages pros par ville (photographe-lcd-*,
// menage-lcd-*, depannage-lcd-*), 30/11/2026 (Jason : « on peut faire pareil
// avec les ressources ? propose-moi une manière sympa de les habiller ») :
// le guide hôte de la ville devient une grande carte avec la photo de la ville
// (même esprit que les villes voisines), les autres liens des tuiles avec une
// pastille d'icône. Garde le conteneur .links-row et les a.link-card (lus par
// inject-metiers-ville-links.mjs) : à relancer APRÈS lui.
// Idempotent (marqueurs RESSOURCES:START/END pour les styles, classes lc-*).
//   node scripts/inject-ressources-ville.mjs [--check]
import { readdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const check = process.argv.includes('--check')
const START = '<!-- RESSOURCES:START -->'
const END = '<!-- RESSOURCES:END -->'

const CSS = '.links-row.lr{display:grid;grid-template-columns:minmax(0,1.25fr) repeat(2,minmax(0,1fr));grid-auto-rows:minmax(118px,auto);gap:12px}'
  + '.lr .link-card{position:relative;padding:16px 18px 16px 70px;justify-content:center;border-radius:16px}'
  + '.lr .lc-ic{position:absolute;left:16px;top:16px;width:40px;height:40px;border-radius:12px;display:flex;align-items:center;justify-content:center;font-size:19px;background:#E8F0EC;color:#004C3F}'
  + '.lr .lc-ic.y{background:#FFF4D2;color:#6B5300}'
  + '.lr .lc-une{isolation:isolate;grid-row:span 2;padding:20px;justify-content:flex-end;min-height:250px;color:#fff;border:none;background:#0B3A30 center/cover no-repeat;overflow:hidden}'
  + '.lr .lc-une>img{position:absolute;inset:0;z-index:-1;width:100%;height:100%;max-width:none;object-fit:cover}'
  + '.lr .lc-une:before{content:"";position:absolute;inset:0;background:linear-gradient(180deg,rgba(0,0,0,.05) 30%,rgba(0,20,14,.85))}'
  + '.lr .lc-une span{position:relative}'
  + '.lr .lc-une .lc-t{color:#FFD56B}'
  + '.lr .lc-une .lc-h{color:#fff;font-size:24px}'
  + '.lr .lc-une .lc-a{color:#fff}'
  // Carte photo + 3 tuiles : tuiles en colonne à droite ; sans carte photo : 3 colonnes égales
  + '.links-row.lr:has(.lc-une):not(:has(> :nth-child(5))){grid-template-columns:minmax(0,1.2fr) minmax(0,1fr);grid-auto-rows:minmax(84px,auto)}'
  + '.links-row.lr:has(.lc-une):not(:has(> :nth-child(5))) .lc-une{grid-row:span 3}'
  + '.links-row.lr:not(:has(.lc-une)){grid-template-columns:repeat(3,minmax(0,1fr))}'
  + '@media(max-width:860px){.links-row.lr,.links-row.lr:has(.lc-une):not(:has(> :nth-child(5))),.links-row.lr:not(:has(.lc-une)){grid-template-columns:repeat(2,minmax(0,1fr))}.links-row.lr:has(.lc-une):not(:has(> :nth-child(5))) .lc-une{grid-row:auto}.lr .lc-une{grid-column:1/-1;grid-row:auto;min-height:200px}}'
  + '@media(max-width:520px){.links-row.lr,.links-row.lr:has(.lc-une):not(:has(> :nth-child(5))),.links-row.lr:not(:has(.lc-une)){grid-template-columns:1fr}}'

// Icône selon la cible du lien
function icone(href) {
  if (href.includes('/simulateurs/revenus-lcd')) return ['chart-line-up', ' y']
  if (href.startsWith('/menage-lcd-')) return ['sparkle', '']
  if (href.startsWith('/depannage-lcd-')) return ['wrench', '']
  if (href.startsWith('/photographe-lcd-')) return ['camera', '']
  if (href.startsWith('/annuaires/')) return ['address-book', '']
  return ['arrow-up-right', '']
}

let n = 0, faites = 0
for (const dir of readdirSync(ROOT)) {
  const m = /^(photographe|menage|depannage)-lcd-([a-z0-9-]+)$/.exec(dir)
  if (!m) continue
  const file = join(ROOT, dir, 'index.html')
  if (!existsSync(file)) continue
  const html = readFileSync(file, 'utf8')
  const i = html.indexOf('<div class="links-row')
  if (i < 0) continue
  const fin = html.indexOf('</div>', i)
  let row = html.slice(i, fin)
  // Remise à zéro (idempotent)
  row = row.replace('<div class="links-row lr">', '<div class="links-row">')
    .replace(/<span class="lc-ic[^"]*"><i class="[^"]*"><\/i><\/span>/g, '')
    .replace(/ class="link-card lc-une"(?: style="[^"]*")?/g, ' class="link-card"')
    .replace(/<img class="lc-ph"[^>]*>/g, '')
  row = row.replace('<div class="links-row">', '<div class="links-row lr">')
  const photo = existsSync(join(ROOT, 'img/villes', `${m[2]}.webp`)) ? `/img/villes/${m[2]}.webp` : ''
  row = row.replace(/<a class="link-card" href="([^"]*)">/g, (t, href) => {
    if (href.startsWith('/devenir-hote-airbnb-') && photo) return `<a class="link-card lc-une" href="${href}"><img class="lc-ph" src="${photo}" alt="" width="560" height="700" loading="lazy" decoding="async">`
    const [ic, c] = icone(href)
    return `<a class="link-card" href="${href}"><span class="lc-ic${c}"><i class="ph-bold ph-${ic}"></i></span>`
  })
  let out = html.slice(0, i) + row + html.slice(fin)
  const style = `${START}<style>${CSS}</style>${END}`
  out = out.includes(START) ? out.replace(new RegExp(`${START}[\\s\\S]*?${END}`), style) : out.replace('</head>', `${style}\n</head>`)
  n++
  if (out !== html) { faites++; if (!check) writeFileSync(file, out) }
}
console.log(`Ressources par ville : ${n} page(s), ${faites} à mettre à jour${check ? ' (vérification)' : ''}`)
if (check && faites) process.exit(1)
