// Ouvre la recherche publique des Carif-Oref (offres de la certification 87833,
// « Permis d'exploitation pour les loueurs de chambres d'hôtes ») dans Chrome sans
// interface, parcourt les pages de résultats et écrit la liste des fiches d'offre
// dans /tmp/centres-permis-offres.json (lue par scripts/centres-permis.mjs).
// Les résultats sont chargés en JavaScript : un simple téléchargement ne les voit pas.
const puppeteer = require('puppeteer-core')
const fs = require('fs')
const URL0 = 'https://www.intercariforef.org/outils/recherche-offreinfo/formations/?certifinfo=87833'

async function main() {
  const b = await puppeteer.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox'] })
  const p = await b.newPage()
  const xhr = []
  p.on('response', r => {
    const u = r.url()
    if (/api|offre|recherche|json/i.test(u) && !/\.(js|css|png|svg|woff2?)(\?|$)/.test(u)) xhr.push(`${r.status()} ${u.slice(0, 200)}`)
  })
  await p.goto(URL0, { waitUntil: 'networkidle2', timeout: 90000 })
  const offres = new Map()
  for (let page = 1; page <= 40; page++) {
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
  fs.writeFileSync('/tmp/centres-permis-offres.json', JSON.stringify({ offres: [...offres.values()], xhr: xhr.slice(0, 40), texte }, null, 2))
  console.log(`Navigateur : ${offres.size} fiche(s) d'offre trouvée(s), ${xhr.length} appel(s) réseau notés`)
  await b.close()
}

main().catch(e => { console.error('Navigateur :', String(e).slice(0, 200)); process.exit(1) })
