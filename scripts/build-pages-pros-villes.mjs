#!/usr/bin/env node
/**
 * Build script : génère les pages SEO ville × métier pros LCD :
 *
 *   /photographe-lcd-{ville}/index.html
 *   /menage-lcd-{ville}/index.html
 *
 * SOURCE DE VÉRITÉ : le tableau CITIES de footer.js (parsé à l'exécution).
 * Toute ville ajoutée dans CITIES obtient automatiquement ses 2 pages au
 * prochain run : pas de duplication de données à maintenir ici.
 *
 * Double cible par page :
 *   - HÔTES qui cherchent "photographe airbnb lyon" / "ménage airbnb lyon"
 *     → guide local (tarifs, checklist, FAQ) + CTA annuaire
 *   - PROS qui étudient leur marché local
 *     → bandeau "Rejoins l'annuaire" → /devenir-photographe-lcd | /devenir-prestataire-menage-lcd
 *
 * Choix de nommage : "lcd" dans l'URL (cohérent marque + pages revenu-lcd-*),
 * "Airbnb" travaillé dans title/meta/contenu pour capter le volume de recherche.
 *
 * Script déterministe (aucune dépendance réseau) : lancer :
 *   node scripts/build-pages-pros-villes.mjs
 * puis committer l'output. Penser à footer.js (chips auto depuis CITIES)
 * et sitemap.xml (le script imprime les <url> à jour).
 */

import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { ANNUAIRES } from './lib/annuaire-hote.mjs'
import { descPhoto, descMenage, descDepannage } from './lib/desc-pros-villes.mjs'
import { CIBLES } from './data/seo-villes-cibles.mjs'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const ROOT = path.resolve(__dirname, '..')

// ── Extraction de CITIES depuis footer.js (source unique de vérité) ────────
function loadCities() {
  const src = fs.readFileSync(path.join(ROOT, 'footer.js'), 'utf8')
  const start = src.indexOf('var CITIES = [')
  if (start === -1) throw new Error('CITIES introuvable dans footer.js')
  const open = src.indexOf('[', start)
  const end = src.indexOf('];', open)
  if (end === -1) throw new Error('Fin du tableau CITIES introuvable')
  const literal = src.slice(open, end + 1)
  // Le littéral est du JS pur (strings simples/doubles quotes) → eval contrôlé
  return new Function('return ' + literal)()
}

// Préposition française devant le nom de ville ("à Lyon", "au Touquet", "au Mans")
function prepo(name) {
  if (/^Le\s/i.test(name)) return 'au ' + name.replace(/^Le\s/i, '')
  if (/^Les\s/i.test(name)) return 'aux ' + name.replace(/^Les\s/i, '')
  return 'à ' + name
}

// Transforme une entrée CITIES brute en données page.
// adr: '75-130 €/nuit' → adrMin/adrMax. occ: "68 % d'occupation" → 68.
// ann: '~6 200 annonces' → '6 200'.
function toVille(c) {
  const adrM = c.adr.match(/(\d+)\s*-\s*(\d+)/)
  const occM = c.occ.match(/(\d+)/)
  const annM = c.ann.match(/~?\s*([\d  ]+)\s*annonces/)
  if (!adrM || !occM || !annM) throw new Error(`Données illisibles pour ${c.slug} (adr="${c.adr}" occ="${c.occ}" ann="${c.ann}")`)
  const revenuPath = `/services/simulateurs/revenus-lcd/${c.slug}`
  const revenu = fs.existsSync(path.join(ROOT, revenuPath.slice(1), 'index.html')) ? revenuPath : null
  const hote = fs.existsSync(path.join(ROOT, `devenir-hote-airbnb-${c.slug}`, 'index.html'))
  return {
    slug: c.slug,
    name: c.name,
    pre: prepo(c.name),
    adrMin: parseInt(adrM[1], 10),
    adrMax: parseInt(adrM[2], 10),
    occ: parseInt(occM[1], 10),
    annonces: annM[1].trim(),
    desc: c.desc,
    revenu,
    hote,
  }
}

// `node scripts/build-pages-pros-villes.mjs <slug> [<slug>…]` : seulement ces villes
// --metier=depannage (ou photographe, menage) : seulement les pages de ce métier
const ARGS = process.argv.slice(2)
const METIER_SEUL = (ARGS.find(a => a.startsWith('--metier=')) ?? '').slice('--metier='.length) || null
const ONLY = ARGS.filter(a => !a.startsWith('--'))
const VILLES = loadCities().map(toVille).filter(v => !ONLY.length || ONLY.includes(v.slug))
if (ONLY.length && VILLES.length !== ONLY.length) throw new Error(`Ville inconnue dans CITIES : ${ONLY.join(', ')}`)

function escHtml(s) {
  if (s == null) return ''
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;')
}

// Marché "premium" (ADR élevé) → fourchettes prestataires plus hautes
const isPremium = v => v.adrMin >= 95

// ── Squelette HTML commun ───────────────────────────────────────────────────
// desc : description courte de lib/desc-pros-villes.mjs (155 caractères au plus,
// phrase complète) ; le texte long de chaque page reste dans son JSON-LD.
function pageShell({ title, desc, canonical, jsonLd, body }) {
  return `<!DOCTYPE html>
<html lang="fr">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${escHtml(title)}</title>
<meta name="description" content="${escHtml(desc)}">
<link rel="canonical" href="${canonical}">
<meta property="og:title" content="${escHtml(title)}">
<meta property="og:description" content="${escHtml(desc)}">
<meta property="og:url" content="${canonical}">
<meta property="og:type" content="website">
<meta property="og:image" content="https://guidhote.fr/couverture-jason.webp">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:image" content="https://guidhote.fr/couverture-jason.webp">
<meta property="og:site_name" content="Guidhôte">
<meta name="robots" content="index, follow">
<link rel="shortcut icon" href="/favicon.ico">
<link rel="icon" href="/favicon.ico?v=2026-06" sizes="any">
<link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png?v=2026-06">
<link rel="manifest" href="/manifest.json?v=2026-06">
<meta name="theme-color" content="#004C3F">
<link rel="stylesheet" href="/fonts/site-fonts.css?v=0e0c369807">
<link rel="stylesheet" type="text/css" href="/fonts/phosphor-bold-subset.css?v=29999e9550">
<style>
:root{--g:#004C3F;--gd:#003329;--y:#FFD56B;--cr:#F7F5F0;--w:#FDFCF9;--td:#0F1A0D;--tm:#3D5038;--tl:#5A6B57;--bd:rgba(0,76,63,.09)}
*,*::before,*::after{box-sizing:border-box;margin:0;padding:0}
html{scroll-behavior:smooth}
body{font-family:'Outfit','Outfit Fallback',sans-serif;background:var(--w);color:var(--td);padding-top:64px}
body::before{content:'';position:fixed;top:0;left:0;right:0;height:64px;background:var(--gd);z-index:100}
a{color:inherit}
.hero{background:linear-gradient(160deg,#001a11 0%,var(--gd) 55%,#00463a 100%);padding:clamp(48px,7vw,80px) 0 clamp(44px,6vw,64px);color:#fff;position:relative;overflow:hidden}
.hero::before{content:"";position:absolute;inset:0;background:radial-gradient(ellipse 60% 70% at 75% 40%,rgba(255,213,107,.05),transparent 70%);pointer-events:none}
.s-in{max-width:1100px;margin:0 auto;padding:0 clamp(20px,5vw,48px);position:relative}
.brd{font-size:13px;color:rgba(255,255,255,.4);margin-bottom:22px}
.brd a{color:rgba(255,255,255,.55);text-decoration:none}
.lbl{display:inline-block;font-size:11px;font-weight:600;letter-spacing:1.5px;text-transform:uppercase;color:rgba(255,213,107,.7);margin-bottom:14px}
.lbl.dk{color:var(--g)}
h1{font-family:'Fraunces','Fraunces Fallback',serif;font-size:clamp(30px,4.5vw,48px);font-weight:400;line-height:1.1;letter-spacing:-.5px;margin:0 0 16px}
h1 em{color:var(--y);font-style:italic;font-weight:300}
.lead{font-size:clamp(15px,1.5vw,16.5px);color:rgba(255,255,255,.68);line-height:1.75;max-width:660px;margin:0 0 26px}
.lead strong{color:#fff;font-weight:600}
.hero-ctas{display:flex;gap:12px;flex-wrap:wrap}
.btn-p{display:inline-flex;align-items:center;gap:8px;background:var(--y);color:var(--gd);font-weight:600;font-size:14.5px;padding:13px 24px;border-radius:10px;text-decoration:none;transition:all .2s}
.btn-p:hover{background:#ffe08f;transform:translateY(-1px)}
.btn-ol{display:inline-flex;align-items:center;gap:8px;border:1px solid rgba(255,255,255,.25);color:rgba(255,255,255,.8);font-weight:500;font-size:14px;padding:12px 20px;border-radius:10px;text-decoration:none;transition:all .2s}
.btn-ol:hover{border-color:rgba(255,255,255,.55);color:#fff}
.stats{display:grid;grid-template-columns:repeat(3,1fr);gap:20px;margin-top:34px;padding-top:26px;border-top:1px solid rgba(255,255,255,.09);max-width:660px}
.stat-n{font-family:'Fraunces','Fraunces Fallback',serif;font-size:clamp(22px,2.6vw,30px);color:var(--y);font-weight:400;line-height:1.1}
.stat-l{font-size:12px;color:rgba(255,255,255,.5);margin-top:5px;line-height:1.45}
@media(max-width:560px){.stats{grid-template-columns:1fr 1fr}}
.sec{padding:clamp(44px,6vw,68px) 0}
.sec.cr{background:var(--cr)}
h2{font-family:'Fraunces','Fraunces Fallback',serif;font-size:clamp(22px,2.8vw,30px);font-weight:400;color:var(--td);letter-spacing:-.3px;line-height:1.2;margin:0 0 14px}
h2 em{color:var(--g);font-style:italic;font-weight:300}
.sec p{font-size:15px;line-height:1.8;color:var(--tm);max-width:760px}
.sec p+p{margin-top:12px}
.sec p strong{color:var(--td)}
.grid-2{display:grid;grid-template-columns:1fr 1fr;gap:18px;margin-top:28px}
@media(max-width:760px){.grid-2{grid-template-columns:1fr}}
.card{background:#fff;border:1px solid var(--bd);border-radius:14px;padding:24px}
.cr .card{background:#fff}
.card h3{font-family:'Fraunces','Fraunces Fallback',serif;font-size:17px;font-weight:400;color:var(--td);margin:0 0 10px}
.card p,.card li{font-size:14px;line-height:1.75;color:var(--tm)}
.tarif-table{width:100%;border-collapse:collapse;margin-top:24px;background:#fff;border:1px solid var(--bd);border-radius:14px;overflow:hidden;font-size:14px}
.tarif-table th{background:rgba(0,76,63,.05);text-align:left;padding:13px 16px;font-size:11.5px;font-weight:700;letter-spacing:.8px;text-transform:uppercase;color:var(--g);border-bottom:1px solid var(--bd)}
.tarif-table td{padding:14px 16px;border-bottom:1px solid var(--bd);color:var(--tm);line-height:1.6;vertical-align:top}
.tarif-table tr:last-child td{border-bottom:none}
.tarif-table td:first-child{font-weight:600;color:var(--td);white-space:nowrap}
.tarif-table .prix{font-family:'Fraunces','Fraunces Fallback',serif;font-weight:600;color:var(--g);white-space:nowrap}
@media(max-width:560px){.tarif-table th,.tarif-table td{padding:10px 10px;font-size:13px}.tarif-table td:first-child,.tarif-table .prix{white-space:normal}}
.check-list{list-style:none;margin-top:22px;display:grid;grid-template-columns:1fr 1fr;gap:10px 24px;max-width:760px}
@media(max-width:640px){.check-list{grid-template-columns:1fr}}
.check-list li{display:flex;align-items:flex-start;gap:10px;font-size:14.5px;line-height:1.6;color:var(--tm);padding:4px 0}
.check-list li i{color:var(--g);flex-shrink:0;margin-top:3px}
.note{margin-top:22px;padding:16px 20px;background:rgba(255,213,107,.09);border:1px solid rgba(255,213,107,.3);border-radius:12px;font-size:13.5px;line-height:1.7;color:var(--tm);max-width:760px}
.note strong{color:var(--td)}
.faq{max-width:820px}
.faq details{background:#fff;border:1px solid var(--bd);border-radius:12px;margin-top:10px;overflow:hidden}
.faq summary{padding:16px 20px;font-size:15px;font-weight:600;color:var(--td);cursor:pointer;list-style:none;display:flex;justify-content:space-between;align-items:center;gap:12px}
.faq summary::-webkit-details-marker{display:none}
.faq summary::after{content:'+';font-family:'Fraunces','Fraunces Fallback',serif;font-size:20px;color:var(--g);flex-shrink:0}
.faq details[open] summary::after{content:'–'}
.faq .faq-a{padding:0 20px 18px;font-size:14px;line-height:1.75;color:var(--tm)}
.pro-band{background:linear-gradient(160deg,#001a11 0%,var(--gd) 60%,#00463a 100%);border-radius:18px;padding:clamp(28px,4vw,44px);color:#fff;display:flex;align-items:center;gap:28px;flex-wrap:wrap;margin-top:8px}
.pro-band-txt{flex:1;min-width:260px}
.pro-band h2{color:#fff;margin-bottom:10px}
.pro-band h2 em{color:var(--y)}
.pro-band p{color:rgba(255,255,255,.65);font-size:14.5px;line-height:1.7;max-width:560px}
.links-row{display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:14px;margin-top:26px}
.link-card{display:flex;flex-direction:column;gap:6px;padding:18px 20px;background:#fff;border:1px solid var(--bd);border-radius:13px;text-decoration:none;transition:transform .18s,box-shadow .18s}
.link-card:hover{transform:translateY(-2px);box-shadow:0 10px 26px rgba(0,76,63,.10)}
.link-card .lc-t{font-size:11px;font-weight:700;letter-spacing:1px;text-transform:uppercase;color:var(--g)}
.link-card .lc-h{font-family:'Fraunces','Fraunces Fallback',serif;font-size:16px;color:var(--td);line-height:1.3}
.link-card .lc-a{font-size:12.5px;font-weight:600;color:var(--g);margin-top:4px;display:inline-flex;align-items:center;gap:5px}
</style>
${jsonLd}
<script defer src="/nav.js"></script>
</head>
<body>
${body}
<script defer src="/footer.js"></script>
<script src="/cookie-banner.js" defer></script>
</body>
</html>
`
}

function faqJsonLd(faqs) {
  return `<script type="application/ld+json">
${JSON.stringify({
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: faqs.map(f => ({
    '@type': 'Question',
    name: f.q,
    acceptedAnswer: { '@type': 'Answer', text: f.a.replace(/<[^>]+>/g, '') },
  })),
})}
</script>`
}

function breadcrumbJsonLd(items) {
  return `<script type="application/ld+json">
${JSON.stringify({
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: items.map((it, i) => ({ '@type': 'ListItem', position: i + 1, name: it.name, item: it.item })),
})}
</script>`
}

function serviceJsonLd({ name, url, desc, ville }) {
  return `<script type="application/ld+json">
${JSON.stringify({
  '@context': 'https://schema.org',
  '@type': 'Service',
  name,
  url,
  description: desc,
  inLanguage: 'fr-FR',
  provider: { '@type': 'Person', name: 'Jason Marinho', url: 'https://guidhote.fr' },
  areaServed: { '@type': 'City', name: ville, containedInPlace: { '@type': 'Country', name: 'France' } },
})}
</script>`
}

function faqHtml(faqs) {
  return `<div class="faq">${faqs.map(f => `
<details>
  <summary>${f.q}</summary>
  <div class="faq-a">${f.a}</div>
</details>`).join('')}
</div>`
}

function linksRow(v, metier) {
  const cards = []
  if (v.hote) cards.push(`<a class="link-card" href="/devenir-hote-airbnb-${v.slug}"><span class="lc-t">Guide local</span><span class="lc-h">Devenir hôte ${escHtml(v.pre)}</span><span class="lc-a">Lire le guide <i class="ph-bold ph-arrow-right"></i></span></a>`)
  if (v.revenu) cards.push(`<a class="link-card" href="${v.revenu}"><span class="lc-t">Étude de revenus</span><span class="lc-h">Combien rapporte la LCD ${escHtml(v.pre)} ?</span><span class="lc-a">Voir les chiffres <i class="ph-bold ph-arrow-right"></i></span></a>`)
  if (metier === 'depannage') {
    cards.push(`<a class="link-card" href="/menage-lcd-${v.slug}"><span class="lc-t">Autre prestataire</span><span class="lc-h">Équipe de ménage LCD ${escHtml(v.pre)}</span><span class="lc-a">Voir le guide <i class="ph-bold ph-arrow-right"></i></span></a>`)
    cards.push(`<a class="link-card" href="/photographe-lcd-${v.slug}"><span class="lc-t">Autre prestataire</span><span class="lc-h">Photographe &amp; vidéaste ${escHtml(v.pre)}</span><span class="lc-a">Voir le guide <i class="ph-bold ph-arrow-right"></i></span></a>`)
    cards.push(`<a class="link-card" href="/annuaires/depannage"><span class="lc-t">Annuaire LCD</span><span class="lc-h">Tous les pros du dépannage</span><span class="lc-a">Voir l'annuaire <i class="ph-bold ph-arrow-right"></i></span></a>`)
  } else if (metier === 'photographe') {
    cards.push(`<a class="link-card" href="/menage-lcd-${v.slug}"><span class="lc-t">Autre prestataire</span><span class="lc-h">Équipe de ménage LCD ${escHtml(v.pre)}</span><span class="lc-a">Voir le guide <i class="ph-bold ph-arrow-right"></i></span></a>`)
    cards.push(`<a class="link-card" href="/annuaires/photographes"><span class="lc-t">Annuaire LCD</span><span class="lc-h">Tous les photographes LCD</span><span class="lc-a">Voir l'annuaire <i class="ph-bold ph-arrow-right"></i></span></a>`)
  } else {
    cards.push(`<a class="link-card" href="/photographe-lcd-${v.slug}"><span class="lc-t">Autre prestataire</span><span class="lc-h">Photographe &amp; vidéaste ${escHtml(v.pre)}</span><span class="lc-a">Voir le guide <i class="ph-bold ph-arrow-right"></i></span></a>`)
    cards.push(`<a class="link-card" href="/annuaires/menage"><span class="lc-t">Annuaire LCD</span><span class="lc-h">Toutes les équipes ménage LCD</span><span class="lc-a">Voir l'annuaire <i class="ph-bold ph-arrow-right"></i></span></a>`)
  }
  return `<div class="links-row">${cards.join('')}</div>`
}

// ── PAGE PHOTOGRAPHE ────────────────────────────────────────────────────────
function buildPhotographePage(v) {
  const url = `https://guidhote.fr/photographe-lcd-${v.slug}`
  // Photographes ET vidéastes depuis le 17/10/2026 (titre ≤ 60 caractères)
  const title = [`Photographe & vidéaste Airbnb ${v.pre} : tarifs`, `Photographe & vidéaste Airbnb ${v.pre}`, `Photographe Airbnb ${v.pre} : tarifs`]
    .find(t => t.length <= 60) ?? `Photographe Airbnb ${v.pre}`
  const desc = `Trouver un photographe ou un vidéaste spécialisé Airbnb et location courte durée ${v.pre} : tarifs indicatifs, les photos indispensables, comment briefer, annuaire des photographes et vidéastes.`
  const amortNuits = Math.max(2, Math.ceil(300 / v.adrMin))
  const premium = isPremium(v)
  const t1 = premium ? '200 – 300 €' : '150 – 250 €'
  const t2 = premium ? '300 – 500 €' : '250 – 400 €'
  const t3 = premium ? '500 € et +' : '400 € et +'

  const faqs = [
    { q: `Combien coûte un photographe Airbnb ${v.pre} ?`,
      a: `Comptez <strong>${t1}</strong> pour une session essentielle (15-20 photos HDR d'un studio ou T2), <strong>${t2}</strong> pour une session standard (25-35 photos, mise en scène, retouches poussées) et <strong>${t3}</strong> pour du premium avec drone, crépuscule ou vidéo. ${premium ? `Sur un marché premium comme ${v.name}, les fourchettes sont un cran au-dessus, en rapport avec le prix des nuitées.` : `Ces fourchettes sont indicatives : chaque photographe fixe librement ses tarifs.`}` },
    { q: `En combien de temps un shooting pro est-il rentabilisé ${v.pre} ?`,
      a: `Avec un tarif moyen estimé de <strong>${v.adrMin} à ${v.adrMax} € la nuit</strong> ${v.pre}, une session standard à ~300 € est amortie en <strong>${amortNuits} nuit${amortNuits > 1 ? 's' : ''} vendue${amortNuits > 1 ? 's' : ''}</strong>. De meilleures photos aident aussi l'annonce à être cliquée et à tenir son prix.` },
    { q: `Combien de photos faut-il pour une annonce ${v.pre} ?`,
      a: `Visez <strong>25 à 35 photos</strong> : la photo de couverture (la plus travaillée, elle fait le taux de clic), chaque pièce sous 2-3 angles, les détails qui différencient (vue, baignoire, terrasse) et 2-3 photos du quartier. Sur un marché à ${v.annonces} annonces comme ${v.name}, la couverture fait la différence dans les résultats de recherche Airbnb et Booking.` },
    { q: `Faut-il un photographe spécialisé LCD plutôt qu'un photographe immobilier classique ?`,
      a: `Oui, et la nuance compte : le photographe immobilier vend des mètres carrés, le photographe LCD vend <strong>une expérience de séjour</strong>. Angles pensés pour les vignettes Airbnb/Booking, lumière chaleureuse, mise en scène voyageur (table dressée, plaid, guide ouvert)… Demandez à voir des annonces déjà photographiées par le pro avant de choisir.` },
    { q: `Une vidéo ou des vues au drone, ça vaut le coup ${v.pre} ?`,
      a: `Les photos restent la base de votre annonce sur Airbnb et Booking. Une <strong>vidéo</strong> sert surtout ailleurs : site de réservation directe, réseaux sociaux, fiche Google. Les <strong>vues aériennes au drone</strong> valent le coup pour un logement avec extérieur, vue ou terrain : demandez au pro s'il est en règle avec l'aviation civile (DGAC) et si le vol est permis à l'adresse, les règles sont plus strictes en ville. Dans l'annuaire, filtrez par photographe, vidéaste ou drone.` },
  ]

  const jsonLd = [
    serviceJsonLd({ name: `Photographe et vidéaste location courte durée ${v.pre}`, url, desc: desc.slice(0, 200), ville: v.name }),
    faqJsonLd(faqs),
    breadcrumbJsonLd([
      { name: 'Accueil', item: 'https://guidhote.fr/' },
      { name: 'Annuaire des photographes et vidéastes LCD', item: 'https://guidhote.fr/annuaires/photographes' },
      { name: `Photographe & vidéaste LCD ${v.pre}`, item: url },
    ]),
  ].join('\n')

  const body = `
<header class="hero">
  <div class="s-in">
    <div class="brd"><a href="/">Accueil</a> · <a href="/annuaires/photographes">Photographes et vidéastes LCD</a> · <span>${escHtml(v.name)}</span></div>
    <span class="lbl">Photographe &amp; vidéaste · Airbnb, Booking &amp; réservation directe</span>
    <h1>Photographe &amp; vidéaste LCD <em>${escHtml(v.pre)}</em></h1>
    <p class="lead">Sur les <strong>${v.annonces} annonces</strong> que compte ${escHtml(v.name)}, celles qui sortent du lot ont un point commun : des photos professionnelles. Tarifs indicatifs, checklist des photos indispensables, questions à poser : et l'annuaire pour trouver le bon photographe.</p>
    <div class="hero-ctas">
      <a href="/annuaires/photographes" class="btn-p"><i class="ph-bold ph-magnifying-glass"></i> Trouver un photographe LCD</a>
      <a href="/devenir-photographe-lcd" class="btn-ol"><i class="ph-bold ph-camera"></i> Je suis photographe ${escHtml(v.pre)}</a>
    </div>
    <div class="stats">
      <div><div class="stat-n">${v.adrMin}–${v.adrMax} €</div><div class="stat-l">tarif moyen par nuit ${escHtml(v.pre)} (estimation)</div></div>
      <div><div class="stat-n">${v.occ} %</div><div class="stat-l">taux d'occupation moyen (estimation)</div></div>
      <div><div class="stat-n">~${v.annonces}</div><div class="stat-l">annonces (estimation)</div></div>
    </div>
  </div>
</header>

<section class="sec">
  <div class="s-in">
    <span class="lbl dk">Le marché local</span>
    <h2>Pourquoi les photos pro comptent <em>autant ${escHtml(v.pre)}</em></h2>
    <p>${escHtml(v.desc)}</p>
    <p>Concrètement : avec des nuitées estimées à ${v.adrMin}-${v.adrMax} € et environ ${v.annonces} annonces en concurrence directe, votre photo de couverture est votre premier levier de taux de clic. Des photos professionnelles aident l'annonce à se démarquer et à défendre son prix. Une session standard à ~300 € est amortie en <strong>${amortNuits} nuit${amortNuits > 1 ? 's' : ''} vendue${amortNuits > 1 ? 's' : ''}</strong>.</p>
    <div class="note"><strong>Le réflexe anti-dépendance :</strong> de bonnes photos ne servent pas qu'Airbnb et Booking. Ce sont les mêmes visuels qui font vivre votre fiche Google Business, vos réseaux et votre canal de réservation directe : là où vous ne payez aucune commission.</div>
  </div>
</section>

<section class="sec cr">
  <div class="s-in">
    <span class="lbl dk">Budget</span>
    <h2>Tarifs indicatifs <em>${escHtml(v.pre)}</em></h2>
    <table class="tarif-table">
      <tr><th>Formule</th><th>Tarif indicatif</th><th>Ce que ça couvre</th></tr>
      <tr><td>Essentiel</td><td class="prix">${t1}</td><td>15-20 photos HDR, studio ou T2, retouches de base. Suffisant pour démarrer proprement.</td></tr>
      <tr><td>Standard</td><td class="prix">${t2}</td><td>25-35 photos, mise en scène voyageur, retouches poussées, formats optimisés vignettes plateformes. Le meilleur rapport qualité/prix pour la plupart des logements.</td></tr>
      <tr><td>Premium</td><td class="prix">${t3}</td><td>Grande maison ou villa, drone, photos crépuscule (twilight), vidéo courte pour les réseaux.</td></tr>
    </table>
    <p style="margin-top:16px;font-size:13px;color:var(--tl)">Fourchettes indicatives ${escHtml(v.pre)} : chaque photographe fixe librement ses tarifs, affichés en transparence sur sa fiche annuaire.</p>
  </div>
</section>

<section class="sec">
  <div class="s-in">
    <span class="lbl dk">Checklist</span>
    <h2>Les photos <em>indispensables</em></h2>
    <ul class="check-list">
      <li><i class="ph-bold ph-check-circle"></i><span><strong>La couverture</strong> : la pièce la plus « waouh », lumière naturelle, angle large mais honnête</span></li>
      <li><i class="ph-bold ph-check-circle"></i><span><strong>Chaque chambre</strong> : lit fait hôtelier, 2 angles minimum</span></li>
      <li><i class="ph-bold ph-check-circle"></i><span><strong>La salle de bain</strong> : serviettes pliées, zéro objet personnel</span></li>
      <li><i class="ph-bold ph-check-circle"></i><span><strong>La cuisine équipée</strong> : plan de travail dégagé, équipements visibles</span></li>
      <li><i class="ph-bold ph-check-circle"></i><span><strong>L'espace de vie mis en scène</strong> : table dressée, plaid, lumières chaudes</span></li>
      <li><i class="ph-bold ph-check-circle"></i><span><strong>Extérieurs et vue</strong> : terrasse, balcon, jardin : souvent décisifs ${escHtml(v.pre)}</span></li>
      <li><i class="ph-bold ph-check-circle"></i><span><strong>Les détails différenciants</strong> : cheminée, baignoire, machine à café, déco signature</span></li>
      <li><i class="ph-bold ph-check-circle"></i><span><strong>Le quartier</strong> : 2-3 photos qui vendent l'emplacement et l'ambiance locale</span></li>
    </ul>
    <div class="note"><strong>Avant le shooting :</strong> logement rangé comme pour un voyageur exigeant, ampoules toutes identiques (blanc chaud), rideaux ouverts, shooting calé en fin de matinée ou début d'après-midi selon l'orientation. Un bon photographe LCD vous enverra sa propre checklist de préparation : c'est bon signe.</div>
  </div>
</section>

<section class="sec cr">
  <div class="s-in">
    <span class="lbl dk">FAQ</span>
    <h2>Questions fréquentes <em>des hôtes ${escHtml(v.pre)}</em></h2>
    ${faqHtml(faqs)}
  </div>
</section>

<section class="sec" style="padding-top:14px">
  <div class="s-in">
    <div class="pro-strip"><style>.pro-strip{display:flex;flex-wrap:wrap;align-items:center;gap:12px 16px;padding:16px 18px;border-radius:16px;background:#fff;border:1px solid rgba(0,76,63,.14)}.pro-strip .ps-ic{flex:none;width:40px;height:40px;border-radius:12px;background:#E8F0EC;color:#004C3F;display:flex;align-items:center;justify-content:center;font-size:19px}.pro-strip p{flex:1 1 320px;min-width:0;margin:0;font-size:14.5px;line-height:1.55;color:#3D5038}.pro-strip p b{color:#0F1A0D}.pro-strip a{flex:none;display:inline-flex;align-items:center;gap:6px;padding:10px 16px;border-radius:10px;background:#004C3F;color:#fff;font-weight:600;font-size:14px;text-decoration:none}</style>
      <span class="ps-ic"><i class="ph-bold ph-camera"></i></span>
      <p><b>Tu es photographe ou vidéaste ${escHtml(v.pre)} ?</b> Rejoins l’annuaire : une fiche qui se voit sur Google et les demandes des hôtes de ta zone, en direct et sans commission.</p>
      <a href="/devenir-photographe-lcd">Découvrir le programme <i class="ph-bold ph-arrow-right"></i></a>
    </div>
  </div>
</section>

<section class="sec cr">
  <div class="s-in">
    <span class="lbl dk">Pour aller plus loin</span>
    <h2>Ressources LCD <em>${escHtml(v.pre)}</em></h2>
    ${linksRow(v, 'photographe')}
  </div>
</section>
`
  // Titre et description retravaillés page par page (scripts/data/seo-villes-cibles.mjs ; sous-titre : inject-seo-villes-cibles.mjs)
  const cible = CIBLES[`photographe-lcd-${v.slug}`]
  return pageShell({ title: cible?.title ?? title, desc: cible?.desc ?? descPhoto(v), canonical: url, jsonLd, body })
}

// ── PAGE MÉNAGE ─────────────────────────────────────────────────────────────
function buildMenagePage(v) {
  const url = `https://guidhote.fr/menage-lcd-${v.slug}`
  const title = `Ménage Airbnb ${v.pre} : tarifs turnover & annuaire LCD`.length <= 60
    ? `Ménage Airbnb ${v.pre} : tarifs turnover & annuaire LCD`
    : `Ménage Airbnb ${v.pre} : tarifs et annuaire`.length <= 60
      ? `Ménage Airbnb ${v.pre} : tarifs et annuaire`
      : `Ménage Airbnb ${v.pre} : tarifs`
  const desc = `Trouver une équipe de ménage spécialisée Airbnb et location courte durée ${v.pre} : tarifs turnover indicatifs, checklist complète, gestion du linge, questions à poser, annuaire des équipes.`
  const premium = isPremium(v)
  const m1 = premium ? '50 – 70 €' : '40 – 60 €'
  const m2 = premium ? '70 – 110 €' : '60 – 90 €'
  const m3 = premium ? '110 – 180 €' : '90 – 150 €'
  // Rotations/mois estimées par logement : occ% × 30 jours / séjour moyen 3 nuits
  const rotations = Math.round((v.occ / 100) * 30 / 3)

  const faqs = [
    { q: `Combien coûte un ménage Airbnb ${v.pre} ?`,
      a: `Pour un turnover complet (ménage + lits faits + contrôle), comptez <strong>${m1}</strong> pour un studio/T1, <strong>${m2}</strong> pour un T2/T3 et <strong>${m3}</strong> pour une grande maison. La gestion du linge (location et blanchisserie) s'ajoute souvent, facturée par personne ou par lit. ${premium ? `${v.name} étant un marché premium, les fourchettes sont un cran au-dessus.` : ''}` },
    { q: `Qui paie le ménage : l'hôte ou le voyageur ?`,
      a: `Le voyageur, via les <strong>frais de ménage</strong> ajoutés au prix du séjour sur Airbnb et Booking. Bien calibrés, ils couvrent intégralement votre prestataire. Attention : des frais trop élevés plombent le classement de l'annonce et le taux de conversion : visez le coût réel de votre équipe, pas une marge cachée.` },
    { q: `Que doit inclure un vrai ménage de turnover ?`,
      a: `Bien plus qu'un ménage classique : nettoyage complet, <strong>lits faits qualité hôtelière</strong>, réassort des consommables (papier, savon, café), contrôle des équipements, signalement des dégâts photos à l'appui, parfois check du lave-vaisselle/lave-linge laissés par les voyageurs. Avec un taux d'occupation estimé à ${v.occ} % ${v.pre}, un logement tourne environ <strong>${rotations} fois par mois</strong> : la régularité et la fiabilité comptent autant que la qualité.` },
    { q: `Comment trouver une équipe de ménage fiable ${v.pre} ?`,
      a: `Quatre critères non négociables : une <strong>RC pro</strong> à jour, une vraie expérience du turnover LCD (pas seulement du ménage de bureaux), la disponibilité week-ends et jours fériés (c'est là que tout se joue), et un plan B en cas d'absence. Dans l'annuaire de Guidhôte, chaque équipe affiche ses prestations, sa zone et ses tarifs : posez-lui ces questions avant de confier vos clés. Contact direct, zéro commission.` },
  ]

  const jsonLd = [
    serviceJsonLd({ name: `Ménage location courte durée ${v.pre}`, url, desc: desc.slice(0, 200), ville: v.name }),
    faqJsonLd(faqs),
    breadcrumbJsonLd([
      { name: 'Accueil', item: 'https://guidhote.fr/' },
      { name: 'Annuaire des équipes de ménage LCD', item: 'https://guidhote.fr/annuaires/menage' },
      { name: `Ménage LCD ${v.pre}`, item: url },
    ]),
  ].join('\n')

  const body = `
<header class="hero">
  <div class="s-in">
    <div class="brd"><a href="/">Accueil</a> · <a href="/annuaires/menage">Ménage LCD</a> · <span>${escHtml(v.name)}</span></div>
    <span class="lbl">Ménage turnover · Airbnb, Booking &amp; réservation directe</span>
    <h1>Équipe de ménage LCD <em>${escHtml(v.pre)}</em></h1>
    <p class="lead">Avec un taux d'occupation estimé à <strong>${v.occ} %</strong>, un logement ${escHtml(v.pre)} tourne environ ${rotations} fois par mois. Le ménage est le maillon qui fait ou défait vos avis 5 étoiles. Tarifs locaux, checklist turnover, questions à poser : et l'annuaire pour trouver la bonne équipe.</p>
    <div class="hero-ctas">
      <a href="/annuaires/menage" class="btn-p"><i class="ph-bold ph-magnifying-glass"></i> Trouver une équipe LCD</a>
      <a href="/devenir-prestataire-menage-lcd" class="btn-ol"><i class="ph-bold ph-sparkle"></i> Je fais du ménage LCD ${escHtml(v.pre)}</a>
    </div>
    <div class="stats">
      <div><div class="stat-n">~${rotations}/mois</div><div class="stat-l">turnovers par logement (estimation)</div></div>
      <div><div class="stat-n">${v.occ} %</div><div class="stat-l">taux d'occupation moyen ${escHtml(v.pre)} (estimation)</div></div>
      <div><div class="stat-n">~${v.annonces}</div><div class="stat-l">annonces (estimation)</div></div>
    </div>
  </div>
</header>

<section class="sec">
  <div class="s-in">
    <span class="lbl dk">Le marché local</span>
    <h2>Le ménage LCD ${escHtml(v.pre)}, <em>un vrai métier</em></h2>
    <p>${escHtml(v.desc)}</p>
    <p>Résultat : ~${v.annonces} annonces qui tournent, des check-out à 11h enchaînés sur des check-in à 15-16h, et zéro droit à l'erreur : la propreté pèse lourd dans les avis sur Airbnb et Booking. Une équipe spécialisée turnover, ce n'est pas « une femme de ménage » : c'est un partenaire qui connaît les standards hôteliers, gère le linge et vous alerte photos à l'appui au moindre souci.</p>
    <div class="note"><strong>Le calcul honnête :</strong> les frais de ménage payés par le voyageur couvrent la prestation. Un turnover à ${premium ? '70' : '60'} € sur un séjour de 3 nuits à ${v.adrMin}-${v.adrMax} €/nuit (repères estimés), c'est moins de ${Math.max(5, Math.round(((premium ? 70 : 60) / (3 * v.adrMin)) * 100))} % du panier : et c'est ce qui protège vos 5 étoiles.</div>
  </div>
</section>

<section class="sec cr">
  <div class="s-in">
    <span class="lbl dk">Budget</span>
    <h2>Tarifs turnover indicatifs <em>${escHtml(v.pre)}</em></h2>
    <table class="tarif-table">
      <tr><th>Logement</th><th>Tarif indicatif</th><th>Ce que ça couvre</th></tr>
      <tr><td>Studio / T1</td><td class="prix">${m1}</td><td>Turnover complet : ménage, lit fait, salle de bain, réassort consommables, contrôle.</td></tr>
      <tr><td>T2 / T3</td><td class="prix">${m2}</td><td>Idem avec 2-3 couchages, cuisine complète, souvent 2 personnes pour tenir le créneau 11h-15h.</td></tr>
      <tr><td>Maison / villa</td><td class="prix">${m3}</td><td>Grands volumes, extérieurs, parfois piscine : équipe et durée dimensionnées en conséquence.</td></tr>
      <tr><td>Gestion du linge</td><td class="prix">Sur devis</td><td>Location de linge hôtelier + blanchisserie, ou lavage sur place facturé au forfait.</td></tr>
    </table>
    <p style="margin-top:16px;font-size:13px;color:var(--tl)">Fourchettes indicatives ${escHtml(v.pre)} : chaque équipe fixe librement ses tarifs, affichés en transparence sur sa fiche annuaire.</p>
  </div>
</section>

<section class="sec">
  <div class="s-in">
    <span class="lbl dk">Checklist</span>
    <h2>La checklist turnover <em>complète</em></h2>
    <ul class="check-list">
      <li><i class="ph-bold ph-check-circle"></i><span><strong>Lits refaits qualité hôtelière</strong> : linge frais, coins carrés, plaid dressé</span></li>
      <li><i class="ph-bold ph-check-circle"></i><span><strong>Salle de bain impeccable</strong> : calcaire, joints, serviettes pliées, miroirs</span></li>
      <li><i class="ph-bold ph-check-circle"></i><span><strong>Cuisine à blanc</strong> : vaisselle rangée, frigo vidé et essuyé, plaques dégraissées</span></li>
      <li><i class="ph-bold ph-check-circle"></i><span><strong>Réassort consommables</strong> : papier, savon, éponge neuve, café/thé d'accueil</span></li>
      <li><i class="ph-bold ph-check-circle"></i><span><strong>Contrôle équipements</strong> : wifi, TV, chauffage/clim, ampoules, piles télécommandes</span></li>
      <li><i class="ph-bold ph-check-circle"></i><span><strong>Poubelles sorties</strong> et tri selon les consignes de la copropriété</span></li>
      <li><i class="ph-bold ph-check-circle"></i><span><strong>Signalement photos</strong> : dégâts, objets oubliés, stocks bas : avant le prochain check-in</span></li>
      <li><i class="ph-bold ph-check-circle"></i><span><strong>Mise en scène finale</strong> : rideaux, coussins, petit mot d'accueil : prêt pour les photos des voyageurs</span></li>
    </ul>
    <div class="note"><strong>Les 4 questions à poser avant d'engager :</strong> avez-vous une RC pro à jour ? Travaillez-vous les week-ends et jours fériés ? Quel est votre délai de réservation d'un créneau ? Qui me remplace en cas d'absence ? Une équipe pro répond aux quatre sans hésiter.</div>
  </div>
</section>

<section class="sec cr">
  <div class="s-in">
    <span class="lbl dk">FAQ</span>
    <h2>Questions fréquentes <em>des hôtes ${escHtml(v.pre)}</em></h2>
    ${faqHtml(faqs)}
  </div>
</section>

<section class="sec" style="padding-top:14px">
  <div class="s-in">
    <div class="pro-strip"><style>.pro-strip{display:flex;flex-wrap:wrap;align-items:center;gap:12px 16px;padding:16px 18px;border-radius:16px;background:#fff;border:1px solid rgba(0,76,63,.14)}.pro-strip .ps-ic{flex:none;width:40px;height:40px;border-radius:12px;background:#E8F0EC;color:#004C3F;display:flex;align-items:center;justify-content:center;font-size:19px}.pro-strip p{flex:1 1 320px;min-width:0;margin:0;font-size:14.5px;line-height:1.55;color:#3D5038}.pro-strip p b{color:#0F1A0D}.pro-strip a{flex:none;display:inline-flex;align-items:center;gap:6px;padding:10px 16px;border-radius:10px;background:#004C3F;color:#fff;font-weight:600;font-size:14px;text-decoration:none}</style>
      <span class="ps-ic"><i class="ph-bold ph-sparkle"></i></span>
      <p><b>Tu fais du ménage ${escHtml(v.pre)} ?</b> Rejoins l’annuaire : une fiche qui se voit sur Google et les demandes des hôtes de ta zone, en direct et sans commission.</p>
      <a href="/devenir-prestataire-menage-lcd">Découvrir le programme <i class="ph-bold ph-arrow-right"></i></a>
    </div>
  </div>
</section>

<section class="sec cr">
  <div class="s-in">
    <span class="lbl dk">Pour aller plus loin</span>
    <h2>Ressources LCD <em>${escHtml(v.pre)}</em></h2>
    ${linksRow(v, 'menage')}
  </div>
</section>
`
  // Titre et description retravaillés page par page (scripts/data/seo-villes-cibles.mjs ; sous-titre : inject-seo-villes-cibles.mjs)
  const cible = CIBLES[`menage-lcd-${v.slug}`]
  return pageShell({ title: cible?.title ?? title, desc: cible?.desc ?? descMenage(v), canonical: url, jsonLd, body })
}

// ── PAGE DÉPANNAGE (31/10/2026, docs/claude/projet-maintenance.md) ───────────
// Titre décidé par Jason : « Plombier, électricien et dépannage à <ville> ».
// Aucun prix ni chiffre inventé : seulement les données de la ville déjà
// publiées (occupation, annonces, description) et des conseils. Tutoiement.
export function buildDepannagePage(v) {
  const url = `https://guidhote.fr/depannage-lcd-${v.slug}`
  const title = [`Plombier, électricien et dépannage ${v.pre}`, `Plombier et dépannage Airbnb ${v.pre}`, `Dépannage Airbnb ${v.pre}`]
    .find(t => t.length <= 60) ?? `Dépannage ${v.pre}`
  const desc = `Plombier, électricien, serrurier ou multiservice pour ta location courte durée ${v.pre} : les pannes fréquentes, les questions à poser et les pros qui interviennent vite. Sans commission.`
  const rotations = Math.round((v.occ / 100) * 30 / 3)
  const cfg = ANNUAIRES.depannage
  const faqs = [
    { q: `Comment trouver un plombier ou un électricien ${v.pre} pour un Airbnb ?`,
      a: `Regarde les pros de l’annuaire qui couvrent ${escHtml(v.name)} : chaque fiche affiche ses spécialités, son délai d’intervention, ses disponibilités (soirs, week-ends, urgences) et ses tarifs. Tu peux aussi <strong>décrire ta panne</strong> : la demande part aux pros les plus proches de ton logement. Contact direct, sans commission.` },
    { q: `Combien coûte un dépannage ${v.pre} ?`,
      a: `Chaque pro fixe ses tarifs : prix du déplacement, heure de main-d’œuvre, pièces. Les fiches de l’annuaire affichent le tarif horaire, le prix du déplacement ou des formules. Fais toujours préciser le déplacement et la première heure avant l’intervention, et demande un devis écrit dès que la réparation dépasse le petit dépannage.` },
    { q: `Un pro peut-il intervenir sans moi sur place ?`,
      a: `Oui, c’est même le cas le plus courant en location courte durée : boîte à clés, serrure à code ou passage de ton équipe de ménage. Donne au pro les consignes d’accès et l’emplacement du compteur, du disjoncteur et de l’arrivée d’eau, et demande-lui une photo après l’intervention.` },
    { q: `Que faire si la panne arrive pendant un séjour ?`,
      a: `Rassure d’abord ton voyageur et, si besoin, fais-lui couper l’eau ou le courant. Puis appelle un pro qui accepte les urgences : dans l’annuaire, filtre « Urgences » ou « Le jour même ». Le plus sûr reste d’avoir deux ou trois contacts de côté ${escHtml(v.pre)} avant d’en avoir besoin.` },
    { q: `Le voyageur a cassé quelque chose : comment me faire rembourser ?`,
      a: `Garde la facture du pro et les photos avant et après : ce sont elles qui te permettent de demander le remboursement au voyageur ou à la plateforme. La marche à suivre est détaillée dans <a href="/blog/refacturer-degat-voyageur-airbnb-procedure">mon guide pour refacturer un dégât</a>.` },
  ]
  const jsonLd = [
    serviceJsonLd({ name: `Dépannage et maintenance location courte durée ${v.pre}`, url, desc: desc.slice(0, 200), ville: v.name }),
    faqJsonLd(faqs),
    breadcrumbJsonLd([
      { name: 'Accueil', item: 'https://guidhote.fr/' },
      { name: 'Dépannage et maintenance LCD', item: 'https://guidhote.fr/annuaires/depannage' },
      { name: `Dépannage ${v.pre}`, item: url },
    ]),
  ].join('\n')
  const pannes = [
    ['ph-drop', 'Fuite et plomberie', 'Fuite sous un évier, chasse d’eau qui coule, WC bouché, chauffe-eau qui ne chauffe plus.'],
    ['ph-lightning', 'Électricité', 'Disjoncteur qui saute, prise ou éclairage en panne, radiateur électrique hors service.'],
    ['ph-key', 'Serrurerie', 'Porte claquée, serrure qui force, boîte à clés ou serrure à code à remplacer.'],
    ['ph-thermometer', 'Chauffage et climatisation', 'Chaudière en défaut, clim qui ne refroidit plus au plus fort de l’été.'],
    ['ph-washing-machine', 'Électroménager', 'Lave-linge, four, plaques ou réfrigérateur : les appareils les plus sollicités.'],
    ['ph-toolbox', 'Petits travaux', 'Meuble à monter, joint à refaire, store ou volet coincé, retouches entre deux séjours.'],
  ]
  const body = `
<header class="hero">
  <div class="s-in">
    <div class="brd"><a href="/">Accueil</a> · <a href="/annuaires/depannage">Dépannage LCD</a> · <span>${escHtml(v.name)}</span></div>
    <span class="lbl">Dépannage et maintenance · Airbnb, Booking &amp; réservation directe</span>
    <h1>Plombier, électricien, dépannage <em>${escHtml(v.pre)}</em></h1>
    <p class="lead">Avec un taux d’occupation estimé à <strong>${v.occ} %</strong>, un logement ${escHtml(v.pre)} change de voyageur environ ${rotations} fois par mois. Une panne entre deux séjours ne peut pas attendre : voici les bons réflexes, les questions à poser, et les pros qui interviennent vite.</p>
    <div class="hero-ctas">
      <a href="/annuaires/depannage" class="btn-p"><i class="ph-bold ph-magnifying-glass"></i> Trouver un pro</a>
      <a href="/annuaires/depannage/inscription" class="btn-ol"><i class="ph-bold ph-wrench"></i> Je suis artisan ${escHtml(v.pre)}</a>
    </div>
    <div class="stats">
      <div><div class="stat-n">~${rotations}/mois</div><div class="stat-l">changements de voyageurs par logement (estimation)</div></div>
      <div><div class="stat-n">${v.occ} %</div><div class="stat-l">taux d’occupation moyen ${escHtml(v.pre)} (estimation)</div></div>
      <div><div class="stat-n">~${v.annonces}</div><div class="stat-l">annonces (estimation)</div></div>
    </div>
  </div>
</header>

<section class="sec">
  <div class="s-in">
    <span class="lbl dk">Le marché local</span>
    <h2>La maintenance ${escHtml(v.pre)}, <em>entre deux voyageurs</em></h2>
    <p>${escHtml(v.desc)}</p>
    <p>En location courte durée, une panne n’a pas le même poids qu’à la maison : le prochain voyageur arrive dans quelques heures, et un chauffe-eau froid ou une serrure bloquée se paie en avis. Un pro qui connaît ces contraintes intervient sur un créneau serré, sans toi sur place, et t’envoie une photo quand c’est réparé.</p>
  </div>
</section>

<section class="sec cr">
  <div class="s-in">
    <span class="lbl dk">Les pannes fréquentes</span>
    <h2>Ce qui casse le plus <em>en location courte durée</em></h2>
    <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:14px;margin-top:22px">
      ${pannes.map(([ic, t, d]) => `<div style="background:#fff;border:1px solid var(--bd);border-radius:14px;padding:18px"><i class="ph-bold ${ic}" style="font-size:22px;color:var(--g)"></i><h3 style="font-family:'Fraunces','Fraunces Fallback',serif;font-weight:400;font-size:18px;margin:8px 0 6px;color:var(--td)">${t}</h3><p style="font-size:14px;line-height:1.6;color:var(--tm);margin:0">${d}</p></div>`).join('\n      ')}
    </div>
  </div>
</section>

<section class="sec">
  <div class="s-in">
    <span class="lbl dk">Avant la panne</span>
    <h2>${cfg.prepareTitle}</h2>
    <ul class="check-list">
      ${cfg.prepare.map(t => `<li><i class="ph-bold ph-check-circle"></i><span>${escHtml(t)}</span></li>`).join('\n      ')}
    </ul>
    <div class="note"><strong>Les ${cfg.questions.length} questions à poser avant d’appeler :</strong> ${cfg.questions.map(([q]) => escHtml(q)).join(' ')} Un pro sérieux répond à toutes sans hésiter.</div>
  </div>
</section>

<section class="sec cr">
  <div class="s-in">
    <span class="lbl dk">FAQ</span>
    <h2>Questions fréquentes <em>des hôtes ${escHtml(v.pre)}</em></h2>
    ${faqHtml(faqs)}
  </div>
</section>

<section class="sec" style="padding-top:14px">
  <div class="s-in">
    <div class="pro-strip"><style>.pro-strip{display:flex;flex-wrap:wrap;align-items:center;gap:12px 16px;padding:16px 18px;border-radius:16px;background:#fff;border:1px solid rgba(0,76,63,.14)}.pro-strip .ps-ic{flex:none;width:40px;height:40px;border-radius:12px;background:#E8F0EC;color:#004C3F;display:flex;align-items:center;justify-content:center;font-size:19px}.pro-strip p{flex:1 1 320px;min-width:0;margin:0;font-size:14.5px;line-height:1.55;color:#3D5038}.pro-strip p b{color:#0F1A0D}.pro-strip a{flex:none;display:inline-flex;align-items:center;gap:6px;padding:10px 16px;border-radius:10px;background:#004C3F;color:#fff;font-weight:600;font-size:14px;text-decoration:none}</style>
      <span class="ps-ic"><i class="ph-bold ph-wrench"></i></span>
      <p><b>Tu es artisan ou multiservice ${escHtml(v.pre)} ?</b> Rejoins l’annuaire : une fiche vitrine sur Google, les demandes des hôtes et des conciergeries de ta zone, sans commission.</p>
      <a href="/annuaires/depannage/inscription">Créer ma fiche <i class="ph-bold ph-arrow-right"></i></a>
    </div>
  </div>
</section>

<section class="sec cr">
  <div class="s-in">
    <span class="lbl dk">Pour aller plus loin</span>
    <h2>Ressources LCD <em>${escHtml(v.pre)}</em></h2>
    ${linksRow(v, 'depannage')}
  </div>
</section>
`
  return pageShell({ title, desc: descDepannage(v), canonical: url, jsonLd, body })
}

// ── MAIN ────────────────────────────────────────────────────────────────────
// Importé (tests, autres scripts) : rien n'est écrit.
const BUILDERS = { photographe: buildPhotographePage, menage: buildMenagePage, depannage: buildDepannagePage }
if (METIER_SEUL && !BUILDERS[METIER_SEUL]) throw new Error(`Métier inconnu : ${METIER_SEUL}`)
const isMain = (() => { try { return fs.realpathSync(process.argv[1] ?? '') === fs.realpathSync(fileURLToPath(import.meta.url)) } catch { return false } })()
let count = 0
if (isMain) for (const v of VILLES) {
  for (const [metier, build] of Object.entries(BUILDERS)) {
    if (METIER_SEUL && metier !== METIER_SEUL) continue
    const dir = path.join(ROOT, `${metier}-lcd-${v.slug}`)
    fs.mkdirSync(dir, { recursive: true })
    fs.writeFileSync(path.join(dir, 'index.html'), build(v), 'utf8')
    count++
  }
}
if (isMain) console.log(`[build-pages-pros-villes] ✓ ${count} pages générées (${VILLES.length} villes)`)
