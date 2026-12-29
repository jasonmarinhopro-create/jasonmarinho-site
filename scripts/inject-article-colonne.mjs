// Colonne de droite des articles de blog (28/12/2026, Jason : « un grand écart sur
// la partie droite […] que ça fasse à peu près la taille du menu »). Le texte garde
// 760 px pour rester lisible ; la place vide jusqu'au bord du menu reçoit le
// sommaire de l'article et deux raccourcis, qui suivent la lecture. Style :
// mise-en-page.css, section 10 (masquée sous 1 080 px : téléphone et tablette
// inchangés). Lancé par scripts/build-site.sh, rejouable.
//   node scripts/inject-article-colonne.mjs [--check]
import fs from 'node:fs'
import path from 'node:path'
import { ROOT } from './lib/mise-en-page.mjs'

const check = process.argv.includes('--check')
const BLOC = /\n?<!-- COLONNE:START -->[\s\S]*?<!-- COLONNE:END -->/g
const SCRIPT = `<script>(function(){var l=[].slice.call(document.querySelectorAll('.art-side ol a')),t=l.map(function(a){return document.getElementById(a.hash.slice(1))}),w=0;function m(){w=0;var k=0;t.forEach(function(h,i){if(h&&h.getBoundingClientRect().top<160)k=i});l.forEach(function(a,i){if(i===k)a.setAttribute('aria-current','true');else a.removeAttribute('aria-current')})}addEventListener('scroll',function(){if(!w)w=requestAnimationFrame(m)},{passive:true});m()})()</script>`

const texteDe = h => h.replace(/<br\s*\/?>/gi, ' ').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim()
const slug = t => t.replace(/&[a-z#0-9]+;/gi, ' ').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60).replace(/-$/, '')

/** Fin du <div> ouvert à `debut` (position de son </div>) */
function finDuDiv(html, debut) {
  const re = /<!--[\s\S]*?-->|<(script|style)\b[\s\S]*?<\/\1>|<div\b|<\/div>/gi
  re.lastIndex = debut
  let n = 0
  for (let m; (m = re.exec(html));) {
    if (/^<div/i.test(m[0])) n++
    else if (/^<\/div/i.test(m[0]) && --n === 0) return m.index
  }
  return -1
}

export function avecColonne(html) {
  html = html.replace(BLOC, '')
  const debut = html.indexOf('<div class="art-body">')
  const fin = debut < 0 ? -1 : finDuDiv(html, debut)
  if (fin < 0) return null
  const pris = new Set([...html.matchAll(/\sid="([^"]+)"/g)].map(m => m[1]))
  const titres = []
  const corps = html.slice(debut, fin).replace(/<h2\b([^>]*)>([\s\S]*?)<\/h2>/g, (tout, attrs, dedans) => {
    const texte = texteDe(dedans)
    if (!texte) return tout
    let id = (attrs.match(/\sid="([^"]+)"/) || [])[1]
    if (!id) {
      const base = slug(texte) || 'partie'
      id = base
      for (let i = 2; pris.has(id); i++) id = `${base}-${i}`
      pris.add(id)
      attrs += ` id="${id}"`
    }
    titres.push({ id, texte })
    return `<h2${attrs}>${dedans}</h2>`
  })
  const sommaire = titres.length > 1 ? `<div class="art-side-b" role="navigation" aria-label="Sommaire de l\'article"><b>Dans cet article</b><ol>${titres.map(t => `<li><a href="#${t.id}">${t.texte}</a></li>`).join('')}</ol></div>` : ''
  const bloc = `\n<!-- COLONNE:START --><aside class="art-side" aria-label="Autour de l'article"><div class="art-side-in">${sommaire}<div class="art-side-b art-side-v"><b>Tes outils d'hôte</b><p>Contrats, calendrier, messages et formations, au même endroit.</p><a class="p" href="https://app.guidhote.fr/auth/register?utm_source=site&amp;utm_medium=blog&amp;utm_campaign=colonne">Créer mon compte gratuit</a><a href="/trouver-un-pro">Trouver un pro près de chez moi</a></div></div></aside>${sommaire ? SCRIPT : ''}<!-- COLONNE:END -->`
  return html.slice(0, debut) + corps.trimEnd() + bloc + '\n' + html.slice(fin)
}

let changes = 0, sans = 0, total = 0
for (const d of fs.readdirSync(path.join(ROOT, 'blog'), { withFileTypes: true })) {
  const f = path.join(ROOT, 'blog', d.name, 'index.html')
  if (!d.isDirectory() || !fs.existsSync(f)) continue
  const avant = fs.readFileSync(f, 'utf8'), apres = avecColonne(avant)
  if (apres === null) { sans++; continue }
  total++
  if (apres !== avant) { changes++; if (!check) fs.writeFileSync(f, apres) }
}
console.log(`Colonne des articles : ${total} articles, ${changes} ${check ? 'à mettre à jour' : 'mis à jour'}, ${sans} sans corps d'article`)
if (check && changes) process.exit(1)
