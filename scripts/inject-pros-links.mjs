#!/usr/bin/env node
/**
 * Maillage retour SEO : injecte un bloc "Ton équipe LCD à {Ville}" (liens
 * vers /photographe-lcd-{ville} et /menage-lcd-{ville}) dans :
 *
 *   - les 60 guides /devenir-hote-airbnb-{ville}/  (avant le CTA final)
 *   - les études /services/simulateurs/revenus-lcd/{ville}
 *     (avant la section CTA finale) : uniquement les villes françaises
 *     qui ont leurs pages pros
 *
 * Ces pages sont indexées depuis longtemps : leurs liens transfèrent de
 * l'autorité vers les 120 nouvelles pages pros et accélèrent leur indexation.
 *
 * IDEMPOTENT : le bloc est délimité par des marqueurs PROS_VILLE_LINKS_* —
 * relancer le script remplace le bloc existant au lieu de le dupliquer.
 *
 *   node scripts/inject-pros-links.mjs
 */

import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const ROOT = path.resolve(__dirname, '..')

const START = '<!-- PROS_VILLE_LINKS_START -->'
const END = '<!-- PROS_VILLE_LINKS_END -->'

function loadCities() {
  const src = fs.readFileSync(path.join(ROOT, 'footer.js'), 'utf8')
  const start = src.indexOf('var CITIES = [')
  const open = src.indexOf('[', start)
  const end = src.indexOf('];', open)
  return new Function('return ' + src.slice(open, end + 1))()
}

function prepo(name) {
  if (/^Le\s/i.test(name)) return 'au ' + name.replace(/^Le\s/i, '')
  if (/^Les\s/i.test(name)) return 'aux ' + name.replace(/^Les\s/i, '')
  return 'à ' + name
}

function escHtml(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
}

// Bloc autonome (29/12/2026, Jason : « d'habitude tu mets des belles images ») :
// trois grandes photos cliquables, styles préfixés eq-, aucune dépendance au CSS
// de la page hôte (guides et études ont des feuilles différentes).
const PHOTOS = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/photos-etudes.json'), 'utf8'))
const CSS = `.eq:not(.sec){padding-top:clamp(32px,4.5vw,56px)!important}.eq h2{font-family:'Fraunces','Fraunces Fallback',serif;font-size:clamp(26px,3vw,36px);font-weight:300;line-height:1.15;letter-spacing:-.02em;color:#0F1A0D;margin:0 0 8px}.eq h2 em{color:#004C3F;font-style:italic;font-weight:300}.eq .eq-p{font-size:16px;line-height:1.6;color:#3D5038;margin:0 0 20px;max-width:760px}`
  + `.eq-g{display:grid;grid-template-columns:1.25fr 1fr 1fr;gap:12px}.eq .eq-c{position:relative;isolation:isolate;overflow:hidden;min-height:380px;border-radius:22px;display:flex;align-items:flex-end;text-decoration:none;color:#fff;background:#004C3F}`
  + `.eq-c img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;z-index:-2;transition:transform .7s cubic-bezier(.2,.7,.2,1)}.eq-c:hover img{transform:scale(1.05)}.eq-c:after{content:"";position:absolute;inset:0;z-index:-1;background:linear-gradient(180deg,rgba(0,26,17,0) 15%,rgba(0,26,17,.7) 58%,rgba(0,26,17,.95) 100%)}.eq-c:focus-visible{outline:3px solid #FFD56B;outline-offset:3px}`
  + `.eq-t{display:block;padding:24px 22px;width:100%}.eq-t b{display:block;font-family:'Fraunces','Fraunces Fallback',serif;font-weight:400;font-size:clamp(22px,2vw,27px);line-height:1.15;color:#fff}.eq-t small{display:block;font-size:14.5px;line-height:1.5;color:rgba(255,255,255,.92);margin:7px 0 16px}.eq-t i.eq-b{display:inline-flex;align-items:center;gap:8px;background:#FFD56B;color:#0F1A0D;font-style:normal;font-weight:600;font-size:14px;border-radius:12px;padding:10px 16px}`
  + `@media(prefers-reduced-motion:reduce){.eq-c img{transition:none}}@media(max-width:860px){.eq-g{grid-template-columns:1fr}.eq .eq-c{min-height:250px}.eq-t{padding:20px 18px}}`

function blockHtml(c, etude) {
  const pre = escHtml(prepo(c.name))
  const card = (href, img, titre, texte, bouton) => `
    <a class="eq-c" href="${href}"><img src="/img/etudes/${img}.webp" srcset="/img/etudes/${img}-480.webp 480w, /img/etudes/${img}.webp 960w" sizes="(max-width:860px) 92vw, 520px" alt="" width="960" height="640" loading="lazy" decoding="async"><span class="eq-t"><b>${titre}</b><small>${texte}</small><i class="eq-b">${bouton} <span aria-hidden="true">→</span></i></span></a>`
  const depannage = fs.existsSync(path.join(ROOT, `depannage-lcd-${c.slug}`, 'index.html'))
  const auteurs = ['equipe-photo', 'equipe-menage', ...(depannage ? ['equipe-depannage'] : [])].map(k => PHOTOS[k])
  return `${START}
<section class="eq${etude ? ' sec' : ''}"><style>${CSS}</style>${etude ? '<div class="wrap">' : ''}
  <h2>Ton équipe <em>${pre}</em></h2>
  <p class="eq-p">Trois métiers changent tes avis et tes réservations. Tu les contactes directement, sans commission.</p>
  <div class="eq-g">${card(`/photographe-lcd-${c.slug}`, 'equipe-photo', `Photographe et vidéaste ${pre}`, 'Les prix, les photos à demander et l\'annuaire des pros.', 'Trouver un photographe')}${card(`/menage-lcd-${c.slug}`, 'equipe-menage', `Équipe de ménage ${pre}`, 'Les tarifs entre deux voyageurs et la liste à leur donner.', 'Trouver une équipe')}${depannage ? card(`/depannage-lcd-${c.slug}`, 'equipe-depannage', `Dépannage ${pre}`, 'Fuite, panne, serrure : qui appeler avant l\'urgence.', 'Trouver un dépanneur') : ''}
  </div>
  <p style="font-size:12.5px;color:#5B6B57;margin:10px 0 0">Photos d'ambiance : ${auteurs.map(a => `<a href="${a.page}" target="_blank" rel="noopener nofollow" style="color:inherit">${escHtml(a.auteur)}</a>`).join(', ')} (Pexels).</p>
${etude ? '</div>' : ''}</section>
${END}`
}

function inject(filePath, c, anchors) {
  if (!fs.existsSync(filePath)) return false
  let html = fs.readFileSync(filePath, 'utf8')

  // Bloc déjà là : remplacé sur place, sans le déplacer (29/12/2026)
  const s = html.indexOf(START), e = html.indexOf(END)
  if (s !== -1 && e !== -1) {
    const next = html.slice(0, s) + blockHtml(c, filePath.includes('revenus-lcd')) + html.slice(e + END.length)
    if (next !== html) fs.writeFileSync(filePath, next, 'utf8')
    return true
  }

  const block = blockHtml(c, filePath.includes('revenus-lcd'))
  for (const anchor of anchors) {
    const idx = html.indexOf(anchor)
    if (idx !== -1) {
      html = html.slice(0, idx) + block + '\n' + html.slice(idx)
      fs.writeFileSync(filePath, html, 'utf8')
      return true
    }
  }
  console.warn(`  ⚠ ancre introuvable : ${path.relative(ROOT, filePath)}`)
  return false
}

const cities = loadCities()
let hote = 0, revenu = 0

for (const c of cities) {
  // Guides devenir-hote : bloc avant le CTA final (ou avant footer en secours)
  if (inject(
    path.join(ROOT, `devenir-hote-airbnb-${c.slug}`, 'index.html'), c,
    ['<aside class="cta-banner">', '<div id="footer-mount">', '<script src="/footer.js"'],
  )) hote++

  // Études de revenus : avant la section CTA sombre finale (ou avant footer)
  if (inject(
    path.join(ROOT, 'services/simulateurs/revenus-lcd', c.slug, 'index.html'), c,
    ['<section class="sec cta-s"', '<script src="/footer.js"'],
  )) revenu++
}

console.log(`[inject-pros-links] ✓ ${hote} guides devenir-hote + ${revenu} études de revenus maillés`)
