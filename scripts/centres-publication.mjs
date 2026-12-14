// Fichier de publication des centres de formation (14/12/2026) : tiré du relevé
// (hygiene-centres.json, permis-centres.json, notes-google.json, draaf/index.json,
// produits par le workflow « Centres de formation »). Ne garde que les organismes
// confirmés (SIRET unique), sans les formateurs à leur nom ni les lignes « à vérifier »,
// et applique la règle de Jason : mis en avant = 4,5/5 et 10 avis au moins ; si une
// région en a moins de 5, 4/5 minimum.
//   node scripts/centres-publication.mjs [dossier du relevé]
import { readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const SRC = process.argv[2] || path.join(ROOT, 'data/centres-formation')
const lire = f => JSON.parse(readFileSync(path.join(SRC, f), 'utf8'))
const hyg = lire('hygiene-centres.json'), permis = lire('permis-centres.json'), notes = lire('notes-google.json').notes
let index = { regions: {} }
try { index = lire('draaf-index.json') } catch { try { index = lire('draaf/index.json') } catch { /* sans libellés */ } }
const regionsGeo = JSON.parse(readFileSync(path.join(ROOT, 'scripts/data/geo/regions.json'), 'utf8'))
const slug = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
const decode = s => (s || '').replace(/&amp;/g, '&').replace(/&ecirc;/g, 'ê').replace(/&eacute;/g, 'é').replace(/&egrave;/g, 'è').replace(/&deg;/g, '°').replace(/&oelig;/g, 'œ').replace(/&ndash;|&mdash;/g, '-').replace(/&rsquo;|&#8217;/g, '’').replace(/&nbsp;/g, ' ').replace(/&[a-z]+;/g, '')
const MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre']
function dateDe(url, texte) {
  const lue = DATES_LUES[decodeURIComponent(url).split('/').pop()]
  if (lue) return lue
  const t = decode(texte)
  const m0 = t.match(/(\d{2})\/(\d{2})\/(20\d\d)/)
  if (m0 && +m0[2] >= 1 && +m0[2] <= 12) return `${+m0[1] === 1 ? '1er' : +m0[1]} ${MOIS[+m0[2] - 1]} ${m0[3]}`
  const m1 = t.match(/(\d{1,2})(?:er)?\s+(janvier|f[ée]vrier|mars|avril|mai|juin|juillet|ao[uû]t|septembre|octobre|novembre|d[ée]cembre)\s+(20\d\d)/i)
  if (m1) return `${m1[1]} ${m1[2].toLowerCase()} ${m1[3]}`.replace(/^1 /, '1er ')
  const u = decodeURIComponent(url)
  const m2 = u.match(/(20\d\d)[-_]?(\d\d)[-_]?(\d\d)/) || u.match(/(\d\d)[-_.](\d\d)[-_.](20\d\d)/)
  if (m2) { const [a, mo, j] = m2[1].length === 4 ? [m2[1], m2[2], m2[3]] : [m2[3], m2[2], m2[1]]; if (+mo >= 1 && +mo <= 12 && +j >= 1 && +j <= 31) return `${+j === 1 ? '1er' : +j} ${MOIS[+mo - 1]} ${a}` }
  return null
}
const libelles = new Map()
// Dates lues à la main dans l'arrêté quand l'en-tête gardé ne les contient pas
// (Grand Est : arrêté préfectoral n° 2026/277, « Fait à Metz, le 28 juillet 2026 », lu le 14/12/2026)
const DATES_LUES = { 'arreteprefectoral2026_277.pdf': '28 juillet 2026' }
// Libellé du lien, puis en-tête de l'arrêté (« Fait à Metz, le 28 juillet 2026 », « Lempdes, le 11 FEV. 2026 »)
const ABR = { JANV: 'janvier', FEV: 'février', FÉV: 'février', MARS: 'mars', AVR: 'avril', MAI: 'mai', JUIN: 'juin', JUIL: 'juillet', AOUT: 'août', AOÛT: 'août', SEPT: 'septembre', OCT: 'octobre', NOV: 'novembre', DEC: 'décembre', DÉC: 'décembre' }
for (const x of Object.values(index.regions || {})) for (const d of x.documents || []) {
  let t = `${d.texte || ''} ${(d.entete || []).filter(l => /mise à jour/i.test(l)).join(' ')}`
  for (const l of d.entete || []) {
    const m = l.replace(/(\d)\s(\d)\b/, '$1$2').match(/\ble\s*\{?(\d{1,2})(?:er)?\s+([A-Za-zÀ-ÿ]+)\.?\s+(20\d\d)/i)
    if (m) { const mois = ABR[m[2].toUpperCase()] || m[2].toLowerCase(); t = `${t} ${m[1]} ${mois} ${m[3]}`; break }
  }
  libelles.set(d.url, t)
}
// Formateurs indépendants inscrits à leur nom sans civilité (repérés à la relecture du 14/12/2026) :
// comme les « Monsieur / Madame », pas de publication sans l'accord de Jason. Identifiés par SIRET.
const PERSONNES = new Set(['81113896500025', '52104022000035', '90943651100028', '53076921500027', '32826156500027'])
const appliquer = rows => {
  const fort = rows.filter(r => r.note >= 4.5 && r.avis >= 10)
  const regle = fort.length >= 5 ? '4,5 et 10 avis' : '4 minimum'
  for (const r of rows) r.mis_en_avant = fort.length >= 5 ? (r.note >= 4.5 && r.avis >= 10) : (r.note != null && r.note >= 4)
  return regle
}
const note = cle => { const g = notes[cle]; return g && g.note != null ? { note: g.note, avis: g.avis || 0, fiche_google: g.fiche || null } : { note: null, avis: 0, fiche_google: null } }

const sortie = { releve: hyg.releve, notes_releve: Object.values(notes).map(n => n.releve).filter(Boolean).sort().pop() || null, sources_generales: { liste_of: hyg.source_of, carif: permis.source, certification: permis.certification }, regions: {} }
for (const rg of regionsGeo) {
  const s = slug(rg.nom)
  const h = hyg.regions[s] || { centres: [] }
  const centres = h.centres.filter(c => !c.personne_physique && !PERSONNES.has(c.siret)).map(c => {
    const src = c.source || h.source?.url || null
    const dep = c.code_postal.startsWith('97') ? c.code_postal.slice(0, 3) : c.code_postal.startsWith('20') ? (Number(c.code_postal) < 20200 ? '2A' : '2B') : c.code_postal.slice(0, 2)
    return { nom: c.nom, siret: c.siret, adresse: c.adresse, code_postal: c.code_postal, ville: c.ville, departement: dep, source: src, source_date: src ? dateDe(src, libelles.get(src) || h.source?.intitule) : null, ...note(c.siret) }
  })
  const regleH = appliquer(centres)
  const sources = [...new Set(centres.map(c => c.source).filter(Boolean))].map(u => ({ url: u, date: dateDe(u, libelles.get(u) || ''), page: h.source?.page || null }))
  const deps = new Set(rg.deps)
  const orgPermis = permis.organismes.filter(o => !o.personne_physique && !PERSONNES.has(o.siret) && o.lieux.some(l => deps.has(l.departement))).map(o => ({ nom: o.nom_officiel || o.nom, nom_catalogue: o.nom, villes: o.lieux.filter(l => deps.has(l.departement)).map(l => l.ville).filter(Boolean), sessions: o.sessions, fiche: o.formations[0]?.fiche || permis.source.url, ...note(o.siret || `permis:${o.nom}`) }))
  appliquer(orgPermis)
  sortie.regions[s] = { code: rg.code, nom: rg.nom, deps: rg.deps, regle: regleH, hygiene: centres.sort((a, b) => (b.mis_en_avant - a.mis_en_avant) || ((b.note || 0) - (a.note || 0)) || (b.avis - a.avis) || a.nom.localeCompare(b.nom)), sources_hygiene: sources, page_draaf: h.source?.page || null, permis: orgPermis }
}
writeFileSync(path.join(ROOT, 'data/centres-formation/publication.json'), JSON.stringify(sortie, null, 2) + '\n')
for (const [s, r] of Object.entries(sortie.regions)) console.log(`${s} : ${r.hygiene.length} hygiène (${r.hygiene.filter(c => c.mis_en_avant).length} en avant), ${r.permis.length} permis, sources ${r.sources_hygiene.map(x => x.date).join(' / ')}`)
