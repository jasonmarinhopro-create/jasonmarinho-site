#!/usr/bin/env node
// Navigation et données Google de chaque article du blog (29/12/2026, Jason : « SEO irréprochable,
// maillage interne, toutes les pages se suivent, un bon fil d'Ariane »). Lancé au build, idempotent :
//   1. fil d'Ariane visible (Accueil › Blog › Sujet) à la place de « Retour au blog » ;
//   2. même fil, avec le sujet, dans les données structurées (BreadcrumbList) ;
//   3. questions-réponses (FAQPage) retirées quand elles ne sont pas visibles sur la page : Google l'interdit ;
//   4. bas d'article en photos (Jason, 29/12/2026 : « comme les villes voisines, qui donne envie de cliquer ») :
//      trois articles similaires, « Article précédent / suivant » du sujet par date, montage vers tout le sujet.
//   node scripts/inject-blog-navigation.mjs [--check]
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { createHash } from 'node:crypto'
import { PHOTOS } from './lib/page-conseils.mjs'
import { SUJETS } from './lib/page-blog.mjs'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const CHECK = process.argv.includes('--check')
const { articles, CATEGORIES } = await import(pathToFileURL(path.join(ROOT, 'blog/articles-data.mjs')).href)

const esc = s => String(s).replace(/&(?!amp;|#\d+;|[a-z]+;)/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
const nu = s => s.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/g, ' ').replace(/<[^>]+>/g, ' ')
  .replace(/&#39;|&rsquo;|’/g, "'").replace(/&nbsp;|\u00a0|\u202f/g, ' ').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/\s+/g, ' ')
const net = s => s.replace(/’/g, "'").replace(/[\u00a0\u202f]/g, ' ').replace(/\s+/g, ' ').trim()
const SITE = 'https://guidhote.fr'

// <div role=navigation>, pas <nav> : le CSS des articles met tout <nav> en haut de l'écran
const CSS = `<style>.related-sec .related-in{max-width:calc(var(--pg-max,1240px) - 2*var(--pg-px,40px))}
.related-sec h2.sim-h{font-family:Fraunces,Fraunces Fallback,serif;font-weight:400;font-size:clamp(26px,3vw,36px);line-height:1.15;color:var(--td,#0F1A0D);margin:0;letter-spacing:-.3px}.sim-h em{color:var(--g,#004C3F)}
.rel-grid .rel-card{position:relative;aspect-ratio:4/3;border:0;border-radius:18px;background:#0B3A30;color:#fff;box-shadow:0 12px 28px -18px rgba(0,0,0,.55)}
.rel-card img,.sv img,.sj img{display:block;width:100%;height:100%;object-fit:cover}.rel-card img{position:absolute;inset:0;transition:transform .35s}.rel-card:hover img{transform:scale(1.04)}
.rel-card:after{content:"";position:absolute;inset:0;background:linear-gradient(180deg,rgba(0,20,14,.05) 15%,rgba(0,20,14,.5) 55%,rgba(0,20,14,.9))}
.rel-card .rc-t{position:absolute;z-index:1;left:20px;right:20px;bottom:18px}.rc-t small{display:block;font-size:14px;color:rgba(255,255,255,.9);margin-bottom:4px}.rc-t b{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:4;overflow:hidden;font-size:19px;font-weight:600;line-height:1.28}
.rc-f{position:absolute;z-index:1;top:14px;right:14px;width:36px;height:36px;border-radius:50%;background:#fff;color:#003329;display:flex;align-items:center;justify-content:center;font-size:16px}
.art-suite{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px;margin-top:14px}
.sv{display:grid;grid-template-columns:170px minmax(0,1fr);min-height:128px;background:#fff;border:1px solid var(--bd,#E3E8E0);border-radius:18px;overflow:hidden;text-decoration:none;color:var(--td,#0F1A0D);transition:box-shadow .2s}.sv:hover,.rel-grid .rel-card:hover,.sj:hover{box-shadow:0 16px 32px -18px rgba(0,51,41,.55)}
.sv .p{position:relative}.sv img{position:absolute;inset:0}.sv .x{padding:18px 20px;align-self:center}.sv small{display:flex;align-items:center;gap:7px;font-size:14px;color:var(--g,#004C3F);margin-bottom:5px}.sv b{display:block;font-size:17px;font-weight:500;line-height:1.35}
.sv.v{grid-template-columns:minmax(0,1fr) 170px;text-align:right}.sv.v .p{order:2}.sv.v small{justify-content:flex-end}.sv.nu,.sv.v.nu{grid-template-columns:minmax(0,1fr)}
.sj{grid-column:1/-1;display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.15fr);align-items:stretch;background:#003329;border-radius:22px;overflow:hidden;text-decoration:none;color:#fff}
.sj .x{padding:clamp(24px,3.4vw,40px)}.sj small{display:block;font-size:15px;color:rgba(255,255,255,.8)}.sj b{display:block;font-family:Fraunces,Fraunces Fallback,serif;font-weight:400;font-size:clamp(24px,2.6vw,32px);line-height:1.2;margin:6px 0 20px}.sj .b{display:inline-flex;align-items:center;gap:8px;background:#FFD56B;color:#003329;border-radius:12px;padding:13px 20px;font-size:16px;font-weight:600}
.sj .m{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px;min-height:210px}.sj .m span{position:relative;overflow:hidden}.sj .m img{position:absolute;inset:0;transition:transform .35s}.sj:hover .m img{transform:scale(1.04)}
@media(max-width:760px){.rel-grid .rel-card{aspect-ratio:16/10}.art-suite{grid-template-columns:minmax(0,1fr)}.sv,.sv.v{grid-template-columns:112px minmax(0,1fr);text-align:left}.sv .x{padding:14px 16px}.sv b{font-size:16px}.sv.v .p{order:0}.sv.v small{justify-content:flex-start}.sj{grid-template-columns:minmax(0,1fr)}.sj .m{order:-1;min-height:130px}}</style>`

// Photo d'un article ; l'empreinte évite deux fois la même image en bas d'une page
const photo = slug => PHOTOS[slug] || (fs.existsSync(path.join(ROOT, 'img/blog', `${slug}-600.webp`)) ? `/img/blog/${slug}-600.webp` : null)
const traces = new Map()
const trace = src => {
  if (!traces.has(src)) traces.set(src, createHash('md5').update(fs.readFileSync(path.join(ROOT, src))).digest('hex'))
  return traces.get(src)
}
const image = src => `<img src="${src}" alt="" loading="lazy" width="600" height="315">`
// Cartes « similaires » qui mènent ailleurs que vers un article
const AILLEURS = { '/services/securite': '/img/blog/arnaques-airbnb-2026-classement-types-arnaques-hotes-600.webp', '/services/carnet-voyageurs': '/img/refonte/salon.webp', '/sos-hote': '/img/blog/galeres-location-courte-duree-comment-gerer-urgence-600.webp' }
// Photos du montage quand celles du sujet sont trop ternes
const MONTAGE = {
  experience: ['petit-dejeuner-lcd-6-formules-voyageurs-budget', 'accueillir-famille-enfants-airbnb-equipement', 'machine-a-cafe-lcd-6-modeles-ravir-voyageurs-sans-exploser-budget', 'linge-de-maison-lcd-7-regles-draps-impeccables-budget'],
  revenus: ['vacances-scolaires-2026-2027-lcd-6-regles-tirer-maximum', 'sejours-longs-lcd-strategie-revenus-basse-saison', 'frais-menage-airbnb-combien-facturer-2026', 'piscine-lcd-7-regles-securite-fiscalite-2026'],
  ressources: ['photographe-lcd-6-regles-remplir-agenda-janvier-hotes-annonce-2027', 'devis-menage-lcd-6-regles-transformer-demande-hote-client-recurrent', 'artisan-depannage-trouver-clients-hotes-airbnb', 'videaste-lcd-6-regles-vendre-visite-video-hotes-airbnb'], driing: ['terrasse-jardin-lcd-7-regles-transformer-exterieur-argument-differenciant', 'piscine-lcd-7-regles-securite-fiscalite-2026', 'chambre-coucher-lcd-7-regles-sommeil-avis-voyageurs'] }
const TOUT = {
  visibilite: 'Tous mes conseils pour ton annonce', revenus: 'Tous mes conseils pour tes revenus', experience: 'Tous mes conseils pour tes voyageurs',
  ressources: 'Tous les outils et conseils métiers', automatisation: 'Tous mes conseils pour gagner du temps', reglementation: 'Tous mes conseils pour louer en règle',
  conciergerie: 'Tout sur la conciergerie', fiscalite: 'Tous mes conseils sur les impôts', driing: 'Tout sur la réservation en direct avec Driing',
}
const parSlug = new Map(articles.map(a => [a.slug, a]))
const FLECHE = '<i class="ph-bold ph-arrow-right" aria-hidden="true"></i>'

function donnees(html, a, cat) {
  const visible = nu(html)
  return html.replace(/<script type="application\/ld\+json">([\s\S]*?)<\/script>\n?/g, (tout, json) => {
    let d
    try { d = JSON.parse(json) } catch { return tout }
    const liste = Array.isArray(d) ? d : [d]
    let touche = false
    const garde = liste.filter(x => {
      if (x['@type'] !== 'FAQPage') return true
      const ok = (x.mainEntity || []).every(q => visible.includes(net(q.name || '')))
      if (!ok) touche = true
      return ok
    }).map(x => {
      if (x['@type'] !== 'BreadcrumbList') return x
      const items = [['Accueil', `${SITE}/`], ['Blog', `${SITE}/blog`], [cat.label, `${SITE}/blog/categorie/${a.categorySlug}`], [a.title.replace(/&amp;/g, '&'), `${SITE}/blog/${a.slug}`]]
        .map(([name, item], i) => ({ '@type': 'ListItem', position: i + 1, name, item }))
      if (JSON.stringify(items) !== JSON.stringify(x.itemListElement)) touche = true
      return { ...x, itemListElement: items }
    })
    if (!touche) return tout
    if (!garde.length) return ''
    return `<script type="application/ld+json">\n${JSON.stringify(Array.isArray(d) ? garde : garde[0], null, 2)}\n</script>\n`
  })
}

const parCat = new Map()
for (const a of [...articles].sort((x, y) => x.date.localeCompare(y.date) || x.slug.localeCompare(y.slug))) {
  if (!fs.existsSync(path.join(ROOT, 'blog', a.slug, 'index.html'))) continue
  if (!parCat.has(a.categorySlug)) parCat.set(a.categorySlug, [])
  parCat.get(a.categorySlug).push(a)
}

let changes = 0, faq = 0, total = 0
const sans = []
for (const [c, liste] of parCat) {
  const cat = CATEGORIES[c]
  liste.forEach((a, i) => {
    const f = path.join(ROOT, 'blog', a.slug, 'index.html'), avant = fs.readFileSync(f, 'utf8')
    total++
    const fil = `<!-- FIL:START --><style>.art-hero .brd{font-size:14px}.art-hero .brd a{text-decoration:none;display:inline-block;padding:4px 0}.art-hero .brd a:hover{text-decoration:underline}</style><div class="brd" role="navigation" aria-label="Fil d'Ariane"><a href="/">Accueil</a> › <a href="/blog">Blog</a> › <a href="/blog/categorie/${c}">${esc(cat.label)}</a></div><!-- FIL:END -->`
    let h = donnees(avant, a, cat)
    if (/"FAQPage"/.test(avant) && !/"FAQPage"/.test(h)) faq++
    if (h.includes('<!-- FIL:START -->')) h = h.replace(/<!-- FIL:START -->[\s\S]*?<!-- FIL:END -->/, () => fil)
    else h = h.replace(/<a href="\/blog"[^>]*>\s*<i class="ph ph-arrow-left"><\/i>\s*Retour au blog\s*<\/a>\s*(<div class="art-cat">[^<]*<\/div>)?/, () => fil)
    h = h.replace(/<h2[^>]*>(Articles similaires|Pour aller plus loin|À lire <em>ensuite<\/em>)<\/h2>(?=\s*<div class="rel-grid">)/, '<h2 class="sim-h">À lire <em>ensuite</em></h2>')
    const vues = new Set([a.slug]), images = new Set()
    const pose = src => { if (src) images.add(trace(src)); return src }
    const libre = src => src && !images.has(trace(src))
    pose(photo(a.slug))
    h = h.replace(/<a (?=[^>]*class="rel-card")[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/g, (tout, url, dedans) => {
      const x = parSlug.get(url.replace('/blog/', '')), src = x ? photo(x.slug) : AILLEURS[url]
      // Vrai titre de l'article : « Les 8 éléments qui font la différence » ne disait rien, ni au lecteur ni à Google
      const titre = x ? esc(x.title) : (dedans.match(/<(?:p|h3)[^>]*>([\s\S]*?)<\/(?:p|h3)>/) || dedans.match(/<b>([\s\S]*?)<\/b>/) || [])[1]
      if (!titre) throw new Error(`${a.slug} : carte sans titre (${url})`)
      if (x) vues.add(x.slug)
      pose(src)
      return `<a href="${url}" class="rel-card">${src ? image(src) : ''}<span class="rc-f">${FLECHE}</span><span class="rc-t"><small>${x ? esc(CATEGORIES[x.categorySlug].label) : 'Guidhôte'}</small><b>${titre.trim()}</b></span></a>`
    })
    // Suite : le plus ancien et le plus récent bouclent, pour qu'aucune page ne soit une impasse ;
    // un voisin déjà montré au-dessus est sauté (il a déjà son lien)
    const n = liste.length
    const voisin = pas => {
      for (let k = 1; k < n; k++) { const x = liste[(((i + pas * k) % n) + n) % n]; if (!vues.has(x.slug)) { vues.add(x.slug); return x } }
    }
    const tuile = (x, mot, suivant) => {
      if (!x) return ''
      const src = pose(photo(x.slug)), g = FLECHE.replace('right', 'left')
      return `<a class="sv${suivant ? ' v' : ''}${src ? '' : ' nu'}" href="/blog/${x.slug}">${src ? `<span class="p">${image(src)}</span>` : ''}<span class="x"><small>${suivant ? `${mot} ${FLECHE}` : `${g} ${mot}`}</small><b>${esc(x.title)}</b></span></a>`
    }
    const deux = tuile(voisin(-1), 'Article précédent', false) + tuile(voisin(1), 'Article suivant', true)
    // Montage : trois photos du sujet, d'abord ses articles mis en avant, jamais une image déjà sur la page
    const choix = [...(MONTAGE[c] || []), ...(SUJETS.find(x => x[0] === c)?.[4] || []).map(x => x[0]), ...[...liste].reverse().map(x => x.slug), ...SUJETS.map(x => x[4][0][0])]
    const mont = []
    for (const s of choix) { const src = photo(s); if (mont.length < 3 && libre(src)) mont.push(pose(src)) }
    const suite = `<!-- SUITE:START -->${CSS}<div class="art-suite" role="navigation" aria-label="Articles du même sujet">${deux}<a class="sj" href="${n > 1 ? `/blog/categorie/${c}` : '/blog'}"><span class="x"><small>${n > 1 ? `${n} articles` : `${articles.length} articles`}</small><b>${n > 1 ? TOUT[c] : 'Tous les articles du blog'}</b><span class="b">Voir les articles ${FLECHE}</span></span><span class="m">${mont.map(x => `<span>${image(x)}</span>`).join('')}</span></a></div><!-- SUITE:END -->`
    h = h.replace(/\s*<!-- SUITE:START -->[\s\S]*?<!-- SUITE:END -->/, '')
    const m = h.match(/<section class="related-sec">[\s\S]*?<\/section>/)
    if (m) { const k = m.index + m[0].search(/\s*<\/div>\s*<\/section>$/); h = h.slice(0, k) + '\n' + suite + h.slice(k) }
    if (!m || !h.includes('FIL:START')) sans.push(a.slug)
    if (h !== avant) { changes++; if (!CHECK) fs.writeFileSync(f, h) }
  })
}
console.log(`Navigation du blog : ${total} articles, ${changes} ${CHECK ? 'à mettre à jour' : 'mis à jour'}, ${faq} FAQ invisibles retirées, ${sans.length} sans emplacement ${sans.slice(0, 5)}`)
if (sans.length || (CHECK && changes)) process.exitCode = 1
