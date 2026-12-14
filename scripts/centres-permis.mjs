// Offres « Permis d'exploitation pour les loueurs de chambres d'hôtes »
// (certification n° 87833, habilitation du ministère de l'Intérieur) déclarées
// dans le catalogue public des Carif-Oref (intercariforef.org), 14/12/2026.
// Lancé par le workflow « Centres de formation » (site non joignable depuis
// l'environnement de Claude). Données publiques d'organismes ; journal : nombres.
//   node scripts/centres-permis.mjs explorer   (structure des pages, pour écrire le relevé)
//   node scripts/centres-permis.mjs            (relevé des offres)
import { writeFileSync, mkdirSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const DIR = path.join(ROOT, 'data/centres-formation')
const CERTIF = 'https://www.intercariforef.org/formations/permis-dexploitation-pour-les-loueurs-de-chambres-dhotes/certification-87833.html'
const mode = process.argv[2] || 'releve'
const pause = ms => new Promise(r => setTimeout(r, ms))
async function get(url) {
  for (let essai = 1; essai <= 4; essai++) {
    await pause(600)
    try {
      const r = await fetch(url, { cache: 'no-store', headers: { 'user-agent': 'Mozilla/5.0 (compatible; releve-formations)' } })
      if (r.status >= 500 && essai < 4) { await pause(1500 * essai); continue }
      return { status: r.status, url: r.url, html: await r.text() }
    } catch (e) { if (essai === 4) return { status: 0, url, html: '' }; await pause(1500 * essai) }
  }
}
const decode = s => s.replace(/&amp;/g, '&').replace(/&#0?39;|&rsquo;|&#8217;/g, '’').replace(/&nbsp;/g, ' ').replace(/&eacute;/g, 'é').replace(/&egrave;/g, 'è').replace(/&agrave;/g, 'à').replace(/&ocirc;/g, 'ô').replace(/&quot;/g, '"')
const texte = html => decode(html.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/gi, ' ').replace(/<br\s*\/?>|<\/(p|div|li|h\d|tr|dt|dd|span)>/gi, '\n').replace(/<[^>]+>/g, ' ')).split('\n').map(l => l.replace(/\s+/g, ' ').trim()).filter(Boolean)
const liens = (html, base) => [...html.matchAll(/<a\b[^>]*href="([^"#]+)"[^>]*>([\s\S]*?)<\/a>/gi)].map(m => { try { return { url: new URL(decode(m[1]), base).href, texte: texte(m[2]).join(' ') } } catch { return null } }).filter(Boolean)
const rediger = s => s.replace(/[\w.+-]+@[\w-]+(\.[\w-]+)+/g, '[e-mail]').replace(/(?:\+33\s?|\b0)[1-9](?:[\s.-]?\d{2}){4}\b/g, '[tél]')

mkdirSync(DIR, { recursive: true })
const c = await get(CERTIF)
if (c.status !== 200) { console.error(`Page de la certification : HTTP ${c.status}`); process.exit(1) }
// La page de la certification renvoie vers la recherche des formations (« Rechercher les formations »)
const lienRecherche = liens(c.html, CERTIF).find(l => /rechercher les formations/i.test(l.texte))
const offresMap = new Map(), vues = new Set()
const file = lienRecherche ? [lienRecherche.url] : []
let pagesLues = 0
while (file.length && pagesLues < 30) {
  const u = file.shift()
  if (vues.has(u)) continue
  vues.add(u); pagesLues++
  const r = await get(u)
  if (r.status !== 200) continue
  for (const l of liens(r.html, u)) {
    if (/\/formation-[\w-]+\.html$/.test(l.url) && !/printable/.test(l.url)) offresMap.set(l.url, l)
    else if (/[?&](page|p|start|offset)=\d+/i.test(l.url) && l.url.split('?')[0] === u.split('?')[0] && !vues.has(l.url)) file.push(l.url)
  }
  if (pagesLues === 1) var premierePage = { url: u, statut: r.status, texte: texte(r.html).slice(0, 160).map(rediger), liens: liens(r.html, u).slice(0, 120) }
}
// Fiches trouvées par le navigateur (scripts/centres-permis-navigateur.cjs), si lancé avant
let nav = null
try { nav = JSON.parse((await import('node:fs')).readFileSync('/tmp/centres-permis-offres.json', 'utf8')); for (const o of nav.offres) offresMap.set(o.url, o) } catch { /* pas de passage navigateur */ }
const offres = [...offresMap.values()]
console.log(`Lien de recherche : ${lienRecherche ? 'trouvé' : 'absent'}, pages de résultats : ${pagesLues}, offres : ${offres.length}`)

if (mode === 'explorer') {
  const outils = []
  if (false) for (const u of ['https://api-offreinfo.intercariforef.org/docs', 'https://api-offreinfo.intercariforef.org/docs-json', 'https://api-offreinfo.intercariforef.org/openapi.json', 'https://api-offreinfo.intercariforef.org/swagger.json', 'https://api-offreinfo.intercariforef.org/docs/openapi.json']) { const r = await get(u); outils.push({ url: u, statut: r.status, brut: r.html.slice(0, 60000), texte: texte(r.html).slice(0, 140), liens: liens(r.html, u).filter(l => !/missions|collaborations|reseau\/|linkedin|youtube|contact|rss/i.test(l.url)).slice(0, 80) }) }
  let exportCsv = null
  try { const brut = (await import('node:fs')).readFileSync('/tmp/centres-permis-export.csv'); const t = brut.toString('utf8').includes('\ufffd') ? brut.toString('latin1') : brut.toString('utf8'); const l = t.split(/\r?\n/).filter(Boolean); exportCsv = { lignes: l.length, entete: l[0], exemples: l.slice(1, 4).map(rediger) } } catch { /* pas d'export */ }
  const ex = { export_csv: exportCsv, navigateur: nav ? { xhr: nav.xhr, texte: nav.texte.map(rediger) } : null, outils: [], releve: new Date().toISOString().slice(0, 10), certification: CERTIF, recherche: lienRecherche?.url ?? null, premiere_page: typeof premierePage === 'undefined' ? null : premierePage, offres: offres.slice(0, 80), exemples: [] }
  for (const o of offres.slice(0, 2)) { const r = await get(o.url); ex.exemples.push({ url: o.url, statut: r.status, texte: texte(r.html).slice(0, 300).map(rediger), liens_organisme: liens(r.html, o.url).filter(l => /organisme-/.test(l.url)).slice(0, 5) }) }
  writeFileSync(path.join(DIR, 'permis-explorer.json'), JSON.stringify(ex, null, 2) + '\n')
  console.log('Écrit data/centres-formation/permis-explorer.json')
}
