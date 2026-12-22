// Miniatures YouTube (22/12/2026) : node scripts/youtube/miniature/rendu.cjs <sortie> modele-1 [modele-2…]
// Calques 3D : rendu3d.py (Blender, pip bpy) ; Jason détouré : detourer.py (BiRefNet, modèle des releases danielgatis/rembg).
const { chromium } = require('playwright'), path = require('path')
;(async () => {
  const [sortie, ...noms] = process.argv.slice(2)
  const b = await chromium.launch({ args: ['--allow-file-access-from-files'] })
  const p = await b.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1.5 })
  for (const n of noms) { await p.goto('file://' + path.join(__dirname, `${n}.html`), { waitUntil: 'networkidle' }); await p.evaluate(() => document.fonts.ready); await p.screenshot({ path: path.join(sortie, `${n}.jpg`), type: 'jpeg', quality: 92 }) }
  await b.close()
})()
