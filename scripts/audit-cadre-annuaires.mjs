#!/usr/bin/env node
// Contrôle du cadre des annuaires (27/12/2026) : sur chaque page de /annuaires/ en ligne
// (listes, régions, inscriptions, fiches des pros, fiches non revendiquées, exemples), le
// contenu doit commencer et finir au même bord que le menu (logo à gauche, dernier bouton à
// droite). Signale aussi les débordements et les textes de plus de 760 px dans une fiche.
// Lecture seule. Règle : docs/claude/design-site.md. Lancement à la main, après une mise en ligne :
//
//   node scripts/audit-cadre-annuaires.mjs                          listes, régions, inscriptions, fiches ; 4 largeurs
//   node scripts/audit-cadre-annuaires.mjs --departements           ajoute les 300 pages de département (même gabarit que les régions, long)
//   node scripts/audit-cadre-annuaires.mjs --seul=bordeaux,exemple  adresses qui contiennent un de ces mots
//   node scripts/audit-cadre-annuaires.mjs --largeurs=1280,390 --detail
//   node scripts/audit-cadre-annuaires.mjs --avant=./reecriture.mjs module (contexte Playwright) pour tester avant la mise en ligne
import { createRequire } from 'node:module'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
const { chromium } = createRequire(import.meta.url)('playwright')

const arg = n => (process.argv.find(a => a.startsWith(`--${n}=`)) || '').split('=').slice(1).join('=')
const SITE = 'https://guidhote.fr'
const LARGEURS = (arg('largeurs') || '1920,1366,1280,390').split(',').map(Number)
const SEUL = arg('seul').split(',').filter(Boolean)
const DETAIL = process.argv.includes('--detail')
const DEPARTEMENTS = process.argv.includes('--departements')
const PAR_LARGEUR = 3 // pages ouvertes en même temps pour une largeur
const avant = arg('avant') ? (await import(pathToFileURL(path.resolve(arg('avant'))).href)).default : null

const urls = new Set()
for (const m of ['photographes', 'menage', 'depannage']) {
  const res = await fetch(`${SITE}/annuaires/${m}`, { cache: 'no-store', signal: AbortSignal.timeout(20000) })
  if (!res.ok) throw new Error(`Liste ${m} : réponse ${res.status}`)
  urls.add(`/annuaires/${m}`).add(`/annuaires/${m}/inscription`).add(`/annuaires/${m}/exemple-fiche`)
  for (const [u] of (await res.text()).matchAll(new RegExp(`/annuaires/${m}/[a-z0-9-]+(?:/[a-z0-9-]+)?`, 'g'))) urls.add(u)
}
const pages = [...urls].filter(u => (DEPARTEMENTS || SEUL.length || u.split('/').length < 5 || u.endsWith('/inscription')) && (!SEUL.length || SEUL.some(s => u.includes(s))))

// Blocs qui doivent toucher les deux bords du cadre (bord du contenu, marges intérieures retirées)
function mesurer() {
  const nav = [...document.querySelectorAll('nav#nav a,nav#nav button')].map(e => e.getBoundingClientRect())
    .filter(r => r.width && r.height && r.bottom < 120 && r.left >= 0)
  const menu = [Math.min(...nav.map(r => r.left)), Math.max(...nav.map(r => r.right))]
  const blocs = {}
  const poser = (sel, marges) => {
    const e = [...document.querySelectorAll(sel)].find(x => x.offsetWidth)
    if (!e) return
    const r = e.getBoundingClientRect(), c = getComputedStyle(e)
    blocs[sel] = [r.left + (marges ? parseFloat(c.paddingLeft) : 0), r.right - (marges ? parseFloat(c.paddingRight) : 0)]
  }
  for (const s of ['.fx-id', '.fx-body', '.hero .s-in', '.tools-row', '.city-picks', 'main.main', 'main.wrap', '.villes-section', '.guide-section', '.faq']) poser(s, true)
  for (const s of ['.fx-brd', '.fx-gal', '.dem-band', '.cta-bottom']) poser(s, false)
  // Sur téléphone, la galerie va volontairement d'un bord à l'autre de l'écran
  if (innerWidth < 720) delete blocs['.fx-gal']
  const texte = Math.max(0, ...[...document.querySelectorAll('.fx-main p')].filter(e => e.offsetWidth).map(e => {
    const r = document.createRange(); r.selectNodeContents(e); return r.getBoundingClientRect().width
  }))
  return { menu, blocs, texte, deborde: document.documentElement.scrollWidth - innerWidth, ok: nav.length > 0 }
}

const navigateur = await chromium.launch(process.env.HTTPS_PROXY ? { proxy: { server: process.env.HTTPS_PROXY } } : {})
const defauts = []
let mesures = 0
await Promise.all(LARGEURS.map(async w => {
  const tel = w < 720
  const ctx = await navigateur.newContext({ viewport: { width: w, height: 900 }, isMobile: tel, hasTouch: tel })
  // Images et vidéos inutiles pour mesurer des largeurs : contrôle bien plus rapide
  await ctx.route('**/*', r => ['image', 'media'].includes(r.request().resourceType()) ? r.abort() : r.fallback())
  if (avant) await avant(ctx)
  const file = [...pages]
  await Promise.all(Array.from({ length: PAR_LARGEUR }, async () => {
    const p = await ctx.newPage()
    for (let u; (u = file.shift());) {
      try {
        const res = await p.goto(SITE + u, { waitUntil: 'domcontentloaded', timeout: 45000 })
        if (res.status() === 404) { defauts.push(`${w} ${u} : page absente (404)`); continue }
        await p.waitForSelector('nav#nav a', { timeout: 15000 })
        // La feuille du menu et celle du site doivent être chargées
        await p.waitForLoadState('load', { timeout: 30000 }).catch(() => {})
        const m = await p.evaluate(mesurer)
        mesures++
        const tol = tel ? 6 : 2 // téléphone : 5 px d'écart connus avec le menu
        const ecarts = Object.entries(m.blocs).map(([s, [g, d]]) => [s, Math.round(g - m.menu[0]), Math.round(m.menu[1] - d)])
        if (!m.ok || !ecarts.length) defauts.push(`${w} ${u} : rien à mesurer`)
        for (const [s, g, d] of ecarts) if (Math.abs(g) > tol || Math.abs(d) > tol) defauts.push(`${w} ${u} : ${s} décalé de ${g} px à gauche, ${d} px à droite`)
        if (m.deborde > 0) defauts.push(`${w} ${u} : déborde de ${m.deborde} px`)
        if (m.texte > 761) defauts.push(`${w} ${u} : texte de ${Math.round(m.texte)} px de large (760 au plus)`)
        if (DETAIL) console.log(w, u, `menu ${m.menu.map(Math.round).join('-')}`, ecarts.map(([s, g, d]) => `${s} ${g}/${d}`).join(' · '))
      } catch (e) { defauts.push(`${w} ${u} : ${e.message.split('\n')[0].slice(0, 100)}`) }
    }
  }))
}))
await navigateur.close()
console.log(`${pages.length} pages, ${mesures} mesures, ${defauts.length} défaut(s)`)
for (const d of defauts.sort()) console.log('  ' + d)
process.exit(defauts.length ? 1 : 0)
