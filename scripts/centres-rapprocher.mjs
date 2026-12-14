// Rapproche chaque ligne des arrêtés régionaux (formation hygiène alimentaire, lus
// par scripts/centres-draaf.mjs) de la Liste publique des organismes de formation
// (ministère du Travail, data.gouv.fr, art. L.6351-7-1 du code du travail) :
// nom officiel, SIRET, adresse. Seuls les rapprochements sûrs (même code postal,
// nom concordant, un seul candidat) sont retenus ; le reste part « à vérifier ».
// Écrit data/centres-formation/hygiene-centres.json. Journal : nombres seulement.
//   node scripts/centres-rapprocher.mjs
import { readFileSync, writeFileSync, existsSync } from 'node:fs'
const TEXTES = '/tmp/centres-textes' // écrit par scripts/centres-draaf.mjs dans le même passage
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const DIR = path.join(ROOT, 'data/centres-formation')
const LISTE_OF = 'https://www.monactiviteformation.emploi.gouv.fr/mon-activite-formation/public/listePubliqueOF?format=csv'

const norm = s => (s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase().replace(/[^A-Z0-9]+/g, ' ').trim()
const VIDES = new Set(['SAS', 'SARL', 'SA', 'EURL', 'SASU', 'SCOP', 'ASSOCIATION', 'FORMATION', 'FORMATIONS', 'CENTRE', 'DE', 'DES', 'DU', 'LA', 'LE', 'LES', 'ET', 'EN', 'AU', 'AUX', 'RUE', 'AVENUE', 'BOULEVARD', 'CHEMIN', 'ROUTE', 'PLACE', 'ALLEE', 'IMPASSE', 'BIS', 'CEDEX', 'BP', 'CS', 'ZA', 'ZI', 'ZAC'])
const mots = s => norm(s).split(' ').filter(m => m.length >= 3 && !VIDES.has(m) && !/^\d+$/.test(m))

// 1. Liste publique des OF (CSV, séparateur « ; »)
async function telecharger() {
  for (let essai = 1; essai <= 4; essai++) {
    try {
      const r = await fetch(LISTE_OF, { cache: 'no-store' })
      if (r.ok) return await r.text()
      if (r.status < 500) throw new Error(`HTTP ${r.status}`)
    } catch (e) { if (essai === 4) throw e }
    await new Promise(r => setTimeout(r, 3000 * essai))
  }
}
function parseCsv(txt) {
  const lignes = txt.split(/\r?\n/).filter(Boolean)
  const sep = (lignes[0].match(/;/g) || []).length > (lignes[0].match(/,/g) || []).length ? ';' : ','
  const coupe = l => { const out = []; let cur = '', q = false; for (const c of l) { if (c === '"') q = !q; else if (c === sep && !q) { out.push(cur); cur = '' } else cur += c } out.push(cur); return out }
  const tete = coupe(lignes[0]).map(h => h.trim())
  return { tete, rangs: lignes.slice(1).map(coupe) }
}
const { tete, rangs } = parseCsv(await telecharger())
const col = re => tete.findIndex(h => re.test(h))
const C = { nom: col(/denomination/i), siret: col(/siret/i), voie: col(/voie|adresse/i), cp: col(/code.?postal/i), ville: col(/ville|commune/i), nda: col(/numero.?declaration|nda/i), qualiopi: col(/actions.?de.?formation|qualiopi/i) }
if (C.nom < 0 || C.cp < 0) { console.error('Colonnes introuvables dans la liste publique des OF'); writeFileSync(path.join(DIR, 'liste-of-entete.json'), JSON.stringify(tete, null, 2)); process.exit(1) }
const parCp = new Map()
for (const r of rangs) { const cp = (r[C.cp] || '').trim().padStart(5, '0'); if (!parCp.has(cp)) parCp.set(cp, []); parCp.get(cp).push(r) }
console.log(`Liste publique des OF : ${rangs.length} organismes, ${parCp.size} codes postaux`)

// 2. Arrêtés régionaux les plus récents
const index = JSON.parse(readFileSync(path.join(DIR, 'draaf/index.json'), 'utf8'))
const BRUIT = /DRAAF|DRIAAF|DREETS|Adresse postale|Si[eè]ge ?:|Site (de )?[A-Z]|pr[ée]fecture|t[ée]l[ée]recours|tribunal administratif/i
const EXCLU = /decret|instruction|12_?fev|cahier|demande|engagement|gbph|guide|note_de_service|livret|bda_|diplome|scenario|annexe|presentation|protocole|gaspillage|ddcspp/i
const sortie = { releve: new Date().toISOString().slice(0, 10), source_of: { titre: 'Liste publique des organismes de formation (ministère du Travail)', url: 'https://www.data.gouv.fr/fr/datasets/582c8978c751df788ec0bb7e/' }, regions: {} }
function analyser(lignes) {
  const centres = new Map(), douteux = []
  lignes.forEach((l, i) => {
    if (BRUIT.test(l)) return
    for (const m of l.matchAll(/\b(\d{5})\b/g)) {
      const cp = m[1]
      if (!parCp.has(cp)) continue
      const zone = [lignes[i - 2] || '', lignes[i - 1] || '', l, lignes[i + 1] || '', lignes[i + 2] || ''].join(' ')
      const mz = new Set(mots(zone))
      const cands = parCp.get(cp).map(r => { const mn = mots(r[C.nom]); const ok = mn.filter(w => mz.has(w)).length; return { r, ok, part: mn.length ? ok / mn.length : 0 } }).filter(c => c.ok >= 1 && c.part >= 0.6).sort((a, b) => b.part - a.part || b.ok - a.ok)
      const siretsDistincts = new Set(cands.filter(c => c.part === cands[0]?.part && c.ok === cands[0]?.ok).map(c => c.r[C.siret]))
      if (cands.length && siretsDistincts.size === 1) {
        const r = cands[0].r, nom = r[C.nom].trim()
        if (!centres.has(r[C.siret])) centres.set(r[C.siret], { nom, siret: r[C.siret], adresse: C.voie >= 0 ? (r[C.voie] || '').trim() : '', code_postal: cp, ville: C.ville >= 0 ? (r[C.ville] || '').trim() : '', confiance: Math.round(cands[0].part * 100), personne_physique: /^(MONSIEUR|MADAME|M\.|MME)\b/i.test(nom) })
      } else if (l.trim().length > 8) douteux.push({ code_postal: cp, texte_lu: l.trim().slice(0, 140), candidats: cands.slice(0, 3).map(c => c.r[C.nom]) })
    }
  })
  return { centres, douteux }
}
let total = 0, aVerif = 0
for (const [region, x] of Object.entries(index.regions)) {
  // Toutes les listes 2026 de la région (arrêtés de publication et arrêtés modificatifs) :
  // chaque organisme garde l'arrêté qui l'autorise, le plus récent d'abord.
  const eligibles = (x.documents || []).filter(d => d.fichier && existsSync(path.join(TEXTES, d.fichier)) && !EXCLU.test(d.url.replace(/Recueil.*$/i, '')) && (d.recueil || /arr[eê]t|liste/i.test(`${d.url} ${d.texte}`)) && (d.lignes || 0) > 30)
  const annee = d => Math.max(0, ...(`${d.url} ${(d.entete || []).join(' ')}`.match(/20\d\d/g) || []).map(Number))
  const listes = eligibles.filter(d => annee(d) >= 2026)
  const centres = new Map(), douteux = [], modifs = []
  for (const d of (listes.length ? listes : eligibles.slice(0, 1))) {
    const r = analyser(readFileSync(path.join(TEXTES, d.fichier), 'utf8').split('\n'))
    for (const [k, v] of r.centres) if (!centres.has(k)) centres.set(k, { ...v, source: d.url, arrete: (d.entete || []).find(l => /arr[eê]t|fait [àa]|le \d/i.test(l)) || null })
    douteux.push(...r.douteux.slice(0, 80))
    modifs.push({ url: d.url, entete: (d.entete || []).slice(0, 3), organismes: r.centres.size })
  }
  if (!centres.size && !douteux.length) { sortie.regions[region] = { source: null, centres: [], a_verifier: [] }; console.log(`${region} : aucune liste lisible`); continue }
  const doc = listes[0] || eligibles[0]
  sortie.regions[region] = { source: { url: doc.url, page: doc.page, intitule: doc.texte, sha256: doc.sha256, ocr: !!doc.ocr, recueil: !!doc.recueil, entete: (doc.entete || []).slice(0, 4), listes_lues: modifs }, centres: [...centres.values()].sort((a, b) => a.code_postal.localeCompare(b.code_postal)), a_verifier: douteux }
  total += centres.size; aVerif += douteux.length
  console.log(`${region} : ${centres.size} organisme(s) retrouvé(s), ${douteux.length} ligne(s) à vérifier`)
}
// Jamais d'état vide publié sur erreur
if (!total) { console.error('Aucun organisme retrouvé, rien d\'écrit'); process.exit(1) }
writeFileSync(path.join(DIR, 'hygiene-centres.json'), JSON.stringify(sortie, null, 2) + '\n')
console.log(`Total : ${total} organisme(s) retrouvé(s), ${aVerif} ligne(s) à vérifier`)
