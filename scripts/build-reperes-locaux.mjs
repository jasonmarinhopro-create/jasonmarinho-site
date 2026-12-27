#!/usr/bin/env node
// Repères locaux des pages de ville (22/12/2026, méthode : docs/claude/contenu-local-pages-ville.md).
//
// Relève, pour chaque ville française du registre qui a des pages pros, trois
// jeux de données publics et officiels, par commune :
//  - dureté de l'eau du robinet (Hub'Eau, contrôle sanitaire des ARS, titre hydrotimétrique en °f) ;
//  - normales climatiques 1991-2020 de la station Météo-France la plus proche
//    qui publie la donnée (fiches climatologiques : jours de gel, jours de pluie, ensoleillement) ;
//  - risques naturels et arrêtés de catastrophe naturelle (Géorisques).
// Écrit scripts/data/reperes-locaux.json, lu par scripts/inject-reperes-locaux.mjs.
//
// Usage : node scripts/build-reperes-locaux.mjs [--seul=lyon,paris]
// En cas d'erreur réseau sur une ville : la ville garde ses données précédentes
// (jamais d'état vide publié sur erreur, règle du projet).
import fs from 'node:fs'
import { VILLES } from './data/registre-geo.mjs'

const OUT = new URL('./data/reperes-locaux.json', import.meta.url)
const seul = (process.argv.find(a => a.startsWith('--seul=')) || '').slice(7).split(',').filter(Boolean)
const MOIS = 12
const sleep = ms => new Promise(r => setTimeout(r, ms))

async function get(url, { text = false } = {}) {
  for (let i = 0; i < 4; i++) {
    try {
      const r = await fetch(url, { cache: 'no-store', headers: { 'User-Agent': 'guidhote-reperes/1.0' } })
      if (r.status >= 500 || r.status === 429) throw new Error('HTTP ' + r.status)
      if (!r.ok && r.status !== 206) return null
      return text ? await r.text() : await r.json()
    } catch (e) {
      if (i === 3) throw e
      await sleep(1500 * (i + 1))
    }
  }
}

// Communes à arrondissements : Hub'Eau publie les mesures par arrondissement.
const ARRONDISSEMENTS = {
  75056: Array.from({ length: 20 }, (_, i) => String(75101 + i)),
  69123: Array.from({ length: 9 }, (_, i) => String(69381 + i)),
  13055: Array.from({ length: 16 }, (_, i) => String(13201 + i)),
}

const median = a => { const s = [...a].sort((x, y) => x - y); const m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2 }
const r1 = x => Math.round(x * 10) / 10

async function eau(insee) {
  // Fenêtre de 4 ans : Hub'Eau publie avec plusieurs mois de retard et certaines communes
  // n'ont que quelques mesures par an.
  const depuis = new Date(Date.now() - 4 * 365 * 864e5).toISOString().slice(0, 10)
  const codes = [insee, ...(ARRONDISSEMENTS[insee] || [])]
  let vals = [], derniere = '', premiere = '9999', distrib = new Set()
  for (const c of codes) {
    const d = await get(`https://hubeau.eaufrance.fr/api/v1/qualite_eau_potable/resultats_dis?code_commune=${c}&code_parametre=1345&date_min_prelevement=${depuis}&size=500&fields=resultat_numerique,date_prelevement,nom_distributeur`)
    await sleep(250)
    for (const x of d?.data || []) {
      if (typeof x.resultat_numerique !== 'number') continue
      vals.push(x.resultat_numerique)
      if (x.date_prelevement > derniere) derniere = x.date_prelevement
      if (x.date_prelevement < premiere) premiere = x.date_prelevement
      if (x.nom_distributeur) distrib.add(x.nom_distributeur)
    }
    if (vals.length >= 20 && c !== insee) break
  }
  if (vals.length < 3) return null
  return { med: r1(median(vals)), min: r1(Math.min(...vals)), max: r1(Math.max(...vals)), n: vals.length, premiere: premiere.slice(0, 10), derniere: derniere.slice(0, 10) }
}

// Fiches climatologiques Météo-France
let STATIONS
async function stations() {
  if (!STATIONS) {
    const g = await get('https://meteofrance.s3.sbg.io.cloud.ovh.net/data/synchro_ftp/REF_STATION/liste_fiches_clim.geojson')
    STATIONS = g.features.map(f => ({ num: f.properties.num, nom: f.properties.nom, lon: f.geometry.coordinates[0], lat: f.geometry.coordinates[1] }))
  }
  return STATIONS
}
const km = (a, b) => {
  const R = 6371, t = Math.PI / 180
  const dl = (b.lat - a.lat) * t, dg = (b.lon - a.lon) * t
  const h = Math.sin(dl / 2) ** 2 + Math.cos(a.lat * t) * Math.cos(b.lat * t) * Math.sin(dg / 2) ** 2
  return 2 * R * Math.asin(Math.sqrt(h))
}
const ficheCache = new Map()
async function fiche(num) {
  if (ficheCache.has(num)) return ficheCache.get(num)
  const t = await get(`https://meteofrance.s3.sbg.io.cloud.ovh.net/data/synchro_ftp/REF_STATION/FICHECLIM_${num}.data`, { text: true })
  await sleep(200)
  const f = t ? parseFiche(t) : null
  ficheCache.set(num, f)
  return f
}
function ligne(lines, i) {
  const cells = lines[i].split(';').slice(1, 14).map(s => s.trim())
  if (cells.length < 13) return null
  return cells.map(s => (s === '.' ? 0 : s === '' ? NaN : Number(s)))
}
function parseFiche(t) {
  const L = t.replace(/\r/g, '').split('\n')
  const out = {}
  const tete = L.find(l => /Indicatif/.test(l)) || ''
  out.station = (tete.split('Indicatif')[0] || '').replace(/;/g, '').trim()
  out.periode = (L.find(l => /^Statistiques/.test(l)) || '').match(/\d{4}-\d{4}/)?.[0] || ''
  for (let i = 0; i < L.length; i++) {
    const l = L[i]
    if (/^Tn <=\s+0°C/.test(l)) out.gel = ligne(L, i)
    if (/^Rr >=\s+1 mm/.test(l)) out.pluie = ligne(L, i)
    if (/^Durée d'insolation/.test(l)) out.insol = ligne(L, i + 1)
  }
  for (const k of ['gel', 'pluie', 'insol']) if (out[k] && out[k].some(Number.isNaN)) delete out[k]
  return out
}
// Au-delà de 25 km, la station ne représente plus la ville (côte et arrière-pays, altitude).
const RAYON_KM = 25
async function climat(centre) {
  const st = (await stations()).map(s => ({ ...s, d: km(centre, s) })).filter(s => s.d <= RAYON_KM).sort((a, b) => a.d - b.d).slice(0, 10)
  const res = {}
  for (const s of st) {
    const f = await fiche(s.num)
    if (!f || f.periode !== '1991-2020') continue
    const base = { station: f.station, num: s.num, km: Math.round(s.d) }
    if (!res.gel && f.gel && f.pluie) res.gel = { ...base, gel: f.gel, pluie: f.pluie }
    if (!res.insol && f.insol) res.insol = { ...base, insol: f.insol }
    if (res.gel && res.insol) break
  }
  return Object.keys(res).length ? res : null
}

async function risques(insee) {
  const r = await get(`https://georisques.gouv.fr/api/v1/gaspar/risques?code_insee=${insee}`)
  await sleep(250)
  const liste = (r?.data?.[0]?.risques_detail || []).map(x => x.libelle_risque_long)
  const s = await get(`https://georisques.gouv.fr/api/v1/zonage_sismique?code_insee=${insee}`)
  await sleep(250)
  const cat = await get(`https://georisques.gouv.fr/api/v1/gaspar/catnat?code_insee=${insee}&page_size=500`)
  await sleep(250)
  const types = {}
  for (const a of cat?.data || []) types[a.libelle_risque_jo] = (types[a.libelle_risque_jo] || 0) + 1
  if (!r && !s && !cat) return null
  return { liste, sismique: s?.data?.[0]?.zone_sismicite || null, catnat: cat?.results ?? (cat?.data || []).length, types }
}

const prev = (() => { try { return JSON.parse(fs.readFileSync(OUT, 'utf8')) } catch { return { villes: {} } } })()
const villes = VILLES.filter(v => v.insee && v.pages?.some(p => ['menage', 'photographe', 'depannage'].includes(p)))
  .filter(v => !seul.length || seul.includes(v.slug))
const out = { ...prev, releve: new Date().toISOString().slice(0, 10), villes: { ...(prev.villes || {}) } }
let ok = 0, ko = 0
for (const v of villes) {
  try {
    const g = await get(`https://geo.api.gouv.fr/communes/${v.insee}?fields=centre`)
    const [lon, lat] = g?.centre?.coordinates || []
    const e = { nom: v.nom, insee: v.insee }
    e.eau = await eau(v.insee)
    e.climat = lat ? await climat({ lat, lon }) : null
    // Géorisques en maintenance (28/12/2026) : l'eau et la météo sont gardées, les risques reviennent au prochain passage
    try { e.risques = await risques(v.insee) } catch { e.risques = prev.villes?.[v.slug]?.risques || null; console.log(`${v.slug} : Géorisques indisponible`) }
    out.villes[v.slug] = e
    ok++
    console.log(`${v.slug} eau=${e.eau ? e.eau.med : '-'} gel=${e.climat?.gel ? 'oui' : '-'} soleil=${e.climat?.insol ? 'oui' : '-'} catnat=${e.risques?.catnat ?? '-'}`)
  } catch (err) {
    ko++
    console.log(`${v.slug} erreur, données précédentes gardées`)
  }
}
if (!ok) { console.error('Aucune ville relevée : fichier inchangé'); process.exit(1) }
fs.writeFileSync(OUT, JSON.stringify(out, null, 1) + '\n')
console.log(`Villes relevées : ${ok}, en erreur : ${ko}`)
