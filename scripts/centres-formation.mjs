// Relevé des centres de formation pour /formations-obligatoires-hote (14/12/2026).
// Lancé par le workflow « Centres de formation » : l'environnement de Claude ne
// joint ni opendata.caissedesdepots.fr, ni data.gouv.fr, ni les préfectures.
// Données publiques seulement (organismes, formations, lieux), écrites dans
// data/centres-formation/. Le journal du workflow n'affiche que des nombres.
//   node scripts/centres-formation.mjs explorer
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

const res = mode === 'explorer' ? await explorer() : null
if (!res) { console.error(`Mode inconnu : ${mode}`); process.exit(1) }

const nbJeux = res.cdc.jeux?.length ?? 0
const nbDg = Object.values(res.datagouv).reduce((n, l) => n + l.length, 0)
console.log(`Jeux Caisse des Dépôts : ${nbJeux}, jeux data.gouv.fr : ${nbDg}, erreurs : ${res.erreurs.length}`)
if (aBlanc) { console.log('À blanc : rien d\'écrit'); process.exit(0) }
// Jamais d'état vide publié sur erreur : on échoue et on garde l'existant
if (!nbJeux && !nbDg) { console.error('Aucune donnée lue, rien d\'écrit'); process.exit(1) }
mkdirSync(OUT, { recursive: true })
writeFileSync(path.join(OUT, `${mode}.json`), JSON.stringify(res, null, 2) + '\n')
console.log(`Écrit data/centres-formation/${mode}.json`)
