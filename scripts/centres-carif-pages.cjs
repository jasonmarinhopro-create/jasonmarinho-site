// Vérifie dans un vrai navigateur l'adresse publique d'une formation de chaque organisme
// relevé aux Carif-Oref (le site renvoie les simples requêtes vers la recherche) et lit le
// site de l'organisme sur la page (14/12/2026). Met à jour data/centres-formation/carif-*.json.
// Journal : nombres seulement.
const puppeteer = require('puppeteer-core')
const fs = require('fs')
const CERTIFS = (process.env.CERTIFS || '118243,116399,87833').split(',').filter(Boolean)
const attendre = ms => new Promise(r => setTimeout(r, ms))
const slug = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[’']/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
const jour = s => { const m = String(s || '').match(/(\d{2})\/(\d{2})\/(\d{4})/); return m ? `${m[3]}-${m[2]}-${m[1]}` : '' }
const auj = new Date().toISOString().slice(0, 10)

;(async () => {
  const b = await puppeteer.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox'], protocolTimeout: 120000 })
  const p = await b.newPage()
  p.setDefaultTimeout(60000)
  let exemple = null
  for (const c of CERTIFS) {
    const f = `data/centres-formation/carif-${c}.json`
    if (!fs.existsSync(f)) continue
    const d = JSON.parse(fs.readFileSync(f, 'utf8'))
    let ok = 0, sites = 0
    for (const o of d.organismes) {
      delete o.offre_url; delete o.site
      // Sessions à venir ou en cours d'abord
      const offres = [...o.offres].sort((a, b2) => (jour(b2.fin) >= auj) - (jour(a.fin) >= auj))
      for (const of of offres.slice(0, 3)) {
        const url = `https://www.intercariforef.org/formations/${slug(of.titre)}/${slug(o.nom)}/formation-${of.form}_${of.session}.html`
        try {
          await p.goto(url, { waitUntil: 'domcontentloaded' })
          await attendre(2500)
          const r = await p.evaluate(() => {
            const liens = [...document.querySelectorAll('main a[href^="http"], article a[href^="http"], .container a[href^="http"]')].map(a => ({ url: a.href, texte: (a.innerText || a.title || '').trim().slice(0, 60) }))
            return { final: location.href, h1: (document.querySelector('h1')?.innerText || '').slice(0, 120), liens }
          })
          if (!/formation-[^/]+\.html/.test(r.final) || !r.h1) continue
          o.offre_url = r.final
          o.offre_fin = jour(of.fin) || null
          const ext = r.liens.filter(l => !/intercariforef|carif|oref|linkedin|youtube|facebook|twitter|instagram|google|gouv\.fr|francecompetences|moncompteformation|lheo|qualiopi|data\.|europa\.eu|travail-emploi|onisep/i.test(l.url))
          const site = ext.find(l => /site|web|internet|www/i.test(l.texte)) || ext[0]
          if (site) { o.site = site.url; sites++ }
          if (!exemple) exemple = { url: r.final, h1: r.h1, liens: r.liens.map(l => `${l.texte} -> ${l.url.slice(0, 100)}`).slice(0, 30) }
          ok++
          break
        } catch { /* essai suivant */ }
      }
    }
    d.pages_verifiees = new Date().toISOString().slice(0, 10)
    d.exemple = exemple
    fs.writeFileSync(f, JSON.stringify(d, null, 2) + '\n')
    console.log(`${c} : ${ok}/${d.organismes.length} page(s) de formation vérifiée(s), ${sites} site(s) d'organisme`)
  }
  await b.close()
})().catch(e => { console.error('Navigateur :', String(e).slice(0, 200)); process.exit(1) })
