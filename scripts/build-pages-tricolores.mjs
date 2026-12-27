#!/usr/bin/env node
// Pages Les Tricolores (23/12/2026, Jason : « crée-moi toutes ces pages comme Lodgify »,
// code GUIDHOTE11 créé par Les Tricolores, e-mail d'Ève du 23/12/2026).
// Même gabarit que /partenaires/les-tricolores (CSS repris de la page générée par
// build-pages-partenaires.mjs, à lancer avant). Une intention par page, sans cannibalisation :
//   /code-promo-les-tricolores                  « code promo Les Tricolores », GUIDHOTE11
//   /les-tricolores-prix                        « Les Tricolores prix / tarifs », formules et adresses
//   /les-tricolores-avis                        « Les Tricolores avis », points forts et limites
//   /comparatif-domiciliation-domicile-bureau   « domiciliation ou domicile », choisir l'adresse de sa société
// L'article /blog/domiciliation-entreprise-paris-cfe vise « domiciliation Paris », « adresse à Paris », « CFE Paris ».
// Prix relevés sur lestricolores.fr et dans la présentation partenaire (décembre 2026) :
// docs/claude/seo-partenaires.md, « Les Tricolores ».
//   node scripts/build-pages-tricolores.mjs
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const SITE = 'https://guidhote.fr'
const AFF = 'https://www.lestricolores.fr/?ae=420'
const CODE = 'GUIDHOTE11'
const RELEVE = 'décembre 2026'
const PUBLIE = '2026-12-23'

// ── Prix (HT par mois) ────────────────────────────────────────────────
// Formules : adresse « dès » + options. Essentiel 14,90 ; Scan = + scan 4,90 (19,80) ;
// Premium = + scan 4,90 + réexpédition quotidienne 9,90 (29,70). Annuel : -10 %. Code : -11 %.
// En annuel, les remises se suivent : -10 %, puis -11 % sur le prix déjà remisé, soit -19,9 %
// (e-mail d'Ève du 23/12/2026, exemple Scan : 237,60 puis 213,84 puis 190,32 € HT). Jamais « -21 % ».
const ANNUEL = 0.10, REMISE = 0.11
const ADRESSES = [
  // [nom, adresse, ville, dès HT/mois]
  ['Victor Hugo', '138 avenue Victor Hugo', 'Paris 16e', 14.90],
  ['Bastille', '61 rue de Lyon', 'Paris 12e', 14.90],
  ['Parc Monceau', '58 rue de Monceau', 'Paris 8e', 17.90],
  ['Arc de Triomphe', '6 rue d’Armaillé', 'Paris 17e', 17.90],
  ['Neuilly-sur-Seine', '', 'Neuilly-sur-Seine (92)', 14.90],
  ['Vincennes', '', 'Vincennes (94)', 14.90],
  ['Les Lilas', '145 rue de Noisy-le-Sec', 'Les Lilas (93)', 14.90],
  ['Pontoise', '', 'Pontoise (95)', 14.90],
  ['Lille', '', 'Lille', 17.90],
  ['Lyon', '', 'Lyon', 19.90],
  ['Marseille', '', 'Marseille', 14.90],
]
const FORMULES = [
  { nom: 'Trico Essentiel', plus: 0, d: 'Adresse de domiciliation, réexpédition mensuelle du courrier (affranchissement compris)' },
  { nom: 'Trico Scan', plus: 4.90, d: 'Essentiel, plus la numérisation quotidienne du courrier et l’application mobile', hot: true },
  { nom: 'Trico Premium', plus: 14.80, d: 'Scan, plus la réexpédition quotidienne du courrier' },
]
const r2 = x => Math.round(x * 100 + 1e-9) / 100
const eur = x => r2(x).toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' €'
const prix = base => {
  const m = base, mc = r2(base * (1 - REMISE))
  const a = r2(base * 12 * (1 - ANNUEL)), ac = r2(a * (1 - REMISE))
  return { m, mc, a, am: r2(a / 12), ac, acm: r2(ac / 12), eco: r2(base * 12 - ac) }
}

// ── Gabarit (CSS de la page partenaire) ──────────────────────────────
const partenaire = fs.readFileSync(path.join(ROOT, 'partenaires/les-tricolores/index.html'), 'utf8')
const CSS = partenaire.slice(partenaire.indexOf('<style>') + 7, partenaire.indexOf('</style>'))
const LIENS_TETE = partenaire.slice(partenaire.indexOf('<link rel="shortcut icon"'), partenaire.indexOf('<script type="application/ld+json">')).replace(/<!-- FONTLOAD:START -->[\s\S]*?<!-- FONTLOAD:END -->\n?/, '').trim()
const CSS_PLUS = `
  .tbw{overflow-x:auto;margin-top:22px;border:1px solid var(--bd);border-radius:16px;background:#fff}
  .tb{width:100%;border-collapse:collapse;font-size:14.5px;min-width:640px}
  .tb th,.tb td{padding:13px 16px;text-align:left;border-bottom:1px solid var(--bd);vertical-align:top;line-height:1.55}
  .tb thead th{background:var(--cr);font-size:12.5px;letter-spacing:.06em;text-transform:uppercase;color:var(--tl);font-weight:600}
  .tb tbody tr:last-child td{border-bottom:0}
  .tb td b{font-weight:600;color:var(--td)}
  .tb .hl{background:#FFF9E6}
  .tb .ok{color:var(--g);font-weight:600}
  .calc{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:16px;margin-top:22px;align-items:stretch}
  @media(max-width:860px){.calc{grid-template-columns:1fr}}
  .calc .card label{display:block;font-size:13px;font-weight:600;color:var(--td);margin:14px 0 6px}
  .calc .card label:first-child{margin-top:0}
  .calc select{width:100%;height:46px;border:1px solid var(--bd2);border-radius:12px;padding:0 12px;font:inherit;font-size:15px;background:#fff;color:var(--td)}
  .calc .seg{display:flex;gap:8px;flex-wrap:wrap}
  .calc .seg button{flex:1;min-width:120px;height:44px;border-radius:12px;border:1px solid var(--bd2);background:#fff;font:inherit;font-size:14.5px;cursor:pointer;color:var(--td)}
  .calc .seg button[aria-pressed="true"]{background:var(--g);border-color:var(--g);color:#fff}
  .calc .res{background:linear-gradient(160deg,var(--gx),var(--g));border-radius:20px;padding:24px;color:#fff;display:flex;flex-direction:column;gap:10px}
  .calc .res .big{font-family:'Fraunces','Fraunces Fallback',serif;font-weight:300;font-size:48px;line-height:1;color:var(--y)}
  .calc .res .big small{font-size:16px;font-style:italic;color:rgba(255,255,255,.8);margin-left:6px}
  .calc .res p{margin:0;color:rgba(255,255,255,.82);font-size:14.5px;line-height:1.6}
  .calc .res .eco{display:inline-flex;align-self:flex-start;background:var(--y);color:var(--gd);border-radius:999px;padding:6px 12px;font-weight:600;font-size:14px}
`
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
const plain = s => String(s).replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim()
const aff = (label, cls = 'b1', icon = 'rocket') => `<a href="${AFF}" target="_blank" rel="sponsored noopener" class="${cls}"><i class="ph-bold ph-${icon}"></i>${label}</a>`
const NOTE_AFF = 'Lien affilié : Les Tricolores me verse une commission si tu passes par ce lien, sans aucun surcoût pour toi.'

function page(p) {
  const url = `${SITE}/${p.slug}`
  const ld = [
    { '@context': 'https://schema.org', '@type': 'Article', headline: plain(p.h1), description: p.description, image: `${SITE}/img/partage/${p.slug}.jpg`, author: { '@type': 'Person', name: 'Jason Marinho', url: `${SITE}/qui-suis-je` }, publisher: { '@type': 'Person', name: 'Jason Marinho' }, datePublished: PUBLIE, dateModified: PUBLIE, mainEntityOfPage: { '@type': 'WebPage', '@id': url } },
    { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Accueil', item: SITE },
      { '@type': 'ListItem', position: 2, name: 'Les Tricolores', item: `${SITE}/partenaires/les-tricolores` },
      { '@type': 'ListItem', position: 3, name: p.court, item: url },
    ] },
    { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: p.faq.map(f => ({ '@type': 'Question', name: plain(f.q), acceptedAnswer: { '@type': 'Answer', text: plain(f.a) } })) },
  ]
  const html = `<!DOCTYPE html>
<html lang="fr">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${esc(p.title)}</title>
<meta name="description" content="${esc(p.description)}">
<meta name="robots" content="index, follow">
<link rel="canonical" href="${url}">
<meta property="og:title" content="${esc(p.ogTitle || p.title)}">
<meta property="og:description" content="${esc(p.description)}">
<meta property="og:type" content="article">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${SITE}/img/partage/${p.slug}.jpg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:image" content="${SITE}/img/partage/${p.slug}.jpg">
${LIENS_TETE}
${ld.map(o => `<script type="application/ld+json">\n${JSON.stringify(o, null, 2)}\n</script>`).join('\n')}
<style>${CSS}${CSS_PLUS}</style>
</head>
<body>
<div id="nav-mount"></div>

<section class="hero bf-skip">
  <div class="hero-in">
    <div>
      <nav class="breadcrumb" aria-label="Fil d'ariane">
        <a href="/">Accueil</a><i class="ph ph-caret-right"></i>
        <a href="/partenaires/les-tricolores">Les Tricolores</a><i class="ph ph-caret-right"></i>
        <span>${p.court}</span>
      </nav>
      <div class="duo" aria-hidden="true"><span class="lg">T</span><span class="x">×</span><span class="jm"><img src="/marque/guidhote-icone-clair.svg" alt="Guidhôte" width="21" height="30"></span></div>
      <span class="lbl"><i class="ph-bold ph-${p.icone}"></i>${p.eyebrow}</span>
      <h1 class="h1">${p.h1}</h1>
      <p class="lead">${p.lead}</p>
    </div>
    <aside class="offer2" aria-label="Code promo Les Tricolores">
      <div class="cp" id="code">
        <div class="cp-l">
          <span class="cp-tag"><i class="ph-bold ph-gift"></i> Offre partenaire</span>
          <div class="cp-code"><strong class="long">${CODE}</strong><button type="button" class="copy" data-copy="${CODE}"><i class="ph ph-copy"></i><span>Copier</span></button></div>
          <p class="cp-sub">en mensuel. En annuel : -10 %, puis -11 %</p>
        </div>
        <div class="cp-r"><div class="cp-pct">-11 %</div><small>sur ta domiciliation</small></div>
      </div>
      <ul class="pts">
${p.points.map(t => `        <li><i class="ph-bold ph-check-circle"></i><span>${t}</span></li>`).join('\n')}
      </ul>
      <div class="cta-row">${aff('Domicilier mon entreprise')}</div>
      <p class="note2">${NOTE_AFF} <a href="/code-promo-les-tricolores" style="color:inherit;text-decoration:underline">Conditions du code</a>.</p>
    </aside>
  </div>
</section>

<main class="bf-skip">
<div class="facts">
${p.faits.map(f => `  <div class="fact"><i class="ph-bold ph-${f[0]}"></i><span>${f[1]}</span><b>${f[2]}</b></div>`).join('\n')}
</div>
${p.sections.join('\n')}
<section id="essayer">
  <div class="go">
    <h3>${p.go.t}</h3>
    <p>${p.go.d}</p>
    <div class="cta-row">${aff('Domicilier mon entreprise')}</div>
    <p class="aff-n">${NOTE_AFF} Code ${CODE} à saisir au paiement.</p>
  </div>
</section>

<section id="aller-plus-loin">
  <div class="eye">Aller plus loin</div>
  <h2>Pour aller <em>plus loin</em></h2>
  <div class="links">
${p.liens.map(l => `    <a class="lk" href="${l[0]}"><b>${l[1]}<i class="ph-bold ph-arrow-right"></i></b><span>${l[2]}</span></a>`).join('\n')}
  </div>
</section>

<section id="faq">
  <div class="eye">FAQ</div>
  <h2><em>Questions fréquentes</em></h2>
  <div class="faq">
${p.faq.map(f => `    <details class="faq-i"><summary class="faq-q">${f.q} <i class="ph ph-caret-down"></i></summary><div class="faq-a">${f.a}</div></details>`).join('\n')}
  </div>
  <p class="src">Sources consultées en ${RELEVE} : ${p.sources.map(s => `<a href="${s[1]}" rel="nofollow noopener" target="_blank">${s[0]}</a>`).join(', ')}.</p>
</section>

<aside class="cta-banner">
  <h2>Ta société domiciliée, <em>tes logements organisés</em></h2>
  <p>Contrats signés en ligne, planning ménage partagé avec ton équipe, déclarations voyageurs : l’app Guidhôte gère le quotidien de tes logements.</p>
  <div class="btns"><a href="https://app.guidhote.fr/auth/register" class="b1"><i class="ph-bold ph-rocket"></i>Créer mon compte gratuit</a></div>
</aside>

<p class="disc"><strong>Transparence :</strong> je suis partenaire de Les Tricolores. Les liens marqués affiliés me rapportent une commission, sans aucun surcoût pour toi. Mon avis reste indépendant, limites comprises.</p>
</main>

<div id="footer-mount"></div>

<script src="/nav.js" defer></script>
<script src="/footer.js" defer></script>
<script src="/cookie-banner.js" defer></script>
<script>
document.addEventListener('click', function(e){
  var b = e.target.closest('[data-copy]'); if (!b) return;
  var sp = b.querySelector('span');
  var done = function(){ b.classList.add('ok'); sp.textContent = 'Copié'; setTimeout(function(){ b.classList.remove('ok'); sp.textContent = 'Copier'; }, 2000); };
  if (navigator.clipboard) navigator.clipboard.writeText(b.getAttribute('data-copy')).then(done, function(){});
});
</script>
${p.script || ''}
</body>
</html>
`
  if (html.includes('—')) throw new Error(`Tiret cadratin dans ${p.slug}`)
  if (p.title.length > 60) throw new Error(`Titre trop long (${p.title.length}) : ${p.slug}`)
  if (p.description.length > 160) throw new Error(`Description trop longue (${p.description.length}) : ${p.slug}`)
  const dir = path.join(ROOT, p.slug)
  fs.mkdirSync(dir, { recursive: true })
  fs.writeFileSync(path.join(dir, 'index.html'), html)
  console.log(`[build-pages-tricolores] ${p.slug} (${p.title.length} car.)`)
}

// ── Blocs réutilisables ──────────────────────────────────────────────
const sec = (id, eye, h2, body, note = '') => `<section id="${id}">
  <div class="eye">${eye}</div>
  <h2>${h2}</h2>
${body}${note ? `\n  <p class="src" style="margin-top:12px">${note}</p>` : ''}
</section>`
const cards = (items, cls = 'why2') => `  <div class="${cls}">
${items.map(i => `    <div class="${cls === 'why2' ? 'card' : 'ft'}"><span class="ic"><i class="ph-bold ph-${i[0]}"></i></span><h3>${i[1]}</h3><p>${i[2]}</p></div>`).join('\n')}
  </div>`
const steps = items => `  <ol class="steps n${items.length}">
${items.map(e => `    <li><strong>${e[0]}</strong>${e[1]}</li>`).join('\n')}
  </ol>`
const limites = items => `  <div class="lim2">
${items.map(t => `    <div class="er"><b><i class="ph-bold ph-warning-circle"></i><span>${t}</span></b></div>`).join('\n')}
  </div>`
const who = lignes => `  <div class="who">
${lignes.map(l => `    <div class="wh"><p>${l[0]}</p><span class="r ${l[1]}"><i class="ph-bold ph-${l[1] === 'yes' ? 'check' : l[1] === 'mid' ? 'minus' : 'info'}"></i><span>${l[2]}</span></span></div>`).join('\n')}
  </div>`
const table = (entete, lignes, hl = -1) => `  <div class="tbw"><table class="tb">
    <thead><tr>${entete.map(h => `<th scope="col">${h}</th>`).join('')}</tr></thead>
    <tbody>
${lignes.map((l, i) => `      <tr${i === hl ? ' class="hl"' : ''}>${l.map((c, k) => k === 0 ? `<th scope="row" style="font-weight:600;text-transform:none;letter-spacing:0;font-size:14.5px;color:var(--td);background:none">${c}</th>` : `<td>${c}</td>`).join('')}</tr>`).join('\n')}
    </tbody>
  </table></div>`
const prices = items => `  <div class="prices">${items.map(c => `<div class="pl${c.hot ? ' hot' : ''}"><div><b>${c.k}${c.hot ? '<span class="tag">Le plus choisi</span>' : ''}</b><small>${c.s}</small></div><div class="pr">${c.v}<small>${c.vs}</small></div></div>`).join('')}</div>`

const SRC_TRICO = ['Les Tricolores (formules, adresses, tarif fixe)', 'https://www.lestricolores.fr/']
const SRC_PARIS = ['Ville de Paris : CFE, bases minimum et taux', 'https://www.paris.fr/pages/taxes-et-impots-2318']
const SRC_CFE = ['Cotisation foncière des entreprises (service public)', 'https://entreprendre.service-public.gouv.fr/vosdroits/F23547']
const SRC_DOM_EI = ['Domicilier son entreprise individuelle (service public)', 'https://entreprendre.service-public.gouv.fr/vosdroits/F2160']
const SRC_DOM_SOC = ['Domicilier une société (service public)', 'https://entreprendre.service-public.gouv.fr/vosdroits/F37412?profil=societe']

const LIENS = {
  partenaire: ['/partenaires/les-tricolores', 'Les Tricolores', 'La page partenaire : pour qui, formules et limites.'],
  code: ['/code-promo-les-tricolores', 'Code promo Les Tricolores', `${CODE} : le calcul exact en mensuel et en annuel.`],
  prix: ['/les-tricolores-prix', 'Les Tricolores : prix 2027', 'Les 3 formules, les 11 adresses et les options.'],
  avis: ['/les-tricolores-avis', 'Mon avis sur Les Tricolores', 'Points forts, limites et pour qui.'],
  comparatif: ['/comparatif-domiciliation-domicile-bureau', 'Domicile, bureau ou domiciliation ?', 'Le comparatif pour choisir l’adresse de ta société.'],
  blog: ['/blog/domiciliation-entreprise-paris-cfe', 'Domiciliation à Paris et CFE', 'Pourquoi une adresse à Paris coûte moins cher en CFE.'],
  vs: ['/les-tricolores-vs-sedomicilier', 'Les Tricolores ou SeDomicilier ?', 'Le comparatif chiffré, scénario par scénario.'],
  conciergerie: ['/blog/creer-societe-conciergerie-en-ligne-legalplace-2026', 'Créer la structure de ta conciergerie', 'Micro, SASU ou EURL, carte G, coûts : le guide complet.'],
}
const lien = (k, ancre) => `<a href="${LIENS[k][0]}">${ancre}</a>`
const POINTS = [
  'Dès 14,90 € HT par mois, 13,26 € HT avec le code',
  'Tarif fixe à vie : le prix de ton contrat ne bouge pas',
  'Sans frais de dossier, sans caution',
  'Attestation de domiciliation en quelques minutes après paiement',
]

// ── 1. Code promo ────────────────────────────────────────────────────
const e = prix(14.90)
const lignesCode = FORMULES.map(f => {
  const x = prix(14.90 + f.plus)
  return [`${f.nom}`, `${eur(x.m)}`, `<b>${eur(x.mc)}</b>`, `${eur(x.am)}`, `<b class="ok">${eur(x.acm)}</b>`, `${eur(x.eco)}`]
})
page({
  slug: 'code-promo-les-tricolores',
  court: 'Code promo',
  icone: 'tag',
  title: 'Code promo Les Tricolores : -11 % avec GUIDHOTE11',
  ogTitle: 'Code promo Les Tricolores GUIDHOTE11 : 11 % de réduction sur ta domiciliation',
  description: 'Code promo Les Tricolores GUIDHOTE11 : -11 % sur ta domiciliation, en plus des 10 % de remise du paiement annuel. Calcul exact par formule et adresse.',
  eyebrow: 'Code promo · Domiciliation',
  h1: `Code promo Les Tricolores : <em>-11 % avec ${CODE}</em>`,
  lead: `Les Tricolores a créé le code ${CODE} pour les lecteurs de Guidhôte : 11 % de moins sur ta domiciliation d’entreprise. En paiement annuel, Les Tricolores retire d’abord 10 %, puis le code retire 11 % sur ce prix déjà réduit : 19,9 % de moins au total. Et comme le tarif est fixe à vie, le prix obtenu avec le code reste le tien tant que dure ton contrat.`,
  points: POINTS,
  faits: [['tag', 'Code', CODE], ['calendar', 'En mensuel', '-11 %'], ['calendar-check', 'En annuel', '-10 %, puis -11 %'], ['lock', 'Prix', 'Fixe à vie']],
  sections: [
    sec('calcul', 'Calculateur', 'Ton prix exact <em>avec le code</em>', `  <div class="calc">
    <div class="card">
      <label for="c-adr">Ton adresse</label>
      <select id="c-adr">${ADRESSES.map((a, i) => `<option value="${a[3]}"${i === 0 ? ' selected' : ''}>${a[0]} (${a[2]}) : dès ${eur(a[3])} HT</option>`).join('')}</select>
      <label for="c-for">Ta formule</label>
      <select id="c-for">${FORMULES.map((f, i) => `<option value="${f.plus}"${i === 1 ? ' selected' : ''}>${f.nom}</option>`).join('')}</select>
      <label>Ton paiement</label>
      <div class="seg" role="group" aria-label="Paiement"><button type="button" data-p="m" aria-pressed="false">Mensuel</button><button type="button" data-p="a" aria-pressed="true">Annuel</button></div>
    </div>
    <div class="res" aria-live="polite">
      <span style="font-size:13px;letter-spacing:.08em;text-transform:uppercase;color:rgba(255,255,255,.7)">Avec ${CODE}</span>
      <div class="big" id="c-big">${eur(prix(14.90 + 4.90).acm)}<small>HT par mois</small></div>
      <p id="c-det">Soit ${eur(prix(14.90 + 4.90).ac)} HT pour l’année, au lieu de ${eur((14.90 + 4.90) * 12)} HT en mensuel sans code.</p>
      <span class="eco" id="c-eco">${eur(prix(14.90 + 4.90).eco)} HT économisés par an</span>
      <p style="font-size:12.5px;color:rgba(255,255,255,.6)">Estimation d’après les prix publiés par Les Tricolores en ${RELEVE}, hors options en plus. Le montant final s’affiche au paiement.</p>
    </div>
  </div>`),
    sec('tableau', 'En chiffres', 'Ce que le code <em>te fait gagner</em>', table(['Formule (adresse dès 14,90 €)', 'Mensuel', 'Mensuel + code', 'Annuel (par mois)', 'Annuel + code (par mois)', 'Économie par an'], lignesCode, 1),
      `Prix HT, adresses à partir de 14,90 € HT par mois (Victor Hugo, Bastille, Neuilly, Vincennes, Les Lilas, Pontoise, Marseille), relevés en ${RELEVE}. En annuel, les 10 % de remise s’appliquent d’abord, puis les 11 % du code sur le prix déjà réduit : 19,9 % de moins au total. Exemple pour Scan : 237,60 € HT, puis 213,84 €, puis 190,32 € HT, en un seul paiement pour l’année. ${lien('prix', 'Prix de toutes les adresses')}.`),
    sec('offre', 'Mode d’emploi', `Utiliser ${CODE} <em>en 4 étapes</em>`, steps([
      ['Choisis ton adresse', 'à Paris (Victor Hugo, Bastille, Parc Monceau, Arc de Triomphe), en Île-de-France, à Lille, Lyon ou Marseille.'],
      ['Choisis ta formule', 'Essentiel (réexpédition mensuelle), Scan (courrier numérisé chaque jour) ou Premium (réexpédition quotidienne).'],
      ['Choisis l’annuel', 'si tu veux le prix le plus bas : 10 % de remise, puis 11 % avec le code sur le prix déjà réduit.'],
      [`Saisis ${CODE}`, 'au moment du paiement, en majuscules. La réduction de 11 % s’affiche avant de valider.'],
    ])),
    sec('conditions', 'Conditions', 'Ce que le code <em>couvre</em>', who([
      ['Paiement mensuel', 'yes', '<span>-11 % sur ton abonnement</span>'],
      ['Paiement annuel', 'yes', '<span>-10 %, puis -11 % sur le prix déjà réduit : -19,9 % au total</span>'],
      ['Les 3 formules et les 11 adresses', 'yes', '<span>le code s’applique à la domiciliation</span>'],
      ['Salles de réunion', 'no', '<span>tarif fixe de 14,99 € TTC de l’heure, sans le code</span>'],
    ]), 'Conditions communiquées par Les Tricolores en décembre 2026. Si le code ne passe pas, écris-moi : je préviens Les Tricolores.'),
    sec('limites', 'Honnêtement', 'À savoir <em>avant de signer</em>', limites([
      '« Sans engagement » ne veut pas dire sans durée : le Code de commerce impose un contrat de domiciliation d’au moins 3 mois. Lis le préavis dans les conditions générales.',
      'Une domiciliation n’est pas un bureau : tu n’y reçois pas tes clients au quotidien (une salle de réunion se loue à l’heure).',
      `Tu loues ton logement en ton nom (LMNP) ? Tu n’as en général pas besoin de domiciliation. ${lien('comparatif', 'Voir le comparatif')}.`,
    ])),
  ],
  go: { t: `-11 % avec ${CODE}`, d: 'Choisis ton adresse et ta formule, puis saisis le code au paiement. Le prix obtenu reste fixe tant que dure ton contrat.' },
  liens: [LIENS.partenaire, LIENS.prix, LIENS.avis, LIENS.blog],
  faq: [
    { q: 'Quel est le code promo Les Tricolores ?', a: `${CODE}. Il a été créé par Les Tricolores pour les lecteurs de guidhote.fr et retire 11 % sur ta domiciliation d’entreprise.` },
    { q: `Le code ${CODE} marche-t-il en paiement mensuel ?`, a: 'Oui : en mensuel, tu paies 11 % de moins. Par exemple 13,26 € HT au lieu de 14,90 € HT par mois pour la formule Essentiel à l’adresse la moins chère.' },
    { q: 'Le code se cumule-t-il avec la remise annuelle ?', a: 'Oui, l’un après l’autre : 10 % pour l’annuel, puis 11 % sur le prix déjà réduit, soit 19,9 % de moins au total. Pour la formule Scan à 19,80 € HT par mois, l’année passe de 237,60 € à 190,32 € HT, en un seul paiement.' },
    { q: 'Le prix augmente-t-il après la première année ?', a: 'D’après Les Tricolores, non : le tarif est fixe à vie pour les clients sous contrat. Le prix obtenu avec le code reste le même chaque année.' },
    { q: 'Où saisir le code GUIDHOTE11 ?', a: 'Au moment du paiement en ligne, après avoir choisi ton adresse, ta formule et tes options. Le montant réduit s’affiche avant de valider.' },
    { q: 'Le code GUIDHOTE11 est-il valable pour une société déjà créée ?', a: 'Oui, il porte sur la domiciliation : pour créer ta société comme pour transférer le siège d’une société existante à une adresse des Tricolores.' },
  ],
  sources: [SRC_TRICO, SRC_DOM_SOC],
  script: `<script>
(function(){
  var adr=document.getElementById('c-adr'),forn=document.getElementById('c-for'),seg=document.querySelectorAll('.seg button'),mode='a';
  var f=function(x){return x.toLocaleString('fr-FR',{minimumFractionDigits:2,maximumFractionDigits:2})+' €'};
  var r=function(x){return Math.round(x*100+1e-9)/100};
  function up(){
    var b=parseFloat(adr.value)+parseFloat(forn.value),m=r(b*0.89),a=r(r(b*12*0.9)*0.89),eco=r(b*12-a);
    if(mode==='m'){document.getElementById('c-big').innerHTML=f(m)+'<small>HT par mois</small>';document.getElementById('c-det').textContent='Au lieu de '+f(b)+' HT par mois sans code.';document.getElementById('c-eco').textContent=f(r((b-m)*12))+' HT économisés par an';}
    else{document.getElementById('c-big').innerHTML=f(r(a/12))+'<small>HT par mois</small>';document.getElementById('c-det').textContent='Soit '+f(a)+' HT pour l\\u2019année, au lieu de '+f(r(b*12))+' HT en mensuel sans code.';document.getElementById('c-eco').textContent=f(eco)+' HT économisés par an';}
  }
  adr.addEventListener('change',up);forn.addEventListener('change',up);
  seg.forEach(function(s){s.addEventListener('click',function(){mode=s.getAttribute('data-p');seg.forEach(function(o){o.setAttribute('aria-pressed',o===s?'true':'false')});up();});});
})();
</script>`,
})

// ── 2. Prix ──────────────────────────────────────────────────────────
page({
  slug: 'les-tricolores-prix',
  court: 'Prix 2027',
  icone: 'currency-eur',
  title: 'Les Tricolores prix 2027 : formules, adresses et options',
  ogTitle: 'Les Tricolores : tous les prix de la domiciliation en 2027',
  description: 'Prix Les Tricolores 2027 : formules de 14,90 à 29,70 € HT par mois, 11 adresses dont 4 à Paris, options, salles de réunion. Avec et sans GUIDHOTE11.',
  eyebrow: 'Prix · Domiciliation',
  h1: 'Les Tricolores : les prix <em>adresse par adresse</em>',
  lead: `Toute la grille de Les Tricolores au même endroit : les 3 formules, les 11 adresses et leur prix, les options et ce qui est compris. Chaque prix est donné tel qu’affiché, puis avec le code ${CODE} (-11 %). Prix relevés sur le site des Tricolores et dans leur présentation partenaire en ${RELEVE}.`,
  points: POINTS,
  faits: [['currency-eur', 'Dès', '14,90 € HT/mois'], ['calendar-check', 'Annuel', '-10 %'], ['lock', 'Prix', 'Fixe à vie'], ['tag', 'Avec le code', '-11 % en plus']],
  sections: [
    sec('formules', 'Formules', 'Les 3 formules, <em>avec et sans le code</em>', `  <div class="cout2">
    <div class="card"><p>Le prix d’une formule, c’est le prix de l’adresse choisie, plus les options comprises. À l’adresse la moins chère (14,90 € HT par mois), Essentiel coûte 14,90 € HT, Scan 19,80 € HT (scan quotidien à 4,90 €) et Premium 29,70 € HT (scan et réexpédition quotidienne à 9,90 €).</p><p>Toutes les formules comprennent l’adresse fiscale de ton entreprise, la réexpédition au moins mensuelle avec l’affranchissement, et la mise à disposition du courrier à l’agence de 9 h 30 à 18 h 30.</p><p>Les prix ci-contre sont les meilleurs possibles : paiement annuel et code ${CODE}, soit -10 %, puis -11 % sur le prix déjà réduit. ${lien('code', 'Le calcul du code')}.</p></div>
${prices(FORMULES.map(f => { const x = prix(14.90 + f.plus); return { k: f.nom, s: f.d, v: eur(x.acm), vs: `HT/mois en annuel avec le code (${eur(x.m)} sans)`, hot: f.hot } }))}
  </div>`),
    sec('adresses', 'Adresses', 'Les 11 adresses <em>et leur prix</em>', table(['Adresse', 'Ville', 'Dès (HT/mois)', 'Avec le code, mensuel', 'Avec le code, annuel (par mois)'],
      ADRESSES.map(a => { const x = prix(a[3]); return [a[0], `${a[1] ? a[1] + ', ' : ''}${a[2]}`, eur(a[3]), eur(x.mc), `<b class="ok">${eur(x.acm)}</b>`] })),
      `Prix « dès » en formule Essentiel. Ajoute 4,90 € HT pour Scan, 14,80 € HT pour Premium (avant remises). Pour la CFE, une adresse dans Paris compte : ${lien('blog', 'domiciliation à Paris et CFE')}.`),
    sec('options', 'Options', 'Les options <em>et les services en plus</em>', cards([
      ['scan', 'Scan du courrier', 'Ouverture et numérisation de chaque courrier : 4,90 € HT par mois.'],
      ['paper-plane-tilt', 'Réexpédition', 'Mensuelle comprise, hebdomadaire (le mercredi) 4,90 € HT, quotidienne 9,90 € HT par mois.'],
      ['users-three', 'Salles de réunion', '14,99 € TTC de l’heure, de 6 à 12 personnes, réservables depuis ton espace client.'],
      ['scales', 'Création ou transfert de siège', 'Création de société : 300 € HT. Transfert de siège : 435 € HT. Toutes les formalités sont comprises (greffe, annonce légale), d’après Les Tricolores en décembre 2026.'],
      ['phone', 'Standard téléphonique', 'Une ligne dédiée avec prise de messages. Prix sur demande.'],
      ['device-mobile', 'Espace client et application', 'Courriers, factures, options et formalités en ligne. L’application sert à lire le courrier numérisé (Scan et Premium).'],
    ], 'feat3')),
    sec('compris', 'Compris', 'Ce qui est <em>compris</em> dans le prix', who([
      ['Frais de dossier', 'yes', '<span>aucun</span>'],
      ['Caution', 'yes', '<span>aucune, d’après Les Tricolores</span>'],
      ['Hausse de prix chaque année', 'yes', '<span>non : tarif fixe à vie pour les clients sous contrat</span>'],
      ['Affranchissement de la réexpédition', 'yes', '<span>compris</span>'],
      ['Attestation de domiciliation', 'yes', '<span>en quelques minutes après paiement</span>'],
      ['Durée du contrat', 'mid', '<span>sans engagement long, mais 3 mois minimum selon le Code de commerce</span>'],
    ])),
  ],
  go: { t: 'La grille du jour', d: 'Les prix peuvent évoluer pour les nouveaux contrats : vérifie celui de ton adresse au moment de souscrire, puis saisis le code.' },
  liens: [LIENS.code, LIENS.vs, LIENS.avis, LIENS.comparatif],
  faq: [
    { q: 'Combien coûte Les Tricolores ?', a: 'De 14,90 € HT par mois (formule Essentiel, adresse la moins chère) à 29,70 € HT par mois (Premium), relevés en décembre 2026. Avec le paiement annuel et le code GUIDHOTE11, l’Essentiel revient à 11,94 € HT par mois.' },
    { q: 'Quelle est l’adresse la moins chère à Paris ?', a: 'Victor Hugo (Paris 16e) et Bastille (Paris 12e), dès 14,90 € HT par mois. Parc Monceau (8e) et Arc de Triomphe (17e) commencent à 17,90 € HT.' },
    { q: 'Le paiement annuel est-il moins cher ?', a: 'Oui, Les Tricolores retire 10 % en paiement annuel. Le code GUIDHOTE11 retire ensuite 11 % sur ce prix déjà réduit : 19,9 % de moins au total.' },
    { q: 'Y a-t-il des frais de dossier ou une caution ?', a: 'Non, d’après Les Tricolores : ni frais de dossier, ni caution. Tu paies seulement ton abonnement et tes options.' },
    { q: 'Combien coûte une salle de réunion ?', a: '14,99 € TTC de l’heure, pour 6 à 12 personnes, d’après Les Tricolores. Elle se réserve depuis l’espace client. Le code GUIDHOTE11 ne s’y applique pas.' },
    { q: 'Les prix augmentent-ils ?', a: 'Pas pour toi une fois sous contrat : Les Tricolores annonce un tarif fixe à vie. La grille peut changer pour les nouveaux clients.' },
  ],
  sources: [SRC_TRICO, SRC_DOM_SOC],
})

// ── 3. Avis ──────────────────────────────────────────────────────────
page({
  slug: 'les-tricolores-avis',
  court: 'Avis',
  icone: 'star',
  title: 'Les Tricolores avis 2027 : mon verdict sur la domiciliation',
  ogTitle: 'Les Tricolores : mon avis sur la domiciliation en ligne',
  description: 'Mon avis sur Les Tricolores : adresse à Paris dès 14,90 € HT, tarif fixe à vie, courrier scanné. Points forts, limites, pour qui, et le code GUIDHOTE11.',
  eyebrow: 'Avis · Domiciliation',
  h1: 'Les Tricolores : mon avis <em>sans détour</em>',
  lead: 'Les Tricolores domicilie les entreprises à Paris, en Île-de-France, à Lille, Lyon et Marseille. Je le conseille aux conciergeries, aux équipes de ménage et aux prestataires de la location courte durée qui créent leur société depuis chez eux. Voici ce qui m’a convaincu, et les limites à connaître.',
  points: POINTS,
  faits: [['map-pin', 'Adresses', '11, dont 4 dans Paris'], ['lock', 'Prix', 'Fixe à vie'], ['scan', 'Courrier', 'Scanné chaque jour (Scan)'], ['tag', 'Code', `-11 % avec ${CODE}`]],
  sections: [
    sec('verdict', 'Verdict', 'Mon verdict <em>en bref</em>', cards([
      ['check-circle', 'Un prix bas qui ne bouge pas', `Dès 14,90 € HT par mois à Paris, et un tarif fixe à vie : c’est rare dans la domiciliation. Avec ${CODE}, tu bloques ce prix 11 % plus bas.`],
      ['map-pin', 'De vraies adresses à Paris', 'Victor Hugo, Parc Monceau, Arc de Triomphe, Bastille : des adresses qui comptent sur une facture, et une CFE parisienne parmi les plus basses.'],
      ['lightning', 'Rapide et en ligne', 'Adresse, formule, paiement : l’attestation de domiciliation arrive en quelques minutes, prête pour ton dossier de création.'],
    ])),
    sec('forts', 'Points forts', 'Ce que Les Tricolores <em>fait bien</em>', cards([
      ['lock', 'Tarif fixe à vie', 'Le prix de ton contrat n’augmente pas d’une année sur l’autre, d’après Les Tricolores.'],
      ['buildings', 'Propriétaire de ses adresses', 'Les Tricolores indique être propriétaire de ses adresses : moins de risque de devoir changer de siège parce qu’un bail a pris fin.'],
      ['hand-coins', 'Ni frais de dossier ni caution', 'Tu paies ton abonnement, rien d’autre au départ.'],
      ['scan', 'Courrier numérisé', 'Avec Scan et Premium, chaque courrier est ouvert et scanné : tu le lis dans l’application, même en pleine saison.'],
      ['scales', 'Création accompagnée', 'Les juristes s’occupent de la création (300 € HT) ou du transfert de siège (435 € HT), toutes formalités comprises.'],
      ['users-three', 'Salles de réunion', 'À 14,99 € TTC de l’heure dans les agences, pour recevoir un client ou ton équipe.'],
    ], 'feat3')),
    sec('limites', 'Honnêtement', 'Les <em>limites</em>, honnêtement', limites([
      '« Sans engagement », mais le Code de commerce impose un contrat de domiciliation d’au moins 3 mois : vérifie le préavis de résiliation dans les conditions générales.',
      'Le scan du courrier n’est pas dans la formule Essentiel : si tu ne passes jamais à l’agence, prends Scan.',
      'Une adresse de domiciliation n’est pas un bureau : pas de clients reçus au quotidien.',
      'Les Tricolores domicilie ta société, il ne remplace pas un expert-comptable pour la suite.',
    ])),
    sec('pour-qui', 'Pour qui', 'Pour qui <em>c’est fait</em>', who([
      ['Tu crées ta conciergerie ou ta société de ménage depuis chez toi', 'yes', '<span>Oui : ton adresse personnelle n’apparaît ni sur le Kbis, ni sur tes factures</span>'],
      ['Ton bail ou ta copropriété interdit d’y installer une entreprise', 'yes', '<span>Oui : la domiciliation règle le problème</span>'],
      ['Tu veux une adresse à Paris et une CFE basse', 'yes', `<span>Oui : ${lien('blog', 'voir pourquoi Paris')}</span>`],
      ['Tu loues ton logement en meublé (LMNP), en ton nom', 'mid', '<span>En général non : pas de société ni de siège à domicilier</span>'],
    ])),
    sec('contrat', 'En pratique', 'Signer et résilier, <em>en pratique</em>', steps([
      ['Les pièces à fournir', 'une pièce d’identité en cours de validité et un justificatif de domicile de moins de 3 mois (ou une attestation d’hébergement).'],
      ['La signature', 'en ligne, avec paiement mensuel ou annuel. Le contrat et l’attestation arrivent par e-mail.'],
      ['La résiliation', 'par e-mail, avec un Kbis à la nouvelle adresse (changement de siège) ou un Kbis de radiation (fermeture), et un formulaire à remplir.'],
    ]), 'D’après la présentation partenaire des Tricolores (décembre 2026).'),
  ],
  go: { t: `Essayer avec ${CODE}`, d: 'Choisis ton adresse et ta formule, puis saisis le code au paiement : 11 % de moins, en plus des 10 % de l’annuel.' },
  liens: [LIENS.prix, LIENS.code, LIENS.vs, LIENS.comparatif],
  faq: [
    { q: 'Les Tricolores est-il fiable ?', a: 'Les Tricolores est une société de domiciliation qui indique être propriétaire de ses adresses. Toute société de domiciliation doit avoir un agrément préfectoral : tu peux le vérifier, comme pour n’importe quel domiciliataire.' },
    { q: 'Les Tricolores ou une domiciliation chez soi ?', a: 'Chez toi, c’est gratuit si ton bail, ta copropriété et l’urbanisme le permettent, mais ton adresse apparaît sur le Kbis et tes factures. Les Tricolores protège ton adresse et donne une adresse à Paris pour quelques euros par mois.' },
    { q: 'Le courrier est-il bien reçu ?', a: 'Il est mis à disposition à l’agence de 9 h 30 à 18 h 30, réexpédié au moins chaque mois, et scanné chaque jour avec les formules Scan et Premium.' },
    { q: 'Peut-on résilier facilement ?', a: 'Par e-mail, avec un justificatif (Kbis à la nouvelle adresse ou Kbis de radiation). Le contrat de domiciliation dure au moins 3 mois selon le Code de commerce : lis le préavis avant de signer.' },
    { q: 'Existe-t-il un code promo ?', a: `Oui : ${CODE}, -11 % sur ta domiciliation. En annuel, il s’applique après la remise de 10 % : 19,9 % de moins au total.` },
  ],
  sources: [SRC_TRICO, SRC_DOM_SOC, ['Avis Les Tricolores (Legalstart)', 'https://www.legalstart.fr/fiches-pratiques/avis-lestricolores/'], ['Avis Les Tricolores (LegalPlace)', 'https://www.legalplace.fr/guides/avis-les-tricolores/']],
})

// ── 4. Comparatif ────────────────────────────────────────────────────
page({
  slug: 'comparatif-domiciliation-domicile-bureau',
  court: 'Domicile, bureau ou domiciliation',
  icone: 'scales',
  title: 'Domiciliation, domicile ou bureau : quelle adresse choisir ?',
  ogTitle: 'Domiciliation, domicile ou bureau : le comparatif pour ta société',
  description: 'Siège chez toi, bureau loué ou domiciliation à Paris : coût, CFE, adresse privée, règles du bail. Le comparatif pour choisir l’adresse de ta société.',
  eyebrow: 'Comparatif · Adresse de société',
  h1: 'Domicile, bureau ou domiciliation : <em>quelle adresse pour ta société ?</em>',
  lead: 'Toute entreprise doit avoir une adresse, et elle apparaît partout : Kbis, factures, site internet. Pour une conciergerie, une équipe de ménage ou un artisan de la location courte durée, trois choix existent. Voici le comparatif, avec les règles officielles et les prix réels.',
  points: POINTS,
  faits: [['house-line', 'Chez toi', 'Gratuit, sous conditions'], ['buildings', 'Bureau', 'Loyer et bail'], ['map-pin', 'Domiciliation', 'Dès 14,90 € HT/mois'], ['bank', 'CFE à Paris', 'Base minimum de 399 €']],
  sections: [
    sec('tableau', 'Comparatif', 'Les 3 options <em>côte à côte</em>', table(['Critère', 'Chez toi', 'Domiciliation (Les Tricolores)', 'Bureau loué'], [
      ['Coût', 'Gratuit', `<b>Dès 14,90 € HT/mois</b>, ${eur(prix(14.90).acm)} avec annuel et code`, 'Loyer, charges, dépôt de garantie'],
      ['Ton adresse personnelle', 'Visible sur le Kbis et les factures', '<b class="ok">Protégée</b>', 'Protégée'],
      ['Conditions', 'Propriétaire ou locataire, résidence principale, aucune interdiction du bail, de la copropriété ou de l’urbanisme', 'Contrat de 3 mois minimum avec une société agréée', 'Bail commercial ou professionnel'],
      ['Base minimum de CFE', 'Celle de ta commune', '<b class="ok">Celle de la commune de l’adresse : 399 € à Paris</b> (CA jusqu’à 100 000 €)', 'Valeur locative du bureau'],
      ['Recevoir des clients', 'Selon ton logement', 'Salle de réunion à l’heure (14,99 € TTC)', 'Oui'],
      ['Courrier', 'Chez toi', 'Reçu, scanné, réexpédié', 'Au bureau'],
      ['Changer d’adresse plus tard', 'Transfert de siège', 'Transfert de siège, préavis à respecter', 'Fin de bail à négocier'],
    ], 1), 'Règles : service public (domiciliation d’une société et d’une entreprise individuelle). Prix des Tricolores relevés en décembre 2026. CFE de Paris : barème publié par la Ville de Paris.'),
    sec('choisir', 'Pour qui', 'Quelle option <em>pour toi</em> ?', who([
      ['Tu démarres seul, ton bail et ta copropriété le permettent, ton adresse t’est égale', 'mid', '<span>Chez toi : gratuit</span>'],
      ['Tu ne veux pas afficher ton adresse sur le Kbis, les factures et les annuaires', 'yes', '<span>Domiciliation</span>'],
      ['Ton bail ou ta copropriété interdit d’y installer une entreprise', 'yes', '<span>Domiciliation (ou chez toi pour 5 ans au plus dans certains cas, Code de commerce)</span>'],
      ['Tu reçois des clients ou une équipe chaque jour', 'mid', '<span>Bureau loué</span>'],
      ['Tu loues ton logement en meublé en ton nom (LMNP)', 'mid', '<span>Aucune des trois : pas de société ni de siège</span>'],
    ])),
    sec('paris', 'Paris', 'Pourquoi une adresse <em>à Paris</em> ?', cards([
      ['bank', 'Une base minimum de CFE basse', `Sans local, la CFE se calcule sur une base minimum fixée par la commune de l’adresse. À Paris, 399 € jusqu’à 100 000 € de chiffre d’affaires, soit une part communale d’environ 65 € (barème publié par la Ville de Paris pour 2023). Ailleurs, la loi permet aux communes d’aller jusqu’à 2 509 € de base pour un chiffre d’affaires de 32 601 à 100 000 € (barème 2026). ${lien('blog', 'Le détail du calcul')}.`],
      ['percent', 'Un taux parmi les plus bas', 'La Ville de Paris applique un taux de CFE de 16,52 %, inchangé depuis 2011, contre 27,34 % en moyenne pour les communes et intercommunalités en 2022 (chiffres de la Ville).'],
      ['star', 'Une adresse qui inspire confiance', 'Pour une conciergerie qui démarche des propriétaires, une adresse parisienne sur le site et les devis fait sérieux.'],
    ])),
    sec('criteres', 'Bien choisir', 'Choisir sa société de domiciliation : <em>4 points à vérifier</em>', steps([
      ['L’agrément préfectoral', 'toute société de domiciliation doit en avoir un (service public). Demande son numéro.'],
      ['La durée et le préavis', 'le contrat dure au moins 3 mois. Lis le préavis de résiliation avant de signer.'],
      ['Le prix dans la durée', 'beaucoup de prix augmentent chaque année. Les Tricolores annonce un tarif fixe à vie.'],
      ['Le courrier', 'scan quotidien ou non, fréquence de réexpédition, horaires de l’agence : choisis selon ta présence.'],
    ])),
  ],
  go: { t: 'Domicilier ta société à Paris', d: `Les Tricolores, dès 14,90 € HT par mois, tarif fixe à vie, et -11 % avec ${CODE}.` },
  liens: [LIENS.blog, LIENS.vs, LIENS.partenaire, LIENS.conciergerie],
  faq: [
    { q: 'Peut-on domicilier sa société chez soi ?', a: 'Oui, si tu es propriétaire ou locataire, que c’est ta résidence principale et que ni le bail, ni le règlement de copropriété, ni les règles d’urbanisme ne l’interdisent. Pour une société, seul le représentant légal peut le faire, et le service public précise une durée limitée à 5 ans dans certains cas.' },
    { q: 'Quelle est la différence entre domiciliation et siège social ?', a: 'Le siège social est l’adresse juridique d’une société. Pour une entreprise individuelle, on parle d’adresse de domiciliation. Une société de domiciliation fournit cette adresse.' },
    { q: 'La domiciliation réduit-elle la CFE ?', a: 'Sans local, la CFE se calcule sur la base minimum de la commune de ton adresse. Une adresse dans une commune où cette base est basse, comme Paris (399 € jusqu’à 100 000 € de chiffre d’affaires), donne une CFE plus faible. Si tu as un local, c’est sa valeur locative qui compte.' },
    { q: 'Combien de temps dure un contrat de domiciliation ?', a: 'Au moins 3 mois, selon le Code de commerce, souvent renouvelé ensuite tacitement. Vérifie le préavis de résiliation.' },
    { q: 'Une conciergerie Airbnb a-t-elle besoin d’une domiciliation ?', a: 'Ce n’est pas obligatoire, mais c’est utile pour ne pas afficher ton adresse personnelle, si ton bail l’interdit, ou pour profiter d’une adresse et d’une CFE parisiennes.' },
  ],
  sources: [SRC_DOM_SOC, SRC_DOM_EI, SRC_CFE, SRC_PARIS, SRC_TRICO],
})

// ── 5. Les Tricolores ou SeDomicilier (Jason, 23/12/2026) ────────────
// SeDomicilier : prix HT par mois lus dans les données structurées de sedomicilier.fr/tarifs
// (décembre 2026). Société : Liberté mensuel 20 € ; Sérénité 1 an 18, 2 ans 16, 3 ans 14 (engagement).
// Micro-entreprise : 16 / 14 / 13 / 11. Numérisation comprise (sous 72 h ouvrées) ; réexpédition
// en option : 2,50 € par courrier, 10 € par mois (mensuelle), 40 € par mois (quotidienne).
const T = { scan: prix(14.90 + 4.90), ess: prix(14.90) }
page({
  slug: 'les-tricolores-vs-sedomicilier',
  court: 'Les Tricolores ou SeDomicilier',
  icone: 'scales',
  title: 'Les Tricolores vs SeDomicilier : prix et avis 2027',
  ogTitle: 'Les Tricolores ou SeDomicilier : quelle domiciliation choisir ?',
  description: 'Les Tricolores ou SeDomicilier : prix réels pour une société, engagement, courrier, adresses à Paris. Le comparatif chiffré, avec le code GUIDHOTE11.',
  eyebrow: 'Comparatif · Domiciliation',
  h1: 'Les Tricolores ou SeDomicilier : <em>lequel choisir ?</em>',
  lead: `Les deux domicilient ta société en ligne, à Paris et dans d’autres villes. La différence se joue sur trois points : l’engagement, la réexpédition du courrier et l’évolution du prix. J’ai relevé les tarifs des deux sites en ${RELEVE}, pour une société (SASU, SARL, SAS), et je les compare scénario par scénario.`,
  points: POINTS,
  faits: [['currency-eur', 'Les Tricolores, mensuel', `${eur(T.scan.mc)} HT avec scan`], ['currency-eur', 'SeDomicilier, mensuel', '20 € HT'], ['lock', 'Prix Les Tricolores', 'Fixe à vie'], ['tag', 'Code', '-11 %, même en annuel']],
  sections: [
    sec('scenarios', 'En chiffres', 'Le prix réel, <em>scénario par scénario</em>', table(['Ton besoin (société, adresse la moins chère)', 'Les Tricolores avec GUIDHOTE11', 'SeDomicilier'], [
      ['Courrier scanné, sans engagement (mensuel)', `<b class="ok">${eur(T.scan.mc)} HT/mois</b> (Trico Scan, ${eur(T.scan.m)} sans code)`, '20 € HT/mois (Liberté)'],
      ['Courrier scanné et originaux réexpédiés chaque mois', `<b class="ok">${eur(T.scan.mc)} HT/mois</b> : la réexpédition mensuelle est comprise`, '30 € par mois : 20 € HT, plus 10 € de réexpédition mensuelle'],
      ['Paiement à l’année', `<b class="ok">${eur(T.scan.acm)} HT/mois</b> en annuel avec le code, ou ${eur(T.ess.acm)} HT sans scan`, '18 € HT/mois avec un engagement d’1 an'],
      ['Le plus bas possible', `${eur(T.ess.acm)} HT/mois (Essentiel en annuel avec le code)`, '14 € HT/mois avec un engagement de 3 ans'],
      ['Évolution du prix', '<b class="ok">Tarif fixe à vie</b>, annoncé par Les Tricolores', 'Non précisé sur le site'],
    ], 1), `Prix HT relevés en ${RELEVE} sur lestricolores.fr et sedomicilier.fr (offres « Entreprise »). Pour une micro-entreprise, SeDomicilier commence à 16 € HT par mois sans engagement. Les adresses plus prestigieuses coûtent plus cher chez les deux.`),
    sec('differences', 'Les différences', 'Ce qui les <em>sépare vraiment</em>', cards([
      ['calendar-x', 'L’engagement', 'Chez SeDomicilier, les prix bas demandent 1 à 3 ans d’engagement. Chez Les Tricolores, le meilleur prix vient du paiement annuel et du code, sans engagement de 3 ans.'],
      ['paper-plane-tilt', 'La réexpédition', 'Les Tricolores réexpédie le courrier chaque mois dans toutes les formules. Chez SeDomicilier, c’est une option : 2,50 € par courrier ou 10 € par mois.'],
      ['scan', 'Le scan du courrier', 'SeDomicilier numérise le courrier dans toutes ses offres (sous 72 h ouvrées). Chez Les Tricolores, le scan quotidien est dans Trico Scan et Premium.'],
      ['lock', 'Le prix dans la durée', `Les Tricolores annonce un tarif fixe à vie : le prix obtenu avec ${CODE} ne bouge plus. SeDomicilier ne dit rien sur l’évolution de ses prix.`],
      ['map-pin', 'Le choix d’adresses', 'SeDomicilier affiche 13 adresses à Paris et des adresses dans plus de 15 autres villes. Les Tricolores en a 11, dont 4 dans Paris (Victor Hugo, Bastille, Parc Monceau, Arc de Triomphe).'],
      ['scales', 'La création de société', 'Les Tricolores : 300 € HT la création, 435 € HT le transfert de siège, formalités comprises. SeDomicilier accompagne sans honoraires, frais administratifs obligatoires à ta charge.'],
    ], 'feat3')),
    sec('choisir', 'Pour qui', 'Lequel <em>pour toi</em> ?', who([
      ['Tu veux le prix le plus bas sans t’engager plusieurs années', 'yes', `<span>Les Tricolores avec ${CODE}</span>`],
      ['Tu veux recevoir aussi les originaux de ton courrier', 'yes', '<span>Les Tricolores : réexpédition mensuelle comprise</span>'],
      ['Tu veux un prix qui ne bouge pas', 'yes', '<span>Les Tricolores : tarif fixe à vie</span>'],
      ['Tu veux une adresse dans une ville où Les Tricolores n’est pas (Bordeaux, Nantes, Nice…)', 'mid', '<span>SeDomicilier</span>'],
      ['Tu es prêt à t’engager 3 ans et le scan sous 72 h te suffit', 'mid', '<span>SeDomicilier, 14 € HT par mois</span>'],
    ])),
    sec('limites', 'Honnêtement', 'À vérifier <em>chez les deux</em>', limites([
      'Le contrat de domiciliation dure au moins 3 mois selon le Code de commerce : lis le préavis de résiliation, quelle que soit l’offre.',
      'Les prix « dès » valent pour l’adresse la moins chère : compare l’adresse que tu veux vraiment.',
      'Une domiciliation n’est pas un bureau : pour recevoir un client, il faut louer une salle.',
    ])),
  ],
  go: { t: `Les Tricolores avec ${CODE}`, d: 'Courrier réexpédié chaque mois, tarif fixe à vie, et 11 % de moins avec le code, en plus des 10 % de l’annuel.' },
  liens: [LIENS.code, LIENS.prix, LIENS.avis, LIENS.blog],
  faq: [
    { q: 'Les Tricolores ou SeDomicilier : lequel est le moins cher ?', a: `Pour une société sans engagement, Les Tricolores avec ${CODE} : ${eur(T.scan.mc)} HT par mois avec le scan du courrier, contre 20 € HT chez SeDomicilier. SeDomicilier descend à 14 € HT par mois, mais avec un engagement de 3 ans.` },
    { q: 'La réexpédition du courrier est-elle comprise ?', a: 'Chez Les Tricolores, oui : réexpédition mensuelle dans toutes les formules, affranchissement compris. Chez SeDomicilier, c’est une option : 2,50 € par courrier ou 10 € par mois.' },
    { q: 'Le courrier est-il scanné ?', a: 'Chez SeDomicilier, dans toutes les offres, sous 72 h ouvrées. Chez Les Tricolores, chaque jour avec Trico Scan et Premium.' },
    { q: 'Faut-il s’engager ?', a: 'Les prix les plus bas de SeDomicilier demandent 1 à 3 ans. Chez Les Tricolores, le mensuel est sans engagement long et l’annuel donne 10 % de remise, puis 11 % avec le code. Dans les deux cas, la loi impose un contrat d’au moins 3 mois.' },
    { q: 'Existe-t-il un code promo ?', a: `Pour Les Tricolores, oui : ${CODE}, -11 % en mensuel. En annuel, il s’ajoute après la remise de 10 % : 19,9 % de moins au total.` },
  ],
  sources: [SRC_TRICO, ['SeDomicilier : tarifs', 'https://www.sedomicilier.fr/tarifs'], SRC_DOM_SOC],
})
