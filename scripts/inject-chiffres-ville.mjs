#!/usr/bin/env node
// Lien « tous mes chiffres » (avant : encart « Cette page dans Google ») sur les pages de ville des pros
// (photographe-lcd-*, menage-lcd-*), 13/10/2026. Placé juste après le bandeau
// « Vous êtes photographe / équipe de ménage à … ? ». Rempli par /chiffres-ville.js
// (chiffres publics de l'app) et caché tant qu'il n'y a rien à montrer.
// Idempotent (marqueurs CHIFFRES:START/END) : à relancer si les pages sont régénérées.
import { readdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const START = '<!-- CHIFFRES:START -->'
const END = '<!-- CHIFFRES:END -->'

// 30/11/2026 (Jason : « trop mis en avant », « je prône la transparence ») :
// le grand encart « Cette page dans Google » (place moyenne, affichages,
// demandes de la ville) est remplacé par une ligne discrète vers /chiffres.
// Il s'adressait aux pros alors que la page sert d'abord aux hôtes, et ses
// petits nombres (3 affichages, 0 demande) desservaient la page sans aider le
// lecteur. Les chiffres restent publics et complets sur /chiffres.
const CSS = '.cv{max-width:1100px;margin:0 auto;padding:0 clamp(20px,5vw,48px)}.cv-l{margin:12px 4px 0;font-size:13.5px;line-height:1.55;color:#6B7D68}.cv-l a{color:#004C3F;font-weight:600}'

function block(metier, slug) {
  return `${START}
<style>${CSS}</style>
<div class="cv"><p class="cv-l">Transparence : visites, demandes d’hôtes et pros inscrits, <a href="/chiffres?ville=${slug}#ta-ville">tous mes chiffres en direct</a>.</p></div>
${END}`
}

// Pastille « demandes d'hôtes » dans l'en-tête : essayée puis retirée le 14/11/2026
// (Jason : « les hôtes sont aussi mes clients, voir ça tout en haut je ne suis pas
// d'accord »). Les demandes sont mises en valeur dans l'encart (.cv-dm) ; ces
// marqueurs sont seulement nettoyés s'il en reste.
const HERO_START = '<!-- DEMANDES-HERO:START -->'
const HERO_END = '<!-- DEMANDES-HERO:END -->'

let done = 0, skipped = 0
for (const dir of readdirSync(ROOT)) {
  const m = /^(photographe|menage|depannage)-lcd-([a-z0-9-]+)$/.exec(dir)
  if (!m) continue
  const file = join(ROOT, dir, 'index.html')
  if (!existsSync(file)) continue
  let html = readFileSync(file, 'utf8')
  const b = block(m[1], m[2])
  if (html.includes(START)) {
    html = html.replace(new RegExp(`${START}[\\s\\S]*?${END}`), b)
  } else {
    const band = html.indexOf('class="pro-strip"')
    if (band < 0) { skipped++; continue }
    // Dans la section du bandeau, juste avant sa fermeture : sous « Vous êtes … à … ? »
    const close = html.indexOf('</section>', band)
    if (close < 0) { skipped++; continue }
    html = html.slice(0, close) + b + '\n' + html.slice(close)
  }
  html = html.replace(new RegExp(`\\n?\\s*${HERO_START}[\\s\\S]*?${HERO_END}`), '')
  writeFileSync(file, html)
  done++
}
console.log(`inject-chiffres-ville : ${done} pages, ${skipped} sans bandeau pro`)
