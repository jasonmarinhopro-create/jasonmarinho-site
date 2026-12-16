// Mise en page commune (15/12/2026) : relie chaque page du site (sauf l'accueil) à
// /mise-en-page.css et pose sur <body> les classes « pg pg-<famille> ». Ne touche ni au texte
// ni aux balises existantes : une ligne <link data-mep> avant </head> et l'attribut class du
// <body>. Idempotent ; lancé par scripts/build-site.sh à chaque mise en ligne.
// Règle : docs/claude/design-site.md, « Règle de mise en page commune ».
//
//   node scripts/inject-mise-en-page.mjs                 toutes les pages
//   node scripts/inject-mise-en-page.mjs --seul=<chemin> une page ou un dossier (préfixe)
//   node scripts/inject-mise-en-page.mjs --check         échoue si une page n'est pas à jour
import fs from 'node:fs'
import path from 'node:path'
import { ROOT, familleDe, appliquer, pagesDuSite, version } from './lib/mise-en-page.mjs'

const args = process.argv.slice(2)
const seul = (args.find(a => a.startsWith('--seul=')) || '').slice(7).replace(/^\/|\/$/g, '')
const check = args.includes('--check')

let faites = 0, aJour = 0
const enRetard = []
for (const rel of pagesDuSite()) {
  if (seul && !(rel === seul || rel.startsWith(seul + '/') || rel === seul + '.html')) continue
  const famille = familleDe(rel)
  if (!famille) continue
  const file = path.join(ROOT, rel)
  const avant = fs.readFileSync(file, 'utf8')
  if (!avant.includes('</head>') || !/<body[\s>]/.test(avant)) continue // fragment, pas une page
  const apres = appliquer(avant, famille)
  if (apres === avant) { aJour++; continue }
  if (check) { enRetard.push(rel); continue }
  fs.writeFileSync(file, apres)
  faites++
}
if (check) {
  if (enRetard.length) { console.error(`Mise en page commune absente ou ancienne : ${enRetard.length} page(s), ex. ${enRetard.slice(0, 5).join(', ')}. Lancer node scripts/inject-mise-en-page.mjs`); process.exit(1) }
  console.log(`Mise en page commune : ${aJour} page(s) à jour`)
} else {
  console.log(`Mise en page commune (v=${version()}) : ${faites} page(s) modifiée(s), ${aJour} déjà à jour`)
}
