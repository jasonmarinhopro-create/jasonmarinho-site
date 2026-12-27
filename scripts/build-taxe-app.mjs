// Taux de taxe de séjour votés par commune, pour l'outil « Taxe de séjour » de
// l'app (26/12/2026) : même relevé DGFiP que les pages de ville, réduit au
// strict nécessaire. À relancer après une mise à jour du relevé :
//   node scripts/build-taxe-app.mjs
import { readFileSync, writeFileSync } from 'node:fs'
import { COMMUNES, officialGrid } from './lib/taxe-officielle.mjs'

const brut = JSON.parse(readFileSync(new URL('./data/taxe-sejour-officielle.json', import.meta.url), 'utf8'))
const DEPS = { versailles: ['Versailles', '78'], meaux: ['Meaux', '77'] }
const JOLI = { chambery: 'Chambéry', epernay: 'Épernay', etretat: 'Étretat', megeve: 'Megève', nimes: 'Nîmes', sete: 'Sète', 'clermont-ferrand': 'Clermont-Ferrand', 'les-sables-d-olonne': "Les Sables-d'Olonne", chamonix: 'Chamonix-Mont-Blanc', 'la-baule': 'La Baule-Escoublac', 'le-touquet': 'Le Touquet-Paris-Plage', sarlat: 'Sarlat-la-Canéda' }
const communes = []
for (const slug of [...Object.keys(COMMUNES), 'versailles', 'meaux']) {
  const g = officialGrid(slug)
  if (!g) { console.log('sans grille :', slug); continue }
  const [nom, dep] = DEPS[slug] ?? COMMUNES[slug][0].split('|')
  const l = g.lignes.map(x => x.tarif), n = g.lignes[4]
  // Taxes additionnelles : lues sur l'écart entre le tarif voté et le total (3 étoiles)
  const coef = Math.round((n.total / n.tarif - 1) * 100)
  communes.push({ nom: JOLI[slug] ?? nom, dep, annee: g.annee, nc: l[0], cdh: l[1], e1: l[2], e2: l[3], e3: l[4], e4: l[5], e5: l[6], plus: coef })
}
communes.sort((a, b) => a.nom.localeCompare(b.nom, 'fr'))
writeFileSync(new URL('../jason-app/lib/lcd/data/taxe-communes.json', import.meta.url), `{\n"releve": "${brut.releve}",\n"communes": [\n${communes.map(c => JSON.stringify(c)).join(',\n')}\n]\n}\n`)
console.log(communes.length, 'communes')
