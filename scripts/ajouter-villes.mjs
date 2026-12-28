#!/usr/bin/env node
// Ajoute un lot de villes à tous les fichiers de données d'un coup, puis lance
// creer-ville.mjs (pages, compteurs, sitemap, menus, images de partage…).
//   node scripts/ajouter-villes.mjs scripts/data/lots-villes/2026-12-28.json [--donnees]
// Le lot : tableau de villes { slug, nom, insee, taxe: ['Nom|dep', 'LIBELLE DELTA'],
// coords: [lat, lon], adr, occ, ann, desc, airdna, marcheSource?, usage, plafond?,
// faqPlafond?, pics, menage, photo, sources, evSources, quartiers, qPhoto, qMenage,
// cadrage?: [x, y] }. Photos : .github/photos-commons/<slug>.jpg et credits.json
// (workflow « Photos Commons », mode prendre). Tarifs : .github/taxe-trigger.
// Une ville déjà présente dans un fichier n'y est pas ajoutée deux fois.
import fs from 'node:fs'
import { execFileSync } from 'node:child_process'

const [lotFile, opt] = process.argv.slice(2)
const lot = JSON.parse(fs.readFileSync(lotFile, 'utf8'))
const cle = s => (/^[a-z]+$/.test(s) ? s : `'${s}'`)
const J = v => JSON.stringify(v)
const edit = (p, f) => { const a = fs.readFileSync(p, 'utf8'); const b = f(a); if (a !== b) fs.writeFileSync(p, b) }
const avant = (s, ancre, txt, p) => { const i = s.indexOf(ancre); if (i < 0) throw new Error(`${p} : repère « ${ancre} » introuvable`); return s.slice(0, i) + txt + s.slice(i) }

// Contrôles avant d'écrire quoi que ce soit
const taxes = JSON.parse(fs.readFileSync('scripts/data/taxe-sejour-officielle.json', 'utf8')).communes
const credits = JSON.parse(fs.readFileSync('.github/photos-commons/credits.json', 'utf8'))
const { VILLES } = await import('./data/registre-geo.mjs')
const problemes = []
// Homonymes : « valence » était déjà Valence en Espagne (28/12/2026)
for (const v of lot) {
  const deja = VILLES.find(x => x.slug === v.slug)
  const meme = VILLES.find(x => x.insee === v.insee && x.slug !== v.slug)
  if (meme) problemes.push(`${v.slug} : commune déjà en ligne sous l'adresse ${meme.slug}`)
  if (deja && deja.insee !== v.insee) problemes.push(`${v.slug} : adresse déjà prise par ${deja.nom} (${deja.pays || 'autre commune'}), choisir ${v.slug}-<département>`)
}
for (const v of lot) {
  for (const k of ['slug', 'nom', 'insee', 'taxe', 'coords', 'adr', 'occ', 'ann', 'desc', 'airdna', 'usage', 'pics', 'menage', 'photo', 'sources', 'evSources', 'quartiers', 'qPhoto', 'qMenage']) if (!v[k]?.length) problemes.push(`${v.slug} : ${k} manquant`)
  if (!(taxes[v.taxe?.[0]] || []).some(r => r.libelle_commune === v.taxe[1])) problemes.push(`${v.slug} : tarifs officiels absents (${v.taxe})`)
  if (!credits[v.slug] || !fs.existsSync(`.github/photos-commons/${v.slug}.jpg`)) problemes.push(`${v.slug} : photo absente`)
  if (/[—]/.test(J(v))) problemes.push(`${v.slug} : tiret cadratin`)
}
if (problemes.length) { console.error(problemes.join('\n')); process.exit(1) }

for (const v of lot) {
  // Ville déjà au registre pour sa seule étude de revenus (Cassis, 28/12/2026) : elle gagne ses 4 pages
  edit('scripts/data/registre-geo.mjs', s => s.replace(new RegExp(`(slug: '${v.slug}',[^\\n]*pages: )\\[\\]`), '$1LES_4'))
  const neuf = (s, motif) => !motif.test(s)
  edit('scripts/data/registre-geo.mjs', s => neuf(s, new RegExp(`slug: '${v.slug}'`)) ? avant(s, '\n  // ── France : étude de revenus seulement', `  { slug: '${v.slug}', nom: ${J(v.nom)}, insee: '${v.insee}', pages: LES_4 },\n`, 'registre-geo') : s)
  edit('footer.js', s => {
    if (!neuf(s, new RegExp(`slug: '${v.slug}'`))) return s
    const m = s.match(/\n    \{ slug: 'narbonne',[^\n]*\n/)
    const i = m.index + m[0].length
    return s.slice(0, i) + `    { slug: '${v.slug}', name: ${J(v.nom)}, adr: ${J(v.adr)}, occ: ${J(v.occ)}, ann: ${J(v.ann)}, desc: ${J(v.desc)} },\n` + s.slice(i)
  })
  edit('scripts/lib/taxe-officielle.mjs', s => neuf(s, new RegExp(`\\b${v.slug}'?: \\[`)) ? avant(s, '  besancon: [', `  ${cle(v.slug)}: [${J(v.taxe[0])}, ${J(v.taxe[1])}],\n`, 'taxe-officielle') : s)
  edit('scripts/lib/fiche-signature.mjs', s => neuf(s, new RegExp(`\\b${v.slug}'?: \\[`)) ? avant(s, '  besancon: [', `  ${cle(v.slug)}: [${v.coords.join(', ')}],\n`, 'fiche-signature') : s)
  edit('scripts/data/villes-quartiers.mjs', s => neuf(s, new RegExp(`\\n  '?${v.slug}'?: \\{`)) ? avant(s, '  besancon: {\n', `  ${cle(v.slug)}: ${J({ quartiers: v.quartiers, photo: v.qPhoto, menage: v.qMenage })},\n`, 'villes-quartiers') : s)
  edit('scripts/data/villes-local.mjs', s => {
    if (!neuf(s, new RegExp(`\\n  '?${v.slug}'?: \\{`))) return s
    const o = { ville: v.nom, usage: v.usage, plafond: v.plafond, faqPlafond: v.faqPlafond, pics: v.pics, menage: v.menage, photo: v.photo, sources: v.sources.map(([label, url]) => ({ label, url })), evSources: v.evSources.map(([label, url]) => ({ label, url })) }
    const m = { releve: v.verifie || 'décembre 2026', sources: [{ label: v.marcheSource || `AirDNA : marché de la location courte durée, ${v.nom} (annonces, occupation, prix moyen)`, url: v.airdna }] }
    return avant(s, '  besancon: {\n', `  ${cle(v.slug)}: {\n    ...ville(${JSON.stringify(o, null, 2).replace(/\n/g, '\n    ')}),\n    verifie: ${J(v.verifie || 'décembre 2026')},\n    marche: ${J(m)},\n  },\n\n`, 'villes-local')
  })
  edit('scripts/data/photos-villes.mjs', s => {
    const c = credits[v.slug]
    // Crédit déjà là : le remplacer, puisque l'image change aussi
    s = s.replace(new RegExp(`\\n  "${v.slug}": \\{[^}]*\\},`), '')
    return avant(s, '  "besancon": {\n', `  "${v.slug}": ${JSON.stringify({ page: c.page, auteur: c.auteur, licence: c.licence }, null, 4).replace(/\n}$/, '\n  }')},\n`, 'photos-villes')
  })
  // Deux formats de photo : vignette 560 x 700, bandeau 1440 x 576, cadrés sur le sujet
  const [x, y] = v.cadrage || [0.5, 0.5]
  const src = `.github/photos-commons/${v.slug}.jpg`
  const [w, h] = execFileSync('identify', ['-format', '%w %h', src]).toString().split(' ').map(Number)
  for (const [dir, W, H] of [['img/villes', 560, 700], ['img/villes/large', 1440, 576]]) {
    const k = Math.max(W / w, H / h), rw = Math.ceil(w * k), rh = Math.ceil(h * k)
    execFileSync('convert', [src, '-auto-orient', '-resize', `${rw}x${rh}!`, '-crop', `${W}x${H}+${Math.round((rw - W) * x)}+${Math.round((rh - H) * y)}`, '+repage', '-strip', '-quality', '78', `${dir}/${v.slug}.webp`])
  }
  console.log(`${v.slug} : données posées`)
}
if (opt !== '--donnees') {
  const env = { ...process.env, NODE_USE_ENV_PROXY: '1' }
  execFileSync('node', ['scripts/build-reperes-locaux.mjs', `--seul=${lot.map(v => v.slug).join(',')}`], { stdio: 'inherit', env })
  execFileSync('node', ['scripts/creer-ville.mjs', lot.map(v => v.slug).join(',')], { stdio: 'inherit' })
}
