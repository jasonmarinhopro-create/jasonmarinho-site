/* node construire.cjs <dossier de sortie> : pages, PDF et captures. */
const fs = require('fs'), path = require('path'), { chromium } = require('playwright'), { spawn } = require('child_process')
const S = path.resolve(process.argv[2]), seul = process.argv[3]; fs.mkdirSync(S, { recursive: true })
const pages = { rapport: './rapport.cjs', vente: './vente.cjs', analyse: './analyse.cjs', admin: './admin.cjs' }
;(async () => {
  for (const [k, f] of Object.entries(pages)) if (fs.existsSync(path.join(__dirname, f)) && (!seul || seul === k)) fs.writeFileSync(path.join(S, k + '.html'), require(f).html)
  const srv = spawn('node', [path.join(__dirname, 'serveur.cjs'), S], { stdio: 'inherit' }); await new Promise(r => setTimeout(r, 500))
  const b = await chromium.launch()
  try {
    for (const k of Object.keys(pages)) {
      if ((seul && seul !== k) || !fs.existsSync(path.join(S, k + '.html'))) continue
      if (k === 'rapport') { const p = await b.newPage(); await p.goto('http://localhost:4173/m/rapport.html', { waitUntil: 'networkidle' }); await p.evaluate(() => document.fonts.ready)
        console.log('débordement', await p.$$eval('.p', x => x.map(s => { const f = s.querySelector('footer').getBoundingClientRect().top; return Math.round(f - Math.max(...[...s.children].filter(c => c.tagName !== 'FOOTER').map(c => c.getBoundingClientRect().bottom))) })))
        await p.pdf({ path: path.join(S, 'exemple-rapport-refonte.pdf'), preferCSSPageSize: true, printBackground: true }); await p.close(); continue }
      for (const [nom, w, h] of [['ordinateur', 1366, 860], ['telephone', 390, 844]]) {
        const c = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, isMobile: w < 500, reducedMotion: 'reduce' }), p = await c.newPage()
        p.on('pageerror', x => console.log(k, nom, 'ERREUR', x.message))
        await p.goto('http://localhost:4173/m/' + k + '.html', { waitUntil: 'networkidle' }); await p.evaluate(() => document.fonts.ready)
        if (require(pages[k]).avant) await require(pages[k]).avant(p)
        await p.waitForTimeout(500)
        console.log(k, nom, 'largeur', await p.evaluate(() => document.documentElement.scrollWidth), '/', w)
        await p.screenshot({ path: path.join(S, `${k}-${nom}.png`), fullPage: true }); await c.close()
      }
    }
  } finally { await b.close(); srv.kill() }
})()
