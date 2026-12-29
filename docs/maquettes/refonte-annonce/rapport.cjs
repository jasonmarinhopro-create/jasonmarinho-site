/* Ajouter « creation » à la fin : même logement, annonce créée de zéro (exemple-creation-annonce.pdf).
   Exemple public de la refonte : le VRAI rapport de l'app (Rapport.tsx), rempli avec l'annonce fictive.
   node docs/maquettes/refonte-annonce/rapport.cjs <dossier>   (NODE_PATH=$(npm root -g), port 4173 libre)
   Sort le PDF, une image par page (pdftoppm) ; copier ensuite dans img/refonte/. */
const path = require('path'), fs = require('fs'), { spawn, execFileSync } = require('child_process'), { chromium } = require('playwright')
const racine = path.resolve(__dirname, '../../..'), app = path.join(racine, 'jason-app'), S = path.resolve(process.argv[2]); fs.mkdirSync(S, { recursive: true })
const D = require('./donnees.cjs'), CR = process.argv[3] === 'creation', donnees = CR ? D.creation : D.rapport, nom = CR ? 'creation' : 'refonte'
const entree = `import { renderToStaticMarkup } from 'react-dom/server'
import Rapport from '@/app/refonte/[token]/Rapport'
import { RF_CSS } from '@/app/refonte/css'
import { lireBrouillon, notes } from '@/lib/refonte/regles'
export const css = RF_CSS
export const rendre = x => { const l = lireBrouillon(x.b, x.photos.length); if (l.erreurs.length) throw new Error(l.erreurs.join(' / ')); const n = notes(x.r, x.photos, l.b); return { n: [n.avant.score, n.apres.score], html: renderToStaticMarkup(<Rapport {...x} b={l.b} />) } }`
;(async () => {
  const js = path.join(S, 'rapport-app.cjs')
  await require(path.join(app, 'node_modules/esbuild')).build({ stdin: { contents: entree, resolveDir: app, loader: 'tsx' }, bundle: true, platform: 'node', format: 'cjs', jsx: 'automatic', alias: { '@': app }, outfile: js, logLevel: 'error', plugins: [{ name: 'actions', setup: x => { x.onResolve({ filter: /actions$/ }, () => ({ path: 'actions', namespace: 'vide' })); x.onLoad({ filter: /.*/, namespace: 'vide' }, () => ({ contents: 'export const demanderRemboursement = null, feuVert = null' })) } }] })
  const { css, rendre } = require(js), { html, n } = rendre(donnees)
  console.log('notes', n.join(' puis '))
  fs.writeFileSync(path.join(S, 'rapport.html'), `<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8"><title>Exemple de ${nom} d'annonce Airbnb, Guidhôte</title><link rel="stylesheet" href="/fonts/site-fonts.css"><style>:root{--font-fraunces:'Fraunces';--font-outfit:'Outfit'}body{margin:0}${css}</style></head><body><main class="rf"><div class="rf-w">${html.replaceAll('https://guidhote.fr/', '/')}</div></main></body></html>`)
  const srv = spawn('node', [path.join(__dirname, 'serveur.cjs'), S], { stdio: 'inherit' }); await new Promise(r => setTimeout(r, 500))
  const b = await chromium.launch()
  try {
    const p = await b.newPage(); await p.goto('http://localhost:4173/m/rapport.html', { waitUntil: 'networkidle' }); await p.evaluate(() => document.fonts.ready)
    const pdf = path.join(S, `exemple-${nom}-annonce.pdf`); await p.pdf({ path: pdf, preferCSSPageSize: true, printBackground: true })
    execFileSync('pdftoppm', ['-r', '110', '-png', pdf, path.join(S, 'p')])
    for (const w of [1280, 390]) { await p.setViewportSize({ width: w, height: 900 }); console.log(w, 'largeur', await p.evaluate(() => document.documentElement.scrollWidth)); await p.screenshot({ path: path.join(S, `web-${w}.png`), fullPage: true }) }
  } finally { await b.close(); srv.kill() }
})()
