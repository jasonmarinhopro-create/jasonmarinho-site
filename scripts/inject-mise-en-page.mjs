// Mise en page commune (15/12/2026) : relie chaque page d'une famille à /mise-en-page.css et
// pose sur <body> les classes « pg pg-<famille> ». Ne touche ni au texte ni aux balises <head>
// existantes : une ligne <link data-mep> avant </head> et l'attribut class du <body>.
// Idempotent. Règle : docs/claude/design-site.md, « Règle de mise en page commune ».
//
//   node scripts/inject-mise-en-page.mjs                 toutes les familles activées
//   node scripts/inject-mise-en-page.mjs --seul=<dossier> une seule page (page pilote)
//   node scripts/inject-mise-en-page.mjs --check         échoue si une page n'est pas à jour
import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..')
const CSS = path.join(ROOT, 'mise-en-page.css')

// Familles activées : nom de la classe → dossiers de premier niveau concernés.
// Une famille s'ajoute ici quand Jason a validé son passage à la règle commune.
export const FAMILLES = {
  guide: d => /^devenir-hote-airbnb-[a-z0-9-]+$/.test(d),
}

const args = process.argv.slice(2)
const seul = (args.find(a => a.startsWith('--seul=')) || '').slice(7).replace(/^\/|\/$/g, '')
const check = args.includes('--check')

const version = crypto.createHash('md5').update(fs.readFileSync(CSS)).digest('hex').slice(0, 10)
const LINK = `<link rel="stylesheet" href="/mise-en-page.css?v=${version}" data-mep>`

function familleDe(dir) {
  for (const [nom, test] of Object.entries(FAMILLES)) if (test(dir)) return nom
  return null
}

export function appliquer(html, famille) {
  // 1. feuille commune, en dernier dans le <head> (remplace une version précédente)
  html = html.replace(/[ \t]*<link rel="stylesheet" href="\/mise-en-page\.css[^>]*data-mep>\n?/g, '')
  html = html.replace('</head>', `${LINK}\n</head>`)
  // 2. classes du <body>, sans toucher aux autres classes
  html = html.replace(/<body([^>]*)>/, (m, attrs) => {
    const classes = new Set(((attrs.match(/\sclass="([^"]*)"/) || [])[1] || '').split(/\s+/).filter(Boolean))
    for (const c of [...classes]) if (c === 'pg' || c.startsWith('pg-')) classes.delete(c)
    classes.add('pg'); classes.add(`pg-${famille}`)
    const rest = attrs.replace(/\sclass="[^"]*"/, '')
    return `<body class="${[...classes].join(' ')}"${rest}>`
  })
  return html
}

const dirs = seul ? [seul] : fs.readdirSync(ROOT).filter(d => fs.statSync(path.join(ROOT, d)).isDirectory())
let faites = 0, aJour = 0, enRetard = []
for (const dir of dirs) {
  const famille = familleDe(dir)
  if (!famille) { if (seul) { console.error(`${dir} : aucune famille activée`); process.exit(1) } continue }
  const file = path.join(ROOT, dir, 'index.html')
  if (!fs.existsSync(file)) continue
  const avant = fs.readFileSync(file, 'utf8')
  if (!avant.includes('</head>') || !/<body[\s>]/.test(avant)) { console.error(`${dir} : <head> ou <body> introuvable`); process.exit(1) }
  const apres = appliquer(avant, famille)
  if (apres === avant) { aJour++; continue }
  if (check) { enRetard.push(dir); continue }
  fs.writeFileSync(file, apres)
  faites++
}
if (check) {
  if (enRetard.length) { console.error(`Mise en page commune absente ou ancienne : ${enRetard.length} page(s), ex. ${enRetard.slice(0, 5).join(', ')}. Lancer node scripts/inject-mise-en-page.mjs`); process.exit(1) }
  console.log(`Mise en page commune : ${aJour} page(s) à jour`)
} else {
  console.log(`Mise en page commune (v=${version}) : ${faites} page(s) modifiée(s), ${aJour} déjà à jour`)
}
