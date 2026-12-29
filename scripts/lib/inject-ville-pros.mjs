// Injecte les fiches pros ACTIVES dans les pages ville SEO correspondantes
// (/photographe-lcd-{ville}, /menage-lcd-{ville}). Idempotent : le bloc est
// délimité par des marqueurs et remplacé à chaque build. Utilisé par
// build-photographers.mjs et build-cleaners.mjs (vercel buildCommand).

import fs from 'node:fs'
import path from 'node:path'
import { VILLES as VILLES_REGISTRE } from '../data/registre-geo.mjs'
import { MASQUAGE_JS } from './non-revendiquees.mjs'

const START = '<!-- annuaire-live:start -->'
const END = '<!-- annuaire-live:end -->'

function escHtml(s) {
  if (s == null) return ''
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;')
}

// Même normalisation que les slugs de CITIES (footer.js) : minuscules,
// accents retirés, séparateurs → tirets.
function slugifyVille(v) {
  return String(v || '')
    .toLowerCase()
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

// Noms affichés des villes : registre géographique unique (09/11/2026,
// scripts/data/registre-geo.mjs), comme cityLabel de l'app
const VILLE_LABELS = Object.fromEntries(VILLES_REGISTRE.map(v => [v.slug, v.nom]))
// « à Lyon », « au Mans », « aux Sables-d'Olonne »
const aVille = v => /^Les\s/.test(v) ? `aux ${v.slice(4)}` : /^Le\s/.test(v) ? `au ${v.slice(3)}` : `à ${v}`
export const villeLabel = slug => VILLE_LABELS[slug] ?? slug.charAt(0).toUpperCase() + slug.slice(1)

// Autres noms d'une ville qui a sa page (même liste que CITY_ALIASES de
// jason-app/lib/visibility/city-page.ts)
const VILLE_ALIASES = {
  'sables-d-olonne': 'les-sables-d-olonne',
  'olonne-sur-mer': 'les-sables-d-olonne',
  'chateau-d-olonne': 'les-sables-d-olonne',
  vendee: 'les-sables-d-olonne',
  riorges: 'roanne',
  // Toulouse Métropole (17/11/2026 : une demande de Beauzelle tombait en « Autre ville » sur /chiffres)
  beauzelle: 'toulouse',
  blagnac: 'toulouse',
  tournefeuille: 'toulouse',
  mably: 'roanne',
  'le-coteau': 'roanne',
  roannais: 'roanne',
  // « valence » seul désigne Valence en Espagne dans le registre (28/12/2026)
  valence: 'valence-drome',
  'les-2-alpes': 'les-deux-alpes',
  '2-alpes': 'les-deux-alpes',
  luchon: 'bagneres-de-luchon',
  trouville: 'trouville-sur-mer',
  rueil: 'rueil-malmaison',
  'cap-ferret': 'lege-cap-ferret',
  evian: 'evian-les-bains',
  'equeurdreville-hainneville': 'cherbourg',
  'la-teste': 'la-teste-de-buch',
  'pyla-sur-mer': 'la-teste-de-buch',
  brive: 'brive-la-gaillarde',
  fourqueux: 'saint-germain-en-laye',
  chalons: 'chalons-en-champagne',
  charleville: 'charleville-mezieres',
  'saint-gervais': 'saint-gervais-les-bains',
  mandelieu: 'mandelieu-la-napoule',
  sanary: 'sanary-sur-mer',
  'ile-d-yeu': 'l-ile-d-yeu',
  'canet-plage': 'canet-en-roussillon',
  'port-grimaud': 'grimaud',
  'port-camargue': 'le-grau-du-roi',
  'grau-du-roi': 'le-grau-du-roi',
  bormes: 'bormes-les-mimosas',
  'les-issambres': 'roquebrune-sur-argens',
  'six-fours': 'six-fours-les-plages',
  levallois: 'levallois-perret',
  huez: 'alpe-d-huez',
  artouste: 'laruns',
  'la-seyne': 'la-seyne-sur-mer',
  cavalaire: 'cavalaire-sur-mer',
  barcares: 'le-barcares',
  'port-barcares': 'le-barcares',
  valfrejus: 'modane',
  'saint-bon-tarentaise': 'courchevel',
  macot: 'la-plagne',
  'belle-plagne': 'la-plagne',
  montchavin: 'la-plagne',
  pinarello: 'zonza',
  bavella: 'zonza',
}

// Communes dont le nom commence comme celui d'une ville qui a sa page, sans en faire
// partie (28/12/2026) : retirées du texte avant la recherche. Même règle dans city-page.ts.
const HOMONYMES = /(^|-)(?:(?:montreuil-(?:sur|bellay|juigne|aux|en|l|le|la|sous|des|poulay)|castres-gironde|saint-denis-(?:de|d|du|en|le|les|sur)|saint-florent-(?:sur|le|les|des|sous)|chatel-(?:guyon|montagne|censoir|gerard|chehery|moron|saint|en|de|sur)|saint-gervais-(?:de|d|en|la|le|sur|sous))(?:-[a-z]+)?|(?:nord-)?pas-de-calais|seine-saint-denis|97\d+-saint-denis|(?:97\d+-)?saint-denis-(?:97\d+|(?:de-)?(?:la-)?reunion)|(?:les-)?saintes-maries(?:-de-la-mer)?|saint-quentin-(?:en-yvelines|fallavier|la-poterie|de-baron))(?=-|$)/g


function bestMatch(s, names) {
  const longest = xs => xs.sort((a, b) => b.length - a.length)[0] ?? null
  return longest(names.filter(c => s === c || s.startsWith(`${c}-`)))
    ?? longest(names.filter(c => s.includes(`-${c}-`) || s.endsWith(`-${c}`)))
}

function slugOfText(text, villeSlugs) {
  const s = slugifyVille(String(text || '').replace(/\bst\b\.?/gi, 'saint')).replace(HOMONYMES, '').replace(/^-/, '')
  if (!s) return null
  const direct = bestMatch(s, villeSlugs)
  if (direct) return direct
  const alias = bestMatch(s, Object.keys(VILLE_ALIASES).filter(a => villeSlugs.includes(VILLE_ALIASES[a])))
  return alias ? VILLE_ALIASES[alias] : null
}

/**
 * Page de ville d'un pro : nom exact, nom suivi d'une précision (« Lyon 6e »,
 * « Paris 15 »), nom cité dans le texte (« 75015 Paris ») ou autre nom connu
 * (« Vendée », « Sables d'Olonne ») ; la plus longue correspondance gagne.
 * Sans résultat, la zone couverte est essayée. Même règle que citySlugOf
 * (jason-app/lib/visibility/city-page.ts).
 */
export function villePageSlug(ville, villeSlugs, zone) {
  return slugOfText(ville, villeSlugs) ?? slugOfText(zone, villeSlugs)
}

/** Zone courte d'une carte de pro : « Paris et 30 km autour », la zone si elle est courte, sinon la ville */
export function zoneCarte(ville, zf) {
  if (!zf) return ville || ''
  if (/km$/.test(zf.v)) return `${ville} et ${zf.v} autour`
  return zf.l === 'zone couverte' ? zf.v : (ville || zf.v)
}

/** Page de ville (/{prefix}-{slug}) d'un pro, si elle existe : { href, label } */
export function villeGuide(root, prefix, ville, zone) {
  const villeSlugs = fs.readdirSync(root).filter(d => d.startsWith(`${prefix}-`)).map(d => d.slice(prefix.length + 1))
  const slug = villePageSlug(ville, villeSlugs, zone)
  return slug ? { href: `/${prefix}-${slug}`, label: villeLabel(slug) } : null
}

// Textes et liens par annuaire (cartes « Décrire mon besoin » et « Créer ma fiche »)
const PAGE_CFG = {
  'photographe-lcd': { metier: 'photographe', icon: 'ph-camera', qui: 'photographes', un: 'un photographe', viennent: 'Les photographes viennent à toi.', decris: 'Décris ton logement en une minute', tuEs: 'Tu es photographe ?', rejoindre: '/devenir-photographe-lcd' },
  'menage-lcd': { metier: 'menage', icon: 'ph-sparkle', qui: 'équipes de ménage', un: 'une équipe de ménage', viennent: 'Les équipes de ménage viennent à toi.', decris: 'Décris ton logement en une minute', tuEs: 'Tu fais du ménage LCD ?', rejoindre: '/devenir-prestataire-menage-lcd' },
  'depannage-lcd': { metier: 'depannage', icon: 'ph-wrench', qui: 'pros du dépannage', un: 'un pro du dépannage', viennent: 'Les pros viennent à toi.', decris: 'Décris ta panne ou tes travaux en une minute', tuEs: 'Tu es artisan ?', rejoindre: '/annuaires/depannage/inscription' },
}

// Liste courte (27/12/2026, Jason : « c'est une longue liste », Paris montrait 11 fiches) :
// sur ordinateur 3 fiches puis « Voir les N autres », sur téléphone et tablette une seule
// ligne à faire glisser. Les pros inscrits restent en premier ; les fiches non revendiquées
// tournent d'un cran chaque jour (heure de Paris), chacune passe donc devant à son tour.
// Toutes les cartes restent dans le HTML. Sans JavaScript, tout est affiché.
export const VP_VISIBLES = 3
const VP_LISTE_CSS = `.vp-all{margin-top:22px}.vp-hint,.vp-plus[hidden]{display:none}.vp-duo{display:grid;grid-template-columns:minmax(0,2fr) minmax(0,1fr);gap:16px;margin-top:18px}.vp-duo .vp-cta{align-self:flex-start;padding:0 26px}.vp-plus{display:flex;justify-content:center;margin:20px 0 0}.vp-plus button{display:inline-flex;align-items:center;gap:9px;min-height:48px;padding:0 24px;border-radius:13px;background:#fff;border:1px solid rgba(0,76,63,.25);color:#004C3F;font:600 15px 'Outfit','Outfit Fallback',sans-serif;cursor:pointer}.vp-plus button:hover{background:#E8F1EC}@media(min-width:981px){.vp-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:16px}.vp-grid.court>.vp-card:nth-child(n+${VP_VISIBLES + 1}){display:none}.vp-all.n1,.vp-all.n2{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:16px}.vp-all.n1 .vp-grid,.vp-all.n2 .vp-grid,.vp-all.n1 .vp-duo,.vp-all.n2 .vp-duo{display:contents}.vp-all.n1 .vp-cta,.vp-all.n2 .vp-cta{align-self:stretch}.vp-all.n2 .vp-join{grid-column:1/-1}.vp-all.n2 .vp-join a{align-self:flex-start;padding:0 26px}}@media(max-width:980px){.vp-hint{display:flex;align-items:center;gap:8px;margin:0 0 10px;font-size:13.5px;color:#3D5038}.vp-hint i{color:#004C3F}.vp-plus{display:none}.vp-grid{display:flex;gap:14px;overflow-x:auto;scroll-snap-type:x proximity;scrollbar-width:thin;scrollbar-color:rgba(0,76,63,.3) transparent;margin:0 calc(-1*var(--pg-px,20px));padding:2px var(--pg-px,20px) 12px;scroll-padding:0 var(--pg-px,20px)}.vp-grid>.vp-card{flex:0 0 min(290px,82%);scroll-snap-align:start}.vp-all.n1 .vp-grid>.vp-card{flex:1 1 auto}}@media(max-width:760px){.vp-duo{grid-template-columns:minmax(0,1fr)}.vp-duo .vp-cta{align-self:stretch}}`
const VP_LISTE_JS = `<script>(function(){var a=document.currentScript.parentNode,g=a.querySelector(".vp-grid"),p=a.querySelector(".vp-plus"),t=a.querySelector("[data-vp-n]"),nr=[].slice.call(g.querySelectorAll("[data-fiche-non-revendiquee]"));if(nr.length>1){var j=0;try{j=Math.floor(Date.parse(new Intl.DateTimeFormat("en-CA",{timeZone:"Europe/Paris",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date()))/864e5)||0}catch(e){}j=j%nr.length;nr.slice(j).concat(nr.slice(0,j)).forEach(function(e){g.appendChild(e)})}function maj(){var n=g.querySelectorAll(".vp-card").length,r=n-${VP_VISIBLES};if(t){t.textContent=n;if(n<2)t.parentNode.parentNode.style.display="none"}if(!p)return;if(r>0){p.hidden=false;p.querySelector("span").textContent=r>1?"Voir les "+r+" autres":"Voir 1 autre"}else p.hidden=true}if(p){g.classList.add("court");p.querySelector("button").addEventListener("click",function(){var c=g.querySelectorAll(".vp-card")[${VP_VISIBLES}];g.classList.remove("court");p.parentNode.removeChild(p);p=null;if(c)c.focus({preventScroll:true})})}maj();if(window.MutationObserver)new MutationObserver(maj).observe(g,{childList:true})})();</script>`

/**
 * @param {object} opts
 * @param {string} opts.root       Racine du site statique
 * @param {string} opts.prefix     'photographe-lcd' | 'menage-lcd'
 * @param {string} opts.metier     Libellé affiché (ex: 'photographe LCD')
 * @param {Array<{ville: string, zone?: string|null, villes?: string[], url: string, name: string, sub?: string|null, photo?: string|null, logo?: string|null, initials?: string, prix?: string|null, unite?: string, tags?: string[], avis?: {note: string, nombre: number, extrait: string|null, auteur: string|null}|null}>} opts.pros
 * @returns {number} nombre de pages ville enrichies
 */
export function injectProsIntoVillePages({ root, prefix, metier, pluriel = `${metier}s`, pros }) {
  const villeSlugs = fs.readdirSync(root).filter(d => d.startsWith(`${prefix}-`)).map(d => d.slice(prefix.length + 1))
  const byVille = new Map()
  for (const p of pros) {
    // Ville principale, puis chaque ville couverte qui a sa page (09/11/2026,
    // Jason : une équipe présente dans 8 villes doit être sur chacune)
    const slugs = new Set()
    const main = villePageSlug(p.ville, villeSlugs, p.zone)
    if (main) slugs.add(main)
    for (const v of Array.isArray(p.villes) ? p.villes : []) {
      const s = villePageSlug(v, villeSlugs)
      if (s) slugs.add(s)
    }
    for (const slug of slugs) {
      if (!byVille.has(slug)) byVille.set(slug, [])
      byVille.get(slug).push(p)
    }
  }

  let injected = 0
  for (const [villeSlug, list] of byVille) {
    const file = path.join(root, `${prefix}-${villeSlug}`, 'index.html')
    if (!fs.existsSync(file)) continue

    const villeName = villeLabel(villeSlug)
    const cfg = PAGE_CFG[prefix] ?? PAGE_CFG['photographe-lcd']
    const demande = `/trouver-un-pro?metier=${cfg.metier}&amp;ville=${encodeURIComponent(villeName)}`
    const cards = list.map(p => {
      const ini = String(p.initials || p.name || '?').slice(0, 2).toUpperCase()
      const av = p.logo
        ? `<span class="vp-av" style="background-image:url('${escHtml(p.logo)}');color:transparent">${escHtml(ini)}</span>`
        : `<span class="vp-av">${escHtml(ini)}</span>`
      const tags = (p.tags || []).filter(Boolean).slice(0, 3)
      return `
      <a class="vp-card" href="${escHtml(p.url)}"${p.publicId ? ` data-fiche-non-revendiquee="${escHtml(p.publicId)}"` : ''}>
        <span class="vp-ph${p.photo ? '' : ' empty'}"${p.photo ? ` style="background-image:url('${escHtml(p.photo)}')"` : ''}>${p.photo ? '' : `<i class="ph-bold ${cfg.icon}"></i>`}</span>
        ${av}
        <span class="vp-b">
          <span class="vp-n">${escHtml(p.name)}</span>
          <span class="vp-z"><i class="ph-bold ph-map-pin"></i>${escHtml(p.zone || p.ville || villeName)}</span>
          ${p.avis ? `<span class="vp-av-r"><span class="vp-st">★</span><b>${escHtml(p.avis.note)}</b> · ${p.avis.nombre} avis vérifié${p.avis.nombre > 1 ? 's' : ''}</span>${p.avis.extrait ? `<span class="vp-av-x">« ${escHtml(p.avis.extrait)} »${p.avis.auteur ? ` <span>${escHtml(p.avis.auteur)}</span>` : ''}</span>` : ''}` : ''}
          ${tags.length ? `<span class="vp-tags">${tags.map(t => `<span>${escHtml(t)}</span>`).join('')}</span>` : ''}
          <span class="vp-f">${p.etiquette ? `<span class="vp-nr">${escHtml(p.etiquette)}</span>` : p.prix ? `<b>${escHtml(p.prix)}${p.unite ? `<small>${escHtml(p.unite)}</small>` : ''}</b>` : '<b class="devis">Sur devis</b>'}<span>Voir la fiche <i class="ph-bold ph-arrow-right"></i></span></span>
        </span>
      </a>`
    }).join('')

    // 17/11/2026 (maquette 2 validée par Jason) : cartes modernes (photo,
    // logo, zone, spécialités, prix de départ) + carte « Décrire mon besoin »
    // à côté des pros + carte pour les pros de la ville.
    const block = `${START}
<section class="vp" id="annuaire-ville">
  <style>.vp-nr{font-size:12px;font-weight:600;color:#5A6B57;background:#F1F4EF;border-radius:999px;padding:4px 10px;white-space:nowrap}.vp{background:#EFF5EE;border-top:1px solid rgba(0,76,63,.08);border-bottom:1px solid rgba(0,76,63,.08);padding:clamp(34px,5vw,52px) 0}.vp-in{max-width:var(--pg-max,1240px);margin:0 auto;padding:0 var(--pg-px,clamp(20px,5vw,40px));box-sizing:border-box}.vp-k{display:inline-block;font-size:11.5px;font-weight:600;letter-spacing:1.5px;text-transform:uppercase;color:#004C3F}.vp h2{font-family:'Fraunces','Fraunces Fallback',serif;font-size:clamp(24px,3.2vw,36px);font-weight:400;color:#0F1A0D;margin:8px 0 6px;line-height:1.15}.vp h2 em{color:#004C3F;font-weight:300}.vp-lead{margin:0;font-size:15px;line-height:1.55;color:#3D5038;max-width:620px}${VP_LISTE_CSS}.vp-card{background:#fff;border:1px solid rgba(0,76,63,.12);border-radius:18px;overflow:hidden;display:flex;flex-direction:column;text-decoration:none;color:#0F1A0D;transition:transform .15s,box-shadow .15s}.vp-card:hover{transform:translateY(-2px);box-shadow:0 14px 34px rgba(0,26,17,.1)}.vp-ph{display:block;height:170px;background:#DCE6DF center/cover no-repeat}.vp-ph.empty{display:grid;place-items:center;color:#7d9a8c;font-size:34px}.vp-av{width:54px;height:54px;border-radius:50%;border:3px solid #fff;background:#004C3F center/cover no-repeat;color:#FFD56B;display:grid;place-items:center;font-family:'Fraunces','Fraunces Fallback',serif;font-size:18px;margin:-30px 0 0 16px;position:relative;box-shadow:0 4px 12px rgba(0,0,0,.15)}.vp-b{padding:8px 18px 18px;display:flex;flex-direction:column;gap:8px;flex:1}.vp-n{font-family:'Fraunces','Fraunces Fallback',serif;font-size:20px;line-height:1.2}.vp-z{font-size:13px;color:#5A6B57;display:flex;gap:5px;align-items:center}.vp-z i{color:#004C3F}.vp-av-r{font-size:13px;color:#3D5038;display:flex;gap:5px;align-items:center}.vp-av-r b{color:#0F1A0D}.vp-st{color:#C99A1E}.vp-av-x{font-size:13px;line-height:1.5;color:#3D5038;font-style:italic;overflow-wrap:anywhere}.vp-av-x span{font-style:normal;color:#5A6B57}.vp-tags{display:flex;flex-wrap:wrap;gap:6px}.vp-tags span{font-size:12px;padding:4px 9px;border-radius:99px;background:#F7F8F4;border:1px solid #E3E8E0;color:#3D5038}.vp-f{margin-top:auto;display:flex;align-items:center;justify-content:space-between;gap:10px;padding-top:12px;border-top:1px solid #E3E8E0}.vp-f b{font-family:'Fraunces','Fraunces Fallback',serif;font-weight:400;font-size:19px;color:#004C3F}.vp-f b small{font:500 12px 'Outfit','Outfit Fallback',sans-serif;color:#5A6B57;margin-left:4px}.vp-f>span{font-size:13.5px;font-weight:600;color:#004C3F;display:inline-flex;gap:6px;align-items:center;white-space:nowrap}.vp-ask{border-radius:18px;padding:24px;background:linear-gradient(155deg,#002a21,#004C3F 65%);color:#fff;display:flex;flex-direction:column;gap:12px}.vp-ask .k{font-size:11.5px;font-weight:600;letter-spacing:1.4px;text-transform:uppercase;color:#FFD56B}.vp-ask h3{margin:0;font-family:'Fraunces','Fraunces Fallback',serif;font-weight:400;font-size:22px;line-height:1.2;color:#fff}.vp-ask h3 em{color:#FFD56B;font-weight:300}.vp-ask p{margin:0;font-size:14px;line-height:1.55;color:rgba(255,255,255,.78)}.vp-pts{display:flex;flex-direction:column;gap:7px;font-size:13.5px;color:rgba(255,255,255,.85)}.vp-pts span{display:flex;gap:8px;align-items:center}.vp-pts i{color:#FFD56B}.vp-cta{margin-top:auto;display:flex;align-items:center;justify-content:center;gap:9px;min-height:50px;border-radius:13px;background:#FFD56B;color:#003329;font-weight:700;font-size:15px;text-decoration:none}.vp-join{border-radius:18px;padding:24px;background:#fff;border:1px dashed rgba(0,76,63,.3);display:flex;flex-direction:column;gap:10px}.vp-join .k{font-size:11.5px;font-weight:600;letter-spacing:1.4px;text-transform:uppercase;color:#004C3F}.vp-join h3{margin:0;font-family:'Fraunces','Fraunces Fallback',serif;font-weight:400;font-size:21px;line-height:1.2;color:#0F1A0D}.vp-join h3 em{color:#004C3F;font-weight:300}.vp-join p{margin:0;font-size:14px;line-height:1.55;color:#3D5038}.vp-join a{margin-top:auto;display:flex;align-items:center;justify-content:center;min-height:48px;border-radius:13px;background:#004C3F;color:#fff;font-weight:600;font-size:15px;text-decoration:none}</style>
  <div class="vp-in">
    <span class="vp-k">Dans l'annuaire</span>
    <h2>${list.length > 1 ? `Les ${escHtml(cfg.qui)}` : `${escHtml(cfg.un.charAt(0).toUpperCase() + cfg.un.slice(1))}`} <em>${escHtml(aVille(villeName))}</em></h2>
    <p class="vp-lead">${list.some(p => p.publicId) ? 'Les pros inscrits montrent leurs photos et leurs tarifs.' : 'Chaque fiche montre ses photos, ses tarifs et sa zone.'} Ou laisse les pros venir à toi.</p>
    <div class="vp-all n${Math.min(list.length, 3)}">
      ${list.length > 1 ? `<p class="vp-hint"><i class="ph-bold ph-arrows-left-right"></i><span><b data-vp-n>${list.length}</b> ${escHtml(cfg.qui)}, fais glisser</span></p>` : ''}
      <div class="vp-grid">${cards}
      </div>
      ${list.length > VP_VISIBLES ? '<div class="vp-plus" hidden><button type="button"><span></span><i class="ph-bold ph-caret-down"></i></button></div>' : ''}
      ${list.length > 1 ? VP_LISTE_JS : ''}
      <div class="vp-duo">
      <div class="vp-ask">
        <span class="k">Gratuit · sans commission</span>
        <h3>Pas le temps de comparer ? <em>${escHtml(cfg.viennent)}</em></h3>
        <p>${escHtml(cfg.decris)} : ta demande part aux ${escHtml(cfg.qui)} les plus proches ${escHtml(aVille(villeName))}.</p>
        <div class="vp-pts"><span><i class="ph-bold ph-check-circle"></i>Réponses directes, par e-mail ou téléphone</span><span><i class="ph-bold ph-check-circle"></i>Sans réponse sous 48 h, d’autres prennent le relais</span></div>
        <a class="vp-cta" href="${demande}"><i class="ph-bold ph-paper-plane-tilt"></i>Décrire mon besoin</a>
      </div>
      <div class="vp-join">
        <span class="k">${escHtml(cfg.tuEs)}</span>
        <h3>Ta fiche ici, <em>vue par les hôtes ${escHtml(aVille(villeName).replace(/^à /, 'de ').replace(/^au /, 'du ').replace(/^aux /, 'des '))}.</em></h3>
        <p>Les demandes de la ville arrivent directement chez toi, sans commission.</p>
        <a href="${cfg.rejoindre}">Créer ma fiche</a>
      </div>
      </div>
    </div>
  </div>
</section>
${list.some(p => p.publicId) ? MASQUAGE_JS : ''}
${END}`

    let html = fs.readFileSync(file, 'utf8')
    if (html.includes(START)) {
      html = html.replace(new RegExp(`${START}[\\s\\S]*?${END}`), block)
    } else if (html.includes('</header>')) {
      html = html.replace('</header>', `</header>\n${block}`)
    } else {
      continue
    }
    fs.writeFileSync(file, html, 'utf8')
    injected++
  }
  return injected
}
