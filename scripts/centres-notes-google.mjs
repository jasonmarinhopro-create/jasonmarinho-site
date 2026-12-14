// Notes Google des centres de formation confirmés (14/12/2026, accord de Jason
// pour ~170 appels une seule fois, puis seulement les nouveaux centres).
// Un appel Places « searchText » par centre (SKU text_search_enterprise, celui de
// l'import de contacts : note et nombre d'avis sont des champs Enterprise),
// réservé AVANT l'appel par le compteur mensuel en base (google_places_take,
// plafond 900, comme takePlacesCall de l'app). Refus ou compteur illisible :
// arrêt, aucun appel. Une note n'est gardée que si la fiche Google a le même
// code postal et un nom concordant. Personnes physiques : pas d'appel.
// Écrit data/centres-formation/notes-google.json. Journal : nombres seulement.
//   node scripts/centres-notes-google.mjs [--max=170] [--a-blanc]
import { readFileSync, writeFileSync, existsSync } from 'node:fs'

// ARRÊTÉ le 14/12/2026 (Jason) : les conditions de Google Maps Platform n'autorisent à garder
// que le place_id ; plus de notes Google pour les centres. Le script refuse de tourner.
console.error('Notes Google des centres arrêtées (conditions de Google Maps) : rien fait'); process.exit(1)
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const DIR = path.join(ROOT, 'data/centres-formation')
const OUT = path.join(DIR, 'notes-google.json')
const args = process.argv.slice(2)
const aBlanc = args.includes('--a-blanc')
const MAX = Number((args.find(a => a.startsWith('--max=')) || '--max=170').slice(6))
const SKU = 'text_search_enterprise', PLAFOND = 900
const { GOOGLE_PLACES_API_KEY: CLE, NEXT_PUBLIC_SUPABASE_URL: SB, SUPABASE_SERVICE_ROLE_KEY: SRK } = process.env

const mois = () => { const p = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Los_Angeles', year: 'numeric', month: '2-digit' }).formatToParts(new Date()); return `${p.find(x => x.type === 'year').value}-${p.find(x => x.type === 'month').value}` }
const norm = s => (s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase().replace(/[^A-Z0-9]+/g, ' ').trim()
const VIDES = new Set(['SAS', 'SARL', 'SA', 'EURL', 'SASU', 'ASSOCIATION', 'FORMATION', 'FORMATIONS', 'CENTRE', 'DE', 'DES', 'DU', 'LA', 'LE', 'LES', 'ET', 'EN', 'AU', 'AUX'])
const mots = s => norm(s).split(' ').filter(m => m.length >= 3 && !VIDES.has(m))
const pause = ms => new Promise(r => setTimeout(r, ms))

async function reserver() {
  const r = await fetch(`${SB}/rest/v1/rpc/google_places_take`, { method: 'POST', cache: 'no-store', headers: { apikey: SRK, Authorization: `Bearer ${SRK}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ p_month: mois(), p_sku: SKU, p_limit: PLAFOND }) })
  if (!r.ok) throw new Error(`Compteur Google indisponible (HTTP ${r.status}) : arrêt sans appel`)
  return (await r.json()) === true
}
async function chercher(c) {
  for (let essai = 1; essai <= 3; essai++) {
    const r = await fetch('https://places.googleapis.com/v1/places:searchText', { method: 'POST', cache: 'no-store', headers: { 'Content-Type': 'application/json', 'X-Goog-Api-Key': CLE, 'X-Goog-FieldMask': 'places.id,places.displayName,places.formattedAddress,places.rating,places.userRatingCount,places.googleMapsUri,places.websiteUri' }, body: JSON.stringify({ textQuery: `${c.nom} ${c.adresse} ${c.code_postal} ${c.ville}`.replace(/\s+/g, ' ').trim(), languageCode: 'fr', regionCode: 'FR', pageSize: 3 }) })
    if (r.ok) return (await r.json()).places ?? []
    if (r.status < 500) throw new Error(`Places HTTP ${r.status}`)
    await pause(2000 * essai)
  }
  return []
}

const centres = JSON.parse(readFileSync(path.join(DIR, 'hygiene-centres.json'), 'utf8'))
const ancien = existsSync(OUT) ? JSON.parse(readFileSync(OUT, 'utf8')) : { notes: {} }
const notes = { ...ancien.notes }
const hygiene = Object.values(centres.regions).flatMap(x => x.centres).filter(c => !c.personne_physique).map(c => ({ ...c, cle: c.siret }))
// Organismes du permis d'exploitation (catalogue Carif-Oref) : clé SIRET si connu, sinon le nom ; recherche par nom et première ville
const permisF = path.join(DIR, 'permis-centres.json')
const permis = existsSync(permisF) ? JSON.parse(readFileSync(permisF, 'utf8')).organismes.filter(o => !o.personne_physique).map(o => { const l = o.lieux.find(x => x.ville) || {}; return { nom: o.nom_officiel || o.nom, adresse: '', code_postal: '', departement: l.departement, ville: l.ville || '', cle: o.siret || `permis:${o.nom}` } }) : []
const aFaire = [...permis, ...hygiene].filter((c, i, a) => a.findIndex(x => x.cle === c.cle) === i && !notes[c.cle])
console.log(`Centres à noter : ${aFaire.length} (plafond de ce passage : ${MAX})`)
if (aBlanc) process.exit(0)
if (!CLE || !SB || !SRK) { console.error('Clés absentes : arrêt sans appel'); process.exit(1) }

let appels = 0, trouves = 0, refus = false
for (const c of aFaire.slice(0, MAX)) {
  if (!(await reserver())) { refus = true; break }
  appels++
  const places = await chercher(c)
  const mc = mots(c.nom)
  const bon = places.find(p => (c.code_postal ? (p.formattedAddress || '').includes(c.code_postal) : new RegExp(`\\b${c.departement}\\d{3}\\b`).test(p.formattedAddress || '')) && mc.length && mc.filter(m => new Set(mots(p.displayName?.text)).has(m)).length / mc.length >= 0.5)
  notes[c.cle] = bon
    ? { nom_google: bon.displayName?.text ?? null, note: bon.rating ?? null, avis: bon.userRatingCount ?? 0, fiche: bon.googleMapsUri ?? null, site: bon.websiteUri ?? null, place_id: bon.id, releve: new Date().toISOString().slice(0, 10) }
    : { note: null, avis: 0, introuvable: true, releve: new Date().toISOString().slice(0, 10) }
  if (bon) trouves++
  await pause(300)
}
// Jamais d'état vide publié sur erreur : on ne réécrit que si quelque chose a été ajouté
if (appels) writeFileSync(OUT, JSON.stringify({ releve: new Date().toISOString().slice(0, 10), source: 'Google Places (searchText), fiche Google de chaque centre', notes }, null, 2) + '\n')
console.log(`Appels Google : ${appels}, fiches retrouvées : ${trouves}${refus ? ', plafond du mois atteint : arrêt' : ''}`)
