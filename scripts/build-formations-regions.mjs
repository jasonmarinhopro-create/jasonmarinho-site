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
const villesParRegion = new Map(regionsRegistre().map(r => [r.code, r.villes]))
const FORM = {
  hygiene: { titre: 'Hygiène alimentaire', court: 'Hygiène', icone: 'ph-cooking-pot', duree: '14 h minimum', ou: `${HUB}#hygiene`, cl: '' },
  permis: { titre: 'Permis d’exploitation chambres d’hôtes', court: 'Permis', icone: 'ph-wine', duree: '7 h, valable 10 ans', ou: PERMIS, cl: ' y' },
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
  return m.get(n) || m.get(n.replace(/\s+\d.*$/, '')) || (dep === '75' ? m.get('PARIS') : null) || null
}

// ── Données : organismes par région, fiches uniques ──
const publiees = Object.entries(pub.regions).filter(([, r]) => r.hygiene.length + r.permis.length >= MIN_CENTRES).sort((a, b) => a[1].nom.localeCompare(b[1].nom, 'fr'))
const fiches = new Map() // clé → fiche (un organisme = une page, dans la région de ses sessions)
const cle = o => o.siret || `n:${slugify(o.nom)}`
for (const [rs, r] of publiees) {
  for (const c of r.hygiene) {
    const k = cle(c)
    const f = fiches.get(k) || { nom: c.nom, siret: c.siret, type: c.type, region: rs, regionNom: r.nom, departement: c.departement, ville: c.ville, code_postal: c.code_postal, adresse: c.adresse, formations: new Set(), hygiene: null, permis: null }
    f.formations.add('hygiene')
    f.hygiene = { source: c.source, date: c.source_date }
    fiches.set(k, f)
  }
}
for (const [rs, r] of publiees) {
  for (const o of r.permis) {
    const k = o.siret || [...fiches.keys()].find(x => slugify(fiches.get(x).nom) === slugify(o.nom)) || cle(o)
    const f = fiches.get(k) || { nom: o.nom, siret: o.siret, type: o.type, region: rs, regionNom: r.nom, departement: null, ville: o.villes[0] || '', code_postal: '', adresse: '', formations: new Set(), hygiene: null, permis: null }
    f.formations.add('permis')
    f.permis = f.permis || { fiche: o.fiche, villes: new Set(), sessions: 0 }
    for (const v of o.villes) f.permis.villes.add(v)
    f.permis.sessions += o.sessions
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
const carteOrg = f => `      <a class="fc${f.formations.has('permis') && !f.formations.has('hygiene') ? ' y' : ''} rv" href="${f.url}">
        <div class="fc-top"><div class="fc-ic"><i class="ph ${f.type ? 'ph-bank' : 'ph-stack'}"></i></div><span class="tag ${f.type ? 'ob' : 'cd'}">${esc(f.type || 'Plusieurs formations')}</span></div>
        <div class="fc-b"><h3 class="fc-t">${esc(joli(f.nom))}</h3><div class="fc-s"><i class="ph ph-map-pin"></i>${esc(ville(f.ville))}${f.departement ? ` (${f.departement})` : ''}</div><div class="kv">${carteFormations(f)}</div><span class="fc-go">Voir la fiche <i class="ph-bold ph-arrow-right"></i></span></div>
      </a>`
// Ligne d'annuaire (.rg-list) → fiche
const ligneOrg = f => `<a href="${f.url}"><i class="ph ph-graduation-cap"></i><span class="rg-v">${esc(joli(f.nom))} <small>${esc(ville(f.ville))}</small></span>${f.formations.size > 1 ? '<span class="rg-t">Hygiène et permis</span>' : f.type ? `<span class="rg-t">${esc(f.type.replace(/ \(.*\)$/, ''))}</span>` : ''}<i class="ph-bold ph-arrow-right"></i></a>`

// ── Page région ──
function pageRegion(rs, r) {
  const url = `${HUB}/${rs}`
  const orgs = [...fiches.values()].filter(f => f.region === rs || r.permis.some(o => ficheDe(o) === f))
  const avant = orgs.filter(mettreEnAvant).sort((a, b) => (!!b.type - !!a.type) || b.formations.size - a.formations.size || a.nom.localeCompare(b.nom, 'fr')).slice(0, 9)
  const hyg = orgs.filter(f => f.formations.has('hygiene') && f.region === rs)
  const parDep = new Map()
  for (const f of hyg) { if (!parDep.has(f.departement)) parDep.set(f.departement, []); parDep.get(f.departement).push(f) }
  const depsTri = [...parDep.keys()].sort()
  const dates = [...new Set(r.sources_hygiene.map(s => s.date).filter(Boolean))]
  const villes = (villesParRegion.get(r.code) || []).filter(v => v.pages?.hote)
  const autres = publiees.filter(([s]) => s !== rs)
  const en = enRegion(r.nom)
  // Carte : une commune = un point, avec le nombre d'organismes (14 communes les plus fournies)
  const parCommune = new Map()
  for (const f of hyg) { const c = coord(f.departement, f.ville); if (!c) continue; const k = `${f.departement}|${ville(f.ville)}`; const x = parCommune.get(k) || { nom: ville(f.ville), centre: c, dep: f.departement, n: 0 }; x.n++; parCommune.set(k, x) }
  const points = [...parCommune.values()].sort((a, b) => b.n - a.n).slice(0, 14).map(x => ({ slug: `${x.dep}-${slugify(x.nom)}`, nom: x.nom, centre: x.centre, region: { code: r.code }, pages: { fo: `#dep-${x.dep}` }, n: x.n }))
  const carte = points.length ? carteSvg(r.code, null, points, 'fo', new Map(points.map(p => [p.slug, p.n]))) : ''
  const nPublics = orgs.filter(f => f.type).length
  const title = `Formation hygiène et permis ${en}`
  const desc = `${hyg.length} organismes autorisés pour la formation hygiène alimentaire${r.permis.length ? ` et ${r.permis.length} pour le permis d’exploitation chambres d’hôtes` : ''} ${en}, d’après les listes officielles. Une fiche par centre.`
  const faq = [
    [`Où suivre la formation hygiène alimentaire ${en} ?`, `Auprès d’un des ${hyg.length} organismes autorisés par le préfet de région${dates.length ? ` (liste publiée par arrêté du ${dates[0]})` : ''}. Ils sont tous sur cette page, rangés par département, avec une fiche par centre.`],
    ['Ma table d’hôtes doit-elle suivre cette formation ?', 'Seulement si elle ne coche pas les 4 conditions de la table d’hôtes : complément de l’hébergement, menu unique de produits du terroir, table familiale, pas plus de couverts que de places d’hébergement.'],
    [`Où passer le permis d’exploitation chambres d’hôtes ${en} ?`, r.permis.length ? `${r.permis.length} organisme${r.permis.length > 1 ? 's déclarent' : ' déclare'} des sessions dans la région au catalogue public des Carif-Oref. Avant de payer, vérifie qu’il est agréé et que la formation vise bien les loueurs de chambres d’hôtes.` : 'Aucun organisme ne déclare de session dans la région au catalogue public des Carif-Oref pour l’instant. Le permis est valable partout en France : une session dans une région voisine convient.'],
  ]
  const sources = [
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
      <p class="hero-p">Tous les organismes autorisés pour la formation hygiène de la table d’hôtes, et ceux qui proposent le permis d’exploitation chambres d’hôtes. Une fiche par centre, d’après les listes officielles.</p>
      <div class="hero-b">${avant.length ? '<a class="btn btn-y" href="#a-connaitre"><i class="ph-bold ph-bank"></i>À connaître en premier</a>' : ''}<a class="btn ${avant.length ? 'btn-o' : 'btn-y'}" href="#liste"><i class="ph-bold ph-map-trifold"></i>La carte des centres</a></div>
      <div class="maj"><i class="ph-bold ph-seal-check"></i>${dates.length ? `Liste du préfet de région du ${esc(dates[0])}${dates.length > 1 ? `, complétée le ${esc(dates.slice(1).join(', '))}` : ''}.` : 'Listes officielles.'}</div>
    </div>
    ${hs([[hyg.length, 'organismes autorisés pour la formation hygiène'], [r.permis.length, 'organismes pour le permis chambres d’hôtes'], [depsTri.length, 'départements couverts'], [nPublics, 'organismes publics ou consulaires']])}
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

<section class="sec" id="liste">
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
        <div class="zs-deps">${depsTri.map(d => `<a href="#dep-${d}">${esc(deps.get(d) || d)} <small>${parDep.get(d).length}</small></a>`).join('')}</div>
        <div class="scs"><span class="scs-l">Source${r.sources_hygiene.length > 1 ? 's' : ''}</span>${r.sources_hygiene.map(s => chip(s.url, `arrêté${s.date ? ` du ${s.date}` : ''}`)).join('')}</div>
      </div>
    </div>
${depsTri.map(d => `    <div class="dp rv"><div class="dp-h" id="dep-${d}"><h3>${esc(deps.get(d) || d)}</h3><span>${parDep.get(d).length} organisme${parDep.get(d).length > 1 ? 's' : ''}</span></div><div class="rg-list">${parDep.get(d).sort((a, b) => (b.formations.size - a.formations.size) || (!!b.type - !!a.type) || a.nom.localeCompare(b.nom, 'fr')).map(ligneOrg).join('')}</div></div>`).join('\n')}
  </div>
</section>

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

<section class="sec cr">
  <div class="wrap">
    <div class="rv"><p class="eyb">Avant de t’inscrire</p><h2 class="h2">Deux vérifications <em>rapides</em></h2></div>
    <div class="fin">
      <div class="fn rv"><div class="fn-i"><i class="ph ph-seal-check"></i></div><div><h3 class="fn-t">La bonne formation</h3><p class="fn-p">Hygiène : « formation spécifique en hygiène alimentaire adaptée à la restauration commerciale ». Permis : mention « loueurs de chambres d’hôtes » (Cerfa 14407).</p></div></div>
      <div class="fn rv"><div class="fn-i"><i class="ph ph-wallet"></i></div><div><h3 class="fn-t">Le financement</h3><p class="fn-p">CPF si la formation est sur Mon Compte Formation, ou ton fonds d’assurance formation si tu es à ton compte. <a href="${HUB}#financement">En savoir plus</a></p></div></div>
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
${autres.map(([s, x]) => `      <a class="rgl rv" href="${HUB}/${s}"><span>${esc(x.nom)}<small>${x.hygiene.length} organismes autorisés</small></span><i class="ph-bold ph-arrow-right"></i></a>`).join('\n')}
      <a class="rgl rv" href="${HUB}"><span>Toutes les formations<small>Obligatoires ou conseillées</small></span><i class="ph-bold ph-arrow-right"></i></a>
    </div>
  </div>
</section>

${faqHtml(`Se former ${en.replace(r.nom, '')}<em>${esc(r.nom)}</em>`, faq, sources)}

${cta}`
  return doc({ url, title, desc, lds: [fil([['Accueil', '/'], ['Formations obligatoires', HUB], [r.nom, url]]), faqLd(faq)], hero, body })
}

// ── Fiche d'un centre ──
function pageCentre(f) {
  const r = pub.regions[f.region]
  const nom = joli(f.nom)
  const v = ville(f.ville)
  const dep = f.departement
  const depNom = dep ? deps.get(dep) : null
  const voisins = [...fiches.values()].filter(x => x !== f && x.region === f.region && x.departement && x.departement === dep).sort((a, b) => (b.formations.size - a.formations.size) || a.nom.localeCompare(b.nom, 'fr')).slice(0, 10)
  const villesRegion = (villesParRegion.get(r.code) || []).filter(x => x.pages?.hote)
  const villesProches = villesRegion.filter(x => x.departement?.code === dep).concat(villesRegion.filter(x => x.departement?.code !== dep)).slice(0, 3)
  const permisVilles = f.permis ? [...f.permis.villes].map(ville) : []
  const items = [...f.formations]
  // Titre de 60 caractères au plus : « Nom : formation hygiène alimentaire », raccourci si besoin
  const sujet = items.length > 1 ? 'hygiène et permis' : f.formations.has('hygiene') ? 'hygiène alimentaire' : 'permis d’exploitation'
  const t60 = [`${nom} : formation ${sujet}`, `${nom} : ${sujet}`, `${nom} : formation`, nom].find(t => t.length <= 60) || `${nom.slice(0, 57).replace(/\s+\S*$/, '')}…`
  const lieu = `${v}${dep ? ` (${dep})` : ''}`
  const phrases = [
    f.formations.has('hygiene') ? `autorisé par le préfet de la région ${r.nom} à dispenser la formation hygiène alimentaire en restauration commerciale${f.hygiene?.date ? ` (arrêté du ${f.hygiene.date})` : ''}` : null,
    f.formations.has('permis') ? `déclare des sessions du permis d’exploitation pour les loueurs de chambres d’hôtes au catalogue public des Carif-Oref${permisVilles.length ? ` (${permisVilles.slice(0, 4).join(', ')})` : ''}` : null,
  ].filter(Boolean)
  const desc = `${nom}, organisme de formation à ${lieu} : ${phrases.join(' ; ')}. Formations, adresse et sources officielles.`.slice(0, 300)
  const faq = [
    ...(f.formations.has('hygiene') ? [[`${nom} est-il autorisé pour la formation hygiène alimentaire ?`, `Oui. ${nom} figure sur la liste des organismes autorisés publiée par arrêté du préfet de la région ${r.nom}${f.hygiene?.date ? ` du ${f.hygiene.date}` : ''}. Cette formation dure 14 heures au moins.`]] : []),
    ...(f.formations.has('permis') ? [[`${nom} propose-t-il le permis d’exploitation chambres d’hôtes ?`, `${nom} déclare des sessions du permis d’exploitation pour les loueurs de chambres d’hôtes au catalogue public des Carif-Oref${permisVilles.length ? `, à ${permisVilles.slice(0, 4).join(', ')}` : ''}. Avant de payer, vérifie l’agrément de l’organisme et la mention « loueurs de chambres d’hôtes ».`]] : []),
    ['Comment m’inscrire ?', `Contacte directement ${nom} pour connaître les prochaines dates et le prix. Guidhôte ne prend aucune commission et ne vend pas de formation.`],
  ]
  const sources = [
    f.hygiene?.source ? [f.hygiene.source, `Arrêté du préfet de région ${r.nom}${f.hygiene.date ? ` du ${f.hygiene.date}` : ''} : organismes autorisés à la formation hygiène alimentaire en restauration commerciale`] : null,
    f.permis?.fiche ? [f.permis.fiche, `Carif-Oref : sessions « Permis d’exploitation pour les loueurs de chambres d’hôtes » de ${nom}`] : null,
    ...sourcesGenerales,
  ].filter(Boolean)
  const crumbs = [['Accueil', '/'], ['Formations obligatoires', HUB], [r.nom, `${HUB}/${f.region}`], [nom, f.url]]
  const org = { '@context': 'https://schema.org', '@type': 'EducationalOrganization', name: nom, url: BASE + f.url, address: { '@type': 'PostalAddress', ...(f.adresse ? { streetAddress: f.adresse.replace(/\s*\d{5}.*$/, '').trim() || undefined } : {}), ...(f.code_postal ? { postalCode: f.code_postal } : {}), addressLocality: v, addressRegion: r.nom, addressCountry: 'FR' }, areaServed: r.nom }
  const hero = `<header class="hero">
  ${photo(r.code, v)}
  <div class="wrap hero-g g1">
    <div>
      ${crumbHtml(crumbs)}
      <h1 class="h1">${esc(nom)}${f.formations.size > 1 ? ' : <em>hygiène et permis</em>' : f.formations.has('hygiene') ? ' : <em>formation hygiène</em>' : ' : <em>permis d’exploitation</em>'}</h1>
      <p class="hero-p">Organisme de formation à ${esc(lieu)}. ${esc(phrases.map(p => p.charAt(0).toUpperCase() + p.slice(1)).join('. '))}.</p>
      <div class="hero-b">${f.hygiene?.source ? `<a class="btn btn-y" href="${esc(f.hygiene.source)}" target="_blank" rel="noopener"><i class="ph-bold ph-seal-check"></i>Voir l’arrêté officiel</a>` : ''}${f.permis?.fiche ? `<a class="btn ${f.hygiene?.source ? 'btn-o' : 'btn-y'}" href="${esc(f.permis.fiche)}" target="_blank" rel="noopener"><i class="ph-bold ph-calendar-check"></i>Sessions du permis</a>` : ''}</div>
      ${f.type ? `<div class="maj"><i class="ph-bold ph-bank"></i>${esc(f.type)}</div>` : ''}
    </div>
    ${hs([[items.length, `formation${items.length > 1 ? 's' : ''} obligatoire${items.length > 1 ? 's' : ''} du guide`], ...(f.formations.has('hygiene') ? [[14, 'heures au moins en hygiène alimentaire', 'h']] : []), ...(f.formations.has('permis') ? [[7, 'heures pour le permis, valable 10 ans', 'h']] : []), ...(voisins.length ? [[voisins.length, `autre${voisins.length > 1 ? 's' : ''} organisme${voisins.length > 1 ? 's' : ''} ${dep ? enDep(dep, depNom) : ''}`.trim()]] : [])])}
  </div>
</header>`
  const carte = (() => { const c = dep ? coord(dep, f.ville) : null; return c ? carteSvg(r.code, dep, [{ slug: 'ici', nom: v, centre: c, region: { code: r.code }, pages: { fo: f.url } }], 'fo', new Map()) : '' })()
  const body = `<section class="sec cr" id="formations">
  <div class="wrap">
    <div class="rv"><p class="eyb">Formations proposées</p><h2 class="h2">Ce que propose <em>${esc(nom)}</em></h2><p class="intro">Les formations obligatoires du guide pour lesquelles ${esc(nom)} figure sur une liste officielle.</p></div>
    <div class="fcs f2">
${items.map(k => `      <div class="fc${FORM[k].cl} rv">
        <div class="fc-top"><div class="fc-ic"><i class="ph ${FORM[k].icone}"></i></div><span class="tag ${k === 'hygiene' ? 'ob' : 'cd'}">${k === 'hygiene' ? 'Autorisé par le préfet' : 'Offre déclarée'}</span></div>
        <div class="fc-b"><h3 class="fc-t">${FORM[k].titre}</h3><p class="fc-p">${k === 'hygiene' ? `Obligatoire pour une table d’hôtes qui ne coche pas les 4 conditions de la table d’hôtes.${f.hygiene?.date ? ` Autorisation : arrêté du ${esc(f.hygiene.date)}.` : ''}` : `Obligatoire pour servir de l’alcool à tes hôtes.${permisVilles.length ? ` Sessions : ${esc(permisVilles.join(', '))}.` : ''}`}</p><div class="kv"><span>${FORM[k].duree}</span>${k === 'permis' && f.permis?.sessions ? `<span>${f.permis.sessions} session${f.permis.sessions > 1 ? 's' : ''} déclarée${f.permis.sessions > 1 ? 's' : ''}</span>` : ''}</div>
        <div class="scs">${k === 'hygiene' && f.hygiene?.source ? chip(f.hygiene.source, `arrêté${f.hygiene.date ? ` du ${f.hygiene.date}` : ''}`) : ''}${k === 'permis' && f.permis?.fiche ? chip(f.permis.fiche, 'Carif-Oref') : ''}</div>
        <a class="fc-go" href="${FORM[k].ou}">Tout savoir sur cette formation <i class="ph-bold ph-arrow-right"></i></a></div>
      </div>`).join('\n')}
${items.length === 1 ? `      <div class="fc n rv">
        <div class="fc-top"><div class="fc-ic"><i class="ph ph-list-checks"></i></div><span class="tag co">Avant de t’inscrire</span></div>
        <div class="fc-b"><h3 class="fc-t">Trois questions à poser</h3><p class="fc-p">Les prochaines dates et le lieu, le prix, et si la formation peut être payée par ton CPF ou ton fonds d’assurance formation.</p><div class="kv"><span>Dates</span><span>Prix</span><span>Financement</span></div>
        <a class="fc-go" href="${HUB}#financement">Comment la financer <i class="ph-bold ph-arrow-right"></i></a></div>
      </div>` : ''}
    </div>
  </div>
</section>

<section class="sec" id="coordonnees">
  <div class="wrap">
    <div class="rv"><p class="eyb">Coordonnées officielles</p><h2 class="h2">Où se trouve <em>${esc(nom)}</em></h2></div>
    <div class="rg-grid rv">
      ${carte ? `<div class="rg-map">${carte}<p>Fond de carte : IGN, Licence Ouverte</p></div>` : '<div></div>'}
      <div class="coord">
        <div class="coord-l"><i class="ph ph-map-pin"></i><div><b>Adresse</b><span>${esc(f.adresse ? joli(f.adresse.replace(/\s*\d{5}.*$/, '')) : '')}${f.adresse ? '<br>' : ''}${esc(`${f.code_postal ? `${f.code_postal} ` : ''}${v}`)}</span></div></div>
        <div class="coord-l"><i class="ph ph-buildings"></i><div><b>Département et région</b><span>${esc(depNom || '')}${depNom ? ', ' : ''}${esc(r.nom)}</span></div></div>
        ${f.type ? `<div class="coord-l"><i class="ph ph-bank"></i><div><b>Statut</b><span>${esc(f.type)}</span></div></div>` : ''}
        <div class="warn"><i class="ph-bold ph-hand-waving"></i><p><b>C’est ton organisme ?</b> Tu veux ajouter ton site, corriger une information ou retirer cette fiche : <a href="/contact">écris-moi</a>, je la mets à jour sous 48 heures.</p></div>
      </div>
    </div>
  </div>
</section>

${voisins.length ? `<section class="sec cr">
  <div class="wrap">
    <div class="rv"><p class="eyb">Autres centres ${dep ? esc(enDep(dep, depNom)) : ''}</p><h2 class="h2">Comparer avant <em>de t’inscrire</em></h2></div>
    <div class="rg-list rv">${voisins.map(ligneOrg).join('')}</div>
    <a class="btn btn-g" style="margin-top:22px" href="${HUB}/${f.region}"><i class="ph-bold ph-map-trifold"></i>Tous les centres ${esc(enRegion(r.nom))}</a>
  </div>
</section>` : ''}

${villesProches.length ? `<section class="sec dk">
  <div class="wrap">
    <div class="rv"><p class="eyb">Ouvrir sa location</p><h2 class="h2">Les guides <em>près ${/^[AEIOUYÂÉÈÊÎÔH]/i.test(v) ? 'd’' : 'de '}${esc(v)}</em></h2></div>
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
for (const f of fiches.values()) {
  const out = path.join(ROOT, f.url.slice(1), 'index.html')
  mkdirSync(path.dirname(out), { recursive: true })
  writeFileSync(out, pageCentre(f))
}

// Grille des régions sur la page principale et la fiche permis
const grille = () => `<!-- REGIONS-FORMATIONS:START -->
    <div class="rgrid" style="margin-top:18px">
${publiees.map(([s, x]) => `      <a class="rgl rv" href="${HUB}/${s}"><span>${esc(x.nom)}<small>${x.hygiene.length} organismes autorisés${x.permis.length ? `, ${x.permis.length} pour le permis` : ''}</small></span><i class="ph-bold ph-arrow-right"></i></a>`).join('\n')}
    </div>
    <!-- REGIONS-FORMATIONS:END -->`
for (const file of [hubF, permisF]) {
  let h = readFileSync(file, 'utf8')
  if (!h.includes('.rgrid{')) h = h.replace('</style>', `${CSS_PLUS}</style>`)
  if (h.includes('<!-- REGIONS-FORMATIONS:START -->')) h = h.replace(/<!-- REGIONS-FORMATIONS:START -->[\s\S]*?<!-- REGIONS-FORMATIONS:END -->/, grille())
  else h = h.replace(/<div class="soon rv">[\s\S]*?<\/div>/, grille())
  writeFileSync(file, h)
}

// Sitemap : section « Formations obligatoires » réécrite à chaque passage
const smF = path.join(ROOT, 'sitemap.xml')
let sm = readFileSync(smF, 'utf8')
const jour = new Date().toISOString().slice(0, 10)
const urls = [...publiees.map(([s]) => [`${HUB}/${s}`, '0.75']), ...[...fiches.values()].map(f => [f.url, '0.5'])]
const bloc = `  <!-- FORMATIONS-CENTRES:START -->\n${urls.map(([u, p]) => `  <url>\n    <loc>${BASE}${u}</loc>\n    <lastmod>${jour}</lastmod>\n    <changefreq>monthly</changefreq>\n    <priority>${p}</priority>\n  </url>\n`).join('')}  <!-- FORMATIONS-CENTRES:END -->\n`
// Anciennes entrées des pages région (avant les marqueurs) retirées
sm = sm.replace(new RegExp(`  <url>\\s*<loc>${BASE.replace(/\./g, '\\.')}${HUB}/(?!permis-exploitation)[a-z0-9-]+(?:/[a-z0-9-]+)?</loc>[\\s\\S]*?</url>\\n`, 'g'), '')
if (sm.includes('<!-- FORMATIONS-CENTRES:START -->')) sm = sm.replace(/  <!-- FORMATIONS-CENTRES:START -->[\s\S]*?<!-- FORMATIONS-CENTRES:END -->\n/, bloc)
else sm = sm.replace(/(<url>\s*<loc>https:\/\/guidhote\.fr\/formations-obligatoires-hote\/permis-exploitation-chambres-hotes<\/loc>[\s\S]*?<\/url>\n)/, `$1${bloc}`)
writeFileSync(smF, sm)
console.log(`Pages région : ${publiees.length}, fiches centre : ${fiches.size}`)
