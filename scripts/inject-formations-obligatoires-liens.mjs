#!/usr/bin/env node
// Liens vers le guide des formations obligatoires (audit SEO du 14/12/2026,
// accord de Jason le 15/12/2026) depuis les pages qui parlent des hôtes
// concernés : /pour-qui/chambres-dhotes, /pour-qui/gites et l'article
// « chambres d'hôtes ou meublé de tourisme ». Faits : docs/claude/formations-obligatoires.md.
// Idempotent (marqueurs FORM-OBLIG:START/END), lancé par build-site.sh.
//   node scripts/inject-formations-obligatoires-liens.mjs [--check]
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const CHECK = process.argv.includes('--check')
const GUIDE = '/formations-obligatoires-hote'
const PERMIS = '/formations-obligatoires-hote/permis-exploitation-chambres-hotes'

const section = (titre, texte, boutons) => `<section class="sec">
  <div class="s-in">
    <div class="lbl dk">Formations obligatoires</div>
    <h2 class="h2">${titre}</h2>
    <p class="sub dk">${texte}</p>
    <div style="display:flex;flex-wrap:wrap;gap:10px;margin-top:20px">${boutons}</div>
  </div>
</section>`

const CIBLES = [
  {
    fichier: 'pour-qui/chambres-dhotes/index.html',
    avant: '<section class="sec">\n  <div class="s-in">\n    <div class="lbl dk">Formations recommandées</div>',
    bloc: section('Servir un verre ou un repas : <em>ce que la loi demande</em>',
      'Pour servir de l’alcool à tes hôtes, il te faut le permis d’exploitation « loueur de chambres d’hôtes » : 7 heures de formation, valable 10 ans. Une table d’hôtes peut aussi demander la formation hygiène alimentaire de 14 heures, sauf si elle remplit les conditions de dispense. J’ai réuni les règles, les sources officielles et les centres de formation par région.',
      `<a href="${GUIDE}" class="btn-g">Les formations obligatoires <i class="ph-bold ph-arrow-right"></i></a><a href="${PERMIS}" class="btn-ol" style="border:1px solid rgba(0,76,63,.25);color:var(--g)">Le permis d’exploitation</a>`),
  },
  {
    fichier: 'pour-qui/gites/index.html',
    avant: '<section class="sec">\n  <div class="s-in">\n    <div class="lbl dk">Formations recommandées</div>',
    bloc: section('Une formation est-elle <em>obligatoire</em> ?',
      'Permis d’exploitation, hygiène alimentaire, premiers secours, incendie : j’ai vérifié quelles formations sont obligatoires pour un hôte, selon ce que tu proposes à tes voyageurs, avec les sources officielles et les centres de formation par région.',
      `<a href="${GUIDE}" class="btn-g">Les formations obligatoires <i class="ph-bold ph-arrow-right"></i></a>`),
  },
  {
    fichier: 'blog/chambres-hotes-vs-meuble-tourisme-differences/index.html',
    avant: '<h2 class="art-h2">6. Le régime TVA et les services parahôteliers</h2>',
    bloc: `<div class="art-tip"><i class="ph ph-lightbulb"></i> <span>Tu sers de l’alcool à tes hôtes, même à la table d’hôtes ? Le <a href="${PERMIS}" style="color:var(--g);font-weight:500">permis d’exploitation pour chambres d’hôtes</a> est obligatoire (7 heures, valable 10 ans). Le point sur toutes les <a href="${GUIDE}" style="color:var(--g);font-weight:500">formations obligatoires pour hôtes</a>.</span></div>`,
  },
]

const RE = /<!-- FORM-OBLIG:START -->[\s\S]*?<!-- FORM-OBLIG:END -->\n?/
let ecrites = 0
const ecarts = []
for (const c of CIBLES) {
  const file = path.join(ROOT, c.fichier)
  const html = fs.readFileSync(file, 'utf8')
  const bloc = `<!-- FORM-OBLIG:START -->\n${c.bloc}\n<!-- FORM-OBLIG:END -->\n`
  const sans = html.replace(RE, '')
  if (!sans.includes(c.avant)) throw new Error(`Repère introuvable dans ${c.fichier}`)
  const out = sans.replace(c.avant, bloc + c.avant)
  if (out === html) continue
  if (CHECK) ecarts.push(c.fichier)
  else { fs.writeFileSync(file, out); ecrites++ }
}
if (CHECK && ecarts.length) { console.error(`À mettre à jour : ${ecarts.join(', ')}`); process.exit(1) }
console.log(`Liens vers les formations obligatoires : ${CIBLES.length} pages, ${ecrites} écrites`)
