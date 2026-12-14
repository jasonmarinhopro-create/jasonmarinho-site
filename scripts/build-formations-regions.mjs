// Pages « Se former en <région> » sous /formations-obligatoires-hote (14/12/2026,
// validé par Jason). Lit data/centres-formation/publication.json (scripts/centres-publication.mjs)
// et le registre géographique ; reprend en-tête, polices et styles de la page principale
// (formations-obligatoires-hote/index.html) pour rester au design de l'accueil
// (docs/claude/design-site.md). Met aussi à jour la grille des régions de la page
// principale et de la fiche permis (marqueurs REGIONS-FORMATIONS), et le sitemap.
// Une région n'a sa page qu'avec 3 centres au moins (pas de page pauvre).
//   node scripts/build-formations-regions.mjs
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { regionsRegistre } from './lib/registre-geo.mjs'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const BASE = 'https://guidhote.fr'
const HUB = '/formations-obligatoires-hote'
const PERMIS = `${HUB}/permis-exploitation-chambres-hotes`
const MIN_CENTRES = 3
const pub = JSON.parse(readFileSync(path.join(ROOT, 'data/centres-formation/publication.json'), 'utf8'))
const hubF = path.join(ROOT, HUB.slice(1), 'index.html')
const permisF = path.join(ROOT, PERMIS.slice(1), 'index.html')
const hub = readFileSync(hubF, 'utf8')

// Morceaux repris de la page principale
const entre = (s, a, b) => { const i = s.indexOf(a); const j = s.indexOf(b, i); if (i < 0 || j < 0) throw new Error(`Repère introuvable : ${a}`); return s.slice(i, j + b.length) }
const polices = entre(hub, '<link rel="stylesheet" href="/fonts/site-fonts.css', 'phosphor-regular-subset.css') + (hub.match(/phosphor-regular-subset\.css[^>]*>/) || [''])[0].replace(/^phosphor-regular-subset\.css/, '')
const style = hub.match(/<style>([\s\S]*?)<\/style>/)[1]
const orgLd = (hub.match(/<script type="application\/ld\+json">\s*\{"@context":"https:\/\/schema\.org","@type":"Organization"[\s\S]*?<\/script>/) || [''])[0]
const fillTop = (hub.match(/<!-- FILLTOP:START -->[\s\S]*?<!-- FILLTOP:END -->/) || [''])[0]

const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
const SIGLES = new Set(['CCI', 'CMA', 'CMAR', 'GRETA', 'AFPA', 'CFA', 'SARL', 'SAS', 'SASU', 'EURL', 'EPLEFPA', 'IRTS', 'UMIH', 'IDF', 'CFPPA', 'SIAE', 'CNFCE', 'ISF', 'OF', 'BTP', 'PACA', 'CVDL'])
// Noms officiels souvent en majuscules : mis en casse normale, sigles gardés
const joli = s => /[a-z]/.test(s) ? s.trim() : s.trim().toLowerCase().replace(/(^|[\s'’(-])([a-zà-ÿ])/g, (m, a, b) => a + b.toUpperCase()).replace(/\b([A-Za-zÀ-ÿ]{2,6})\b/g, w => SIGLES.has(w.toUpperCase()) ? w.toUpperCase() : w).replace(/\b(De|Du|Des|La|Le|Les|Et|En|Au|Aux|D|L)\b(?!$)/g, w => w.toLowerCase()).replace(/^./, c => c.toUpperCase())
const ville = s => joli(s || '').replace(/\b(\d{2})\b/, (m, n) => (n === '01' ? '1er' : `${+n}e`))
const noteFr = n => String(n).replace('.', ',')
const PREP = { 'grand-est': 'dans le', 'pays-de-la-loire': 'dans les', 'hauts-de-france': 'dans les' }
const prep = s => PREP[s] || 'en'
const villesParRegion = new Map(regionsRegistre().map(r => [r.code, r.villes]))
const deps = new Map(JSON.parse(readFileSync(path.join(ROOT, 'scripts/data/geo/departements.json'), 'utf8')).map(d => [d.code, d.nom]))

const publiees = Object.entries(pub.regions).filter(([, r]) => r.hygiene.length + r.permis.length >= MIN_CENTRES).sort((a, b) => a[1].nom.localeCompare(b[1].nom, 'fr'))
const releve = pub.notes_releve ? new Date(pub.notes_releve).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' }) : null

const CSS_PLUS = `
.rg-stats{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;padding:6px}
.rg-st{background:#fff;color:var(--td);border-radius:16px;padding:16px}
.rg-st b{display:block;font-family:'Fraunces','Fraunces Fallback',serif;font-weight:300;font-size:40px;line-height:1;color:var(--g)}
.rg-st span{display:block;font-size:13px;color:var(--tl);margin-top:8px;line-height:1.35}
.rg-src{display:flex;align-items:center;gap:10px;background:var(--y);color:var(--gd);border-radius:16px;padding:14px 16px;margin:6px;font-size:14px;line-height:1.4}
.rg-src i{font-size:20px;flex:none}
.top{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:14px}
.tc{background:#fff;border:1px solid var(--bd);border-radius:20px;padding:20px;display:flex;flex-direction:column;gap:10px;transition:transform .25s,box-shadow .25s}
.tc:hover{transform:translateY(-3px);box-shadow:0 18px 40px rgba(0,51,41,.08)}
.tc-h{display:flex;justify-content:space-between;align-items:flex-start;gap:10px}
.tc-n{display:inline-flex;align-items:center;gap:5px;background:var(--yw);color:#6B5200;font-weight:700;font-size:14px;padding:5px 10px;border-radius:100px;white-space:nowrap}
.tc-n small{font-weight:500;color:var(--tm);font-size:12px}
.tc-t{font-family:'Fraunces','Fraunces Fallback',serif;font-size:20px;line-height:1.2;margin:0}
.tc-v{font-size:14px;color:var(--tl);display:flex;align-items:center;gap:6px}
.tc-l{display:flex;flex-wrap:wrap;gap:8px;margin-top:auto;padding-top:6px}
.tc-l a{font-size:13.5px;font-weight:600;color:var(--g);text-decoration:none;display:inline-flex;align-items:center;gap:5px}
.tc-l a:hover{text-decoration:underline}
.tag-k{font-size:11.5px;font-weight:600;letter-spacing:.04em;padding:4px 9px;border-radius:100px;background:var(--chip);color:var(--tm);white-space:nowrap}
.flt{display:flex;flex-wrap:wrap;gap:8px;margin:0 0 18px}
.flt button{border:1px solid var(--bd);background:#fff;font:inherit;font-size:13.5px;font-weight:500;color:var(--tm);padding:7px 13px;border-radius:100px;cursor:pointer;transition:background .2s,color .2s}
.flt button[aria-pressed="true"]{background:var(--gd);color:#fff;border:1px solid var(--gd)}
.lst{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}
.li{background:#fff;border:1px solid var(--bd);border-radius:14px;padding:12px 14px;display:flex;justify-content:space-between;gap:10px;align-items:flex-start}
.li b{display:block;font-size:14.5px;font-weight:600;line-height:1.3}
.li span{display:block;font-size:13px;color:var(--tl);margin-top:2px}
.li em{font-style:normal;font-size:12.5px;font-weight:600;color:#6B5200;white-space:nowrap}
.li[hidden]{display:none}
.pm{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:14px}
.pm-c{background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.1);border-radius:20px;padding:22px;display:flex;flex-direction:column;gap:8px}
.pm-c h3{font-family:'Fraunces','Fraunces Fallback',serif;font-weight:400;font-size:21px;margin:0;color:#fff}
.pm-c p{margin:0;font-size:14.5px;color:rgba(255,255,255,.72);line-height:1.5}
.pm-c a{color:var(--y);font-weight:600;font-size:14px;text-decoration:none;margin-top:auto}
.pm-n{color:var(--y);font-size:13.5px;font-weight:600}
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
@media (max-width:1100px){.top,.lst,.pm,.rgrid{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media (max-width:640px){.top,.lst,.pm,.rgrid,.rg-stats{grid-template-columns:minmax(0,1fr)}.rg-st b{font-size:34px}}
`

const JS = `<script>
(function(){
  var els=document.querySelectorAll('.rv');
  if(!('IntersectionObserver' in window))return;
  document.documentElement.classList.add('rvjs');
  var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}})},{rootMargin:'0px 0px -8% 0px'});
  els.forEach(function(e){io.observe(e)});
})();
(function(){
  var f=document.getElementById('flt');if(!f)return;
  var items=document.querySelectorAll('#lst .li');
  f.querySelectorAll('button').forEach(function(b){
    b.addEventListener('click',function(){
      f.querySelectorAll('button').forEach(function(x){x.setAttribute('aria-pressed','false')});
      b.setAttribute('aria-pressed','true');
      var d=b.getAttribute('data-dep');
      items.forEach(function(li){li.hidden=!!d&&li.getAttribute('data-dep')!==d});
    });
  });
})();
</script>`

const chip = (url, txt) => `<a class="sc" href="${esc(url)}" target="_blank" rel="noopener"><i class="ph ph-seal-check"></i>${esc(txt)}</a>`
const lienGoogle = c => c.fiche_google ? `<a href="${esc(c.fiche_google)}" target="_blank" rel="noopener"><i class="ph-bold ph-map-pin"></i>Fiche Google</a>` : ''

function page(slug, r) {
  const url = `${HUB}/${slug}`
  const top = [...r.hygiene.filter(c => c.mis_en_avant).map(c => ({ ...c, type: 'Hygiène alimentaire' })), ...r.permis.filter(c => c.mis_en_avant).map(c => ({ ...c, type: 'Permis d’exploitation', ville: c.villes.join(', ') }))].sort((a, b) => (b.note || 0) - (a.note || 0) || b.avis - a.avis).slice(0, 12)
  const depsPresents = [...new Set(r.hygiene.map(c => c.departement))].filter(d => r.deps.includes(d)).sort()
  const dates = [...new Set(r.sources_hygiene.map(s => s.date).filter(Boolean))]
  const villes = (villesParRegion.get(r.code) || []).filter(v => v.pages?.hote)
  const autres = publiees.filter(([s]) => s !== slug)
  const p = prep(slug)
  const title = `Formation hygiène et permis ${p} ${r.nom}`
  const desc = `${r.hygiene.length} organismes autorisés pour la formation hygiène alimentaire${r.permis.length ? ` et ${r.permis.length} pour le permis d’exploitation chambres d’hôtes` : ''} ${p} ${r.nom}, avec leur note Google et l’arrêté officiel.`
  const faq = [
    [`Où suivre la formation hygiène alimentaire ${p} ${r.nom} ?`, `Auprès d’un des ${r.hygiene.length} organismes autorisés par le préfet de région ${dates.length ? `(liste publiée par arrêté du ${dates[0]})` : ''}. Ils figurent tous sur cette page, classés par département.`],
    ['Ma table d’hôtes doit-elle suivre cette formation ?', 'Seulement si elle ne coche pas les 4 conditions de la table d’hôtes : complément de l’hébergement, menu unique de produits du terroir, table familiale, pas plus de couverts que de places d’hébergement.'],
    [`Où passer le permis d’exploitation chambres d’hôtes ${p} ${r.nom} ?`, r.permis.length ? `${r.permis.length} organisme${r.permis.length > 1 ? 's déclarent' : ' déclare'} des sessions dans la région au catalogue public des Carif-Oref. Avant de payer, vérifie qu’il est agréé et que la formation vise bien les loueurs de chambres d’hôtes.` : 'Aucun organisme ne déclare de session dans la région au catalogue public des Carif-Oref pour l’instant. Le permis est valable partout en France : une session dans une région voisine convient.'],
  ]
  const ld = [
    { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [['Accueil', '/'], ['Formations obligatoires', HUB], [r.nom, url]].map(([n, u], i) => ({ '@type': 'ListItem', position: i + 1, name: n, item: BASE + u })) },
    { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) },
  ]
  const sources = [
    ...r.sources_hygiene.map(s => [s.url, `Arrêté du préfet de région ${r.nom}${s.date ? ` du ${s.date}` : ''} : organismes autorisés à la formation hygiène alimentaire en restauration commerciale`]),
    r.page_draaf ? [r.page_draaf, `DRAAF ${r.nom} : formation à l’hygiène alimentaire en restauration commerciale`] : null,
    ['https://www.legifrance.gouv.fr/eli/decret/2025/9/6/2025-922/jo/texte', 'Légifrance, décret n° 2025-922 du 6 septembre 2025 (autorisation des organismes de formation en hygiène alimentaire)'],
    [pub.sources_generales.carif.url, 'Réseau des Carif-Oref : offres « Permis d’exploitation pour les loueurs de chambres d’hôtes » (Certif Info n° 87833)'],
    [pub.sources_generales.liste_of.url, 'Ministère du Travail : liste publique des organismes de formation (nom officiel et SIRET)'],
  ].filter(Boolean)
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
${ld.map(x => `<script type="application/ld+json">\n${JSON.stringify(x, null, 2)}\n</script>`).join('\n')}
<style>${style}${CSS_PLUS}</style>
${orgLd}
</head>
<body>
<div id="nav-mount"></div>

<header class="hero">
  <div class="wrap hero-g">
    <div>
      <nav class="crumb" aria-label="Fil d'ariane"><a href="/">Accueil</a><i class="ph ph-caret-right"></i><a href="${HUB}">Formations obligatoires</a><i class="ph ph-caret-right"></i><span>${esc(r.nom)}</span></nav>
      <h1 class="h1">Se former ${p} <em>${esc(r.nom)}</em></h1>
      <p class="hero-p">Les organismes autorisés pour la formation hygiène de la table d’hôtes, et ceux qui proposent le permis d’exploitation chambres d’hôtes, d’après les listes officielles. Avec leur note Google.</p>
      <div class="hero-b"><a class="btn btn-y" href="#mieux-notes"><i class="ph-bold ph-star"></i>Les mieux notés</a><a class="btn btn-o" href="#liste"><i class="ph ph-list-bullets"></i>Tous les centres</a></div>
      <div class="maj"><i class="ph-bold ph-seal-check"></i>${dates.length ? `Liste officielle du ${esc(dates[0])}${dates.length > 1 ? ` complétée le ${esc(dates.slice(1).join(', '))}` : ''}.` : 'Listes officielles.'}${releve ? ` Notes Google relevées le ${releve}.` : ''}</div>
    </div>
    <div class="quiz rv">
      <div class="quiz-h"><div class="quiz-t">${esc(r.nom)} <em>en chiffres</em></div><div class="quiz-n">Sources officielles</div></div>
      <div class="rg-stats">
        <div class="rg-st"><b>${r.hygiene.length}</b><span>organismes autorisés (hygiène)</span></div>
        <div class="rg-st"><b>${r.permis.length}</b><span>organismes pour le permis chambres d’hôtes</span></div>
        <div class="rg-st"><b>${top.length}</b><span>bien notés sur Google</span></div>
      </div>
      <div class="rg-src"><i class="ph-bold ph-bank"></i><span>Formation hygiène : liste arrêtée par le préfet de région. Permis : catalogue public des Carif-Oref.</span></div>
    </div>
  </div>
</header>

<main>
${top.length ? `<section class="sec cr" id="mieux-notes">
  <div class="wrap">
    <div class="rv">
      <p class="eyb">Les mieux notés</p>
      <h2 class="h2">Les centres que les élèves <em>recommandent</em></h2>
      <p class="intro">${r.regle === '4,5 et 10 avis' ? 'Note Google de 4,5/5 ou plus, avec au moins 10 avis.' : 'Note Google de 4/5 ou plus.'} Les autres centres autorisés sont listés plus bas.</p>
    </div>
    <div class="top">
${top.map(c => `      <article class="tc rv"><div class="tc-h"><span class="tag-k">${c.type}</span><span class="tc-n"><i class="ph-bold ph-star"></i>${noteFr(c.note)}<small>${c.avis} avis</small></span></div><h3 class="tc-t">${esc(joli(c.nom))}</h3><div class="tc-v"><i class="ph ph-map-pin"></i>${esc(c.type === 'Hygiène alimentaire' ? `${ville(c.ville)} (${c.departement})` : c.ville.split(', ').map(ville).join(', '))}</div><div class="tc-l">${lienGoogle(c)}${c.type === 'Hygiène alimentaire' ? (c.source ? `<a href="${esc(c.source)}" target="_blank" rel="noopener"><i class="ph-bold ph-seal-check"></i>Arrêté${c.source_date ? ` du ${esc(c.source_date)}` : ''}</a>` : '') : `<a href="${esc(c.fiche)}" target="_blank" rel="noopener"><i class="ph-bold ph-seal-check"></i>Fiche Carif-Oref</a>`}</div></article>`).join('\n')}
    </div>
  </div>
</section>` : ''}

<section class="sec" id="liste">
  <div class="wrap">
    <div class="rv">
      <p class="eyb">Formation hygiène alimentaire</p>
      <h2 class="h2">Tous les organismes <em>autorisés</em> ${p} ${esc(r.nom)}</h2>
      <p class="intro">Utile si ta table d’hôtes ne remplit pas les 4 conditions qui l’en dispensent (<a href="${HUB}#hygiene">lesquelles ?</a>). Formation de 14 heures au moins.</p>
    </div>
    ${depsPresents.length > 1 ? `<div class="flt rv" id="flt" role="group" aria-label="Filtrer par département"><button type="button" aria-pressed="true" data-dep="">Tous (${r.hygiene.length})</button>${depsPresents.map(d => `<button type="button" aria-pressed="false" data-dep="${d}">${esc(deps.get(d) || d)} (${r.hygiene.filter(c => c.departement === d).length})</button>`).join('')}</div>` : ''}
    <div class="lst" id="lst">
${r.hygiene.map(c => `      <div class="li" data-dep="${c.departement}"><div><b>${esc(joli(c.nom))}</b><span>${esc(ville(c.ville))} (${c.departement})</span></div>${c.note != null ? `<em>${noteFr(c.note)} ★</em>` : ''}</div>`).join('\n')}
    </div>
    <div class="scs"><span class="scs-l">Source${r.sources_hygiene.length > 1 ? 's' : ''}</span>${r.sources_hygiene.map(s => chip(s.url, `arrêté${s.date ? ` du ${s.date}` : ''}`)).join('')}</div>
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
${r.permis.map(o => `      <div class="pm-c rv"><h3>${esc(joli(o.nom))}</h3><p>${esc(o.villes.map(ville).join(', '))}</p>${o.note != null ? `<span class="pm-n"><i class="ph-bold ph-star"></i> ${noteFr(o.note)} (${o.avis} avis Google)</span>` : ''}<a href="${esc(o.fiche)}" target="_blank" rel="noopener">Voir les sessions <i class="ph-bold ph-arrow-up-right"></i></a></div>`).join('\n')}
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
    <div class="rv"><p class="eyb">Louer ${p} ${esc(r.nom)}</p><h2 class="h2">Les guides <em>de ta ville</em></h2></div>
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

<section class="sec" id="faq">
  <div class="wrap faq-g">
    <div class="rv"><p class="eyb">Questions fréquentes</p><h2 class="h2">Se former ${p} <em>${esc(r.nom)}</em></h2></div>
    <div class="faq rv">
${faq.map(([q, a]) => `      <details><summary>${esc(q)}<i class="ph-bold ph-plus"></i></summary><p>${esc(a)}</p></details>`).join('\n')}
      <details class="allsrc"><summary><i class="ph ph-books"></i>Toutes les sources officielles de cette page (${sources.length})<i class="ph-bold ph-caret-down"></i></summary><ol>${sources.map(([u, t]) => `<li><a href="${esc(u)}" target="_blank" rel="noopener">${esc(t)}</a></li>`).join('')}</ol></details>
    </div>
  </div>
</section>

<section class="sec" style="padding-top:0">
  <div class="wrap">
    <div class="cta rv">
      <p class="eyb" style="justify-content:center">Et après la formation</p>
      <h2 class="h2">Fais tourner ta location, <em>sans prise de tête</em></h2>
      <p>Contrats signés en ligne, planning du ménage, déclarations voyageurs et formations pratiques : tout est dans ton espace Guidhôte.</p>
      <div class="hero-b"><a href="https://app.guidhote.fr/auth/register" class="btn btn-y"><i class="ph-bold ph-rocket-launch"></i>Créer mon compte gratuit</a><a href="/services/formations" class="btn btn-o"><i class="ph ph-graduation-cap"></i>Mes formations LCD</a></div>
    </div>
  </div>
</section>
</main>

<div id="footer-mount"></div>
<script src="/nav.js" defer></script>
<script src="/footer.js" defer></script>
<script src="/cookie-banner.js" defer></script>
${JS}
${fillTop}
</body>
</html>
`
}

// 1. Pages région
for (const [slug, r] of publiees) {
  const f = path.join(ROOT, HUB.slice(1), slug, 'index.html')
  mkdirSync(path.dirname(f), { recursive: true })
  writeFileSync(f, page(slug, r))
}

// 2. Grille des régions sur la page principale et la fiche permis
const grille = (sombre = true) => `<!-- REGIONS-FORMATIONS:START -->
    <div class="rgrid" style="margin-top:18px">
${publiees.map(([s, x]) => `      <a class="rgl${sombre ? '' : ' cl'} rv" href="${HUB}/${s}"><span>${esc(x.nom)}<small>${x.hygiene.length} organismes autorisés${x.permis.length ? `, ${x.permis.length} pour le permis` : ''}</small></span><i class="ph-bold ph-arrow-right"></i></a>`).join('\n')}
    </div>
    <!-- REGIONS-FORMATIONS:END -->`
for (const f of [hubF, permisF]) {
  let h = readFileSync(f, 'utf8')
  if (!h.includes('.rgrid{')) h = h.replace('</style>', `${CSS_PLUS}</style>`)
  if (h.includes('<!-- REGIONS-FORMATIONS:START -->')) h = h.replace(/<!-- REGIONS-FORMATIONS:START -->[\s\S]*?<!-- REGIONS-FORMATIONS:END -->/, grille())
  else h = h.replace(/<div class="soon rv">[\s\S]*?<\/div>/, grille())
  writeFileSync(f, h)
}

// 3. Sitemap
const smF = path.join(ROOT, 'sitemap.xml')
let sm = readFileSync(smF, 'utf8')
const jour = new Date().toISOString().slice(0, 10)
for (const [s] of publiees) {
  const loc = `${BASE}${HUB}/${s}`
  if (sm.includes(`<loc>${loc}</loc>`)) continue
  sm = sm.replace(`<loc>${BASE}${PERMIS}</loc>`, m => m) // repère
  sm = sm.replace(/(<url>\s*<loc>https:\/\/guidhote\.fr\/formations-obligatoires-hote\/permis-exploitation-chambres-hotes<\/loc>[\s\S]*?<\/url>\n)/, `$1  <url>\n    <loc>${loc}</loc>\n    <lastmod>${jour}</lastmod>\n    <changefreq>monthly</changefreq>\n    <priority>0.75</priority>\n  </url>\n`)
}
writeFileSync(smF, sm)
console.log(`Pages région : ${publiees.length} (${publiees.map(([s]) => s).join(', ')})`)
