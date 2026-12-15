// Pages « Se former en <région> » et une fiche par centre de formation, sous
// /formations-obligatoires-hote (14/12/2026, demandes de Jason : pages région, puis
// « une page pour chaque centre » pour le SEO et le maillage, présentation plus claire).
// Lit data/centres-formation/publication.json (scripts/centres-publication.mjs : centres
// confirmés, aucune donnée Google) et le registre géographique. Reprend l'en-tête, les
// polices et les styles de la page principale et les éléments existants du site
// (docs/claude/design-site.md) : bandeau photo de ville avec chiffres en bas, cartes à haut
// pastel, carte de la région de l'annuaire, lignes de l'annuaire, section sombre, FAQ.
// Met à jour la grille des régions (page principale, fiche permis) et le sitemap.
// Une région n'a sa page qu'avec 3 centres au moins (pas de page pauvre).
//   node scripts/build-formations-regions.mjs
import { readFileSync, writeFileSync, mkdirSync, existsSync, readdirSync, rmSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { regionsRegistre } from './lib/registre-geo.mjs'
import { carteSvg, ZONE_CSS, enRegion, enDep, deDep } from './lib/annuaire-region.mjs'
import { aPhoto, creditPhoto } from './data/photos-villes.mjs'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const BASE = 'https://guidhote.fr'
const HUB = '/formations-obligatoires-hote'
const PERMIS = `${HUB}/permis-exploitation-chambres-hotes`
const MIN_CENTRES = 3
const CPF = `${HUB}/financer-avec-le-cpf`
const FAF = `${HUB}/fonds-assurance-formation`
const pub = JSON.parse(readFileSync(path.join(ROOT, 'data/centres-formation/publication.json'), 'utf8'))
const hubF = path.join(ROOT, HUB.slice(1), 'index.html')
const permisF = path.join(ROOT, PERMIS.slice(1), 'index.html')
const hub = readFileSync(hubF, 'utf8')

// ── Morceaux repris de la page principale ──
const polices = (hub.match(/<link rel="stylesheet" href="\/fonts\/site-fonts\.css[\s\S]*?phosphor-regular-subset\.css[^>]*>/) || [''])[0]
const style = hub.match(/<style>([\s\S]*?)<\/style>/)[1]
const orgLd = (hub.match(/<script type="application\/ld\+json">\s*\{"@context":"https:\/\/schema\.org","@type":"Organization"[\s\S]*?<\/script>/) || [''])[0]
const fillTop = (hub.match(/<!-- FILLTOP:START -->[\s\S]*?<!-- FILLTOP:END -->/) || [''])[0]
const compteur = (hub.match(/<script>\/\* Chiffres du bandeau[\s\S]*?<\/script>/) || [''])[0]

// ── Outils ──
const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
const slugify = s => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 70).replace(/-$/, '')
const SIGLES = new Set(['CCI', 'CMA', 'CMAR', 'GRETA', 'AFPA', 'CFA', 'SARL', 'SAS', 'SASU', 'EURL', 'EPLEFPA', 'IRTS', 'UMIH', 'IDF', 'CFPPA', 'SIAE', 'CNFCE', 'ISF', 'OF', 'BTP', 'PACA', 'CVDL', 'HACCP', 'QHSE', 'RH', 'SCOP', 'OGEC', 'IFTE', 'FSPIS', 'IFEH', 'TDMR', 'VGC', 'TCI', 'CRC', 'NRH', 'AE', 'FC2A', 'ADOCA', 'CEFAQ', 'CREFAD'])
// Noms officiels souvent en majuscules : casse normale, sigles gardés
const joli = s0 => { const s = String(s0).replace(/\s+_\s+/g, ', '); return /[a-z]/.test(s) ? s.trim() : s.trim().toLowerCase().replace(/(^|[\s'’(./-])([a-zà-ÿ])/g, (m, a, b) => a + b.toUpperCase()).replace(/\b([A-Za-zÀ-ÿ0-9]{2,6})\b/g, w => SIGLES.has(w.toUpperCase()) ? w.toUpperCase() : w).replace(/\s(De|Du|Des|La|Le|Les|Et|En|Au|Aux|Sur|Sous)(?=\s)/g, w => w.toLowerCase()).replace(/\b(D|L)'/g, m => m.toLowerCase()).replace(/^./, c => c.toUpperCase()) }
const ville = s => joli(String(s || '').replace(/\s+CEDEX.*$/i, '')).replace(/\b0?(\d{1,2})$/, (m, n) => (n === '1' ? '1er' : `${n}e`)).replace(/\bSt\b/g, 'Saint').replace(/\bSte\b/g, 'Sainte')
const deps = new Map(JSON.parse(readFileSync(path.join(ROOT, 'scripts/data/geo/departements.json'), 'utf8')).map(d => [d.code, d.nom]))
const depsGeo = new Map(JSON.parse(readFileSync(path.join(ROOT, 'scripts/data/geo/departements.json'), 'utf8')).map(d => [d.code, d]))
// Carte des départements : bulle dont la taille suit le nombre d'organismes, numéro du département
// dessous ; les noms sont dans les pastilles à côté (pas d'étiquettes qui se chevauchent)
function carteDeps(code, points) {
  const svg = carteSvg(code, null, points, 'fo', new Map(points.map(p => [p.slug, p.n])))
  const max = Math.max(...points.map(p => p.n))
  // Bulles qui se chevauchent (Paris et la petite couronne) : écartées pas à pas, un trait
  // relie chaque bulle déplacée au centre de son département
  const pos = [...svg.matchAll(/<circle cx="([\d.-]+)" cy="([\d.-]+)" r="[\d.]+" fill="#004C3F"\/>/g)].map((m, k) => ({ x0: +m[1], y0: +m[2], x: +m[1], y: +m[2], r: Math.round(13 + 13 * Math.sqrt(points[k].n / max)) }))
  for (let it = 0; it < 200; it++) {
    for (const a of pos) for (const b of pos) {
      if (a === b) continue
      const dx = b.x - a.x || 0.1, dy = b.y - a.y || 0.1, d = Math.hypot(dx, dy), min = a.r + b.r + 18
      if (d < min) { const k = (min - d) / d / 2; a.x -= dx * k; a.y -= dy * k; b.x += dx * k; b.y += dy * k }
    }
  }
  let i = 0
  return svg.replace(/<a href="([^"]+)"><circle cx="([\d.-]+)" cy="([\d.-]+)" r="[\d.]+" fill="#004C3F"\/><text[^>]*>(\d+)<\/text><text[^>]*>[^<]*<\/text><\/a>/g, (m, href, x, y, n) => {
    const p = points[i], q = pos[i++], rr = q.r
    x = q.x.toFixed(1); y = q.y.toFixed(1)
    const trait = Math.hypot(q.x - q.x0, q.y - q.y0) > rr ? `<line x1="${q.x0}" y1="${q.y0}" x2="${x}" y2="${y}" stroke="#004C3F" stroke-width="1.5" stroke-dasharray="3 3"/><circle cx="${q.x0}" cy="${q.y0}" r="3" fill="#004C3F"/>` : ''
    return `<a href="${href}" aria-label="${esc(p.nom)} : ${n} organisme${n > 1 ? 's' : ''}">${trait}<circle cx="${x}" cy="${y}" r="${rr}" fill="#004C3F" stroke="#fff" stroke-width="2.5"/><text x="${x}" y="${+y + 5}" text-anchor="middle" font-family="Outfit,Outfit Fallback,sans-serif" font-size="${rr > 20 ? 15 : 13}" font-weight="700" fill="#FFD56B">${n}</text><text x="${x}" y="${+y + rr + 14}" text-anchor="middle" font-family="Outfit,Outfit Fallback,sans-serif" font-size="12" font-weight="600" fill="#004C3F" paint-order="stroke" stroke="#fff" stroke-width="3">${esc(p.slug)}</text></a>`
  })
}
const villesParRegion = new Map(regionsRegistre().map(r => [r.code, r.villes]))
const FORM = {
  hygiene: { titre: 'Hygiène alimentaire', court: 'Hygiène', icone: 'ph-cooking-pot', duree: '14 h minimum', ou: `${HUB}#hygiene`, cl: '' },
  permis: { titre: 'Permis d’exploitation chambres d’hôtes', court: 'Permis', icone: 'ph-wine', duree: '7 h, valable 10 ans', ou: PERMIS, cl: ' y' },
  psc: { titre: 'Premiers secours citoyen (PSC)', court: 'Premiers secours', icone: 'ph-first-aid-kit', duree: 'Une journée environ', ou: `${HUB}#premiers-secours`, cl: ' b' },
}

// Coordonnées des communes (IGN, Licence Ouverte) : nom normalisé → [x, y]
const normC = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().replace(/\bCEDEX\b.*$/, '').replace(/\bSTE\b/g, 'SAINTE').replace(/\bST\b/g, 'SAINT').replace(/[^A-Z]+/g, ' ').trim()
const communes = new Map()
function coord(dep, nomVille) {
  if (!communes.has(dep)) {
    const f = path.join(ROOT, 'scripts/data/geo/communes', `${dep}.json`)
    communes.set(dep, new Map(existsSync(f) ? JSON.parse(readFileSync(f, 'utf8')).map(c => [normC(c[1]), [c[2], c[3]]]) : []))
  }
  const m = communes.get(dep)
  const n = normC(nomVille)
  return m.get(n) || m.get(n.replace(/\s+\d.*$/, '')) || m.get(n.replace(/^(LE|LA|LES|L) /, '')) || (dep === '75' ? m.get('PARIS') : null) || null
}

// ── Données : organismes par région, fiches uniques ──
const publiees = Object.entries(pub.regions).filter(([, r]) => r.hygiene.length + r.permis.length + (r.psc || []).length >= MIN_CENTRES).sort((a, b) => a[1].nom.localeCompare(b[1].nom, 'fr'))
const fiches = new Map() // clé → fiche (un organisme = une page, dans la région de ses sessions)
const cle = o => o.siret || `n:${slugify(o.nom)}`
for (const [rs, r] of publiees) {
  for (const c of r.hygiene) {
    const k = cle(c)
    const f = fiches.get(k) || { nom: c.nom, siret: c.siret, type: c.type, region: rs, regionNom: r.nom, departement: c.departement, ville: c.ville, code_postal: c.code_postal, adresse: c.adresse, formations: new Set(), hygiene: null, permis: null }
    f.formations.add('hygiene')
    f.hygiene = { source: c.source, date: c.source_date, carif: c.carif || null }
    fiches.set(k, f)
  }
}
for (const [rs, r] of publiees) {
  for (const o of r.permis) {
    const k = o.siret || [...fiches.keys()].find(x => slugify(fiches.get(x).nom) === slugify(o.nom)) || cle(o)
    const l0 = (o.lieux || [])[0] || {}
    const f = fiches.get(k) || { nom: o.nom, siret: o.siret, type: o.type, region: rs, regionNom: r.nom, departement: l0.departement || null, ville: l0.ville || o.villes[0] || '', code_postal: '', adresse: '', formations: new Set(), hygiene: null, permis: null }
    f.formations.add('permis')
    f.permis = f.permis || { fiche: o.fiche, villes: new Set(), sessions: 0, carif: o.carif || null }
    for (const v of o.villes) f.permis.villes.add(v)
    f.permis.lieux = [...(f.permis.lieux || []), ...(o.lieux || [])]
    f.permis.sessions += o.sessions
    if (!f.type && o.type) f.type = o.type
    fiches.set(k, f)
  }
}
// Premiers secours citoyen : organismes qui déclarent la formation au catalogue des Carif-Oref
for (const [rs, r] of publiees) {
  for (const o of r.psc || []) {
    const k = [...fiches.keys()].find(x => slugify(fiches.get(x).nom) === slugify(o.nom)) || `n:${slugify(o.nom)}`
    const l0 = o.lieux[0] || {}
    const f = fiches.get(k) || { nom: o.nom, siret: null, type: o.type, region: rs, regionNom: r.nom, departement: l0.departement || null, ville: l0.ville || '', code_postal: '', adresse: '', formations: new Set(), hygiene: null, permis: null }
    f.formations.add('psc')
    f.psc = { fiche: o.fiche, villes: new Set(o.villes), sessions: o.sessions, lieux: o.lieux, carif: o.carif || null }
    if (!f.type && o.type) f.type = o.type
    fiches.set(k, f)
  }
}
// Adresse des pages fiches : /formations-obligatoires-hote/<région>/<nom>(-<ville>)
const prises = new Set(publiees.map(([s]) => s))
for (const f of fiches.values()) {
  let s = slugify(joli(f.nom))
  if (prises.has(`${f.region}/${s}`)) s = `${s}-${slugify(f.ville || f.code_postal)}`
  let i = 2
  while (prises.has(`${f.region}/${s}`)) s = `${s}-${i++}`
  prises.add(`${f.region}/${s}`)
  f.url = `${HUB}/${f.region}/${s}`
}
const ficheDe = o => fiches.get(o.siret || '') || [...fiches.values()].find(f => slugify(f.nom) === slugify(o.nom))
const mettreEnAvant = f => !!f.type || f.formations.size > 1

// ── Éléments de page ──
const CSS_PLUS = `${ZONE_CSS}
.wrap .rg-grid{margin-top:8px}
.rg-map svg a:hover circle:first-child{fill:#005A4A}
.dp{margin:34px 0 0}
.dp-h{display:flex;align-items:baseline;justify-content:space-between;gap:12px;border-bottom:1px solid var(--bd);padding-bottom:10px;margin-bottom:4px;scroll-margin-top:90px}
.dp-h h3{font-family:'Fraunces','Fraunces Fallback',serif;font-weight:400;font-size:24px;margin:0}
.dp-h span{font-size:13px;color:var(--tl)}
.dp .rg-list{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));column-gap:28px;border-top:0;margin-top:0}
.rg-list .rg-t{font-size:11.5px;font-weight:600;color:#6B5200;background:var(--yw);padding:3px 9px;border-radius:999px;white-space:nowrap}
.pm{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:14px}
.pm-c{background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.1);border-radius:20px;padding:22px;display:flex;flex-direction:column;gap:8px;text-decoration:none;transition:transform .2s,border .2s}
a.pm-c:hover{transform:translateY(-3px);border:1px solid rgba(255,213,107,.4)}
.pm-c h3{font-family:'Fraunces','Fraunces Fallback',serif;font-weight:400;font-size:21px;margin:0;color:#fff}
.pm-c p{margin:0;font-size:14.5px;color:rgba(255,255,255,.72);line-height:1.5}
.pm-c span{color:var(--y);font-weight:600;font-size:14px;margin-top:auto}
.rgrid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}
.rgl{display:flex;align-items:center;justify-content:space-between;gap:10px;border-radius:16px;padding:16px 18px;text-decoration:none;font-weight:600;font-size:15px;transition:transform .2s}
.rgl:hover{transform:translateY(-2px)}
.rgl small{display:block;font-weight:400;font-size:13px;margin-top:2px}
.dk .rgl{background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.12);color:#fff}
.dk .rgl small{color:rgba(255,255,255,.6)}
.dk .rgl i{color:var(--y)}
.rgl.cl{background:#fff;border:1px solid var(--bd);color:var(--td)}
.rgl.cl small{color:var(--tl)}
.rgl.cl i{color:var(--g)}
.fcs.f3{grid-template-columns:repeat(3,minmax(0,1fr))}
.fcs.f2{grid-template-columns:repeat(2,minmax(0,1fr))}
.fc-s{font-size:13.5px;color:var(--tl);display:flex;align-items:center;gap:6px}
.fa{display:flex;flex-wrap:wrap;align-items:center;gap:10px 18px;margin-top:auto;padding-top:8px}.fa .fc-go{margin-top:0;padding-top:0}.fa .btn{height:46px}
.coord{background:#fff;border:1px solid var(--bd);border-radius:20px;padding:26px;display:flex;flex-direction:column;gap:14px}
.coord-l{display:flex;gap:14px;align-items:flex-start}
.coord-l i{flex:none;width:44px;height:44px;border-radius:13px;background:#E8F1EC;color:var(--g);display:flex;align-items:center;justify-content:center;font-size:21px}
.coord-l b{display:block;font-size:12px;font-weight:600;letter-spacing:.08em;text-transform:uppercase;color:var(--tf)}
.coord-l span{display:block;font-size:16px;color:var(--td);margin-top:3px;line-height:1.45}
.hero-photo{position:absolute;inset:0;z-index:-1;margin:0}.hero-photo img{width:100%;height:100%;object-fit:cover;display:block}.hero-photo:after{content:"";position:absolute;inset:0;background:linear-gradient(100deg,rgba(0,26,17,.94) 0%,rgba(0,40,32,.86) 45%,rgba(0,51,41,.55) 100%)}.hero-photo figcaption{position:absolute;right:12px;bottom:8px;z-index:1;font-size:10.5px;color:rgba(255,255,255,.55)}.hero-photo figcaption a{color:inherit}
.hero{position:relative;isolation:isolate}
.hero-g.g1{grid-template-columns:minmax(0,1fr)}
.hero-g.g1 .hero-p{max-width:680px}
@media (max-width:1100px){.pm,.rgrid,.fcs.f3{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media (max-width:720px){.hero-photo:after{background:linear-gradient(180deg,rgba(0,26,17,.9),rgba(0,40,32,.82))}.dp .rg-list{grid-template-columns:minmax(0,1fr)}}
@media (max-width:640px){.pm,.rgrid,.fcs.f3,.fcs.f2{grid-template-columns:minmax(0,1fr)}}
`
const JS = `<script>
(function(){
  var els=document.querySelectorAll('.rv');
  if(!('IntersectionObserver' in window))return;
  document.documentElement.classList.add('rvjs');
  var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}})},{rootMargin:'0px 0px -8% 0px'});
  els.forEach(function(e){io.observe(e)});
})();
</script>`
const chip = (url, txt) => `<a class="sc" href="${esc(url)}" target="_blank" rel="noopener"><i class="ph ph-seal-check"></i>${esc(txt)}</a>`
const hs = items => `<div class="hs" style="--hs-n:${items.length}">${items.map(([n, l, unite]) => `<div><div class="hs-n"${/^\d+$/.test(String(n)) ? ` data-n="${n}"` : ''}>${n}${unite ? `<small>${unite}</small>` : ''}</div><div class="hs-l">${l}</div></div>`).join('')}</div>`
// Photo du bandeau : la ville de la page si elle a une photo, sinon une ville de la région
function photo(regionCode, prefere) {
  const vs = (villesParRegion.get(regionCode) || []).filter(v => aPhoto(v.slug) && existsSync(path.join(ROOT, 'img/villes/large', `${v.slug}.webp`)))
  const v = vs.find(x => prefere && slugify(x.nom) === slugify(prefere)) || vs[0]
  return v ? `<figure class="hero-photo"><img src="/img/villes/large/${v.slug}.webp" alt="${esc(v.nom)}" width="1440" height="576" decoding="async" fetchpriority="low"><figcaption>Photo : ${creditPhoto(v.slug)}</figcaption></figure>` : ''
}
const ld = x => `<script type="application/ld+json">\n${JSON.stringify(x, null, 2)}\n</script>`
const faqHtml = (titre, faq, sources) => `<section class="sec" id="faq">
  <div class="wrap faq-g">
    <div class="rv"><p class="eyb">Questions fréquentes</p><h2 class="h2">${titre}</h2></div>
    <div class="faq rv">
${faq.map(([q, a]) => `      <details><summary>${esc(q)}<i class="ph-bold ph-plus"></i></summary><p>${esc(a)}</p></details>`).join('\n')}
      <details class="allsrc"><summary><i class="ph ph-books"></i>Toutes les sources officielles de cette page (${sources.length})<i class="ph-bold ph-caret-down"></i></summary><ol>${sources.map(([u, t]) => `<li><a href="${esc(u)}" target="_blank" rel="noopener">${esc(t)}</a></li>`).join('')}</ol></details>
    </div>
  </div>
</section>`
const cta = `<section class="sec" style="padding-top:0">
  <div class="wrap">
    <div class="cta rv">
      <p class="eyb" style="justify-content:center">Et après la formation</p>
      <h2 class="h2">Fais tourner ta location, <em>sans prise de tête</em></h2>
      <p>Contrats signés en ligne, planning du ménage, déclarations voyageurs et formations pratiques : tout est dans ton espace Guidhôte.</p>
      <div class="hero-b"><a href="https://app.guidhote.fr/auth/register" class="btn btn-y"><i class="ph-bold ph-rocket-launch"></i>Créer mon compte gratuit</a><a href="/services/formations" class="btn btn-o"><i class="ph ph-graduation-cap"></i>Mes formations LCD</a></div>
    </div>
  </div>
</section>`
function doc({ url, title, desc, lds, hero, body }) {
  const img = `${BASE}/img/partage/${url.slice(1).replace(/\//g, '--')}.jpg`
  return `<!DOCTYPE html>
<html lang="fr">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<meta name="robots" content="index, follow">
<link rel="canonical" href="${BASE}${url}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:type" content="article">
<meta property="og:url" content="${BASE}${url}">
<meta property="og:image" content="${img}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:image" content="${img}">
<link rel="shortcut icon" href="/favicon.ico">
<link rel="icon" href="/favicon.ico?v=2026-06" sizes="any">
<link rel="icon" type="image/png" sizes="96x96" href="/icon-96.png?v=2026-06">
<link rel="icon" type="image/png" sizes="192x192" href="/icon-192.png?v=2026-06">
<link rel="icon" type="image/png" sizes="512x512" href="/icon-512.png?v=2026-06">
<link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png?v=2026-06">
<link rel="manifest" href="/manifest.json?v=2026-06">
<meta name="theme-color" content="#004C3F">
${polices}
${lds.map(ld).join('\n')}
<style>${style}${CSS_PLUS}</style>
${orgLd}
</head>
<body>
<div id="nav-mount"></div>

${hero}

<main>
${body}
</main>

<div id="footer-mount"></div>
<script src="/nav.js" defer></script>
<script src="/footer.js" defer></script>
<script src="/cookie-banner.js" defer></script>
${JS}
${fillTop}
${compteur}
</body>
</html>
`
}
const fil = items => ({ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: items.map(([n, u], i) => ({ '@type': 'ListItem', position: i + 1, name: n, item: BASE + u })) })
const faqLd = faq => ({ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) })
const crumbHtml = items => `<nav class="crumb" aria-label="Fil d'ariane">${items.map(([n, u], i) => i === items.length - 1 ? `<span>${esc(n)}</span>` : `<a href="${u}">${esc(n)}</a><i class="ph ph-caret-right"></i>`).join('')}</nav>`
const sourcesGenerales = [
  ['https://www.legifrance.gouv.fr/eli/decret/2025/9/6/2025-922/jo/texte', 'Légifrance, décret n° 2025-922 du 6 septembre 2025 (autorisation des organismes de formation en hygiène alimentaire)'],
  ['https://www.intercariforef.org/outils/recherche-offreinfo/formations/?certifinfo=87833', 'Réseau des Carif-Oref : offres « Permis d’exploitation pour les loueurs de chambres d’hôtes » (Certif Info n° 87833)'],
  [pub.sources_generales.liste_of.url, 'Ministère du Travail : liste publique des organismes de formation (nom officiel, adresse)'],
]
const carteFormations = f => [...f.formations].map(k => `<span>${FORM[k].court}</span>`).join('')
// Carte d'organisme (cartes à haut pastel de la page principale) → sa fiche
const carteOrg = f => `      <a class="fc${f.formations.has('hygiene') ? '' : f.formations.has('permis') ? ' y' : ' b'} rv" href="${f.url}">
        <div class="fc-top"><div class="fc-ic"><i class="ph ${f.type ? 'ph-bank' : 'ph-stack'}"></i></div><span class="tag ${f.type ? 'ob' : 'cd'}">${esc(f.type || (f.formations.size > 1 ? 'Plusieurs formations' : FORM[[...f.formations][0]].court))}</span></div>
        <div class="fc-b"><h3 class="fc-t">${esc(joli(f.nom))}</h3><div class="fc-s"><i class="ph ph-map-pin"></i>${esc(ville(f.ville))}${f.departement ? ` (${f.departement})` : ''}</div><div class="kv">${carteFormations(f)}</div><span class="fc-go">Voir la fiche <i class="ph-bold ph-arrow-right"></i></span></div>
      </a>`
// Ligne d'annuaire (.rg-list) → fiche
const ligneOrg = f => `<a href="${f.url}"><i class="ph ph-graduation-cap"></i><span class="rg-v">${esc(joli(f.nom))} <small>${esc(ville(f.ville))}</small></span>${f.formations.size > 1 ? `<span class="rg-t">${[...f.formations].map(k => FORM[k].court).join(' et ')}</span>` : f.type ? `<span class="rg-t">${esc(f.type.replace(/ \(.*\)$/, ''))}</span>` : ''}<i class="ph-bold ph-arrow-right"></i></a>`

const resume = x => [x.hygiene.length ? `${x.hygiene.length} pour l’hygiène` : '', x.permis.length ? `${x.permis.length} pour le permis` : '', (x.psc || []).length ? `${x.psc.length} pour les premiers secours` : ''].filter(Boolean).join(', ')
// ── Page région ──
function pageRegion(rs, r) {
  const url = `${HUB}/${rs}`
  const orgs = [...fiches.values()].filter(f => f.region === rs || r.permis.some(o => ficheDe(o) === f))
  const psc = orgs.filter(f => f.formations.has('psc') && f.region === rs)
  const avant = orgs.filter(f => f.formations.has('hygiene') || f.formations.has('permis')).filter(mettreEnAvant).sort((a, b) => (!!b.type - !!a.type) || b.formations.size - a.formations.size || a.nom.localeCompare(b.nom, 'fr')).slice(0, 9)
  const hyg = orgs.filter(f => f.formations.has('hygiene') && f.region === rs)
  const parDep = new Map()
  for (const f of hyg) { if (!parDep.has(f.departement)) parDep.set(f.departement, []); parDep.get(f.departement).push(f) }
  const depsTri = [...parDep.keys()].sort()
  const dates = [...new Set(r.sources_hygiene.map(s => s.date).filter(Boolean))]
  const villes = (villesParRegion.get(r.code) || []).filter(v => v.pages?.hote)
  const autres = publiees.filter(([s]) => s !== rs)
  const en = enRegion(r.nom)
  // Carte : une bulle par département (au centre du département) avec son nombre d'organismes,
  // lisible même en Île-de-France où une bulle par commune se chevauchait (Jason, 14/12/2026)
  const points = depsTri.filter(d => depsGeo.get(d)?.c).map(d => ({ slug: d, nom: depsGeo.get(d).nom, centre: depsGeo.get(d).c, region: { code: r.code }, pages: { fo: `#dep-${d}` }, n: parDep.get(d).length }))
  const carte = points.length ? carteDeps(r.code, points) : ''
  const nPublics = orgs.filter(f => f.type).length
  const title = hyg.length ? `Formation hygiène et permis ${en}` : `Formations pour hôtes ${en}`
  const desc = `${[hyg.length ? `${hyg.length} organismes autorisés pour la formation hygiène alimentaire` : '', r.permis.length ? `${r.permis.length} pour le permis d’exploitation chambres d’hôtes` : '', psc.length ? `${psc.length} pour les premiers secours` : ''].filter(Boolean).join(', ')} ${en}, d’après les sources officielles. Une fiche par centre, avec ses dates.`
  const faq = [
    [`Où suivre la formation hygiène alimentaire ${en} ?`, hyg.length ? `Auprès d’un des ${hyg.length} organismes autorisés par le préfet de région${dates.length ? ` (liste publiée par arrêté du ${dates[0]})` : ''}. Ils sont tous sur cette page, rangés par département, avec une fiche par centre.` : `Auprès d’un organisme autorisé par le préfet de région. Je relève encore la liste officielle ${en} : elle sera sur cette page dès qu’elle sera vérifiée. En attendant, demande à l’organisme son autorisation avant de payer.`],
    ['Ma table d’hôtes doit-elle suivre cette formation ?', 'Seulement si elle ne coche pas les 4 conditions de la table d’hôtes : complément de l’hébergement, menu unique de produits du terroir, table familiale, pas plus de couverts que de places d’hébergement.'],
    [`Où passer le permis d’exploitation chambres d’hôtes ${en} ?`, r.permis.length ? `${r.permis.length} organisme${r.permis.length > 1 ? 's déclarent' : ' déclare'} des sessions dans la région au catalogue public des Carif-Oref. Avant de payer, vérifie qu’il est agréé et que la formation vise bien les loueurs de chambres d’hôtes.` : 'Aucun organisme ne déclare de session dans la région au catalogue public des Carif-Oref pour l’instant. Le permis est valable partout en France : une session dans une région voisine convient.'],
    ...(psc.length ? [[`Où suivre une formation aux premiers secours ${en} ?`, `${psc.length} organisme${psc.length > 1 ? 's déclarent' : ' déclare'} des sessions « Premiers secours citoyen » dans la région au catalogue public des Carif-Oref. La formation dure une journée environ et n’est pas obligatoire pour un hôte.`]] : []),
  ]
  const sources = [
    ...(psc.length ? [['https://www.intercariforef.org/outils/recherche-offreinfo/formations/?certifinfo=118243', 'Réseau des Carif-Oref : offres « Premiers secours citoyen » (Certif Info n° 118243)']] : []),
    ...r.sources_hygiene.map(s => [s.url, `Arrêté du préfet de région ${r.nom}${s.date ? ` du ${s.date}` : ''} : organismes autorisés à la formation hygiène alimentaire en restauration commerciale`]),
    r.page_draaf ? [r.page_draaf, `DRAAF ${r.nom} : formation à l’hygiène alimentaire en restauration commerciale`] : null,
    ...sourcesGenerales,
  ].filter(Boolean)
  const hero = `<header class="hero">
  ${photo(r.code)}
  <div class="wrap hero-g g1">
    <div>
      ${crumbHtml([['Accueil', '/'], ['Formations obligatoires', HUB], [r.nom, url]])}
      <h1 class="h1">Se former ${en.replace(r.nom, '')}<em>${esc(r.nom)}</em></h1>
      <p class="hero-p">${hyg.length ? 'Tous les organismes autorisés pour la formation hygiène de la table d’hôtes, ' : ''}${hyg.length ? 'ceux' : 'Les organismes'} qui proposent le permis d’exploitation chambres d’hôtes${psc.length ? ' et les premiers secours' : ''}. Une fiche par centre avec ses dates, d’après les sources officielles.</p>
      <div class="hero-b">${avant.length ? '<a class="btn btn-y" href="#a-connaitre"><i class="ph-bold ph-bank"></i>À connaître en premier</a>' : ''}${hyg.length ? `<a class="btn ${avant.length ? 'btn-o' : 'btn-y'}" href="#liste"><i class="ph-bold ph-map-trifold"></i>La carte des centres</a>` : ''}${psc.length ? `<a class="btn ${avant.length || hyg.length ? 'btn-o' : 'btn-y'}" href="#premiers-secours"><i class="ph-bold ph-first-aid-kit"></i>Premiers secours</a>` : ''}</div>
      <div class="maj"><i class="ph-bold ph-seal-check"></i>${dates.length ? `Liste du préfet de région du ${esc(dates[0])}${dates.length > 1 ? `, complétée le ${esc(dates.slice(1).join(', '))}` : ''}.` : 'Catalogue public des Carif-Oref, relevé du 14 décembre 2026.'}</div>
    </div>
    ${hs([[hyg.length, 'organismes autorisés pour la formation hygiène'], [r.permis.length, 'organismes pour le permis chambres d’hôtes'], [psc.length, 'organismes pour les premiers secours'], [depsTri.length, 'départements couverts'], [nPublics, 'organismes publics ou consulaires']].filter(([n]) => n).slice(0, 4))}
  </div>
</header>`
  const body = `${avant.length ? `<section class="sec cr" id="a-connaitre">
  <div class="wrap">
    <div class="rv">
      <p class="eyb">À connaître en premier</p>
      <h2 class="h2">Les organismes <em>publics et consulaires</em></h2>
      <p class="intro">Chambres de commerce, chambres de métiers, GRETA, AFPA, lycées publics, et organismes qui proposent plusieurs formations du guide.</p>
    </div>
    <div class="fcs f3">
${avant.map(carteOrg).join('\n')}
    </div>
  </div>
</section>` : ''}

${hyg.length ? `<section class="sec" id="liste">
  <div class="wrap">
    <div class="rv">
      <p class="eyb">Formation hygiène alimentaire</p>
      <h2 class="h2">Les ${hyg.length} organismes <em>autorisés</em> ${en}</h2>
      <p class="intro">Utile si ta table d’hôtes ne remplit pas les 4 conditions qui l’en dispensent (<a href="${HUB}#hygiene">lesquelles ?</a>). Formation de 14 heures au moins. Clique sur un centre pour voir sa fiche.</p>
    </div>
    <div class="rg-grid rv">
      ${carte ? `<div class="rg-map">${carte}<p>Fond de carte : IGN, Licence Ouverte</p></div>` : '<div></div>'}
      <div>
        <p class="eyb">Par département</p>
        <div class="zs-deps">${depsTri.map(d => `<a href="#dep-${d}"><small>${d}</small> ${esc(deps.get(d) || d)} <small>${parDep.get(d).length}</small></a>`).join('')}</div>
        <div class="scs"><span class="scs-l">Source${r.sources_hygiene.length > 1 ? 's' : ''}</span>${r.sources_hygiene.map(s => chip(s.url, `arrêté${s.date ? ` du ${s.date}` : ''}`)).join('')}</div>
      </div>
    </div>
${depsTri.map(d => `    <div class="dp rv"><div class="dp-h" id="dep-${d}"><h3>${esc(deps.get(d) || d)}</h3><span>${parDep.get(d).length} organisme${parDep.get(d).length > 1 ? 's' : ''}</span></div><div class="rg-list">${parDep.get(d).sort((a, b) => (b.formations.size - a.formations.size) || (!!b.type - !!a.type) || a.nom.localeCompare(b.nom, 'fr')).map(ligneOrg).join('')}</div></div>`).join('\n')}
  </div>
</section>` : `<section class="sec" id="liste">
  <div class="wrap">
    <div class="rv">
      <p class="eyb">Formation hygiène alimentaire</p>
      <h2 class="h2">La liste officielle <em>arrive bientôt</em></h2>
      <p class="intro">Les organismes autorisés ${en} sont publiés par arrêté du préfet de région. Je ne l’ai pas encore lue de façon fiable : je n’ajoute aucun centre sans cette preuve. En attendant, demande à l’organisme son autorisation avant de payer.</p>
    </div>
    ${r.page_draaf ? `<a class="btn btn-g" href="${esc(r.page_draaf)}" target="_blank" rel="noopener"><i class="ph-bold ph-seal-check"></i>La page de la DRAAF</a>` : `<a class="btn btn-g" href="${HUB}#hygiene"><i class="ph-bold ph-cooking-pot"></i>Tout sur la formation hygiène</a>`}
  </div>
</section>`}

<section class="sec dk" id="permis">
  <div class="wrap">
    <div class="rv">
      <p class="eyb">Permis d’exploitation chambres d’hôtes</p>
      <h2 class="h2">Pour servir de l’alcool <em>à tes hôtes</em></h2>
      <p class="intro">Formation de 7 heures, permis valable 10 ans. ${r.permis.length ? 'Organismes qui déclarent des sessions dans la région au catalogue public des Carif-Oref. Avant de payer, vérifie que l’organisme est agréé.' : 'Aucun organisme ne déclare de session dans la région pour l’instant. Le permis vaut pour toute la France : une région voisine convient.'}</p>
    </div>
    ${r.permis.length ? `<div class="pm">
${r.permis.map(o => { const f = ficheDe(o); return `      <a class="pm-c rv" href="${f ? f.url : esc(o.fiche)}"${f ? '' : ' target="_blank" rel="noopener"'}><h3>${esc(joli(o.nom))}</h3><p>${esc(o.villes.map(ville).join(', '))}</p><span>${f ? 'Voir la fiche' : 'Voir les sessions'} <i class="ph-bold ph-arrow-right"></i></span></a>` }).join('\n')}
    </div>` : `<a class="btn btn-y" href="${PERMIS}"><i class="ph-bold ph-wine"></i>Tout sur le permis</a>`}
  </div>
</section>

${psc.length ? `<section class="sec" id="premiers-secours">
  <div class="wrap">
    <div class="rv">
      <p class="eyb">Conseillé à tous</p>
      <h2 class="h2">Les premiers secours <em>${en}</em></h2>
      <p class="intro">La formation Premiers secours citoyen (l’ancien PSC1) : une journée environ pour savoir réagir si un voyageur fait un malaise ou se blesse. Pas obligatoire, mais rassurant pour tes hôtes. Organismes qui déclarent des sessions au catalogue public des Carif-Oref.</p>
    </div>
    <div class="fcs f3">
${psc.map(carteOrg).join('\n')}
    </div>
  </div>
</section>

` : ''}<section class="sec cr">
  <div class="wrap">
    <div class="rv"><p class="eyb">Avant de t’inscrire</p><h2 class="h2">Deux vérifications <em>rapides</em></h2></div>
    <div class="fin">
      <div class="fn rv"><div class="fn-i"><i class="ph ph-seal-check"></i></div><div><h3 class="fn-t">La bonne formation</h3><p class="fn-p">Hygiène : « formation spécifique en hygiène alimentaire adaptée à la restauration commerciale ». Permis : mention « loueurs de chambres d’hôtes » (Cerfa 14407).</p></div></div>
      <div class="fn rv"><div class="fn-i"><i class="ph ph-wallet"></i></div><div><h3 class="fn-t">Le financement</h3><p class="fn-p">CPF si la formation est sur Mon Compte Formation, ou ton fonds d’assurance formation si tu es à ton compte. <a href="${CPF}">Le CPF</a>, <a href="${FAF}">le fonds d’assurance formation</a></p></div></div>
    </div>
  </div>
</section>

${villes.length ? `<section class="sec">
  <div class="wrap">
    <div class="rv"><p class="eyb">Louer ${en}</p><h2 class="h2">Les guides <em>de ta ville</em></h2></div>
    <div class="rgrid">
${villes.map(v => `      <a class="rgl cl rv" href="${v.pages.hote}"><span>${esc(v.nom)}<small>Devenir hôte, règles et taxe de séjour</small></span><i class="ph-bold ph-arrow-right"></i></a>`).join('\n')}
    </div>
  </div>
</section>` : ''}

<section class="sec dk">
  <div class="wrap">
    <div class="rv"><p class="eyb">Autres régions</p><h2 class="h2">Se former <em>ailleurs</em></h2></div>
    <div class="rgrid">
${autres.map(([s, x]) => `      <a class="rgl rv" href="${HUB}/${s}"><span>${esc(x.nom)}<small>${esc(resume(x))}</small></span><i class="ph-bold ph-arrow-right"></i></a>`).join('\n')}
      <a class="rgl rv" href="${HUB}"><span>Toutes les formations<small>Obligatoires ou conseillées</small></span><i class="ph-bold ph-arrow-right"></i></a>
    </div>
  </div>
</section>

${faqHtml(`Se former ${en.replace(r.nom, '')}<em>${esc(r.nom)}</em>`, faq, sources)}

${cta}`
  return doc({ url, title, desc, lds: [fil([['Accueil', '/'], ['Formations obligatoires', HUB], [r.nom, url]]), faqLd(faq)], hero, body })
}

// ── Fiche d'un centre ──
// Parcours de l'hôte (Jason, 14/12/2026 : « mets-toi à la place des hôtes ») : chaque formation
// mène d'abord à ses dates chez l'organisme (page de la formation au catalogue des Carif-Oref,
// vérifiée), puis à ce que dit la loi ; ensuite les 3 étapes pour s'inscrire et la financer.
const MOIS_C = ['janv.', 'févr.', 'mars', 'avril', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.']
const dateCourte = iso => { const [a, m, j] = iso.split('-'); return `${+j === 1 ? '1er' : +j} ${MOIS_C[+m - 1]} ${a}` }
const chercher = (nom, v) => `https://www.google.com/search?q=${encodeURIComponent(`${nom} ${v} formation`)}`
const POURQUOI = {
  hygiene: 'Obligatoire pour une table d’hôtes qui ne coche pas les 4 conditions de la table d’hôtes.',
  permis: 'Obligatoire pour servir de l’alcool à tes hôtes, même un verre offert au dîner.',
  psc: 'Conseillée : savoir réagir si un voyageur fait un malaise ou se blesse chez toi.',
}
function infosFormation(f, k) {
  const x = f[k] || {}
  const c = x.carif || null
  const villes = c?.villes?.length ? c.villes : x.villes ? [...x.villes] : []
  return {
    url: c?.url || null,
    site: c?.site || null,
    sessions: c?.sessions || x.sessions || 0,
    villes: villes.map(ville),
    quand: c?.prochaine ? `Prochaine session : ${dateCourte(c.prochaine)}` : c?.permanente ? 'Inscriptions ouvertes toute l’année' : null,
    source: k === 'hygiene' ? (x.source ? [x.source, `arrêté${x.date ? ` du ${x.date}` : ''}`] : null) : (c?.url || x.fiche) ? [c?.url || x.fiche, 'Carif-Oref'] : null,
  }
}
function pageCentre(f) {
  const r = pub.regions[f.region]
  const nom = joli(f.nom)
  const v = ville(f.ville)
  const dep = f.departement
  const depNom = dep ? deps.get(dep) : null
  const voisins = [...fiches.values()].filter(x => x !== f && x.region === f.region && x.departement && x.departement === dep).sort((a, b) => (b.formations.size - a.formations.size) || a.nom.localeCompare(b.nom, 'fr')).slice(0, 10)
  const villesRegion = (villesParRegion.get(r.code) || []).filter(x => x.pages?.hote)
  const villesProches = villesRegion.filter(x => x.departement?.code === dep).concat(villesRegion.filter(x => x.departement?.code !== dep)).slice(0, 3)
  const items = ['hygiene', 'permis', 'psc'].filter(k => f.formations.has(k))
  const infos = Object.fromEntries(items.map(k => [k, infosFormation(f, k)]))
  const lienDirect = items.map(k => infos[k].url).find(Boolean)
  const site = items.map(k => infos[k].site).find(Boolean)
  // Titre de 60 caractères au plus
  const sujet = items.length > 1 ? (items.length === 2 && f.formations.has('hygiene') && f.formations.has('permis') ? 'hygiène et permis' : 'formations') : { hygiene: 'hygiène alimentaire', permis: 'permis d’exploitation', psc: 'premiers secours' }[items[0]]
  const t60 = [`${nom} : formation ${sujet}`, `${nom} : ${sujet}`, `${nom} : formation`, nom].find(t => t.length <= 60) || `${nom.slice(0, 57).replace(/\s+\S*$/, '')}…`
  const lieu = `${v}${dep ? ` (${dep})` : ''}`
  const phrases = [
    f.formations.has('hygiene') ? `autorisé par le préfet de la région ${r.nom} pour la formation hygiène alimentaire${f.hygiene?.date ? ` (arrêté du ${f.hygiene.date})` : ''}` : null,
    f.formations.has('permis') ? `propose le permis d’exploitation pour les loueurs de chambres d’hôtes${infos.permis.villes.length ? ` à ${infos.permis.villes.slice(0, 3).join(', ')}` : ''}` : null,
    f.formations.has('psc') ? `propose la formation Premiers secours citoyen${infos.psc.villes.length ? ` à ${infos.psc.villes.slice(0, 3).join(', ')}` : ''}` : null,
  ].filter(Boolean)
  const desc = `${nom}, organisme de formation à ${lieu} : ${phrases.join(' ; ')}. Dates, inscription, financement et sources officielles.`.slice(0, 300)
  const faq = [
    ...(f.formations.has('hygiene') ? [[`${nom} est-il autorisé pour la formation hygiène alimentaire ?`, `Oui. ${nom} figure sur la liste des organismes autorisés publiée par arrêté du préfet de la région ${r.nom}${f.hygiene?.date ? ` du ${f.hygiene.date}` : ''}. Cette formation dure 14 heures au moins.`]] : []),
    ...(f.formations.has('permis') ? [[`${nom} propose-t-il le permis d’exploitation chambres d’hôtes ?`, `${nom} déclare des sessions du permis d’exploitation pour les loueurs de chambres d’hôtes au catalogue public des Carif-Oref${infos.permis.villes.length ? `, à ${infos.permis.villes.slice(0, 4).join(', ')}` : ''}. Avant de payer, vérifie l’agrément de l’organisme et la mention « loueurs de chambres d’hôtes ».`]] : []),
    ...(f.formations.has('psc') ? [[`${nom} propose-t-il la formation aux premiers secours ?`, `${nom} déclare des sessions de la formation Premiers secours citoyen (l’ancien PSC1) au catalogue public des Carif-Oref${infos.psc.villes.length ? `, à ${infos.psc.villes.slice(0, 4).join(', ')}` : ''}. Elle n’est pas obligatoire pour un hôte, mais utile.`]] : []),
    ['Comment m’inscrire ?', lienDirect ? `Ouvre la page de la formation au catalogue public des Carif-Oref (bouton « Voir les dates et s’inscrire ») : elle donne les sessions et le contact de ${nom}. Guidhôte ne prend aucune commission et ne vend pas de formation.` : `${nom} n’a pas publié ses dates au catalogue public des Carif-Oref. Contacte-le directement pour connaître les prochaines sessions et le prix. Guidhôte ne prend aucune commission et ne vend pas de formation.`],
    ['Ma formation peut-elle être payée par mon CPF ?', 'Seulement si elle est proposée sur Mon Compte Formation. Sinon, si tu es à ton compte, ton fonds d’assurance formation peut la prendre en charge. Les deux pages du guide expliquent comment faire.'],
  ]
  const sources = [
    f.hygiene?.source ? [f.hygiene.source, `Arrêté du préfet de région ${r.nom}${f.hygiene.date ? ` du ${f.hygiene.date}` : ''} : organismes autorisés à la formation hygiène alimentaire en restauration commerciale`] : null,
    ...['permis', 'psc'].filter(k => f.formations.has(k) && infos[k].source).map(k => [infos[k].source[0], `Carif-Oref : formation « ${FORM[k].titre} » de ${nom}`]),
    ...sourcesGenerales,
  ].filter(Boolean)
  const crumbs = [['Accueil', '/'], ['Formations obligatoires', HUB], [r.nom, `${HUB}/${f.region}`], [nom, f.url]]
  const org = { '@context': 'https://schema.org', '@type': 'EducationalOrganization', name: nom, url: BASE + f.url, ...(site ? { sameAs: [site] } : {}), address: { '@type': 'PostalAddress', ...(f.adresse ? { streetAddress: f.adresse.replace(/\s*\d{5}.*$/, '').trim() || undefined } : {}), ...(f.code_postal ? { postalCode: f.code_postal } : {}), addressLocality: v, addressRegion: r.nom, addressCountry: 'FR' }, areaServed: r.nom }
  const titreH1 = items.length > 1 ? (sujet === 'hygiène et permis' ? 'hygiène et permis' : `${items.length} formations`) : { hygiene: 'formation hygiène', permis: 'permis d’exploitation', psc: 'premiers secours' }[items[0]]
  const sessionsTot = items.reduce((a, k) => a + (infos[k].url || k !== 'hygiene' ? infos[k].sessions : 0), 0)
  const hero = `<header class="hero">
  ${photo(r.code, v)}
  <div class="wrap hero-g g1">
    <div>
      ${crumbHtml(crumbs)}
      <h1 class="h1">${esc(nom)} : <em>${esc(titreH1)}</em></h1>
      <p class="hero-p">Organisme de formation à ${esc(lieu)}. ${esc(phrases.map(p => p.charAt(0).toUpperCase() + p.slice(1)).join('. '))}.</p>
      <div class="hero-b">${lienDirect ? `<a class="btn btn-y" href="${esc(lienDirect)}" target="_blank" rel="noopener"><i class="ph-bold ph-calendar-check"></i>Voir les dates et s’inscrire</a>` : `<a class="btn btn-y" href="${esc(site || chercher(nom, v))}" target="_blank" rel="${site ? 'noopener' : 'nofollow noopener'}"><i class="ph-bold ph-${site ? 'globe' : 'magnifying-glass'}"></i>${site ? 'Site de l’organisme' : 'Trouver son site'}</a>`}<a class="btn btn-o" href="#inscription"><i class="ph-bold ph-list-checks"></i>S’inscrire en 3 étapes</a></div>
      ${f.type ? `<div class="maj"><i class="ph-bold ph-bank"></i>${esc(f.type)}</div>` : ''}
    </div>
    ${hs([[items.length, `formation${items.length > 1 ? 's' : ''} du guide proposée${items.length > 1 ? 's' : ''}`], ...(sessionsTot ? [[sessionsTot, `session${sessionsTot > 1 ? 's' : ''} annoncée${sessionsTot > 1 ? 's' : ''} au catalogue public`]] : []), ...(f.formations.has('hygiene') ? [[14, 'heures au moins en hygiène alimentaire', 'h']] : f.formations.has('permis') ? [[7, 'heures pour le permis, valable 10 ans', 'h']] : []), ...(voisins.length ? [[voisins.length, `autre${voisins.length > 1 ? 's' : ''} organisme${voisins.length > 1 ? 's' : ''} ${dep ? enDep(dep, depNom) : ''}`.trim()]] : [])])}
  </div>
</header>`
  const carteF = k => {
    const i = infos[k]
    const tag = k === 'hygiene' ? ['ob', 'Autorisé par le préfet'] : k === 'permis' ? ['cd', 'Obligatoire si alcool'] : ['co', 'Conseillé']
    const action = i.url
      ? `<a class="btn btn-g" href="${esc(i.url)}" target="_blank" rel="noopener"><i class="ph-bold ph-calendar-check"></i>Voir les dates et s’inscrire</a>`
      : `<a class="btn btn-g" href="${esc(i.site || chercher(nom, v))}" target="_blank" rel="${i.site ? 'noopener' : 'nofollow noopener'}"><i class="ph-bold ph-${i.site ? 'globe' : 'magnifying-glass'}"></i>${i.site ? 'Site de l’organisme' : 'Trouver son site'}</a>`
    return `      <div class="fc${FORM[k].cl} rv">
        <div class="fc-top"><div class="fc-ic"><i class="ph ${FORM[k].icone}"></i></div><span class="tag ${tag[0]}">${tag[1]}</span></div>
        <div class="fc-b"><h3 class="fc-t">${FORM[k].titre}</h3><p class="fc-p">${POURQUOI[k]}</p>
        <div class="kv"><span>${FORM[k].duree}</span>${i.quand ? `<span>${esc(i.quand)}</span>` : ''}${i.villes.length ? `<span>${esc(i.villes.slice(0, 3).join(', '))}${i.villes.length > 3 ? ` +${i.villes.length - 3}` : ''}</span>` : ''}${i.url && i.sessions ? `<span>${i.sessions} session${i.sessions > 1 ? 's' : ''} annoncée${i.sessions > 1 ? 's' : ''}</span>` : ''}${!i.url ? '<span>Dates à demander à l’organisme</span>' : ''}</div>
        <div class="fa">${action}<a class="fc-go" href="${FORM[k].ou}">Ce que dit la loi <i class="ph-bold ph-arrow-right"></i></a></div>
        ${i.source ? `<div class="scs">${chip(i.source[0], i.source[1])}</div>` : ''}</div>
      </div>`
  }
  const carte = (() => { const c = dep ? coord(dep, f.ville) : null; return c ? carteSvg(r.code, dep, [{ slug: 'ici', nom: v, centre: c, region: { code: r.code }, pages: { fo: f.url } }], 'fo', new Map()) : '' })()
  const lieuxSessions = [...new Set(items.flatMap(k => infos[k].villes))]
  const body = `<section class="sec cr" id="formations">
  <div class="wrap">
    <div class="rv"><p class="eyb">Formations proposées</p><h2 class="h2">Ce que propose <em>${esc(nom)}</em></h2><p class="intro">${lienDirect ? 'Chaque bouton ouvre la page de la formation au catalogue public des Carif-Oref : dates, lieu, contact de l’organisme.' : 'Les formations du guide pour lesquelles cet organisme figure sur une liste officielle. Ses dates ne sont pas publiées au catalogue public : demande-les directement.'}</p></div>
    <div class="fcs ${items.length === 1 ? 'f2' : items.length === 2 ? 'f2' : 'f3'}">
${items.map(carteF).join('\n')}
${items.length === 1 ? `      <div class="fc n rv">
        <div class="fc-top"><div class="fc-ic"><i class="ph ph-wallet"></i></div><span class="tag co">Financement</span></div>
        <div class="fc-b"><h3 class="fc-t">Qui peut la payer ?</h3><p class="fc-p">Ton CPF si la formation est sur Mon Compte Formation. Si tu es à ton compte, ton fonds d’assurance formation. Demande toujours le devis et le programme : ils servent pour les deux.</p>
        <div class="fa"><a class="btn btn-g" href="${CPF}"><i class="ph-bold ph-wallet"></i>Payer avec le CPF</a><a class="fc-go" href="${FAF}">Fonds d’assurance formation <i class="ph-bold ph-arrow-right"></i></a></div></div>
      </div>` : ''}
    </div>
  </div>
</section>

<section class="sec" id="inscription">
  <div class="wrap">
    <div class="rv"><p class="eyb">S’inscrire</p><h2 class="h2">Trois étapes, <em>dans l’ordre</em></h2></div>
    <div class="fcs f3">
      <div class="fc rv"><div class="fc-top"><div class="fc-ic"><i class="ph ph-seal-check"></i></div><span class="tag ob">Étape 1</span></div><div class="fc-b"><h3 class="fc-t">Vérifie l’intitulé</h3><p class="fc-p">${f.formations.has('hygiene') ? 'Hygiène : « formation spécifique en hygiène alimentaire adaptée à la restauration commerciale », 14 heures au moins. ' : ''}${f.formations.has('permis') ? 'Permis : la mention « loueurs de chambres d’hôtes » (Cerfa 14407). ' : ''}${f.formations.has('psc') ? 'Premiers secours : l’intitulé « Premiers secours citoyen ». ' : ''}</p></div></div>
      <div class="fc y rv"><div class="fc-top"><div class="fc-ic"><i class="ph ph-calendar-check"></i></div><span class="tag cd">Étape 2</span></div><div class="fc-b"><h3 class="fc-t">Demande dates, prix et devis</h3><p class="fc-p">${lienDirect ? 'Les sessions et le contact sont sur la page de la formation. ' : 'Contacte l’organisme directement. '}Demande aussi le programme : ton financeur te le réclamera.</p></div></div>
      <div class="fc n rv"><div class="fc-top"><div class="fc-ic"><i class="ph ph-wallet"></i></div><span class="tag co">Étape 3</span></div><div class="fc-b"><h3 class="fc-t">Fais-la financer avant</h3><p class="fc-p">Avec ton CPF si elle est sur Mon Compte Formation, ou ton fonds d’assurance formation si tu es à ton compte. La demande se fait avant le premier jour.</p><div class="fa"><a class="fc-go" href="${CPF}">Le CPF <i class="ph-bold ph-arrow-right"></i></a><a class="fc-go" href="${FAF}">Le fonds d’assurance formation <i class="ph-bold ph-arrow-right"></i></a></div></div></div>
    </div>
  </div>
</section>

<section class="sec cr" id="coordonnees">
  <div class="wrap">
    <div class="rv"><p class="eyb">${f.adresse ? 'Coordonnées officielles' : 'Où se déroulent les sessions'}</p><h2 class="h2">Où se trouve <em>${esc(nom)}</em></h2></div>
    <div class="${carte ? 'rg-grid ' : ''}rv">
      ${carte ? `<div class="rg-map">${carte}<p>Fond de carte : IGN, Licence Ouverte</p></div>` : ''}
      <div class="coord">
        ${f.adresse ? `<div class="coord-l"><i class="ph ph-map-pin"></i><div><b>Adresse</b><span>${esc(joli(f.adresse.replace(/\s*\d{5}.*$/, '')))}<br>${esc(`${f.code_postal ? `${f.code_postal} ` : ''}${v}`)}</span></div></div>` : `<div class="coord-l"><i class="ph ph-map-pin"></i><div><b>Lieux des sessions</b><span>${esc((lieuxSessions.length ? lieuxSessions : [v]).join(', '))}</span></div></div>`}
        <div class="coord-l"><i class="ph ph-buildings"></i><div><b>Département et région</b><span>${esc(depNom || '')}${depNom ? ', ' : ''}${esc(r.nom)}</span></div></div>
        ${site ? `<div class="coord-l"><i class="ph ph-globe"></i><div><b>Site</b><span><a href="${esc(site)}" target="_blank" rel="noopener">${esc(site.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, ''))}</a></span></div></div>` : ''}
        ${f.type ? `<div class="coord-l"><i class="ph ph-bank"></i><div><b>Statut</b><span>${esc(f.type)}</span></div></div>` : ''}
        <div class="warn"><i class="ph-bold ph-hand-waving"></i><p><b>C’est ton organisme ?</b> Tu veux ajouter ton site, tes dates, corriger une information ou retirer cette fiche : <a href="/contact">écris-moi</a>, je la mets à jour sous 48 heures.</p></div>
      </div>
    </div>
  </div>
</section>

${voisins.length ? `<section class="sec">
  <div class="wrap">
    <div class="rv"><p class="eyb">Autres centres ${dep ? esc(enDep(dep, depNom)) : ''}</p><h2 class="h2">Comparer avant <em>de t’inscrire</em></h2></div>
    <div class="rg-list rv">${voisins.map(ligneOrg).join('')}</div>
    <a class="btn btn-g" style="margin-top:22px" href="${HUB}/${f.region}"><i class="ph-bold ph-map-trifold"></i>Tous les centres ${esc(enRegion(r.nom))}</a>
  </div>
</section>` : ''}

${villesProches.length ? `<section class="sec dk">
  <div class="wrap">
    <div class="rv"><p class="eyb">Ouvrir sa location</p><h2 class="h2">Les guides <em>près ${esc(/^Le /.test(v) ? `du ${v.slice(3)}` : /^Les /.test(v) ? `des ${v.slice(4)}` : /^[AEIOUYÂÉÈÊÎÔH]/i.test(v) ? `d’${v}` : `de ${v}`)}</em></h2></div>
    <div class="rgrid">
${villesProches.map(x => `      <a class="rgl rv" href="${x.pages.hote}"><span>${esc(x.nom)}<small>Devenir hôte, règles et taxe de séjour</small></span><i class="ph-bold ph-arrow-right"></i></a>`).join('\n')}
      <a class="rgl rv" href="${HUB}"><span>Les formations obligatoires<small>Ce qui est exigé, ce qui est conseillé</small></span><i class="ph-bold ph-arrow-right"></i></a>
    </div>
  </div>
</section>` : ''}

${faqHtml(`Tout sur <em>${esc(nom)}</em>`, faq, sources)}

${cta}`
  return doc({ url: f.url, title: t60, desc, lds: [fil(crumbs), org, faqLd(faq)], hero, body })
}

// ── Pages Financement : CPF et fonds d'assurance formation (Jason, 14/12/2026) ──
// Faits lus le 14/12/2026 sur service-public.gouv.fr (F10705 vérifiée le 27 juin 2026, F31148
// vérifiée le 1er septembre 2025, F23459 vérifiée le 1er janvier 2026), via le workflow
// « Centres de formation » (pages inaccessibles depuis la session de travail). Aucun plafond de
// fonds d'assurance formation : ceux de 2026 ne sont pas publiés sur les sites des fonds lus.
const SP_CPF = 'https://www.service-public.gouv.fr/particuliers/vosdroits/F10705'
const SP_FAF = 'https://entreprendre.service-public.gouv.fr/vosdroits/F31148'
const SP_CFP = 'https://entreprendre.service-public.gouv.fr/vosdroits/F23459'
const MCF = 'https://www.moncompteformation.gouv.fr/'
const CDC = 'https://opendata.caissedesdepots.fr/explore/dataset/moncompteformation_catalogueformation/'
const carte = (cl, icone, tag, tagCl, titre, texte, kv = [], src = null, go = null) => `      <div class="fc${cl} rv">
        <div class="fc-top"><div class="fc-ic"><i class="ph ${icone}"></i></div><span class="tag ${tagCl}">${tag}</span></div>
        <div class="fc-b"><h3 class="fc-t">${titre}</h3><p class="fc-p">${texte}</p>${kv.length ? `<div class="kv">${kv.map(k => `<span>${k}</span>`).join('')}</div>` : ''}${go ? `<a class="fc-go" href="${go[0]}"${/^http/.test(go[0]) ? ' target="_blank" rel="noopener"' : ''}>${go[1]} <i class="ph-bold ph-arrow-right"></i></a>` : ''}${src ? `<div class="scs">${chip(src[0], src[1])}</div>` : ''}</div>
      </div>`
const autrePage = (href, titre, sous) => `<section class="sec dk">
  <div class="wrap">
    <div class="rv"><p class="eyb">À lire aussi</p><h2 class="h2">Les autres pages <em>du guide</em></h2></div>
    <div class="rgrid">
      <a class="rgl rv" href="${href}"><span>${titre}<small>${sous}</small></span><i class="ph-bold ph-arrow-right"></i></a>
      <a class="rgl rv" href="${HUB}"><span>Les formations obligatoires<small>Ce qui est exigé, ce qui est conseillé</small></span><i class="ph-bold ph-arrow-right"></i></a>
      <a class="rgl rv" href="${PERMIS}"><span>Le permis d’exploitation<small>La fiche complète</small></span><i class="ph-bold ph-arrow-right"></i></a>
${publiees.slice(0, 3).map(([s, x]) => `      <a class="rgl rv" href="${HUB}/${s}"><span>Se former ${esc(enRegion(x.nom))}<small>${esc(resume(x))}</small></span><i class="ph-bold ph-arrow-right"></i></a>`).join('\n')}
    </div>
  </div>
</section>`

function pageCpf() {
  const url = CPF
  const crumbs = [['Accueil', '/'], ['Formations obligatoires', HUB], ['Payer avec le CPF', url]]
  const faq = [
    ['Puis-je payer le permis d’exploitation avec mon CPF ?', 'Seulement si une session est proposée sur Mon Compte Formation. Au 14 décembre 2026, je n’en ai trouvé aucune dans le catalogue publié par la Caisse des Dépôts, pas plus que pour la formation hygiène ou les premiers secours. L’offre change : vérifie sur la plateforme, sinon regarde ton fonds d’assurance formation.'],
    ['Combien me reste-t-il à payer ?', 'Une participation de 150 € par formation, sauf si ton employeur complète ton CPF. Elle est revue chaque 1er janvier et le projet de loi de finances pour 2027 prévoit de l’augmenter selon les cas : le montant exact s’affiche sur Mon Compte Formation avant de valider.'],
    ['Je suis à la retraite, ai-je encore un CPF ?', 'En principe non : le CPF est fermé quand tu fais valoir tous tes droits à la retraite. En cumul emploi-retraite, tu peux l’utiliser jusqu’à 67 ans.'],
    ['Je loue un meublé à côté de mon travail, ai-je un CPF ?', 'Oui, si tu es salarié au moins à mi-temps : ton compte reçoit 500 € par an, jusqu’à 5 000 €. C’est ce compte que tu utilises, quel que soit le sujet de la formation, si elle est sur Mon Compte Formation.'],
    ['Les frais de transport sont-ils payés ?', 'Non. Le CPF paie les frais de formation, pas le transport ni les repas.'],
  ]
  const sources = [
    [SP_CPF, 'Service-public.gouv.fr : compte personnel de formation (CPF) du salarié du privé, vérifié le 27 juin 2026'],
    [SP_FAF, 'Service-public.gouv.fr : prise en charge des formations des travailleurs indépendants, vérifié le 1er septembre 2025'],
    [CDC, 'Caisse des Dépôts, données ouvertes : catalogue des formations Mon Compte Formation (consulté le 14 décembre 2026)'],
    [MCF, 'Mon Compte Formation, la plateforme officielle'],
  ]
  const hero = `<header class="hero">
  ${photo('11')}
  <div class="wrap hero-g g1">
    <div>
      ${crumbHtml(crumbs)}
      <h1 class="h1">Payer ta formation <em>avec ton CPF</em></h1>
      <p class="hero-p">Ton compte personnel de formation peut payer le permis d’exploitation, la formation hygiène ou les premiers secours, à une condition : que la session soit sur Mon Compte Formation. Ce que tu as, ce qu’il te reste à payer, et comment faire.</p>
      <div class="hero-b"><a class="btn btn-y" href="${MCF}" target="_blank" rel="noopener"><i class="ph-bold ph-wallet"></i>Ouvrir Mon Compte Formation</a><a class="btn btn-o" href="#ton-cas"><i class="ph-bold ph-user"></i>Selon ta situation</a></div>
      <div class="maj"><i class="ph-bold ph-seal-check"></i>D’après service-public.gouv.fr, page vérifiée le 27 juin 2026.</div>
    </div>
    ${hs([[500, 'euros crédités par an si tu travailles au moins à mi-temps', '€'], ['5 000', 'euros au plus sur ton compte', '€'], [150, 'euros restent à ta charge par formation', '€'], [67, 'ans : âge limite en cumul emploi-retraite', 'ans']])}
  </div>
</header>`
  const body = `<section class="sec cr" id="ton-cas">
  <div class="wrap">
    <div class="rv"><p class="eyb">Selon ta situation</p><h2 class="h2">As-tu des droits <em>sur ton CPF</em> ?</h2></div>
    <div class="fcs f2">
${carte('', 'ph-briefcase', 'Salarié', 'ob', 'Tu es salarié', 'Ton compte reçoit 500 € par an si tu travailles au moins à mi-temps, moins sinon, jusqu’à 5 000 €. Il te suit si tu changes d’employeur.', ['500 € par an', '5 000 € au plus'], [SP_CPF, 'service-public.gouv.fr'])}
${carte(' y', 'ph-storefront', 'À ton compte', 'cd', 'Tu es entrepreneur ou micro-entrepreneur', 'Si tu as payé ta contribution à la formation professionnelle, ton compte reçoit jusqu’à 500 € par année d’activité, jusqu’à 5 000 €, moins si l’année est incomplète. Ton fonds d’assurance formation peut aussi payer.', ['500 € par an', '5 000 € au plus'], [SP_FAF, 'service-public.gouv.fr'], [FAF, 'Ton fonds d’assurance formation'])}
${carte(' b', 'ph-armchair', 'Retraité', 'co', 'Tu es à la retraite', 'Ton CPF est en principe fermé quand tu fais valoir tous tes droits à la retraite. En cumul emploi-retraite, tu peux l’utiliser jusqu’à 67 ans.', ['Fermé à la retraite', 'Jusqu’à 67 ans en cumul'], [SP_CPF, 'service-public.gouv.fr'])}
${carte(' n', 'ph-magnifying-glass', 'Sans emploi', 'co', 'Tu cherches un emploi', 'Ton compte n’est plus crédité, mais l’argent déjà acquis reste disponible pour te former.', ['Droits conservés'], [SP_CPF, 'service-public.gouv.fr'])}
    </div>
  </div>
</section>

<section class="sec dk">
  <div class="wrap">
    <div class="rv"><p class="eyb">Les formations du guide</p><h2 class="h2">Sont-elles <em>sur Mon Compte Formation</em> ?</h2><p class="intro" style="color:rgba(255,255,255,.75)">J’ai lu le catalogue complet publié par la Caisse des Dépôts le 14 décembre 2026 : aucune session du permis d’exploitation, de la formation hygiène de 14 heures ni des premiers secours citoyen n’y figurait. L’offre change chaque jour : cherche l’intitulé sur la plateforme avant de t’inscrire.</p></div>
    <div class="pm">
      <a class="pm-c rv" href="${MCF}" target="_blank" rel="noopener"><h3>Cherche sur la plateforme</h3><p>Tape l’intitulé exact de la formation et ta ville. Si elle y est, tu paies avec ton compte en quelques clics.</p><span>Mon Compte Formation <i class="ph-bold ph-arrow-right"></i></span></a>
      <a class="pm-c rv" href="${FAF}"><h3>Pas sur la plateforme ?</h3><p>Si tu es à ton compte, ton fonds d’assurance formation peut rembourser les frais de formation.</p><span>Fonds d’assurance formation <i class="ph-bold ph-arrow-right"></i></span></a>
      <a class="pm-c rv" href="${HUB}#ou-se-former"><h3>Trouver un centre</h3><p>Les organismes autorisés et ceux qui annoncent des sessions, région par région, avec une fiche par centre.</p><span>Où se former <i class="ph-bold ph-arrow-right"></i></span></a>
    </div>
    <div class="scs" style="margin-top:18px">${chip(CDC, 'Caisse des Dépôts, données ouvertes')}</div>
  </div>
</section>

<section class="sec" id="payer">
  <div class="wrap">
    <div class="rv"><p class="eyb">Ce que tu paies</p><h2 class="h2">150 € à ta charge, <em>et les frais à côté</em></h2></div>
    <div class="fcs f3">
${carte('', 'ph-coins', 'Participation', 'ob', '150 € par formation', 'Exemple de service-public.gouv.fr : une formation à 1 000 €, tu utilises 850 € de ton compte et tu paies 150 €. Ton employeur ou ton opérateur de compétences peut les prendre en charge.', ['Revue chaque 1er janvier'], [SP_CPF, 'service-public.gouv.fr'])}
${carte(' y', 'ph-trend-up', 'À surveiller', 'cd', 'Une hausse prévue en 2027', 'Le projet de loi de finances pour 2027 prévoit d’augmenter cette participation selon ta situation et la formation choisie. Le montant exact s’affiche sur Mon Compte Formation avant de valider.', ['Projet de loi'], [SP_CPF, 'service-public.gouv.fr'])}
${carte(' b', 'ph-train', 'Hors CPF', 'co', 'Transport et repas', 'Le CPF ne paie que les frais de formation. Si le compte ne suffit pas, d’autres financeurs peuvent compléter : région, France Travail, ton employeur.', ['Frais annexes exclus'], [SP_CPF, 'service-public.gouv.fr'])}
    </div>
  </div>
</section>

${autrePage(FAF, 'Le fonds d’assurance formation', 'Si tu es à ton compte')}

${faqHtml('Le CPF, <em>en clair</em>', faq, sources)}

${cta}`
  return doc({ url, title: 'Payer sa formation d’hôte avec le CPF', desc: 'Ton CPF peut payer le permis d’exploitation, la formation hygiène ou les premiers secours s’ils sont sur Mon Compte Formation : droits, 150 € à ta charge, retraite, d’après service-public.gouv.fr.', lds: [fil(crumbs), faqLd(faq)], hero, body })
}

function pageFaf() {
  const url = FAF
  const crumbs = [['Accueil', '/'], ['Formations obligatoires', HUB], ['Fonds d’assurance formation', url]]
  const FONDS = [
    ['Agefice', 'Commerce', 'Commerçant et dirigeant non salarié du commerce, de l’industrie et des services', 'https://communication-agefice.fr/', 'ph-storefront', ''],
    ['FAFCEA', 'Artisanat', 'Artisan, dont le micro-entrepreneur inscrit au registre des métiers de l’artisanat', 'https://www.fafcea.com/', 'ph-hammer', ' y'],
    ['Vivéa', 'Agriculture', 'Exploitant agricole : utile si tes chambres d’hôtes sont sur ton exploitation', 'https://www.vivea.fr/', 'ph-plant', ' b'],
    ['FIF-PL', 'Libéral', 'Profession libérale', 'https://www.fifpl.fr/', 'ph-briefcase', ' n'],
  ]
  const faq = [
    ['Quel fonds pour un loueur de chambres d’hôtes ?', 'Celui de ton activité principale, d’après ton code NAF (ou APE), qui figure sur ton avis de situation au répertoire de l’INSEE. Je n’ai trouvé aucun texte officiel qui rattache les chambres d’hôtes à un fonds précis : demande au fonds de ton code NAF avant de t’inscrire.'],
    ['Je loue un meublé sans entreprise : ai-je droit à un fonds ?', 'Le droit au fonds d’assurance formation suppose d’avoir payé la contribution à la formation professionnelle, celle des entrepreneurs individuels et micro-entrepreneurs. Sans elle, c’est ton CPF qui peut jouer, si tu en as un.'],
    ['Quand faire la demande ?', 'Avant la formation : service-public.gouv.fr recommande au moins 1 mois avant le premier jour. Une demande hors délai est refusée. Une demande par formation.'],
    ['Combien le fonds paie-t-il ?', 'Cela dépend du fonds, de ton activité et du thème de la formation : chaque fonds publie ses plafonds chaque année. Seuls les frais de formation sont remboursés, pas le transport, l’hôtel ni les repas.'],
    ['Mon chiffre d’affaires est nul, puis-je demander ?', 'Non : un micro-entrepreneur dont le chiffre d’affaires est de 0 € pendant 12 mois de suite ne peut pas faire prendre en charge sa formation.'],
  ]
  const sources = [
    [SP_FAF, 'Service-public.gouv.fr : prise en charge des formations des travailleurs indépendants, vérifié le 1er septembre 2025'],
    [SP_CFP, 'Service-public.gouv.fr : contribution à la formation professionnelle (CFP) des entrepreneurs individuels, vérifié le 1er janvier 2026'],
    ...FONDS.map(([n, , , u]) => [u, `${n} : site officiel du fonds`]),
  ]
  const hero = `<header class="hero">
  ${photo('84')}
  <div class="wrap hero-g g1">
    <div>
      ${crumbHtml(crumbs)}
      <h1 class="h1">Ton fonds d’assurance formation <em>peut payer</em></h1>
      <p class="hero-p">À ton compte, même en micro-entreprise ? En échange de ta contribution à la formation professionnelle, un fonds d’assurance formation peut rembourser ta formation. Lequel est le tien, ce que tu paies, et comment faire la demande à temps.</p>
      <div class="hero-b"><a class="btn btn-y" href="#quel-fonds"><i class="ph-bold ph-compass"></i>Trouver mon fonds</a><a class="btn btn-o" href="#demande"><i class="ph-bold ph-list-checks"></i>Faire la demande</a></div>
      <div class="maj"><i class="ph-bold ph-seal-check"></i>D’après service-public.gouv.fr, pages vérifiées en 2025 et 2026.</div>
    </div>
    ${hs([[4, 'fonds possibles pour un hôte à son compte'], ['0,1', 'pour cent du chiffre d’affaires : ta contribution en micro-entreprise commerciale', '%'], [1, 'mois avant la formation : délai conseillé pour la demande', 'mois']])}
  </div>
</header>`
  const body = `<section class="sec cr" id="quel-fonds">
  <div class="wrap">
    <div class="rv"><p class="eyb">Quel fonds pour toi</p><h2 class="h2">Il dépend de <em>ton activité</em></h2><p class="intro">Le fonds se choisit d’après le code NAF (ou APE) de ton activité principale, sur ton avis de situation au répertoire de l’INSEE. Les quatre fonds qu’un hôte peut rencontrer :</p></div>
    <div class="fcs f2">
${FONDS.map(([n, tag, qui, u, ic, cl]) => carte(cl, ic, tag, cl === ' y' ? 'cd' : cl ? 'co' : 'ob', n, qui + '.', [], null, [u, `Le site ${n === 'Agefice' ? 'de l’Agefice' : `du ${n}`}`])).join('\n')}
    </div>
    <div class="scs" style="margin-top:18px"><span class="scs-l">Source</span>${chip(SP_FAF, 'service-public.gouv.fr, tableau des fonds')}</div>
  </div>
</section>

<section class="sec dk">
  <div class="wrap">
    <div class="rv"><p class="eyb">La contrepartie</p><h2 class="h2">Ta contribution <em>à la formation</em></h2><p class="intro" style="color:rgba(255,255,255,.75)">C’est elle qui ouvre ton droit. Elle se paie une fois par an, en novembre, sur ton espace Urssaf. Sans activité d’entrepreneur individuel, pas de contribution : regarde alors ton CPF.</p></div>
    <div class="pm">
      <div class="pm-c rv"><h3>Micro-entreprise</h3><p>0,1 % du chiffre d’affaires annuel pour une activité commerciale, 0,3 % artisanale, 0,2 % libérale.</p><span>Calculée par l’Urssaf</span></div>
      <div class="pm-c rv"><h3>Entreprise individuelle</h3><p>120 € pour une activité commerciale ou libérale, 139 € pour une activité artisanale (163 € avec un conjoint collaborateur, hors artisans).</p><span>Montants 2026</span></div>
      <a class="pm-c rv" href="${CPF}"><h3>Et ton CPF ?</h3><p>Ta contribution crédite aussi ton CPF : jusqu’à 500 € par année d’activité, jusqu’à 5 000 €.</p><span>Payer avec le CPF <i class="ph-bold ph-arrow-right"></i></span></a>
    </div>
    <div class="scs" style="margin-top:18px">${chip(SP_CFP, 'service-public.gouv.fr, la CFP')}</div>
  </div>
</section>

<section class="sec" id="demande">
  <div class="wrap">
    <div class="rv"><p class="eyb">La demande</p><h2 class="h2">Trois étapes, <em>avant le premier jour</em></h2></div>
    <div class="fcs f3">
${carte('', 'ph-file-text', 'Étape 1', 'ob', 'L’attestation Urssaf', 'Télécharge l’attestation de paiement de ta contribution à la formation professionnelle sur ton espace en ligne Urssaf.', ['Espace Urssaf'], [SP_FAF, 'service-public.gouv.fr'])}
${carte(' y', 'ph-receipt', 'Étape 2', 'cd', 'Le devis et le programme', 'Demande-les à l’organisme de formation : ton fonds les réclame. Une demande par formation.', ['Une demande par formation'], [SP_FAF, 'service-public.gouv.fr'])}
${carte(' n', 'ph-calendar-check', 'Étape 3', 'co', 'La demande au fonds', 'Dépose-la au moins 1 mois avant le début de la formation : une demande hors délai est refusée. Les professions libérales ont jusqu’à 10 jours après le 1er jour.', ['1 mois avant'], [SP_FAF, 'service-public.gouv.fr'])}
    </div>
  </div>
</section>

${autrePage(CPF, 'Payer avec le CPF', 'Salarié, indépendant ou retraité')}

${faqHtml('Le fonds d’assurance formation, <em>en clair</em>', faq, sources)}

${cta}`
  return doc({ url, title: 'Fonds d’assurance formation : qui paie ta formation', desc: 'Agefice, FAFCEA, Vivéa ou FIF-PL : quel fonds d’assurance formation peut payer ta formation d’hôte, ta contribution à la formation professionnelle et les 3 étapes de la demande.', lds: [fil(crumbs), faqLd(faq)], hero, body })
}

// ── Écriture ──
// Les anciennes fiches qui ne sont plus dans la liste disparaissent (centre retiré d'un arrêté)
for (const [rs] of publiees) {
  const d = path.join(ROOT, HUB.slice(1), rs)
  if (!existsSync(d)) continue
  for (const e of readdirSync(d, { withFileTypes: true })) if (e.isDirectory() && ![...fiches.values()].some(f => f.url === `${HUB}/${rs}/${e.name}`)) rmSync(path.join(d, e.name), { recursive: true, force: true })
}
for (const [rs, r] of publiees) {
  const f = path.join(ROOT, HUB.slice(1), rs, 'index.html')
  mkdirSync(path.dirname(f), { recursive: true })
  writeFileSync(f, pageRegion(rs, r))
}
for (const [u, page] of [[CPF, pageCpf], [FAF, pageFaf]]) {
  const out = path.join(ROOT, u.slice(1), 'index.html')
  mkdirSync(path.dirname(out), { recursive: true })
  writeFileSync(out, page())
}
for (const f of fiches.values()) {
  const out = path.join(ROOT, f.url.slice(1), 'index.html')
  mkdirSync(path.dirname(out), { recursive: true })
  writeFileSync(out, pageCentre(f))
}

// Grille des régions sur la page principale et la fiche permis
const grille = () => `<!-- REGIONS-FORMATIONS:START -->
    <div class="rgrid" style="margin-top:18px">
${publiees.map(([s, x]) => `      <a class="rgl rv" href="${HUB}/${s}"><span>${esc(x.nom)}<small>${esc(resume(x))}</small></span><i class="ph-bold ph-arrow-right"></i></a>`).join('\n')}
    </div>
    <!-- REGIONS-FORMATIONS:END -->`
for (const file of [hubF, permisF]) {
  let h = readFileSync(file, 'utf8')
  if (!h.includes('.rgrid{')) h = h.replace('</style>', `${CSS_PLUS}</style>`)
  if (h.includes('<!-- REGIONS-FORMATIONS:START -->')) h = h.replace(/<!-- REGIONS-FORMATIONS:START -->[\s\S]*?<!-- REGIONS-FORMATIONS:END -->/, grille())
  else h = h.replace(/<div class="soon rv">[\s\S]*?<\/div>/, grille())
  // Cartes Financement de la page principale → pages CPF et fonds d'assurance formation
  if (file === hubF && !h.includes(`href="${CPF}"`)) {
    h = h.replace('tu peux la payer avec les droits acquis pendant tes années de travail.</p>', `tu peux la payer avec les droits acquis pendant tes années de travail.</p><p class="fn-p" style="margin-top:8px"><a href="${CPF}">Payer avec le CPF</a></p>`)
    h = h.replace('Le fonds dépend de ton activité : demande au tien avant de t’inscrire.</p>', `Le fonds dépend de ton activité : demande au tien avant de t’inscrire.</p><p class="fn-p" style="margin-top:8px"><a href="${FAF}">Trouver mon fonds et faire la demande</a></p>`)
  }
  writeFileSync(file, h)
}

// Sitemap : section « Formations obligatoires » réécrite à chaque passage
const smF = path.join(ROOT, 'sitemap.xml')
let sm = readFileSync(smF, 'utf8')
const jour = new Date().toISOString().slice(0, 10)
const urls = [[CPF, '0.7'], [FAF, '0.7'], ...publiees.map(([s]) => [`${HUB}/${s}`, '0.75']), ...[...fiches.values()].map(f => [f.url, '0.5'])]
const bloc = `  <!-- FORMATIONS-CENTRES:START -->\n${urls.map(([u, p]) => `  <url>\n    <loc>${BASE}${u}</loc>\n    <lastmod>${jour}</lastmod>\n    <changefreq>monthly</changefreq>\n    <priority>${p}</priority>\n  </url>\n`).join('')}  <!-- FORMATIONS-CENTRES:END -->\n`
// Anciennes entrées des pages région (avant les marqueurs) retirées
sm = sm.replace(new RegExp(`  <url>\\s*<loc>${BASE.replace(/\./g, '\\.')}${HUB}/(?!permis-exploitation)[a-z0-9-]+(?:/[a-z0-9-]+)?</loc>[\\s\\S]*?</url>\\n`, 'g'), '')
if (sm.includes('<!-- FORMATIONS-CENTRES:START -->')) sm = sm.replace(/  <!-- FORMATIONS-CENTRES:START -->[\s\S]*?<!-- FORMATIONS-CENTRES:END -->\n/, bloc)
else sm = sm.replace(/(<url>\s*<loc>https:\/\/guidhote\.fr\/formations-obligatoires-hote\/permis-exploitation-chambres-hotes<\/loc>[\s\S]*?<\/url>\n)/, `$1${bloc}`)
writeFileSync(smF, sm)
console.log(`Pages région : ${publiees.length}, fiches centre : ${fiches.size}`)
