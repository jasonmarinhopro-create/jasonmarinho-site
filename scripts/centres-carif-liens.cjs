// Relève les liens réels des fiches formation sur la page de résultats des Carif-Oref
// (les adresses construites à la main renvoient vers la recherche). Par certification et
// par région : toutes les pages de résultats, chaque lien avec le texte de sa carte
// (intitulé, organisme, ville). Écrit data/centres-formation/carif-liens-<certif>.json (14/12/2026).
const puppeteer = require('puppeteer-core')
const fs = require('fs')
const REGIONS = ['Auvergne-Rhône-Alpes', 'Bourgogne-Franche-Comté', 'Bretagne', 'Centre-Val de Loire', 'Corse', 'Grand-Est', 'Hauts-de-France', 'Île-de-France', 'Normandie', 'Nouvelle-Aquitaine', 'Occitanie', 'Pays-de-la-Loire', "Provence-Alpes-Côte d'Azur"]
const CERTIFS = (process.env.CERTIFS || '87833').split(',').filter(Boolean)
const SEULE = process.env.REGION || ''
const attendre = ms => new Promise(r => setTimeout(r, ms))
;(async () => {
  const b = await puppeteer.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox'], protocolTimeout: 300000 })
  const p = await b.newPage()
  p.setDefaultTimeout(240000)
  for (const c of CERTIFS) {
    const out = []
    let diag = null
    for (const region of REGIONS.filter(r => !SEULE || r === SEULE)) {
      try {
        await p.goto(`https://www.intercariforef.org/outils/recherche-offreinfo/formations/?certifinfo=${c}&region=${encodeURIComponent(region)}`, { waitUntil: 'domcontentloaded' })
        for (let i = 0; i < 60; i++) { await attendre(2000); if (await p.evaluate(() => /\d+\s+sessions?/.test(document.body.innerText))) break }
        await attendre(3000)
        if (!diag) diag = { region, hrefs: await p.evaluate(() => [...new Set([...document.querySelectorAll('a[href]')].map(a => a.getAttribute('href')))].filter(h => /formation|offre|session/i.test(h)).slice(0, 60)), texte: await p.evaluate(() => document.body.innerText.slice(0, 3000)) }
        let n = 0
        for (let page = 1; page <= 60; page++) {
          const r = await p.evaluate(() => {
            const liens = [...document.querySelectorAll('a[href]')].filter(a => /formation-[^/]+\.html|\/formations\/[^?]+\/[^?]+/.test(a.getAttribute('href')))
            const cartes = liens.map(a => { const card = a.closest('li, article, .card, .result, div[class*="result"], div[class*="card"]') || a.parentElement; return { url: a.href, lien: a.innerText.trim().slice(0, 150), carte: (card?.innerText || '').replace(/\s+/g, ' ').trim().slice(0, 400) } })
            const suivant = [...document.querySelectorAll('a, button')].find(x => /suivant|next|›|»/i.test((x.innerText || x.getAttribute('aria-label') || '').trim()) && !x.disabled && !x.classList.contains('disabled'))
            return { cartes, suivant: !!suivant, html: document.querySelector('main')?.innerHTML.slice(0, 3000) || document.body.innerHTML.slice(0, 3000) }
          })
          const neuves = r.cartes.filter(x => !out.some(o => o.url === x.url))
          neuves.forEach(x => out.push({ ...x, region }))
          n += neuves.length
          if (!r.suivant || !neuves.length) break
          await p.evaluate(() => { const s = [...document.querySelectorAll('a, button')].find(x => /suivant|next|›|»/i.test((x.innerText || x.getAttribute('aria-label') || '').trim())); s && s.click() })
          await attendre(4000)
        }
        console.log(`${c} ${region} : ${n} lien(s)`)
      } catch (e) { console.log(`${c} ${region} : échec`) }
    }
    fs.writeFileSync(`data/centres-formation/carif-liens-${c}.json`, JSON.stringify({ releve: new Date().toISOString().slice(0, 10), diag, liens: out }, null, 2) + '\n')
  }
  await b.close()
})().catch(e => { console.error('Navigateur :', String(e).slice(0, 200)); process.exit(1) })
