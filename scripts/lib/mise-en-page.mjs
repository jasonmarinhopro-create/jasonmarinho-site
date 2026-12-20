// Mise en page commune (15/12/2026) : famille d'une page et pose de la feuille /mise-en-page.css.
// Utilisé par scripts/inject-mise-en-page.mjs et par les générateurs qui ont un --check.
// Règle : docs/claude/design-site.md, « Règle de mise en page commune ».
import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'

export const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..', '..')
// Dossiers qui ne sont pas des pages du site
export const HORS_SITE = new Set(['jason-app', 'node_modules', 'docs', 'scripts', 'deploy', 'api', 'data', 'fonts', 'img', 'geo', '.git', '.github', 'marque', 'badge'])

// Famille d'une page à partir de son chemin (relatif à la racine, avec « / »).
// null : page laissée dans son propre format (l'accueil, vitrine du site).
export function familleDe(rel) {
  rel = rel.replace(/\\/g, '/').replace(/^\.?\//, '')
  if (rel === 'index.html') return null
  if (rel === 'bio/index.html') return null // page « lien en bio » : sa propre colonne, ni menu ni mise en page commune
  const seg = rel.split('/')[0]
  if (/^(photographe|menage|depannage)-lcd-/.test(seg)) return 'pros'
  if (seg.startsWith('devenir-hote-airbnb-')) return 'guide'
  if (seg.startsWith('comparatif-')) return 'comparatif'
  if (seg.endsWith('.html')) return 'legal'
  if (seg === 'formations-obligatoires-hote') return 'formations'
  if (['blog', 'annuaires', 'services', 'villes', 'partenaires', 'pour-qui', 'sos-hote'].includes(seg)) return seg
  return 'page'
}

let _version
export function version() {
  if (!_version) _version = crypto.createHash('md5').update(fs.readFileSync(path.join(ROOT, 'mise-en-page.css'))).digest('hex').slice(0, 10)
  return _version
}

export function appliquer(html, famille) {
  if (!famille) return html
  const link = `<link rel="stylesheet" href="/mise-en-page.css?v=${version()}" data-mep>`
  html = html.replace(/[ \t]*<link rel="stylesheet" href="\/mise-en-page\.css[^>]*data-mep>\n?/g, '')
  // juste avant </head>, ou avant le bloc Course que inject-course-formations.mjs remet toujours en dernier
  const avant = html.includes('<!-- COURSE:START -->') ? '<!-- COURSE:START -->' : '</head>'
  html = html.replace(avant, `${link}\n${avant}`)
  html = html.replace(/<body([^>]*)>/, (m, attrs) => {
    const classes = new Set(((attrs.match(/\sclass="([^"]*)"/) || [])[1] || '').split(/\s+/).filter(Boolean))
    for (const c of [...classes]) if (c === 'pg' || c.startsWith('pg-')) classes.delete(c)
    classes.add('pg'); classes.add(`pg-${famille}`)
    const rest = attrs.replace(/\sclass="[^"]*"/, '')
    return `<body class="${[...classes].join(' ')}"${rest}>`
  })
  return html
}

// Raccourci pour un générateur : html prêt pour le fichier rel (ex. « villes/bretagne/index.html »)
export function avecMiseEnPage(html, rel) { return appliquer(html, familleDe(rel)) }

export function pagesDuSite(dir = ROOT, rel = '') {
  const out = []
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (e.name.startsWith('.') || (!rel && HORS_SITE.has(e.name))) continue
    const r = rel ? `${rel}/${e.name}` : e.name
    if (e.isDirectory()) out.push(...pagesDuSite(path.join(dir, e.name), r))
    else if (e.name.endsWith('.html')) out.push(r)
  }
  return out
}
