#!/usr/bin/env node
// Badges « Référencé sur Guidhôte » que les pros collent sur leur site
// (19/12/2026, Jason : l'ancien badge « JM Jason Marinho » était « trop en
// avant »). 3 versions par métier, au choix du pro dans Ma fiche
// (jason-app/lib/pros/badge.ts, BADGE_VARIANTES) :
//   badge/<métier>.svg         claire, 140 x 44 (adresse de l'ancien badge,
//                              donc les badges déjà collés passent à Guidhôte)
//   badge/<métier>-sombre.svg  sombre, 140 x 44
//   badge/<métier>-mini.svg    mini pastille, 132 x 28
// Polices système seulement : une image chargée par <img> ne lit pas les
// polices du site. Idempotent : node scripts/build-badges.mjs
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const METIERS = {
  photographe: { label: 'Photographe et vidéaste Airbnb', ref: 'Référencé' },
  menage: { label: 'Équipe de ménage Airbnb', ref: 'Référencée' },
  depannage: { label: 'Dépannage et maintenance Airbnb', ref: 'Référencé' },
}
const SERIF = "Georgia, 'Times New Roman', serif"
const SANS = 'Helvetica, Arial, sans-serif'

// Logo Guidhôte (toit jaune et rond), même tracé que marque/guidhote-icone-*.svg
const icone = (x, y, s, rond) => `<g transform="translate(${x},${y}) scale(${s}) translate(-10,0)"><path d="M14 18.25 L30 6.25 L46 18.25" fill="none" stroke="#F2BE3D" stroke-width="9" stroke-linejoin="miter" stroke-miterlimit="12"/><circle cx="30" cy="38" r="14" fill="none" stroke="${rond}" stroke-width="9"/></g>`

function svg(m, variante) {
  const { label, ref } = METIERS[m]
  const aria = `${label}, ${ref.toLowerCase()} sur l'annuaire Guidhôte`
  const ouvre = (w, h) => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${aria}"><title>${aria}</title>`
  if (variante === 'mini') {
    return `${ouvre(132, 28)}<rect x="0.5" y="0.5" width="131" height="27" rx="14" fill="#FFFFFF" stroke="#E3E0D6"/>${icone(10, 5, 0.31, '#003329')}`
      + `<text x="28" y="18" fill="#3D5038" font-family="${SANS}" font-size="10">Vu sur <tspan fill="#003329" font-family="${SERIF}" font-size="12">Guidhôte</tspan></text></svg>\n`
  }
  const sombre = variante === 'sombre'
  return `${ouvre(140, 44)}<rect x="0.5" y="0.5" width="139" height="43" rx="10" fill="${sombre ? '#0F2A23' : '#FFFFFF'}" stroke="${sombre ? '#1F4A3F' : '#E3E0D6'}"/>`
    + icone(12, 9, 0.45, sombre ? '#F1EFE6' : '#003329')
    + `<text x="38" y="19" fill="${sombre ? '#A9C2B8' : '#6B7A68'}" font-family="${SANS}" font-size="9" letter-spacing="0.3">${ref} sur</text>`
    + `<text x="38" y="33" fill="${sombre ? '#FFFFFF' : '#003329'}" font-family="${SERIF}" font-size="15">Guidhôte</text></svg>\n`
}

let n = 0
for (const m of Object.keys(METIERS)) {
  for (const [variante, suffixe] of [['clair', ''], ['sombre', '-sombre'], ['mini', '-mini']]) {
    fs.writeFileSync(path.join(ROOT, 'badge', `${m}${suffixe}.svg`), svg(m, variante))
    n++
  }
}
console.log(`Badges écrits : ${n}`)
