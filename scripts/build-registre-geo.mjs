#!/usr/bin/env node
// Registre géographique : contrôle et copie pour l'app (étape 2 de la feuille
// de route « géographie, pied de page et fil d'Ariane », 09/11/2026).
//
//   node scripts/build-registre-geo.mjs           → contrôle + écrit la copie de l'app
//   node scripts/build-registre-geo.mjs --check   → contrôle seulement, échoue si la
//                                                   copie de l'app n'est pas à jour
//
// Contrôles : chaque ville du registre a ses pages sur le disque, son code
// INSEE désigne bien la ville, CITIES de footer.js (textes du pied de page,
// jusqu'à l'étape 4) a les mêmes villes et les mêmes noms, et chaque étude de
// revenus de /services/simulateurs est rattachée à une ville. Depuis l'étape 3
// (09/11/2026), l'app, les fiches, VILLES_INTERNATIONAL, les villes voisines
// et les suggestions lisent le registre directement.
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { villesRegistre, regionsRegistre } from './lib/registre-geo.mjs'
import { PAYS, LES_4 } from './data/registre-geo.mjs'
import { loadCities } from './verifier-villes.mjs'
import { normNom, departements, regions as regionsIgn } from './lib/secteur.mjs'
import { COMMUNES } from './lib/taxe-officielle.mjs'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const APP_FILE = path.join(ROOT, 'jason-app', 'lib', 'geo', 'registre.ts')
const COMMUNES_FILE = path.join(ROOT, 'jason-app', 'lib', 'geo', 'communes.json')
const read = p => fs.readFileSync(path.join(ROOT, p), 'utf8')
const pageExists = url => fs.existsSync(path.join(ROOT, url.slice(1), 'index.html'))

export function checkRegistre() {
  const villes = villesRegistre()
  const problems = []
  const bySlug = new Map(villes.map(v => [v.slug, v]))

  // 1. Toutes les pages annoncées existent
  for (const v of villes) {
    for (const [kind, url] of Object.entries(v.pages)) {
      if (!pageExists(url)) problems.push(`${v.slug} : page ${kind} absente (${url})`)
    }
  }

  // 1 bis. Le code INSEE désigne bien la ville : le nom IGN (sans article,
  // parfois plus long : « Chamonix-Mont-Blanc », « Baule-Escoublac ») commence
  // par le nom du registre sans son article
  const norm = s => normNom(s).replace(/^(la|le|les|l) /, '')
  // Stations connues sous un autre nom que leur commune
  const NOMS_USUELS = { 'alpe-d-huez': 'huez' }
  for (const v of villes.filter(x => x.pays === 'FR')) {
    if (NOMS_USUELS[v.slug] === norm(v.communeIgn)) continue
    if (!norm(v.communeIgn).startsWith(norm(v.nom).split(' ')[0])) problems.push(`${v.slug} : le code ${v.insee} est « ${v.communeIgn} » pour l'IGN, pas « ${v.nom} »`)
  }

  // 2. CITIES (footer.js) = villes françaises à 4 pages, mêmes noms
  const cities = loadCities()
  const reseau = villes.filter(v => LES_4.every(k => v.pages[k]))
  for (const c of cities) {
    const v = bySlug.get(c.slug)
    if (!v) { problems.push(`${c.slug} : dans CITIES (footer.js) mais pas dans le registre`); continue }
    if (!LES_4.every(k => v.pages[k])) problems.push(`${c.slug} : dans CITIES mais sans ses 4 pages dans le registre`)
    if (v.nom !== c.name) problems.push(`${c.slug} : nom « ${v.nom} » dans le registre, « ${c.name} » dans CITIES`)
  }
  for (const v of reseau) if (!cities.some(c => c.slug === v.slug)) problems.push(`${v.slug} : 4 pages dans le registre mais absente de CITIES`)

  // 4. Toutes les études de revenus de /services/simulateurs sont rattachées à une ville
  const etudes = fs.readdirSync(path.join(ROOT, 'services/simulateurs/revenus-lcd')).filter(d => pageExists(`/services/simulateurs/revenus-lcd/${d}`))
  const rattachees = new Set(villes.map(v => v.pages.revenus).filter(Boolean).map(u => u.split('/').pop()))
  for (const d of etudes) if (!rattachees.has(d)) problems.push(`/services/simulateurs/revenus-lcd/${d} : étude de revenus sans ville dans le registre`)

  // 5. Taxe de séjour officielle : libellés DELTA (« STRASBOURG VILLE ») propres
  // à la base de la DGFiP, gardés dans COMMUNES, mais pour des villes du registre
  for (const slug of Object.keys(COMMUNES)) {
    if (bySlug.get(slug)?.pays !== 'FR') problems.push(`${slug} : dans COMMUNES (taxe-officielle.mjs) mais pas ville française du registre`)
  }

  return { villes, problems }
}

/** Copie TypeScript du registre pour l'app (données seulement) */
export function appSource(villes = villesRegistre()) {
  const rows = villes.map(v => ({
    slug: v.slug, nom: v.nom, pays: v.pays,
    departement: v.departement?.code ?? null,
    region: v.region?.code ?? null,
    province: v.province,
    pages: v.pages,
  }))
  const deps = {}
  for (const v of villes) if (v.departement) deps[v.departement.code] = { nom: v.departement.nom, region: v.region.code }
  const regions = Object.fromEntries(regionsRegistre().map(r => [r.code, r.nom]))
  const j = x => JSON.stringify(x)
  return `// Fichier généré par scripts/build-registre-geo.mjs depuis scripts/data/registre-geo.mjs
// (registre géographique unique, 09/11/2026). Ne pas modifier à la main :
// changer le registre puis relancer le script. Test : registre.test.ts.

export type PaysCode = ${Object.keys(PAYS).map(k => `'${k}'`).join(' | ')}
export type PageKind = 'photographe' | 'menage' | 'depannage' | 'hote' | 'revenus'

export interface VilleGeo {
  slug: string
  nom: string
  pays: PaysCode
  /** Code du département (France) */
  departement: string | null
  /** Code INSEE de la région (France) */
  region: string | null
  /** Province ou région hors de France, quand elle compte (Québec) */
  province: string | null
  pages: Partial<Record<PageKind, string>>
}

export const PAYS_GEO: Record<PaysCode, string> = ${j(PAYS)}

/** Régions françaises qui ont au moins une ville sur le site (code INSEE → nom) */
export const REGIONS_GEO: Record<string, string> = ${j(regions)}

/** Départements qui ont au moins une ville sur le site (code → nom, région) */
export const DEPARTEMENTS_GEO: Record<string, { nom: string; region: string }> = ${j(deps)}

export const VILLES_GEO: VilleGeo[] = [
${rows.map(r => `  ${j(r)},`).join('\n')}
]
`
}

/**
 * Index des communes pour l'app (étape 6, 09/11/2026) : retrouver le
 * département et la région de n'importe quelle ville saisie (fiche d'un pro,
 * demande), même sans page. Lu côté serveur seulement (lib/geo/localiser.ts).
 * Noms normalisés comme normNom (sans article de tête), séparés par « | ».
 */
export function communesSource() {
  const deps = departements()
  const regs = regionsIgn()
  const regionOf = new Map(regs.flatMap(r => r.deps.map(d => [d, r.code])))
  const norm = s => normNom(s).replace(/^(la|le|les|l) /, '')
  const communes = {}
  for (const d of deps) {
    const f = path.join(ROOT, 'scripts', 'data', 'geo', 'communes', `${d.code}.json`)
    if (!fs.existsSync(f)) continue
    communes[d.code] = [...new Set(JSON.parse(fs.readFileSync(f, 'utf8')).map(c => norm(c[1])))].sort().join('|')
  }
  return JSON.stringify({
    source: 'IGN Admin Express 2018 (Licence Ouverte), scripts/data/geo, via scripts/build-registre-geo.mjs',
    departements: Object.fromEntries(deps.map(d => [d.code, [d.nom, regionOf.get(d.code)]])),
    regions: Object.fromEntries(regs.map(r => [r.code, r.nom])),
    communes,
  }) + '\n'
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const { villes, problems } = checkRegistre()
  const src = appSource(villes)
  const current = fs.existsSync(APP_FILE) ? fs.readFileSync(APP_FILE, 'utf8') : ''
  const communes = communesSource()
  const currentCommunes = fs.existsSync(COMMUNES_FILE) ? fs.readFileSync(COMMUNES_FILE, 'utf8') : ''
  if (process.argv.includes('--check')) {
    if (currentCommunes !== communes) problems.push('jason-app/lib/geo/communes.json pas à jour : lancer node scripts/build-registre-geo.mjs')
  } else if (currentCommunes !== communes) {
    fs.writeFileSync(COMMUNES_FILE, communes)
    console.log('Index des communes écrit : jason-app/lib/geo/communes.json')
  }
  if (process.argv.includes('--check')) {
    if (current !== src) problems.push('jason-app/lib/geo/registre.ts pas à jour : lancer node scripts/build-registre-geo.mjs')
  } else if (current !== src) {
    fs.mkdirSync(path.dirname(APP_FILE), { recursive: true })
    fs.writeFileSync(APP_FILE, src)
    console.log('Copie de l\'app écrite : jason-app/lib/geo/registre.ts')
  }
  const fr = villes.filter(v => v.pays === 'FR')
  console.log(`Registre : ${villes.length} villes (${fr.length} en France, ${villes.length - fr.length} hors de France), ${regionsRegistre().length} régions, ${new Set(fr.map(v => v.departement.code)).size} départements`)
  if (problems.length) {
    for (const p of problems) console.log(`::error::${p}`)
    process.exit(1)
  }
  console.log('Registre cohérent avec les pages et les listes existantes.')
}
