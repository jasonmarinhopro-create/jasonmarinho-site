// Aperçu de la nouvelle page /blog (proposition), sans toucher au site : node scripts/apercu-blog.mjs <dossier>
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { articles, CATEGORIES } from '../blog/articles-data.mjs'
import { pageBlog, TITRE, DESCRIPTION } from './lib/page-blog.mjs'
const R = new URL('..', import.meta.url).pathname
const esc = s => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;')
const photo = s => existsSync(`${R}img/blog/${s}-600.webp`) ? `/img/blog/${s}-600.webp` : null
const mep = readFileSync(`${R}blog/categorie/visibilite/index.html`, 'utf8').match(/<link[^>]*data-mep>/)?.[0] || ''
const html = pageBlog({ articles, categories: CATEGORIES, photo, esc }).replace('</head>', `${mep}\n</head>`)
writeFileSync(`${process.argv[2]}/blog.html`, html.replace('<body>', '<body class="pg pg-blog">'))
const manque = [...html.matchAll(/href="(\/blog\/[^"#]+)"/g)].map(m => m[1]).filter(h => !existsSync(`${R}${h.slice(1)}/index.html`))
console.log(`${html.length} octets, titre ${TITRE.length}, description ${DESCRIPTION.length}, liens absents : ${manque.length}`, manque)
