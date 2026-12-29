// « Dans la même région » : liens entre les pages de ville voisines
// (17/10/2026, pousser les pages de ville en place 4 à 20). Chaque page
// photographe, ménage et guide hôte renvoie vers les pages du même sujet des
// villes de sa région, avec l'ancre de la recherche visée (« Ménage Airbnb à
// Caen »). Avant : une page de ville ne recevait de liens que des deux autres
// pages de sa ville et des annuaires.
// Idempotent (marqueurs VOISINES:START/END) :
//   node scripts/inject-villes-voisines.mjs
import { readFileSync, writeFileSync, existsSync } from 'node:fs'
import { aVille } from './data/villes-local.mjs'
import { villesRegistre } from './lib/registre-geo.mjs'
import { distKm } from './lib/secteur.mjs'

const ROOT = new URL('..', import.meta.url).pathname

// Régions officielles du registre géographique unique (09/11/2026, étape 3 de
// la feuille de route) : avant, 11 groupes maison (« Normandie et
// Hauts-de-France », « Pays de la Loire et Val de Loire »). Une ville qui a
// moins de MIN_VOISINES villes dans sa région est complétée par les villes les
// plus proches (Tours, seule ville du Centre-Val de Loire).
const MIN_VOISINES = 3
const REGISTRE = villesRegistre()
const villeDe = new Map(REGISTRE.map(v => [v.slug, v]))

/** Villes voisines d'une ville pour un type de page : sa région, triée par distance, complétée au besoin */
export function voisines(slug, kind) {
  const v = villeDe.get(slug)
  if (!v?.region) return null
  const avec = REGISTRE.filter(x => x.slug !== slug && x.pages[kind] && x.centre)
  const parDistance = xs => xs.slice().sort((a, b) => distKm(v.centre, a.centre) - distKm(v.centre, b.centre))
  const region = parDistance(avec.filter(x => x.region?.code === v.region.code))
  const proches = region.length >= MIN_VOISINES ? [] : parDistance(avec.filter(x => x.region?.code !== v.region.code)).slice(0, MIN_VOISINES - region.length)
  return {
    titre: proches.length ? (region.length ? `${v.region.nom} et villes proches` : 'Villes proches') : v.region.nom,
    slugs: [...region, ...proches].map(x => x.slug),
  }
}

const KINDS = [
  { kind: 'photographe', prefix: 'photographe-lcd-', label: v => `Photographe Airbnb ${aVille(v)}`, court: 'Photographe Airbnb', titre: 'Des photographes <em>dans les villes voisines</em>' },
  { kind: 'menage', prefix: 'menage-lcd-', label: v => `Ménage Airbnb ${aVille(v)}`, court: 'Ménage Airbnb', titre: 'Des équipes de ménage <em>dans les villes voisines</em>' },
  { kind: 'depannage', prefix: 'depannage-lcd-', label: v => `Dépannage ${aVille(v)}`, court: 'Dépannage', titre: 'Du dépannage <em>dans les villes voisines</em>' },
  { kind: 'hote', prefix: 'devenir-hote-airbnb-', label: v => `Louer sur Airbnb ${aVille(v)}`, court: 'Louer sur Airbnb', titre: 'Les guides <em>des villes voisines</em>' },
]


// Pages pros : même largeur et mêmes marges que les sections de la page
// (.s-in), espace égal au-dessus et en dessous (27/10/2026, Jason : bloc
// décalé, grand vide au-dessus et collé au bandeau crème en dessous).
// Guides hôte : placé dans leur <main>, qui a déjà ses marges.
const SECTION_STYLE = {
  pro: 'max-width:1100px;margin:0 auto;padding:0 clamp(20px,5vw,48px) clamp(44px,6vw,68px)',
  // Guides : déjà dans le <main> et ses marges ; pas de marge de côté en plus
  // (30/11/2026, Jason : blocs plus étroits que les autres à Colmar)
  guide: 'max-width:1100px;margin:0 auto;padding:clamp(24px,4vw,40px) 0 0',
}

// Cartes photo (30/11/2026, Jason : « tu ne peux pas faire quelque chose de
// plus beau et mis en avant » que la rangée de boutons) : même esprit que les
// cartes de villes de l'accueil, photo de la ville, nom, distance, flèche.
// Photo en <img loading="lazy"> et plus en fond CSS (29/12/2026, vitesse) : un
// fond se charge tout de suite, même en bas de page (1,4 Mo d'un coup à Lyon).
// z-index:-1 dans .vz-c isolé : la photo reste sous le dégradé, même rendu.
const VZ_CSS = '.vz{background:#F7F5F0;border:1px solid rgba(0,76,63,.09);border-radius:22px;padding:clamp(20px,3vw,30px)}'
  + '.vz-k{display:block;font-size:11.5px;font-weight:700;letter-spacing:1.4px;text-transform:uppercase;color:#4A6B3F;margin:0 0 6px}'
  + '.vz-h{font-family:Fraunces,Fraunces Fallback,serif;font-weight:400;font-size:clamp(22px,2.6vw,28px);line-height:1.2;color:#0F1A0D;margin:0 0 16px}'
  + '.vz-h em{color:#004C3F}'
  + '.vz-g{display:grid;grid-template-columns:repeat(auto-fill,minmax(190px,1fr));gap:12px}'
  + '.vz-c{position:relative;isolation:isolate;display:block;aspect-ratio:4/3;border-radius:16px;overflow:hidden;background:#0B3A30 center/cover no-repeat;text-decoration:none;color:#fff;box-shadow:0 10px 24px -16px rgba(0,0,0,.5);transition:transform .2s}'
  + '.vz-c img{position:absolute;inset:0;z-index:-1;width:100%;height:100%;max-width:none;object-fit:cover}'
  + '.vz-c:hover{transform:translateY(-2px)}'
  + '.vz-c:before{content:"";position:absolute;inset:0;background:linear-gradient(180deg,rgba(0,0,0,0) 35%,rgba(0,20,14,.82))}'
  + '.vz-c span{position:absolute;left:14px;right:14px;bottom:12px;display:flex;flex-direction:column;gap:3px}'
  + '.vz-c b{font-size:18px;font-weight:700;line-height:1.15}'
  + '.vz-c small{font-size:12.5px;line-height:1.3;color:rgba(255,255,255,.88)}'
  + '@media(max-width:560px){.vz-g{grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}.vz-c{aspect-ratio:1/1}.vz-c b{font-size:16px}.vz-c span{left:11px;right:11px;bottom:10px}}'
  + '.vz-c i{position:absolute;top:10px;right:10px;width:30px;height:30px;border-radius:50%;background:#fff;color:#003329;display:flex;align-items:center;justify-content:center;font-size:15px}'

function carte(k, slug, km) {
  const v = villeDe.get(slug)
  const img = existsSync(`${ROOT}img/villes/${slug}.webp`) ? `<img src="/img/villes/${slug}.webp" alt="" width="560" height="700" loading="lazy" decoding="async">` : ''
  const dist = km != null ? ` · ${km < 10 ? 'tout près' : `${Math.round(km / 5) * 5} km`}` : ''
  return `<a class="vz-c" href="/${k.prefix}${slug}">${img}<i class="ph-bold ph-arrow-right" aria-hidden="true"></i><span><b>${v.nom}</b><small>${k.court}${dist}</small></span></a>`
}

function block(k, region, others, depuis) {
  const centre = villeDe.get(depuis)?.centre
  const cartes = others.map(s => carte(k, s, centre && villeDe.get(s).centre ? distKm(centre, villeDe.get(s).centre) : null)).join('\n      ')
  const inner = `<div class="vz"><style>${VZ_CSS}</style>
      <span class="vz-k">${region}</span>
      <p class="vz-h">${k.titre}</p>
      <div class="vz-g">
      ${cartes}
      </div>
    </div>`
  return `<!-- VOISINES:START -->
<section style="${SECTION_STYLE[k.prefix === 'devenir-hote-airbnb-' ? 'guide' : 'pro']}">
    ${inner}
</section>
<!-- VOISINES:END -->
`
}

let done = 0
const skipped = []
const sansRegion = []
for (const v of REGISTRE.filter(x => x.pays === 'FR')) {
  for (const k of KINDS) {
    if (!v.pages[k.kind]) continue
    const file = `${ROOT}${k.prefix}${v.slug}/index.html`
    if (!existsSync(file)) { skipped.push(`${k.prefix}${v.slug} (absente)`); continue }
    const vois = voisines(v.slug, k.kind)
    if (!vois) { sansRegion.push(v.slug); continue }
    const others = vois.slugs.filter(s => existsSync(`${ROOT}${k.prefix}${s}/index.html`))
    let html = readFileSync(file, 'utf8').replace(/<!-- VOISINES:START -->[\s\S]*?<!-- VOISINES:END -->\n?/, '')
    if (!others.length) { writeFileSync(file, html); continue }
    // Pages pros : avant « Pour aller plus loin » ; guides : après les liens vers les pros
    let at = -1
    if (k.prefix === 'devenir-hote-airbnb-') {
      const e = html.indexOf('<!-- PROS_VILLE_LINKS_END -->')
      if (e >= 0) at = e + '<!-- PROS_VILLE_LINKS_END -->'.length + 1
    } else {
      const p = html.indexOf('Pour aller plus loin</span>')
      if (p >= 0) at = html.lastIndexOf('<section', p)
    }
    if (at < 0) { skipped.push(`${k.prefix}${v.slug} (emplacement)`); continue }
    html = html.slice(0, at) + block(k, vois.titre, others, v.slug) + html.slice(at)
    writeFileSync(file, html)
    done++
  }
}
console.log(`Villes voisines : ${done} pages`)
if (skipped.length) console.log('Ignorées :', skipped.join(', '))
if (sansRegion.length) { console.log('Villes sans région :', sansRegion.join(', ')); process.exitCode = 1 }

// Régions des villes pour la liste de suggestions (18/10/2026) : site
// (suggestions.js) et app (jason-app/lib/ui/suggest-regions.ts), même liste.
// Villes hors de France : leur pays.
// Villes hors de France : leur pays. Villes qui ont des pages seulement.
const regionMap = Object.fromEntries(REGISTRE
  .filter(v => Object.keys(v.pages).some(k => k !== 'revenus'))
  .map(v => [v.slug, v.region?.nom ?? v.paysNom])
  .sort(([a], [b]) => a.localeCompare(b)))
const json = JSON.stringify(regionMap)
for (const [file, re] of [
  [`${ROOT}suggestions.js`, /\/\*REGIONS:START\*\/[\s\S]*?\/\*REGIONS:END\*\//],
  [`${ROOT}jason-app/lib/ui/suggest-regions.ts`, /\/\*REGIONS:START\*\/[\s\S]*?\/\*REGIONS:END\*\//],
]) {
  if (!existsSync(file)) continue
  const src = readFileSync(file, 'utf8')
  const next = src.replace(re, `/*REGIONS:START*/${json}/*REGIONS:END*/`)
  if (next !== src) writeFileSync(file, next)
}
