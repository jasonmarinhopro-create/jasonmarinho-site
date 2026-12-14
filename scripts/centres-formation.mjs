// Relevé des centres de formation pour /formations-obligatoires-hote (14/12/2026).
// Lancé par le workflow « Centres de formation » : l'environnement de Claude ne
// joint ni opendata.caissedesdepots.fr, ni data.gouv.fr, ni les préfectures.
// Données publiques seulement (organismes, formations, lieux), écrites dans
// data/centres-formation/. Le journal du workflow n'affiche que des nombres.
//   node scripts/centres-formation.mjs explorer
//   node scripts/centres-formation.mjs catalogue  (offre Mon Compte Formation + prix réellement payés)
//   node scripts/centres-formation.mjs --a-blanc explorer   (sans réseau, pour tester)
import { writeFileSync, mkdirSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const OUT = path.join(ROOT, 'data/centres-formation')
const args = process.argv.slice(2)
const aBlanc = args.includes('--a-blanc')
const mode = args.filter(a => !a.startsWith('--'))[0] || 'explorer'

const CDC = 'https://opendata.caissedesdepots.fr/api/explore/v2.1'
const DATAGOUV = 'https://www.data.gouv.fr/api/1'
const pause = ms => new Promise(r => setTimeout(r, ms))

// Délai entre requêtes, nouveaux essais sur 5xx et erreurs réseau (règle du projet)
async function get(url) {
  if (aBlanc) return { status: 0, text: 'à blanc' }
  for (let essai = 1; essai <= 4; essai++) {
    await pause(400)
    try {
      const r = await fetch(url, { headers: { accept: 'application/json' }, cache: 'no-store' })
      const t = await r.text()
      if (r.status >= 500 && essai < 4) { await pause(1500 * essai); continue }
      try { return { status: r.status, json: JSON.parse(t) } } catch { return { status: r.status, text: t.slice(0, 300) } }
    } catch (e) {
      if (essai === 4) return { status: 0, text: String(e).slice(0, 200) }
      await pause(1500 * essai)
    }
  }
}

// Recherches qui décrivent les formations du guide
const SUJETS = {
  permis: ['permis d\'exploitation chambres d\'hôtes', 'loueurs de chambres d\'hôtes', 'permis d\'exploitation'],
  hygiene: ['hygiène alimentaire restauration commerciale', 'HACCP'],
  secours: ['premiers secours citoyen', 'PSC1', 'prévention et secours civiques'],
  hote: ['chambres d\'hôtes', 'gîte'],
}

async function explorer() {
  const out = { releve: new Date().toISOString().slice(0, 10), mode, cdc: {}, datagouv: {}, erreurs: [] }

  // 1. Jeux de la Caisse des Dépôts qui parlent de formation (catalogue CPF)
  const cat = await get(`${CDC}/catalog/datasets?limit=50&where=${encodeURIComponent('"formation"')}`)
  if (cat.status !== 200) out.erreurs.push(`cdc catalogue : ${cat.status} ${cat.text ?? ''}`)
  const jeux = (cat.json?.results ?? []).map(d => ({ id: d.dataset_id, titre: d.metas?.default?.title, modifie: d.metas?.default?.modified, lignes: d.metas?.default?.records_count, champs: (d.fields ?? []).map(f => `${f.name} (${f.label})`) }))
  out.cdc.jeux = jeux

  // 2. Pour chaque jeu qui ressemble au catalogue des formations : exemples par sujet
  const cibles = jeux.filter(j => /catalogue|formation/i.test(`${j.id} ${j.titre}`)).slice(0, 4)
  for (const j of cibles) {
    out.cdc[j.id] = {}
    for (const [sujet, termes] of Object.entries(SUJETS)) {
      for (const t of termes) {
        const r = await get(`${CDC}/catalog/datasets/${j.id}/records?limit=5&where=${encodeURIComponent(`"${t}"`)}`)
        if (r.status !== 200) { out.erreurs.push(`${j.id} ${t} : ${r.status} ${(r.text ?? JSON.stringify(r.json ?? '')).slice(0, 200)}`); continue }
        out.cdc[j.id][`${sujet} | ${t}`] = { total: r.json.total_count, exemples: r.json.results }
      }
    }
  }

  // 3. data.gouv.fr : jeux utiles (catalogue CPF, organismes de formation, ROFHYA, permis)
  for (const q of ['catalogue formations CPF', 'liste publique des organismes de formation', 'ROFHYA hygiène alimentaire', 'organismes agréés permis d\'exploitation', 'premiers secours organismes habilités']) {
    const r = await get(`${DATAGOUV}/datasets/?page_size=8&q=${encodeURIComponent(q)}`)
    if (r.status !== 200) { out.erreurs.push(`datagouv ${q} : ${r.status}`); continue }
    out.datagouv[q] = (r.json.data ?? []).map(d => ({ id: d.id, titre: d.title, org: d.organization?.name, modifie: d.last_modified, ressources: (d.resources ?? []).slice(0, 6).map(x => ({ titre: x.title, format: x.format, url: x.url })) }))
  }
  return out
}


// Offre de formation Mon Compte Formation (Caisse des Dépôts, Licence Ouverte) :
// une ligne par formation et par département, avec organisme, SIRET, heures, frais.
const OFFRE = 'moncompteformation_catalogueformation'
const ENGAGEES = 'moncompteformation_formations_engagees'
const CHOIX = [
  ['permis', /permis d.exploitation/i, ['"permis d\'exploitation"', '"chambres d\'hôtes"', '"chambres d\'hotes"']],
  ['hygiene', /hygi[eè]ne alimentaire|restauration commerciale/i, ['"hygiène alimentaire"', '"restauration commerciale"']],
  ['secours', /premiers secours|secours civiques|psc/i, ['"premiers secours"', '"secours civiques"', '"PSC1"']],
]
const CHAMPS = ['nom_of', 'siret', 'code_departement', 'nom_departement', 'code_region', 'nom_region', 'numero_formation', 'intitule_formation',
  'intitule_certification', 'code_inventaire', 'code_rncp', 'nombre_heures_total_min', 'nombre_heures_total_max', 'frais_ttc_tot_min',
  'frais_ttc_tot_max', 'frais_ttc_tot_mean', 'nb_session_active', 'nb_session_a_distance', 'date_extract']
const q = s => encodeURIComponent(s)
const litt = s => `"${s.replace(/\\/g, '\\\\').replace(/"/g, '\\"')}"`

async function catalogue() {
  const meta = await get(`${CDC}/catalog/datasets/${OFFRE}`)
  const out = { releve: new Date().toISOString().slice(0, 10), mode, source: { jeu: OFFRE, modifie: meta.json?.metas?.default?.modified ?? null, url: `https://opendata.caissedesdepots.fr/explore/dataset/${OFFRE}/` }, certifications: {}, offres: {}, prix_payes: {}, erreurs: [] }
  for (const [sujet, re, termes] of CHOIX) {
    // 1. Certifications trouvées par la recherche, avec leur nombre d'offres
    const certs = new Map()
    for (const t of termes) {
      const r = await get(`${CDC}/catalog/datasets/${OFFRE}/records?where=${q(t)}&select=${q('intitule_certification, code_inventaire, code_rncp, count(*) as n')}&group_by=${q('intitule_certification, code_inventaire, code_rncp')}&limit=100`)
      if (r.status !== 200) { out.erreurs.push(`${sujet} ${t} : ${r.status} ${(r.text ?? JSON.stringify(r.json ?? '')).slice(0, 200)}`); continue }
      for (const c of r.json.results ?? []) certs.set(`${c.intitule_certification}|${c.code_inventaire ?? ''}|${c.code_rncp ?? ''}`, c)
    }
    const toutes = [...certs.values()].sort((a, b) => b.n - a.n)
    const gardees = toutes.filter(c => re.test(c.intitule_certification ?? ''))
    out.certifications[sujet] = { trouvees: toutes, gardees: gardees.map(c => c.intitule_certification) }
    // 2. Toutes les offres des certifications gardées
    out.offres[sujet] = []
    for (const c of gardees) {
      const r = await get(`${CDC}/catalog/datasets/${OFFRE}/exports/json?where=${q(`intitule_certification = ${litt(c.intitule_certification)}`)}&select=${q(CHAMPS.join(', '))}`)
      if (r.status !== 200 || !Array.isArray(r.json)) { out.erreurs.push(`${sujet} export ${c.intitule_certification} : ${r.status}`); continue }
      out.offres[sujet].push(...r.json)
    }
    // 3. Prix réellement payés (formations engagées), par certification et par année
    out.prix_payes[sujet] = []
    for (const c of gardees) {
      const r = await get(`${CDC}/catalog/datasets/${ENGAGEES}/records?where=${q(`intitule_certification = ${litt(c.intitule_certification)}`)}&select=${q('annee_validation, sum(nb_dossiers) as dossiers, sum(montant_engage) as montant, avg(duree_moyenne) as duree')}&group_by=annee_validation&limit=20`)
      if (r.status !== 200) { out.erreurs.push(`${sujet} prix ${c.intitule_certification} : ${r.status} ${(r.text ?? JSON.stringify(r.json ?? '')).slice(0, 200)}`); continue }
      out.prix_payes[sujet].push({ certification: c.intitule_certification, par_annee: r.json.results ?? [] })
    }
  }
  return out
}

// Intitulés exacts des certifications, recherchés sur le seul champ intitule_certification
async function certifs() {
  const out = { releve: new Date().toISOString().slice(0, 10), mode, essais: {}, erreurs: [] }
  const mots = ['exploitation', 'hygiène', 'hygiene', 'secours', 'HACCP', 'chambres', 'hôtes', 'licence']
  const formes = m => [`intitule_certification like "%${m}%"`, `search(intitule_certification, "${m}")`, `intitule_certification like "*${m}*"`]
  for (const jeu of [OFFRE, ENGAGEES]) {
    for (const m of mots) {
      for (const w of formes(m)) {
        const r = await get(`${CDC}/catalog/datasets/${jeu}/records?where=${q(w)}&select=${q('intitule_certification, count(*) as n')}&group_by=intitule_certification&order_by=${q('n desc')}&limit=60`)
        const cle = `${jeu} | ${w}`
        if (r.status !== 200) { out.essais[cle] = `erreur ${r.status} ${(r.text ?? JSON.stringify(r.json ?? '')).slice(0, 160)}`; continue }
        out.essais[cle] = (r.json.results ?? []).map(x => `${x.n} | ${x.intitule_certification}`)
      }
    }
  }
  return out
}

const res = mode === 'certifs' ? await certifs() : mode === 'explorer' ? await explorer() : mode === 'catalogue' ? await catalogue() : null
if (!res) { console.error(`Mode inconnu : ${mode}`); process.exit(1) }

const nbJeux = mode === 'explorer' ? (res.cdc.jeux?.length ?? 0) : mode === 'certifs' ? Object.values(res.essais).filter(Array.isArray).length : Object.values(res.offres).reduce((n, l) => n + l.length, 0)
const nbDg = mode === 'explorer' ? Object.values(res.datagouv).reduce((n, l) => n + l.length, 0) : 0
if (mode === 'explorer') console.log(`Jeux Caisse des Dépôts : ${nbJeux}, jeux data.gouv.fr : ${nbDg}, erreurs : ${res.erreurs.length}`)
else if (mode === 'certifs') console.log(`Essais réussis : ${nbJeux} sur ${Object.keys(res.essais).length}`)
else console.log(`Offres : ${Object.entries(res.offres).map(([k, l]) => `${k} ${l.length}`).join(', ')}, erreurs : ${res.erreurs.length}`)
if (aBlanc) { console.log('À blanc : rien d\'écrit'); process.exit(0) }
// Jamais d'état vide publié sur erreur : on échoue et on garde l'existant
if (!nbJeux && !nbDg) { console.error('Aucune donnée lue, rien d\'écrit'); process.exit(1) }
mkdirSync(OUT, { recursive: true })
writeFileSync(path.join(OUT, `${mode}.json`), JSON.stringify(res, null, 2) + '\n')
console.log(`Écrit data/centres-formation/${mode}.json`)
