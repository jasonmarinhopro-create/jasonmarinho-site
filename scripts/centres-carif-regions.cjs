// Export CSV officiel de la recherche des Carif-Oref, région par région (14/12/2026).
// Toute la France d'un coup est trop lourd pour le site (délai dépassé pour les premiers
// secours) : une recherche par certification et par région (paramètre « region » du
// formulaire). Écrit /tmp/carif/<certif>/<région>.csv, lus par scripts/centres-carif.mjs.
//   CERTIFS=118243,116399,87833 node scripts/centres-carif-regions.cjs
const puppeteer = require('puppeteer-core')
const fs = require('fs')
const REGIONS = ['Auvergne-Rhône-Alpes', 'Bourgogne-Franche-Comté', 'Bretagne', 'Centre-Val de Loire', 'Corse', 'Grand-Est', 'Hauts-de-France', 'Île-de-France', 'Normandie', 'Nouvelle-Aquitaine', 'Occitanie', 'Pays-de-la-Loire', "Provence-Alpes-Côte d'Azur"]
const CERTIFS = (process.env.CERTIFS || '118243').split(',').filter(Boolean)
const attendre = ms => new Promise(r => setTimeout(r, ms))

async function exporter(b, certif, region) {
  const dossier = `/tmp/carif/${certif}`
  const dl = `${dossier}/dl-${Date.now()}`
  fs.mkdirSync(dl, { recursive: true })
  const p = await b.newPage()
  p.setDefaultTimeout(240000)
  const cdp = await p.target().createCDPSession()
  await cdp.send('Page.setDownloadBehavior', { behavior: 'allow', downloadPath: dl })
  const url = `https://www.intercariforef.org/outils/recherche-offreinfo/formations/?certifinfo=${certif}&region=${encodeURIComponent(region)}`
  try {
    await p.goto(url, { waitUntil: 'domcontentloaded', timeout: 240000 })
    await attendre(8000)
    const total = await p.evaluate(() => (document.body.innerText.match(/(\d[\d\s]*)\s+sessions?/) || [])[1] || '0')
    const ok = await p.evaluate(() => { const e = [...document.querySelectorAll('a, button')].find(x => /exporter en csv/i.test(x.innerText)); if (e) { e.click(); return true } return false })
    let csv = null
    for (let i = 0; ok && i < 120 && !csv; i++) {
      await attendre(1000)
      const f = fs.readdirSync(dl).find(n => /\.csv$/i.test(n))
      if (f) csv = fs.readFileSync(`${dl}/${f}`)
    }
    if (csv) fs.writeFileSync(`${dossier}/${region.replace(/[^\p{L}-]+/gu, '_')}.csv`, csv)
    console.log(`${certif} ${region} : ${total.replace(/\s/g, '')} session(s) annoncée(s), export ${csv ? 'ok' : 'absent'}`)
  } catch (e) {
    console.log(`${certif} ${region} : échec (${String(e).slice(0, 80)})`)
  } finally { await p.close() }
}

;(async () => {
  const b = await puppeteer.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox'], protocolTimeout: 400000 })
  for (const c of CERTIFS) for (const r of REGIONS) { await exporter(b, c, r); await attendre(3000) }
  await b.close()
})().catch(e => { console.error('Navigateur :', String(e).slice(0, 200)); process.exit(1) })
