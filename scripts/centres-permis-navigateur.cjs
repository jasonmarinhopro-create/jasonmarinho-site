// Ouvre la recherche publique des Carif-Oref (offres de la certification 87833,
// « Permis d'exploitation pour les loueurs de chambres d'hôtes ») dans Chrome sans
// interface, parcourt les pages de résultats et écrit la liste des fiches d'offre
// dans /tmp/centres-permis-offres.json (lue par scripts/centres-permis.mjs).
// Les résultats sont chargés en JavaScript : un simple téléchargement ne les voit pas.
const puppeteer = require('puppeteer-core')
const fs = require('fs')
// CERTIF : numéro Certif Info (87833 permis chambres d'hôtes par défaut, 118243 premiers secours citoyen)
const CERTIF = process.env.CERTIF || '87833'
const SORTIE = process.env.SORTIE || '/tmp/centres-permis'
const URL0 = `https://www.intercariforef.org/outils/recherche-offreinfo/formations/?certifinfo=${CERTIF}`

async function main() {
  const b = await puppeteer.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox'], protocolTimeout: 400000 })
  const p = await b.newPage()
  const xhr = []
  p.on('response', r => {
    const u = r.url()
    if (/api|offre|recherche|json/i.test(u) && !/\.(js|css|png|svg|woff2?)(\?|$)/.test(u)) xhr.push(`${r.status()} ${u.slice(0, 200)}`)
  })
  p.setDefaultTimeout(240000)
  if (process.env.FORMULAIRE) {
    // Exploration : champs du formulaire de recherche (pour filtrer par région)
    await p.goto('https://www.intercariforef.org/outils/recherche-offreinfo/formations/', { waitUntil: 'domcontentloaded', timeout: 240000 })
    await new Promise(r => setTimeout(r, 8000))
    const champs = await p.$$eval('form input, form select', es => es.map(e => ({ tag: e.tagName, name: e.name, type: e.type, options: e.tagName === 'SELECT' ? [...e.options].slice(0, 40).map(o => `${o.value}=${o.textContent.trim()}`) : undefined })))
    fs.writeFileSync(`${SORTIE}-formulaire.json`, JSON.stringify({ url: p.url(), champs }, null, 2))
    console.log(`Navigateur : ${champs.length} champ(s) de formulaire`)
    await b.close()
    return
  }
  await p.goto(URL0, { waitUntil: 'domcontentloaded', timeout: 240000 })
  await new Promise(r => setTimeout(r, 15000))
  const offres = new Map()
  for (let page = 1; page <= (process.env.PAGES ? Number(process.env.PAGES) : 40); page++) {
    await new Promise(r => setTimeout(r, 2500))
    const liens = await p.$$eval('a[href]', as => as.map(a => ({ url: a.href, texte: a.innerText.trim().replace(/\s+/g, ' ') })))
    const avant = offres.size
    for (const l of liens) if (/\/formation-[\w-]+\.html/.test(l.url)) offres.set(l.url.split('#')[0], l)
    // Page suivante : lien ou bouton « Suivant »
    const suivant = await p.$$('a[rel="next"], a[aria-label*="uivant"], li.pager__item--next a, button[aria-label*="uivant"]')
    if (!suivant.length || offres.size === avant) break
    await Promise.all([p.waitForNetworkIdle({ timeout: 30000 }).catch(() => null), suivant[0].click()])
  }
  const texte = (await p.evaluate(() => document.body.innerText)).split('\n').filter(Boolean).slice(0, 80)
  // Export officiel de la recherche (bouton « Exporter en CSV ») : toutes les sessions d'un coup
  await p.goto(URL0, { waitUntil: 'domcontentloaded', timeout: 240000 })
  await new Promise(r => setTimeout(r, 15000))
  const dl = `${SORTIE}-export`
  fs.mkdirSync(dl, { recursive: true })
  const cdp = await p.target().createCDPSession()
  await cdp.send('Page.setDownloadBehavior', { behavior: 'allow', downloadPath: dl })
  const bouton = (await p.$$('a, button')).length ? await p.evaluateHandle(() => [...document.querySelectorAll('a, button')].find(e => /exporter en csv/i.test(e.innerText))) : null
  let csv = null
  if (bouton && (await bouton.evaluate(e => !!e))) {
    await bouton.evaluate(e => e.click())
    for (let i = 0; i < 180 && !csv; i++) {
      await new Promise(r => setTimeout(r, 1000))
      const f = fs.readdirSync(dl).find(n => /\.csv$/i.test(n))
      if (f && !/crdownload/.test(f)) csv = fs.readFileSync(`${dl}/${f}`)
    }
  }
  if (csv) fs.writeFileSync(`${SORTIE}-export.csv`, csv)
  fs.writeFileSync(`${SORTIE}-offres.json`, JSON.stringify({ offres: [...offres.values()], xhr: xhr.slice(0, 40), texte, export_csv: csv ? csv.toString().split('\n').length : 0 }, null, 2))
  console.log(`Navigateur : ${offres.size} fiche(s) d'offre trouvée(s), export CSV : ${csv ? csv.toString().split('\n').length + ' ligne(s)' : 'absent'}`)
  await b.close()
}

main().catch(e => { console.error('Navigateur :', String(e).slice(0, 200)); process.exit(1) })
