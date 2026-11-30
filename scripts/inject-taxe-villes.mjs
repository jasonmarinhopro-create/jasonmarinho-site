// Taxe de séjour des guides devenir-hote-airbnb-<ville> (12/10/2026).
// Constat : Google montre ces guides sur « taxe de séjour <ville> » (place 5
// à 10), mais leurs montants 2026 n'étaient pas sourcés et parfois faux
// (Strasbourg « 0,88 à 1,65 € » alors que l'Eurométropole applique 2,60 € en
// 4 étoiles). On remplace le paragraphe par des faits vérifiés : plafonds
// nationaux 2026 (barème DGCL, comme lib/lcd/taxe-sejour.ts), règle du non
// classé, faits locaux de scripts/data/villes-local.mjs quand ils existent,
// lien vers la base officielle par commune et le simulateur. Ajoute aussi
// une question à la FAQ (HTML + JSON-LD) et « taxe de séjour » dans la
// description si elle n'y est pas.
// Idempotent (marqueurs TAXE:START/END, TAXE-FAQ:START/END) :
//   node scripts/inject-taxe-villes.mjs
import { readdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs'
import { join } from 'node:path'
import { VILLES_LOCAL } from './data/villes-local.mjs'
import { officialGrid, fmtTarif, fmtTotal, phraseAdditions, TAXE_SOURCE_URL, TAXE_IMPOTS_URL } from './lib/taxe-officielle.mjs'
import { ANNEE_TARIFS as AN } from './lib/annee.mjs'

const ROOT = new URL('..', import.meta.url).pathname
const TARIFS_URL = 'https://entreprendre.service-public.gouv.fr/vosdroits/R46583'
const SIMULATEUR = '/services/simulateurs/taxe-de-sejour'
const VERIFIE = 'octobre 2026'

const strip = s => s.replace(/<[^>]+>/g, '')
// Espaces insécables avant € et % (« 1,70 € » ne se coupe pas en fin de ligne)
const nb = s => s.replace(/ (€|%)/g, '\u00a0$1')
const PLAFONDS = "jusqu'à <strong>1,00 €</strong> en 1 et 2 étoiles et en chambres d'hôtes, <strong>1,70 €</strong> en 3 étoiles, <strong>2,60 €</strong> en 4 étoiles et <strong>3,60 €</strong> en 5 étoiles, par personne et par nuit"
const NON_CLASSE = "Pour un meublé <strong>non classé</strong>, c'est un pourcentage voté localement, <strong>entre 1 % et 5 % du prix HT de la nuitée par personne</strong>, plafonné au tarif le plus élevé de la commune"

// Guides vus surtout sur « taxe de séjour <ville> » (Search Console, 17/10/2026)
const TAX_INTENT = ['strasbourg', 'arcachon', 'menton', 'chamonix', 'troyes', 'la-rochelle', 'biarritz']

// Faits locaux confirmés par une source officielle (en plus de villes-local.mjs)
const EXTRA = {
  biarritz: "La grille 2025 de la ville de Biarritz ajoute aussi une taxe additionnelle régionale de 34 % (financement de la ligne à grande vitesse du Sud-Ouest) à la part départementale de 10 %.",
}

function localTaxe(slug) {
  const t = VILLES_LOCAL[slug]?.taxe
  // Texte générique de villes-local : on garde notre formulation nationale
  if (!t || /entre 1 % et 5 %.*base officielle/.test(strip(t))) return null
  return t
}

// Tarifs officiels de la DGFiP (17/10/2026) : ce que cherchent les gens qui
// tapent « taxe de séjour <ville> », d'où la place 5 à 10 sans clic.
const MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre']
const releveLabel = iso => `${MOIS[Number(iso.slice(5, 7)) - 1]} ${iso.slice(0, 4)}`
function addsText(g) {
  if (!g.additions) return 'taxes additionnelles comprises'
  if (!g.additions.length) return 'sans taxe additionnelle'
  return `taxes additionnelles comprises : ${g.additions.join(', ')}`
}
// Grille en tuiles (30/11/2026, Jason : le tableau à 3 colonnes était
// « affreux » dans les cartes étroites des guides, Vannes par exemple) : une
// tuile par catégorie, tarif voté en grand, montant à collecter dessous quand
// une taxe additionnelle s'ajoute. Même rendu en carte étroite et en section large.
const TX_CSS = '.txg{margin:12px 0 4px;font-size:15px;line-height:1.55;color:#3D5038}'
  + '.txg p{margin:0 0 10px}'
  + '.txg-nc{display:flex;flex-wrap:wrap;align-items:baseline;gap:4px 10px;padding:12px 14px;border-radius:14px;background:#FFF4D2;border:1px solid #F2E2A8;margin:0 0 10px}'
  + '.txg-nc b{font-size:22px;font-weight:600;color:#0F1A0D;line-height:1.1}'
  + '.txg-nc span{font-size:13.5px;color:#5C4A16}'
  + '.txg-l{display:grid;grid-template-columns:repeat(auto-fill,minmax(118px,1fr));gap:8px;margin:0 0 12px;padding:0;list-style:none}'
  + '.txg-l li{margin:0;padding:10px 12px;border-radius:12px;background:#fff;border:1px solid rgba(0,76,63,.14);min-width:0}'
  + '.txg-l small{display:block;font-size:12.5px;color:#6B7D68;line-height:1.3}'
  + '.txg-l b{display:block;font-size:20px;font-weight:600;color:#004C3F;line-height:1.25;margin-top:2px}'
  + '.txg-l em{display:block;font-style:normal;font-size:12.5px;color:#3D5038}'
  + '.txg-s{font-size:13px;color:#6B7D68}'
  + '.txg a{color:#004C3F}'
  // Guides en cartes (Vannes et 23 autres, 30/11/2026, Jason : « deux blocs au
  // dessus et le bloc taxe de séjour sur la longueur ») : la carte taxe prend
  // toute la largeur, les autres cartes se partagent la ligne du dessus.
  + '.info-cards:has(.txg){grid-template-columns:repeat(2,minmax(0,1fr))}'
  + '.info-cards:has(> .info-card:nth-child(4) .txg){grid-template-columns:repeat(3,minmax(0,1fr))}'
  + '.info-card:has(.txg){grid-column:1/-1}'
  + '@media(max-width:700px){.info-cards:has(.txg),.info-cards:has(> .info-card:nth-child(4) .txg){grid-template-columns:1fr}}'
function officialParagraphs(slug, a, g) {
  const nc = g.lignes[0]
  const add = phraseAdditions(g)
  const diff = l => Math.abs(l.total - l.tarif) >= 0.005
  const by = k => g.lignes.find(l => l.label.includes(k))
  const tuiles = [
    ["1 étoile et chambres d'hôtes", by('1 étoile')], ['2 étoiles', by('2 étoiles')], ['3 étoiles', by('3 étoiles')],
    ['4 étoiles', by('4 étoiles')], ['5 étoiles', by('5 étoiles')],
  ].filter(([, l]) => l).map(([t, l]) => `<li><small>Meublé ${t}</small><b>${fmtTarif(l)}</b>${diff(l) ? `<em>${fmtTotal(l)} à collecter</em>` : ''}</li>`).join('')
  const intro = add
    ? `Tarifs ${AN} votés ${a}, par personne et par nuit, tels que les publie <a href="${TAXE_IMPOTS_URL}" rel="noopener" target="_blank">taxesejour.impots.gouv.fr</a>. S'y ${add.startsWith('les') ? 'ajoutent' : 'ajoute'} ${add} : sous chaque tarif, le montant que paie le voyageur.`
    : `Tarifs ${AN} votés ${a}, par personne et par nuit, tels que les publie <a href="${TAXE_IMPOTS_URL}" rel="noopener" target="_blank">taxesejour.impots.gouv.fr</a>. Pas de taxe additionnelle : le voyageur paie ce tarif.`
  const source = g.source === 'impots'
    ? `<a href="${TAXE_IMPOTS_URL}" rel="noopener" target="_blank">taxesejour.impots.gouv.fr</a>, délibération du ${g.deliberation}, relevé en ${releveLabel(g.releve)}`
    : `<a href="${TAXE_SOURCE_URL}" rel="noopener" target="_blank">DGFiP, données DELTA</a>, relevé en ${releveLabel(g.releve)}`
  return nb(`<!-- TAXE:START -->
<div class="txg"><style>${TX_CSS}</style>
  <p>${intro}</p>
  <div class="txg-nc"><b>${fmtTarif(nc)}</b><span>du prix HT de la nuit par personne, meublé non classé${diff(nc) ? ` (${fmtTotal(nc)} à collecter)` : ''}</span></div>
  <ul class="txg-l">${tuiles}</ul>
  <p>Non classé : une nuit à 120 € pour 2 adultes fait 60 € par personne, soit ${fmtTotalOn(nc, 60)} par personne et par nuit, dans la limite du tarif le plus élevé voté ${a}. Les mineurs ne la paient pas. Faire classer son meublé change souvent la note : le <a href="${SIMULATEUR}">simulateur de taxe de séjour</a> compare les deux.</p>
  <p>Airbnb la collecte et la reverse pour vous dans la plupart des cas ; en réservation directe, c'est à vous de la collecter et de la déclarer. <span class="txg-s">Source : ${source}.</span></p>
</div>
<!-- TAXE:END -->`)
}
// Montant pour un prix par personne (non classé, avant plafond)
function fmtTotalOn(l, prix) {
  return (Math.round(prix * l.total) / 100).toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' €'
}
function officialFaq(a, g) {
  const by = k => g.lignes.find(l => l.label.includes(k))
  const nc = g.lignes[0]
  const etoiles = ['1 étoile', '3 étoiles', '4 étoiles', '5 étoiles']
  const add = phraseAdditions(g)
  if (!add) return nb(`D'après la base officielle de la DGFiP (tarifs publiés sur taxesejour.impots.gouv.fr), la taxe de séjour ${a} en ${AN} est de ${fmtTarif(by('1 étoile'))} en meublé 1 étoile, ${fmtTarif(by('3 étoiles'))} en 3 étoiles, ${fmtTarif(by('4 étoiles'))} en 4 étoiles et ${fmtTarif(by('5 étoiles'))} en 5 étoiles, par personne et par nuit, sans taxe additionnelle. Chambres d'hôtes : ${fmtTarif(by('Chambres'))}. Meublé non classé : ${fmtTarif(nc)} du prix HT de la nuitée par personne, plafonné au tarif le plus élevé de la commune. Les mineurs sont exonérés.`)
  return nb(`D'après la base officielle de la DGFiP (tarifs publiés sur taxesejour.impots.gouv.fr), la taxe de séjour votée ${a} pour ${AN} est de ${fmtTarif(by('1 étoile'))} en meublé 1 étoile, ${fmtTarif(by('3 étoiles'))} en 3 étoiles, ${fmtTarif(by('4 étoiles'))} en 4 étoiles et ${fmtTarif(by('5 étoiles'))} en 5 étoiles, par personne et par nuit. S'y ${add.startsWith('les') ? 'ajoutent' : 'ajoute'} ${add} : le voyageur paie donc ${(t => `${t.slice(0, -1).join(', ')} et ${t[t.length - 1]}`)(etoiles.map(e => fmtTotal(by(e))))}. Chambres d'hôtes : ${fmtTarif(by('Chambres'))} voté, ${fmtTotal(by('Chambres'))} à collecter. Meublé non classé : ${fmtTarif(nc)} du prix HT de la nuitée par personne (${fmtTotal(nc)} à collecter), plafonné au tarif le plus élevé de la commune. Les mineurs sont exonérés.`)
}

function paragraphs(slug, a, de) {
  const g = officialGrid(slug)
  if (g) return officialParagraphs(slug, a, g)
  const local = localTaxe(slug)
  const first = local
    ? `<p>${local} Pour un meublé classé, le tarif voté ${a} reste dans les plafonds nationaux ${AN} : ${PLAFONDS}. Les mineurs ne la paient pas.</p>`
    : `<p>Le tarif est voté par la commune ou l'intercommunalité ${de}, dans les plafonds nationaux ${AN} : ${PLAFONDS}. ${NON_CLASSE}. Une taxe additionnelle départementale de 10 % s'y ajoute le plus souvent, et les mineurs ne la paient pas.</p>`
  const extra = EXTRA[slug] ? ` ${EXTRA[slug]}` : ''
  return nb(`<!-- TAXE:START -->
${first}
  <p>${extra.trim() ? extra.trim() + ' ' : ''}Airbnb la collecte et la reverse pour vous dans la plupart des cas ; sur une autre plateforme ou en réservation directe, vérifiez qui la collecte (en direct, c'est à vous de la déclarer). Le tarif exact voté ${a} figure dans la <a href="${TARIFS_URL}" rel="noopener" target="_blank">base officielle des tarifs par commune</a>, et notre <a href="${SIMULATEUR}">simulateur de taxe de séjour</a> calcule le montant d'un séjour. <span style="font-size:.85em;opacity:.88">Vérifié en ${VERIFIE}.</span></p>
<!-- TAXE:END -->`)
}

function faqAnswer(slug, a, de) {
  const g = officialGrid(slug)
  if (g) return officialFaq(a, g)
  const local = localTaxe(slug)
  const base = local
    ? `${strip(local)} Pour un meublé classé, le tarif reste dans les plafonds nationaux ${AN} : jusqu'à 1,00 € (1 et 2 étoiles, chambres d'hôtes), 1,70 € (3 étoiles), 2,60 € (4 étoiles) et 3,60 € (5 étoiles) par personne et par nuit.`
    : `Le tarif est voté par la commune ou l'intercommunalité ${de}. En ${AN}, il ne peut pas dépasser 1,00 € (1 et 2 étoiles, chambres d'hôtes), 1,70 € (3 étoiles), 2,60 € (4 étoiles) et 3,60 € (5 étoiles) par personne et par nuit. Pour un meublé non classé, c'est 1 % à 5 % du prix HT de la nuitée par personne, plafonné au tarif le plus élevé de la commune, plus le plus souvent 10 % de taxe départementale.`
  return nb(`${base}${EXTRA[slug] ? ' ' + EXTRA[slug] : ''} Les mineurs sont exonérés. Le tarif exact ${a} est dans la base officielle des tarifs par commune (service-public.gouv.fr).`)
}

let done = 0
const skipped = []
const grilles = [] // pour la section « Par ville » du simulateur
for (const dir of readdirSync(ROOT).filter(d => d.startsWith('devenir-hote-airbnb-'))) {
  const file = join(ROOT, dir, 'index.html')
  if (!existsSync(file)) continue
  const slug = dir.replace('devenir-hote-airbnb-', '')
  let html = readFileSync(file, 'utf8')
  const m = html.match(/<em>LCD (à|au|aux|en) ([^<]+)<\/em>/)
  if (!m) { skipped.push(`${slug} (ville)`); continue }
  const [, prep, ville] = m
  const a = `${prep} ${ville}`
  // Nom complet (« au Mans » → « Le Mans », « aux Sables » → « Les Sables »)
  const nom = prep === 'au' ? `Le ${ville}` : prep === 'aux' ? `Les ${ville}` : ville
  const de = prep === 'au' ? `du ${ville}` : prep === 'aux' ? `des ${ville}` : /^[AEIOUYÉÈÂÎH]/i.test(ville) ? `d'${ville}` : `de ${ville}`

  // 1. Paragraphe de la section « Taxe de séjour »
  if (html.includes('<!-- TAXE:START -->')) {
    html = html.replace(/<!-- TAXE:START -->[\s\S]*?<!-- TAXE:END -->/, paragraphs(slug, a, de))
  } else {
    const h = html.search(/<h3[^>]*>(?:(?!<\/h3>)[\s\S])*Taxe de séjour(?:(?!<\/h3>)[\s\S])*<\/h3>/i)
    const faqAt = html.indexOf('<section id="faq">')
    if (h < 0 && officialGrid(slug) && faqAt >= 0) {
      html = html.slice(0, faqAt) + `<section id="taxe-de-sejour">\n  <h2><em>Taxe de séjour</em> ${a} en ${AN}</h2>\n  ` + paragraphs(slug, a, de) + `\n</section>\n\n` + html.slice(faqAt)
    } else if (h < 0) { skipped.push(`${slug} (section)`); continue } else {
    const pStart = html.indexOf('<p>', h)
    const pEnd = html.indexOf('</p>', pStart)
    if (pStart < 0 || pEnd < 0 || pStart - h > 400) { skipped.push(`${slug} (paragraphe)`); continue }
    html = html.slice(0, pStart) + paragraphs(slug, a, de) + html.slice(pEnd + 4)
    }
  }

  // 2. Question de FAQ (HTML)
  const q = `Combien coûte la taxe de séjour ${a} en ${AN} ?`
  const ans = faqAnswer(slug, a, de)
  html = html.replace(/\s*<!-- TAXE-FAQ:START -->[\s\S]*?<!-- TAXE-FAQ:END -->/, '')
  const fancy = html.indexOf('<details class="faq-i">')
  const plain = html.search(/<details>\s*<summary>/)
  let block, at
  if (fancy >= 0) {
    at = fancy
    block = `<!-- TAXE-FAQ:START --><details class="faq-i">
      <summary class="faq-q">${q} <i class="ph ph-caret-down"></i></summary>
      <div class="faq-a">${ans}</div>
    </details><!-- TAXE-FAQ:END -->
    `
  } else if (plain >= 0) {
    at = plain
    block = `<!-- TAXE-FAQ:START --><details>
      <summary>${q}</summary>
      <div class="faq-body">${ans}</div>
    </details><!-- TAXE-FAQ:END -->
    `
  }
  if (at !== undefined) html = html.slice(0, at) + block + html.slice(at)
  else skipped.push(`${slug} (faq html)`)

  // 3. Question de FAQ (JSON-LD), en tête de la liste
  html = html.replace(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g, (all, json) => {
    let data
    try { data = JSON.parse(json) } catch { return all }
    const nodes = Array.isArray(data['@graph']) ? data['@graph'] : [data]
    const faq = nodes.find(n => n && n['@type'] === 'FAQPage' && Array.isArray(n.mainEntity))
    if (!faq) return all
    faq.mainEntity = faq.mainEntity.filter(e => !/^Combien coûte la taxe de séjour/.test(e.name || ''))
    faq.mainEntity.unshift({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: ans } })
    return `<script type="application/ld+json">\n${JSON.stringify(data, null, 2)}\n</script>`
  })

  // 4. Description : « taxe de séjour » si absente
  html = html.replace(/(<meta name="description" content=")([^"]*)(")/, (all, s, d, e) =>
    /taxe de séjour/i.test(d) ? all : s + d.replace(/fiscalité/, 'taxe de séjour, fiscalité') + e)

  // 5. Description des guides que Google montre surtout sur « taxe de séjour
  // <ville> » (relevé Search Console du 17/10/2026, place 5 à 10, presque
  // aucun clic) : le montant en tête. Les autres gardent leur description.
  const g = officialGrid(slug)
  if (g) {
    const l4 = g.lignes.find(l => l.label.includes('4 étoiles'))
    if (l4) grilles.push({ slug, ville: nom, t4: nb(fmtTarif(l4)) })
  }
  if (g && TAX_INTENT.includes(slug)) {
    const l4 = g.lignes.find(l => l.label.includes('4 étoiles'))
    // 155 caractères au plus (audit du 24/11/2026) : la fin se raccourcit si besoin.
    // Tarif voté (celui de taxesejour.impots.gouv.fr) d'abord, montant à collecter ensuite
    const avec = phraseAdditions(g) && Math.abs(l4.total - l4.tarif) >= 0.005 ? ` (${fmtTotal(l4)} à collecter)` : ''
    const debuts = [
      `Taxe de séjour ${a} en ${AN} : ${fmtTarif(l4)} par nuit en meublé 4 étoiles${avec}, ${fmtTarif(g.lignes[0])} du prix en non classé.`,
      `Taxe de séjour ${a} en ${AN} : ${fmtTarif(l4)} par nuit en meublé 4 étoiles${avec}.`,
    ]
    const desc = nb(debuts.flatMap(d => [' Grille officielle et exemple chiffré.', ' Grille officielle.', ''].map(f => d + f)).find(d => d.length <= 155) || debuts[1])
    html = html.replace(/(<meta name="description" content=")[^"]*(")/, `$1${desc.replace(/"/g, '&quot;')}$2`)
    html = html.replace(/(<meta property="og:description" content=")[^"]*(")/, `$1${desc.replace(/"/g, '&quot;')}$2`)
    // Titre (audit SEO du 18/11/2026) : ces guides sortent en place 5 à 9 sur
    // « taxe de séjour <ville> » avec presque aucun clic, et leur titre disait
    // « Devenir hôte Airbnb à … ». Le titre reprend la recherche ; le H1 et
    // og:title gardent « Devenir hôte ». 60 caractères au plus.
    const titres = [`Taxe de séjour ${nom} ${AN} : tarifs et guide hôte Airbnb`, `Taxe de séjour ${nom} ${AN} : tarifs et guide hôte`]
    const titre = titres.find(t => t.length <= 60)
    if (titre) html = html.replace(/<title>[^<]*<\/title>/, `<title>${titre.replace(/&/g, '&amp;')}</title>`)
  }

  writeFileSync(file, html)
  done++
}
// 6. Simulateur de taxe de séjour : section « Le tarif officiel de ta ville »
// avec un lien vers chaque guide qui porte la grille officielle (audit SEO du
// 19/11/2026 : le simulateur ne renvoyait vers aucun guide). Avant la FAQ,
// marqueurs TAXE-VILLES:START/END ; survit à generate-simulateurs-seo-pages.
const SIMU_FILE = join(ROOT, 'services/simulateurs/taxe-de-sejour/index.html')
if (existsSync(SIMU_FILE) && grilles.length) {
  let simu = readFileSync(SIMU_FILE, 'utf8').replace(/<!-- TAXE-VILLES:START -->[\s\S]*?<!-- TAXE-VILLES:END -->\n/, '')
  const chips = grilles.sort((x, y) => x.ville.localeCompare(y.ville, 'fr'))
    .map(c => `<a href="/devenir-hote-airbnb-${c.slug}" style="display:flex;justify-content:space-between;gap:8px;padding:9px 12px;border-radius:10px;background:#fff;border:1px solid var(--bd);color:var(--g);font-size:14px;font-weight:500;text-decoration:none"><span>${c.ville}</span><span style="color:var(--tl);font-weight:400">${c.t4}</span></a>`)
    .join('\n      ')
  const section = `<!-- TAXE-VILLES:START -->
<section class="sec" id="par-ville">
  <div class="s-in">
    <div class="lbl dk">Par ville</div>
    <h2 class="h2">Le tarif officiel <em>de ta ville</em></h2>
    <p style="max-width:720px;color:var(--tm);line-height:1.65;margin:0 0 20px">Le simulateur applique les plafonds nationaux. Le tarif voté par ta commune peut être plus bas : chaque guide de ville donne la grille ${AN} de la base officielle (DGFiP), du meublé non classé au 5 étoiles, avec le tarif voté et le montant à collecter (taxes additionnelles comprises). À droite, le tarif voté pour un meublé 4 étoiles, par personne et par nuit, celui que publie taxesejour.impots.gouv.fr.</p>
    <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(190px,1fr));gap:8px">
      ${chips}
    </div>
  </div>
</section>
<!-- TAXE-VILLES:END -->
`
  const faq = simu.indexOf('<h2 class="h2">FAQ')
  const at = faq > 0 ? simu.lastIndexOf('<section', faq) : -1
  if (at > 0) { simu = simu.slice(0, at) + section + simu.slice(at); writeFileSync(SIMU_FILE, simu) }
  else skipped.push('simulateur (FAQ introuvable)')
}

console.log(`Taxe de séjour : ${done} guides, ${grilles.length} villes dans le simulateur`)
if (skipped.length) console.log('Ignorés :', skipped.join(', '))
