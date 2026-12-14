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
  // Champs du formulaire de recherche, lus dans le HTML (sans navigateur)
  const rf = await get('https://www.intercariforef.org/outils/recherche-offreinfo/formations/?certifinfo=118243')
  const formulaire = {
    statut: rf.status,
    champs: [...rf.html.matchAll(/<(select|input)\b[^>]*name="([^"]+)"[^>]*>/gi)].map(m => ({ tag: m[1], name: m[2], type: (m[0].match(/type="([^"]+)"/) || [])[1] || null, value: (m[0].match(/value="([^"]*)"/) || [])[1] || null })).slice(0, 80),
    selects: [...rf.html.matchAll(/<select\b[^>]*name="([^"]+)"[^>]*>([\s\S]*?)<\/select>/gi)].map(m => ({ name: m[1], options: [...m[2].matchAll(/<option[^>]*value="([^"]*)"[^>]*>([^<]*)/gi)].slice(0, 40).map(o => `${o[1]}=${o[2].trim()}`) })),
    totaux: texte(rf.html).filter(l => /organismes|formations|actions|sessions/i.test(l) && /\d/.test(l)).slice(0, 12),
    data_attrs: [...new Set([...rf.html.matchAll(/data-[a-z-]+="[^"]{0,80}"/gi)].map(m => m[0]))].slice(0, 60),
  }
  const ex = { formulaire, export_csv: exportCsv, navigateur: nav ? { xhr: nav.xhr, texte: nav.texte.map(rediger) } : null, outils: [], releve: new Date().toISOString().slice(0, 10), certification: CERTIF, recherche: lienRecherche?.url ?? null, premiere_page: typeof premierePage === 'undefined' ? null : premierePage, offres: offres.slice(0, 80), exemples: [] }
  for (const o of offres.slice(0, 2)) { const r = await get(o.url); ex.exemples.push({ url: o.url, statut: r.status, texte: texte(r.html).slice(0, 300).map(rediger), liens_organisme: liens(r.html, o.url).filter(l => /organisme-/.test(l.url)).slice(0, 5) }) }
  writeFileSync(path.join(DIR, 'permis-explorer.json'), JSON.stringify(ex, null, 2) + '\n')
  console.log('Écrit data/centres-formation/permis-explorer.json')
}

// ── Relevé : export officiel de la recherche (une ligne par session) ──
if (mode === 'releve') {
  const fsm = await import('node:fs')
  let brut
  try { brut = fsm.readFileSync(process.env.EXPORT || '/tmp/centres-permis-export.csv') } catch { console.error('Export CSV absent : rien d\'écrit'); process.exit(1) }
  const t0 = brut.toString('utf8')
  const t = (t0.includes('�') ? brut.toString('latin1') : t0).replace(/^﻿/, '')
  const coupe = l => { const out = []; let cur = '', q = false; for (const ch of l) { if (ch === '"') q = !q; else if (ch === ';' && !q) { out.push(cur); cur = '' } else cur += ch } out.push(cur); return out.map(x => x.trim()) }
  const lignes = t.split(/\r?\n/).filter(Boolean).map(coupe)
  const tete = lignes[0].map(h => h.normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase())
  const col = re => tete.findIndex(h => re.test(h))
  const C = { titre: col(/^INTITULE/), dep: col(/DEPARTEMENT/), ville: col(/^VILLE/), debut: col(/^DEBUT/), fin: col(/^FIN/), org: col(/ORGANISME/), form: col(/N. FORMATION/), action: col(/N. ACTION/), session: col(/N. SESSION/) }
  if (C.org < 0 || C.dep < 0) { console.error('Colonnes inattendues dans l\'export'); process.exit(1) }
  const sessions = lignes.slice(1).filter(r => r[C.org])
  // Liste publique des organismes de formation (ministère du Travail) pour le SIRET
  const norm = s => (s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase().replace(/[^A-Z0-9]+/g, ' ').trim()
  const VIDES = new Set(['SAS', 'SARL', 'SA', 'EURL', 'SASU', 'ASSOCIATION', 'FORMATION', 'FORMATIONS', 'CENTRE', 'DE', 'DES', 'DU', 'LA', 'LE', 'LES', 'ET', 'EN', 'AU', 'AUX', 'D', 'L'])
  const mots = s => norm(s).split(' ').filter(m => m.length >= 3 && !VIDES.has(m))
  let parDep = new Map()
  try {
    const r = await fetch('https://www.monactiviteformation.emploi.gouv.fr/mon-activite-formation/public/listePubliqueOF?format=csv', { cache: 'no-store' })
    const txt = await r.text()
    const ls = txt.split(/\r?\n/).filter(Boolean)
    const cut = l => { const out = []; let cur = '', q = false; for (const ch of l) { if (ch === '"') q = !q; else if (ch === ';' && !q) { out.push(cur); cur = '' } else cur += ch } out.push(cur); return out }
    const th = cut(ls[0])
    const ci = re => th.findIndex(h => re.test(h))
    const O = { nom: ci(/denomination/i), siret: ci(/siret/i), cp: ci(/code.?postal/i), ville: ci(/ville|commune/i), voie: ci(/voie|adresse/i) }
    for (const l of ls.slice(1)) { const r2 = cut(l); const cp = (r2[O.cp] || '').trim().padStart(5, '0'); const dep = cp.startsWith('97') ? cp.slice(0, 3) : cp.slice(0, 2); if (!parDep.has(dep)) parDep.set(dep, []); parDep.get(dep).push({ nom: r2[O.nom], siret: r2[O.siret], cp, ville: r2[O.ville], voie: r2[O.voie] }) }
  } catch { parDep = new Map() }
  const organismes = new Map()
  for (const r of sessions) {
    const nom = r[C.org]
    if (!organismes.has(nom)) organismes.set(nom, { nom, lieux: new Map(), formations: new Set(), sessions: 0, periodes: [] })
    const o = organismes.get(nom)
    const dep = (r[C.dep] || '').padStart(2, '0')
    o.lieux.set(`${dep}|${r[C.ville]}`, { departement: dep, ville: r[C.ville] })
    o.formations.add(r[C.form])
    o.sessions++
    o.periodes.push([r[C.debut], r[C.fin]])
    o.intitule = o.intitule || r[C.titre]
  }
  const sortie = []
  for (const o of organismes.values()) {
    const lieux = [...o.lieux.values()]
    // SIRET : même nom (au moins 60 % des mots) dans un des départements des sessions, un seul candidat
    const mn = mots(o.nom)
    const cands = lieux.flatMap(l => parDep.get(l.departement) || []).map(x => { const mx = new Set(mots(x.nom)); const ok = mn.filter(m => mx.has(m)).length; return { x, part: mn.length ? ok / mn.length : 0, inv: mx.size ? ok / mx.size : 0 } }).filter(c => c.part >= 0.6 && c.inv >= 0.5).sort((a, b) => b.part + b.inv - a.part - a.inv)
    const sirets = new Set(cands.filter(c => c.part + c.inv === (cands[0]?.part + cands[0]?.inv)).map(c => c.x.siret))
    const of = cands.length && sirets.size === 1 ? cands[0].x : null
    sortie.push({
      nom: o.nom, intitule: o.intitule, lieux, sessions: o.sessions,
      formations: [...o.formations].map(n => ({ numero: n, fiche: `https://www.intercariforef.org/outils/recherche-offreinfo/formations/?q=${encodeURIComponent(n)}` })),
      siret: of?.siret ?? null, nom_officiel: of?.nom ?? null, adresse: of ? `${of.voie || ''} ${of.cp} ${of.ville || ''}`.trim() : null,
      // Formateur à son nom : civilité, ou nom officiel de deux mots qui reprend le nom du catalogue
      personne_physique: /^(MONSIEUR|MADAME|M\.|MME)\b/i.test(of?.nom || o.nom) || (!!of && norm(of.nom).split(' ').length === 2 && norm(o.nom).split(' ').length === 2),
    })
  }
  sortie.sort((a, b) => b.sessions - a.sessions)
  fsm.writeFileSync(path.join(DIR, process.env.SORTIE_JSON || 'permis-centres.json'), JSON.stringify({ releve: new Date().toISOString().slice(0, 10), source: { titre: 'Catalogue public des Carif-Oref, recherche par certification (Certif Info n° 87833), export CSV', url: 'https://www.intercariforef.org/outils/recherche-offreinfo/formations/?certifinfo=87833' }, certification: { titre: "Permis d'exploitation pour les loueurs de chambres d'hôtes", certificateur: "Ministère de l'Intérieur", url: CERTIF }, organismes: sortie }, null, 2) + '\n')
  console.log(`${process.env.SORTIE_JSON || 'permis'} : ${sessions.length} session(s), ${sortie.length} organisme(s), ${sortie.filter(o => o.siret).length} avec SIRET`)
}
