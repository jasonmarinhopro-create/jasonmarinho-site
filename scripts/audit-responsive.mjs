#!/usr/bin/env node
// Audit responsive automatique (20/11/2026, docs/claude/responsive.md).
// Ouvre les pages dans Chromium à plusieurs largeurs et liste : page qui
// défile de côté, éléments hors écran, textes coupés, textes qui se
// chevauchent. Pour toute nouvelle page ou tout nouveau composant : le lancer
// avant de pousser, viser zéro défaut.
//
// Site vitrine (public) :
//   node scripts/audit-responsive.mjs --site [--base http://localhost:8088] [--only blog,services] [--widths 320,375,768,1024,1280,1920]
//   (serveur local : python3 -m http.server 8088 à la racine du dépôt)
//
// Dashboard (pages connectées), workflow « Audit responsive » seulement :
//   node scripts/audit-responsive.mjs --app [--only admin,finances]
//   Variables : SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY (SUPABASE_ANON_KEY facultative),
//   AUDIT_EMAIL (compte à utiliser, sinon le compte administrateur de Jason).
//   Session ouverte sans e-mail (lien magique généré puis vérifié côté
//   serveur), LECTURE SEULE : toute requête autre que GET est bloquée dans le
//   navigateur (aucun bouton, aucune action serveur, aucun « vu »). Résultat
//   sans aucun texte de la page (comptes réels) : sélecteurs et adresses avec
//   les identifiants remplacés par [id].
//
// Sortie : tableau Markdown (stdout et résumé du workflow) + JSON (--out).
// Playwright requis (préinstallé dans l'environnement de Claude ; workflow :
// installé à la volée).
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { createRequire } from 'node:module'
import { detect } from './lib/audit-responsive-detect.mjs'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const require = createRequire(import.meta.url)
const { chromium } = require('playwright')

const args = process.argv.slice(2)
const opt = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d }
const MODE = args.includes('--app') ? 'app' : 'site'
const WIDTHS = (opt('--widths', MODE === 'app' ? '1920,1280,768,390,320' : '320,375,768,1024,1280,1920')).split(',').map(Number)
const ONLY = (opt('--only', '') || '').split(',').filter(Boolean)
const OUT = opt('--out', '')
const CONC = Number(opt('--conc', MODE === 'app' ? '2' : '6'))
// --repeat N (24/11/2026) : chaque page ouverte N fois, pour distinguer une
// lenteur réelle d'un premier chargement à froid (1re ouverture vs suivantes).
const REPEAT = Math.max(1, Number(opt('--repeat', '1')) || 1)
// Relevé des requêtes de pages (RSC) faites par la page affichée (24/11/2026) :
// quelles autres pages elle fait calculer au serveur (préchargements des liens).
const NET = process.argv.includes('--net')
const ADMIN_EMAIL = 'djason.marinho@gmail.com' // même constante que jason-app/lib/queries/profile.ts

// Faux positifs connus, jamais signalés
// piège à robots de /trouver-un-pro, volontairement hors écran ; titres réservés
// aux lecteurs d'écran (.jm-sr-only, en-tête des pages à onglets, 30/11/2026)
const IGNORE = [/form#hpf/, /sr-only/]

// ── Pages à ouvrir ──────────────────────────────────────────────────────────
function sitePages(base) {
  const xml = fs.readFileSync(path.join(ROOT, 'sitemap.xml'), 'utf8')
  return [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => m[1].replace('https://guidhote.fr', base))
    .filter(u => !ONLY.length || ONLY.some(o => u.includes('/' + o)))
}

function appStaticRoutes() {
  const dir = path.join(ROOT, 'jason-app/app/dashboard')
  const routes = []
  const walk = d => {
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      const p = path.join(d, e.name)
      if (e.isDirectory()) walk(p)
      else if (e.name === 'page.tsx') {
        const r = '/dashboard' + path.relative(dir, d).split(path.sep).filter(s => !/^\(.*\)$/.test(s)).map(s => '/' + s).join('')
        routes.push(r === '/dashboard/' ? '/dashboard' : r.replace(/\/$/, ''))
      }
    }
  }
  walk(dir)
  // --only : morceau d'adresse, ou « =/dashboard » pour une adresse exacte
  return routes.filter(r => !ONLY.length || ONLY.some(o => (o.startsWith('=') ? r === o.slice(1) : r.includes(o))))
}

// Mode app : un texte n'est cité que s'il figure déjà dans le code public de
// l'app (libellé d'interface). Un nom, un montant ou une adresse d'un compte
// n'y figure jamais : il n'apparaît pas dans le rapport.
let APP_SOURCE = null
function publicText(t) {
  if (!t) return ''
  if (MODE === 'site') return t
  if (APP_SOURCE === null) {
    const parts = []
    const walk = d => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); if (e.isDirectory()) { if (e.name !== 'node_modules' && e.name !== '.next') walk(p) } else if (/\.(tsx?|md)$/.test(e.name)) parts.push(fs.readFileSync(p, 'utf8')) } }
    for (const d of ['jason-app/app', 'jason-app/components', 'jason-app/lib', 'jason-app/content']) if (fs.existsSync(path.join(ROOT, d))) walk(path.join(ROOT, d))
    APP_SOURCE = parts.join('\n')
  }
  const probe = t.slice(0, 24).trim()
  return probe.length >= 4 && APP_SOURCE.includes(probe) ? t : ''
}

// Adresse sans identifiant (rien de personnel dans le rapport)
// Les écrans choisis par l'adresse (onglet, leçon, étape, fin) gardent ces paramètres
const SCREEN_KEYS = ['onglet', 'lecon', 'etape', 'fin', 'view']
const pattern = u => {
  const x = new URL(u)
  const q = [...x.searchParams].filter(([k]) => SCREEN_KEYS.includes(k)).map(([k, v]) => `${k}=${v}`).join('&')
  return x.pathname.replace(/\/[0-9a-f]{8}-[0-9a-f-]{27,}/gi, '/[id]').replace(/\/\d{2,}(?=\/|$)/g, '/[n]') + (q ? `?${q}` : '')
}

// Écrans du dashboard qui ne sont pas des pages à part (24/11/2026) : onglets
// de l'espace Formations, étapes d'une leçon, écran de fin. Ajoutés quand le
// filtre --only les vise. Lecture seule comme le reste.
const EXTRA_APP_SCREENS = [
  '/dashboard/formations?onglet=parcours',
  '/dashboard/formations?onglet=catalogue',
  '/dashboard/formations?onglet=moi',
  '/dashboard/formations/mettre-le-bon-prix-lcd?lecon=1&etape=0',
  '/dashboard/formations/mettre-le-bon-prix-lcd?lecon=1&etape=2',
  '/dashboard/formations/google-my-business-lcd?lecon=5&etape=1',
  '/dashboard/formations/annonce-directe?lecon=5&etape=1',
  '/dashboard/formations/mettre-le-bon-prix-lcd?fin=1',
]

// ── Session du dashboard (mode app) ─────────────────────────────────────────
let closeSession = async () => {}
async function appSessionCookies() {
  const url = process.env.SUPABASE_URL?.replace(/\/$/, '')
  const service = process.env.SUPABASE_SERVICE_ROLE_KEY
  // Clé publique facultative : la clé de service est acceptée aussi par /verify
  const anon = process.env.SUPABASE_ANON_KEY || service
  if (!url || !service) throw new Error('SUPABASE_URL et SUPABASE_SERVICE_ROLE_KEY requis')
  const email = process.env.AUDIT_EMAIL || ADMIN_EMAIL
  // Lien magique généré côté serveur : aucun e-mail envoyé
  const gl = await fetch(`${url}/auth/v1/admin/generate_link`, {
    method: 'POST', headers: { apikey: service, Authorization: `Bearer ${service}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ type: 'magiclink', email }),
  })
  const link = await gl.json()
  const hashed = link?.hashed_token ?? link?.properties?.hashed_token
  if (!gl.ok || !hashed) throw new Error(`lien de session refusé (HTTP ${gl.status})`)
  const vr = await fetch(`${url}/auth/v1/verify`, {
    method: 'POST', headers: { apikey: anon, 'Content-Type': 'application/json' },
    body: JSON.stringify({ type: 'magiclink', token_hash: hashed }),
  })
  const session = await vr.json()
  if (!vr.ok || !session?.access_token) throw new Error(`session refusée (HTTP ${vr.status})`)
  session.expires_at ??= Math.floor(Date.now() / 1000) + (session.expires_in ?? 3600)
  closeSession = async () => {
    // Session de l'audit fermée à la fin (jamais laissée ouverte)
    await fetch(`${url}/auth/v1/logout?scope=local`, { method: 'POST', headers: { apikey: anon, Authorization: `Bearer ${session.access_token}` } }).catch(() => {})
  }
  // Même découpage que @supabase/ssr 0.3 (morceaux de 3 180 caractères encodés)
  const ref = new URL(url).hostname.split('.')[0]
  const name = `sb-${ref}-auth-token`
  let enc = encodeURIComponent(JSON.stringify(session))
  const parts = []
  while (enc.length) {
    let head = enc.slice(0, 3180)
    const esc = head.lastIndexOf('%')
    if (esc > 3180 - 3) head = head.slice(0, esc)
    parts.push(head); enc = enc.slice(head.length)
  }
  const base = { domain: 'app.guidhote.fr', path: '/', secure: true, sameSite: 'Lax' }
  return parts.length === 1 ? [{ name, value: parts[0], ...base }] : parts.map((v, i) => ({ name: `${name}.${i}`, value: v, ...base }))
}

// ── Audit ──────────────────────────────────────────────────────────────────
async function main() {
  const browser = await chromium.launch()
  const results = []
  let jobs
  let ctxOpts = {}
  let cookies = []
  if (MODE === 'site') {
    jobs = sitePages(opt('--base', 'https://guidhote.fr'))
  } else {
    cookies = await appSessionCookies()
    jobs = appStaticRoutes().filter(r => !r.includes('[')).map(r => 'https://app.guidhote.fr' + r)
    const extras = EXTRA_APP_SCREENS.filter(r => ONLY.length && ONLY.some(o => (o.startsWith('=') ? r === o.slice(1) : r.includes(o))))
    jobs.push(...extras.map(r => 'https://app.guidhote.fr' + r))
    if (REPEAT > 1) { const once = [...jobs]; for (let k = 1; k < REPEAT; k++) jobs.push(...once) }
  }
  const seenPass = new Map()
  const netLog = []
  const dynamicSeen = new Set()
  const dynamicFrom = new Set()

  async function worker() {
    const ctx = await browser.newContext(ctxOpts)
    if (cookies.length) await ctx.addCookies(cookies)
    await ctx.addInitScript(() => { try { localStorage.setItem('cookie_consent_v2', JSON.stringify({ essential: true, analytics: false, t: Date.now() })); localStorage.setItem('jm-last-seen-ping', String(Date.now())) } catch { /* ignore */ } })
    if (MODE === 'app') {
      // Lecture seule : rien d'autre que des lectures ne part du navigateur
      await ctx.route('**/*', route => (route.request().method() === 'GET' ? route.continue() : route.abort()))
    }
    while (jobs.length) {
      const u = jobs.shift()
      const pass = (seenPass.get(u) ?? 0) + 1
      seenPass.set(u, pass)
      const t0 = Date.now()
      // Page neuve à chaque adresse : une redirection côté navigateur de la
      // page précédente ne peut plus interrompre la suivante (1er audit du 20/11)
      const page = await ctx.newPage()
      const rsc = []
      if (NET && MODE === 'app') {
        page.on('request', req => {
          const h = req.headers()
          if (!h['rsc'] && !h['next-router-prefetch']) return
          rsc.push(`${pattern(req.url())}${h['next-router-prefetch'] ? ' (préchargement)' : ''}`)
        })
      }
      try {
        await page.setViewportSize({ width: WIDTHS[0], height: 900 })
        let resp = await page.goto(u, { waitUntil: 'load', timeout: 60_000 }).catch(async e => {
          if (!/interrupted by another navigation/.test(String(e))) throw e
          await page.waitForLoadState('load', { timeout: 60_000 }); return null
        })
        const ttfb = await page.evaluate(() => Math.round(performance.getEntriesByType('navigation')[0]?.responseStart ?? 0)).catch(() => 0)
        let readyMs = 0
        if (MODE === 'app') {
          // Temps d'affichage réel : jusqu'à la fin des squelettes (pages lentes quand la base l'est)
          const ready = await page.waitForFunction(() => document.body && !document.querySelector('[data-page-skel], [aria-busy="true"]') && !document.querySelector('.jm-splash:not(.jm-splash--out)'), null, { timeout: 45_000 }).then(() => true).catch(() => false)
          readyMs = Date.now() - t0
          if (!ready) stuck.add(pattern(u))
        }
        // Redirection côté navigateur juste après le chargement : attendre qu'elle se termine
        // (non compté dans le temps d'affichage : certaines pages interrogent le serveur en continu)
        await page.waitForLoadState('networkidle', { timeout: 8_000 }).catch(() => {})
        if (MODE === 'app') {
          await page.waitForFunction(() => document.body && !document.querySelector('[data-page-skel], [aria-busy="true"]'), null, { timeout: 20_000 }).catch(() => {})
          if (new URL(page.url()).pathname.startsWith('/auth')) throw new Error('session refusée par le dashboard')
        }
        await page.evaluate(() => document.fonts.ready)
        await page.waitForTimeout(500)
        const loadMs = readyMs || (Date.now() - t0)
        // Pages de détail : une seule par modèle d'adresse, prise dans la liste
        if (MODE === 'app' && !dynamicFrom.has(u) && !ONLY.every(o => o.startsWith('='))) {
          dynamicFrom.add(u)
          const links = await page.evaluate(() => [...document.querySelectorAll('a[href^="/dashboard/"]')].map(a => a.getAttribute('href')).filter(h => /\/[0-9a-f]{8}-[0-9a-f-]{27,}|\/\d{2,}(\/|$)/i.test(h) && !h.includes('?')))
          for (const h of links) { const full = 'https://app.guidhote.fr' + h; const k = pattern(full); if (!dynamicSeen.has(k)) { dynamicSeen.add(k); jobs.push(full) } }
        }
        // Ouvertures suivantes : seul le temps compte (les défauts sont déjà relevés)
        if (pass > 1) { results.push({ u: MODE === 'app' ? pattern(page.url()) : page.url(), w: 0, pass, status: resp?.status(), ttfb, loadMs, timing: true }); await page.close().catch(() => {}); continue }
        if (NET && MODE === 'app') netLog.push({ u: pattern(u), rsc: [...rsc] })
        for (const w of WIDTHS) {
          if (w !== WIDTHS[0]) { await page.setViewportSize({ width: w, height: 900 }); await page.waitForTimeout(450) }
          const r = await page.evaluate(`(${detect.toString()})(true)`)
          for (const c of [...r.cut, ...r.clipped]) c.text = publicText(c.text)
          for (const o of r.overlap) { o.ta = publicText(o.ta); o.tb = publicText(o.tb) }
          r.overflow = r.overflow.filter(o => !IGNORE.some(re => re.test(o.el)))
          // Texte réservé aux lecteurs d'écran (cadre de 1 px) : caché exprès
          const hidden = new Set(r.cut.filter(o => o.boxW <= 1 && o.el === o.box).map(o => o.el))
          r.clipped = r.clipped.filter(o => !hidden.has(o.el))
          r.cut = r.cut.filter(o => !hidden.has(o.el) && !IGNORE.some(re => re.test(o.el)))
          r.clipped = r.clipped.filter(o => !IGNORE.some(re => re.test(o.el)))
          results.push({ u: MODE === 'app' ? pattern(page.url()) : page.url(), w, pass, status: resp?.status(), ttfb, loadMs, ...r })
        }
      } catch (e) {
        results.push({ u: MODE === 'app' ? pattern(u) : u, w: 0, error: String(e.message || e).split('\n')[0].slice(0, 140) })
        if (String(e).includes('session refusée')) { jobs.length = 0 }
      }
      await page.close().catch(() => {})
      if (results.length % 60 === 0) process.stderr.write(`${results.length} contrôles\n`)
    }
    await ctx.close()
  }
  const stuck = new Set()
  // Ouvertures répétées : un seul navigateur, pour que la 2e ouverture suive vraiment la 1re
  await Promise.all(Array.from({ length: REPEAT > 1 ? 1 : CONC }, worker))
  await browser.close()
  await closeSession()
  report(results, stuck)
  if (NET) {
    const lines = ['### Requêtes de pages faites par chaque page (--net)', '']
    for (const n of netLog) lines.push(`- ${n.u} : ${n.rsc.length ? n.rsc.join(', ') : 'aucune'}`)
    console.log(lines.join('\n'))
  }
}

function report(results, stuck = new Set()) {
  if (OUT) fs.writeFileSync(OUT, JSON.stringify(results, null, 1))
  const lines = []
  const timings = results.filter(r => r.timing)
  const ok = results.filter(r => !r.error && !r.timing)
  const bad = ok.filter(r => r.docOverflow || r.overflow.length || r.cut.length || r.overlap.length || r.clipped.some(c => c.how === 'coupé' || c.how === 'coupé-bas'))
  lines.push(`## Audit responsive (${MODE === 'app' ? 'dashboard' : 'site'})`, '')
  lines.push(`${new Set(ok.map(r => r.u)).size} pages, ${ok.length} contrôles (largeurs ${WIDTHS.join(', ')} px), ${bad.length} avec défaut, ${results.filter(r => r.error).length} erreur(s).`, '')
  if (MODE === 'app') {
    const times = [...new Map(ok.map(r => [r.u, r])).values()].sort((a, b) => b.loadMs - a.loadMs)
    lines.push('### Pages les plus lentes à s’afficher (chargement complet)', '', '| Page | 1er octet | Affichée |', '|---|---|---|')
    for (const r of times.slice(0, 12)) lines.push(`| ${r.u} | ${(r.ttfb / 1000).toFixed(1)} s | ${(r.loadMs / 1000).toFixed(1)} s |`)
    lines.push('')
    if (REPEAT > 1) {
      const firstByU = new Map(ok.map(r => [r.u, r]))
      lines.push(`### Ouvertures successives (--repeat ${REPEAT})`, '', `| Page | 1re ouverture | ${Array.from({ length: REPEAT - 1 }, (_, k) => `${k + 2}e ouverture`).join(' | ')} |`, `|---|---|${'---|'.repeat(REPEAT - 1)}`)
      for (const [u, f] of firstByU) {
        const next = Array.from({ length: REPEAT - 1 }, (_, k) => timings.find(t => t.u === u && t.pass === k + 2))
        lines.push(`| ${u} | ${(f.loadMs / 1000).toFixed(1)} s (1er octet ${(f.ttfb / 1000).toFixed(1)} s) | ${next.map(t => t ? `${(t.loadMs / 1000).toFixed(1)} s (1er octet ${(t.ttfb / 1000).toFixed(1)} s)` : '-').join(' | ')} |`)
      }
      lines.push('')
    }
    if (stuck.size) lines.push(`Squelette encore affiché après 45 s (page bloquée ou squelette jamais retiré) : ${[...stuck].join(', ')}`, '')
  }
  if (bad.length) {
    lines.push('### Défauts', '', '| Page | Largeur | Type | Où |', '|---|---|---|---|')
    for (const r of bad) {
      const items = []
      if (r.docOverflow) items.push(['défile de côté', `+${r.docOverflow} px`])
      for (const o of r.overflow.slice(0, 3)) items.push(['hors écran', `${o.el} (bord droit ${o.right} px)`])
      for (const c of r.cut.slice(0, 3)) items.push(['texte coupé', `${c.el} dans ${c.box} (cadre ${c.boxW} px, dépasse de ${c.dep} px)${c.text ? ` « ${c.text} »` : ''}${c.hint ? ` [${c.hint}]` : ''}`])
      for (const c of r.clipped.filter(c => c.how === 'coupé' || c.how === 'coupé-bas').slice(0, 3)) items.push(['texte masqué', `${c.el}${c.text ? ` « ${c.text} »` : ''}`])
      for (const o of r.overlap.slice(0, 3)) items.push(['chevauchement', `${o.a} / ${o.b}${o.ta ? ` « ${o.ta} » / « ${o.tb} »` : ''}`])
      for (const [t, w] of items) lines.push(`| ${r.u} | ${r.w} | ${t} | ${String(w).replace(/\|/g, '/')} |`)
    }
  }
  const errs = results.filter(r => r.error)
  if (errs.length) { lines.push('', '### Erreurs', ''); for (const e of errs.slice(0, 20)) lines.push(`- ${e.u} : ${e.error}`) }
  const md = lines.join('\n')
  console.log(md)
  if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, md + '\n')
}


// ── Parcours de navigation (--nav, 24/11/2026) ─────────────────────────────
// Jason : « plus de squelettes, l'accueil s'est actualisé 3 fois, les autres
// pages sont blanches jusqu'au chargement ». Ouvre l'app comme lui (lecture
// seule) et relève toutes les 100 ms ce qui est à l'écran : écran de
// lancement, squelette, zone vide, ancienne page, contenu. Compte les
// rechargements complets. Aucun texte ni capture : des états et des durées.
const NAV_TARGETS = ['/dashboard/calendrier', '/dashboard/reservations', '/dashboard/voyageurs', '/dashboard/apprendre/formations', '/dashboard/visibilite/facebook', '/dashboard']
async function navTimeline() {
  const browser = await chromium.launch()
  const cookies = await appSessionCookies()
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } })
  await ctx.addCookies(cookies)
  await ctx.addInitScript(() => { try { localStorage.setItem('cookie_consent_v2', JSON.stringify({ essential: true, analytics: false, t: Date.now() })) } catch { /* ignore */ } })
  await ctx.route('**/*', route => (route.request().method() === 'GET' ? route.continue() : route.abort()))
  const page = await ctx.newPage()
  const out = []
  let t0 = Date.now()
  const fullNavs = []
  // Vrais chargements du document seulement (pas les changements d'adresse de l'app)
  page.on('domcontentloaded', () => fullNavs.push(`${((Date.now() - t0) / 1000).toFixed(1)} s ${pattern(page.url())}`))
  const sample = () => page.evaluate(() => {
    const main = document.querySelector('.dash-main')
    const splash = document.querySelector('.jm-splash:not(.jm-splash--out)')
    // Squelette : repère explicite, ou blocs animés « shimmer » / « pulse » visibles dans la page
    let skel = !!document.querySelector('[data-page-skel], [aria-busy="true"]')
    if (!skel && main) {
      const els = main.querySelectorAll('div, span')
      for (let i = 0; i < els.length && i < 4000; i++) {
        const an = getComputedStyle(els[i]).animationName || ''
        if (/shimmer|pulse|skel/i.test(an)) { const r = els[i].getBoundingClientRect(); if (r.width > 20 && r.height > 8) { skel = true; break } }
      }
    }
    const txt = main ? (main.innerText || '').replace(/\s+/g, ' ').trim().length : -1
    return { splash: !!splash, skel, txt, path: location.pathname }
  }).catch(() => ({ splash: false, skel: false, txt: -2, path: '?' }))
  const label = (st, fromPath) => st.txt === -2 ? 'chargement du document' : st.splash ? 'écran de lancement' : st.skel ? 'squelette' : st.path === fromPath ? 'ancienne page' : st.txt < 40 ? 'zone vide' : 'contenu'
  async function watch(name, fromPath, toPath, maxMs = 15000) {
    const start = Date.now(); let segs = []; let stableSince = 0
    while (Date.now() - start < maxMs) {
      const st = await sample()
      const l = label(st, fromPath)
      const t = (Date.now() - start) / 1000
      if (!segs.length || segs[segs.length - 1].l !== l) segs.push({ l, from: t })
      if (l === 'contenu' && st.path === toPath) { if (!stableSince) stableSince = Date.now(); if (Date.now() - stableSince > 1500) break } else stableSince = 0
      await page.waitForTimeout(100)
    }
    out.push(`- **${name}** : ` + segs.map((x, i) => `${x.l} ${x.from.toFixed(1)}${segs[i + 1] ? `-${segs[i + 1].from.toFixed(1)}` : '+'} s`).join(' → '))
  }
  t0 = Date.now()
  await page.goto('https://app.guidhote.fr/dashboard', { waitUntil: 'commit' })
  await watch('Ouverture de l’Accueil (chargement complet)', '', '/dashboard', 20000)
  await page.waitForTimeout(2500)
  for (const href of [...NAV_TARGETS, ...NAV_TARGETS]) {
    const from = await page.evaluate(() => location.pathname)
    const link = page.locator(`.dash-sidebar a[href="${href}"]`).first()
    if (!(await link.count())) { out.push(`- ${href} : lien absent du menu`); continue }
    await link.click()
    await watch(`Clic menu ${pattern('https://app.guidhote.fr' + href)}`, from, href)
    await page.waitForTimeout(2000)
  }
  console.log(['## Parcours de navigation (états à l’écran)', '', ...out, '', `Chargements complets de la page (navigations du document) : ${fullNavs.length}`, ...fullNavs.map(x => `  - ${x}`)].join('\n'))
  await browser.close()
  await closeSession()
}

// ── Ouverture après connexion (--launch, 25/11/2026) ───────────────────────
// Jason : « je me connecte et je vois la page d'accueil se charger 3 fois avec
// 3 flashs d'affilée ». Rejoue, en lecture seule, (1) une première visite de
// l'Accueil (qui enregistre la copie de la page d'arrivée), puis (2) la
// connexion (cookie jm-launch + chargement complet de /dashboard, comme
// goToApp) et (3) le lancement de l'app installée (/ouverture). Toutes les
// ~100 ms : ce qui est à l'écran (logo, copie, squelette, page) et l'ampleur
// du changement visuel d'une image à l'autre (luminosité moyenne d'une grille
// 12 × 24, un nombre de 0 à 255 : aucune capture ni aucun texte dans le rapport).
async function launchTimeline() {
  const { PNG } = require('pngjs')
  const browser = await chromium.launch()
  const cookies = await appSessionCookies()
  const lines = ['## Ouverture après connexion (états à l’écran et changements visuels)', '']
  const grid = buf => {
    const png = PNG.sync.read(buf); const gw = 12, gh = 24; const out = new Array(gw * gh).fill(0); const cnt = new Array(gw * gh).fill(0)
    for (let y = 0; y < png.height; y += 3) for (let x = 0; x < png.width; x += 3) {
      const i = (y * png.width + x) * 4; const l = 0.299 * png.data[i] + 0.587 * png.data[i + 1] + 0.114 * png.data[i + 2]
      const k = Math.min(gh - 1, Math.floor(y / png.height * gh)) * gw + Math.min(gw - 1, Math.floor(x / png.width * gw)); out[k] += l; cnt[k]++
    }
    return out.map((v, k) => v / Math.max(1, cnt[k]))
  }
  const state = page => page.evaluate(() => {
    const vis = e => { const cs = getComputedStyle(e); return cs.visibility !== 'hidden' && cs.display !== 'none' && parseFloat(cs.opacity) > 0.05 }
    let overlay = ''
    for (const sp of document.querySelectorAll('.jm-splash')) {
      if (!vis(sp)) continue
      const snap = sp.querySelector('.jm-snap')
      const kind = snap && snap.innerHTML && vis(snap) ? 'copie' : 'logo'
      const v = sp.classList.contains('jm-splash--out') ? ' (fondu)' : sp.classList.contains('jm-splash--delayed') ? ' (différé)' : ''
      overlay = kind + v + ` ${Math.round(parseFloat(getComputedStyle(sp).opacity) * 100)} %`
    }
    const main = document.querySelector('.dash-main')
    let skel = !!document.querySelector('.dash-main [data-page-skel], .dash-main [aria-busy="true"]')
    const txt = main ? (main.innerText || '').replace(/\s+/g, ' ').trim().length : -1
    return { overlay, skel, txt, path: location.pathname, splashes: document.querySelectorAll('.jm-splash').length }
  }).catch(() => ({ overlay: '', skel: false, txt: -2, path: '?', splashes: 0 }))
  const label = st => st.txt === -2 ? 'document en chargement' : st.overlay ? st.overlay.replace(/ \d+ %$/, '') : st.skel ? 'squelette' : st.txt < 0 ? 'pas de cadre' : st.txt < 40 ? 'zone vide' : 'page'

  async function scenario(name, viewport, go, withCopy, admin = false) {
    const ctx = await browser.newContext({ viewport })
    await ctx.addCookies(cookies)
    // Mode admin resté actif sur l'appareil (cookie lu par le serveur, réglage lu par le menu)
    if (admin) await ctx.addCookies([{ name: 'jm-admin-mode', value: '1', domain: 'app.guidhote.fr', path: '/', secure: true, sameSite: 'Lax' }])
    await ctx.addInitScript(a => { try { localStorage.setItem('cookie_consent_v2', JSON.stringify({ essential: true, analytics: false, t: Date.now() })); if (a) localStorage.setItem('admin-mode', 'true') } catch { /* ignore */ } }, admin)
    await ctx.route('**/*', route => (route.request().method() === 'GET' ? route.continue() : route.abort()))
    const page = await ctx.newPage()
    if (withCopy) {
      // 1re visite : la copie de l'Accueil s'enregistre dans le navigateur
      const key = admin ? 'jm-snap:admin' : 'jm-snap:user'
      await page.goto(`https://app.guidhote.fr${admin ? '/dashboard/admin' : '/dashboard'}`, { waitUntil: 'load', timeout: 60_000 })
      const ok = await page.waitForFunction(k => { try { return !!localStorage.getItem(k) } catch { return false } }, key, { timeout: 60_000, polling: 500 }).then(() => true).catch(() => false)
      const size = await page.evaluate(k => (localStorage.getItem(k) || '').length, key)
      lines.push(`- ${name} : copie enregistrée ${ok ? `(${Math.round(size / 1024)} Ko)` : 'NON (45 s)'}`)
      await page.goto('about:blank')
    }
    let docs = 0
    // Vrais chargements du document (pas les changements d'adresse de l'app)
    page.on('domcontentloaded', () => { if (!page.url().startsWith('about:')) docs++ })
    const t0 = Date.now()
    await go(page, ctx)
    const segs = []; const flashes = []; const frames = []; let prev = null; let stable = 0
    while (Date.now() - t0 < 20_000) {
      const st = await state(page)
      const shot = await page.screenshot({ type: 'png', timeout: 3000 }).catch(() => null)
      const g = shot ? grid(shot) : null
      const t = (Date.now() - t0) / 1000
      const l = label(st)
      if (!segs.length || segs[segs.length - 1].l !== l) segs.push({ l, from: t })
      if (g && prev) {
        const d = g.reduce((a, v, i) => a + Math.abs(v - prev[i]), 0) / g.length
        if (d >= 6) flashes.push(`${t.toFixed(1)} s Δ${Math.round(d)} (${l})`)
      }
      if (g) { prev = g; frames.push({ t, g, l }) }
      if (l === 'page') { stable++; if (stable >= 35) break } else stable = 0
      await page.waitForTimeout(60)
    }
    lines.push(`- **${name}** : ` + segs.map((x, i) => `${x.l} ${x.from.toFixed(1)}${segs[i + 1] ? `-${segs[i + 1].from.toFixed(1)}` : '+'} s`).join(' → '))
    lines.push(`  - changements visuels marqués (Δ ≥ 6 sur 255) : ${flashes.length ? flashes.join(' · ') : 'aucun'}`)
    // Distance de chaque image à l'image finale : un « flash » = l'écran
    // s'éloigne de la page finale après s'en être rapproché (même en fondu)
    if (frames.length > 2) {
      const fin = frames[frames.length - 1].g
      const dist = frames.map(f => ({ t: f.t, l: f.l, d: f.g.reduce((a, v, i) => a + Math.abs(v - fin[i]), 0) / fin.length }))
      const backs = []; let low = Infinity
      for (const x of dist) { if (x.d < low) low = x.d; else if (x.d - low >= 8) { backs.push(`${x.t.toFixed(1)} s (+${Math.round(x.d - low)}, ${x.l})`); low = x.d } }
      lines.push(`  - retours en arrière de l’écran (s’éloigne de la page finale de ≥ 8) : ${backs.length ? backs.join(' · ') : 'aucun'}`)
      lines.push(`  - distance à la page finale : ${dist.filter((_, i) => i % 2 === 0).map(x => `${x.t.toFixed(1)}:${Math.round(x.d)}`).join(' ')}`)
    }
    lines.push(`  - navigations du document : ${docs}`)
    await ctx.close()
  }
  const login = async page => {
    await page.context().addCookies([{ name: 'jm-launch', value: '1', domain: 'app.guidhote.fr', path: '/', secure: true, sameSite: 'Lax' }])
    const admin = (await page.context().cookies('https://app.guidhote.fr')).some(c => c.name === 'jm-admin-mode' && c.value === '1')
    await page.goto(`https://app.guidhote.fr${admin ? '/dashboard/admin' : '/dashboard'}`, { waitUntil: 'commit', timeout: 60_000 })
  }
  const ouverture = async page => { await page.goto('https://app.guidhote.fr/ouverture', { waitUntil: 'commit', timeout: 60_000 }) }
  // « only » = admin dans le workflow : seulement les scénarios du mode admin
  const ADMIN_ONLY = process.argv.includes('--admin') || ONLY.includes('admin')
  for (const [vn, vp] of [['téléphone', { width: 390, height: 844 }], ['ordinateur', { width: 1440, height: 900 }]]) {
    if (!ADMIN_ONLY) {
      await scenario(`Connexion, ${vn}, sans copie`, vp, login, false)
      await scenario(`Connexion, ${vn}, avec copie`, vp, login, true)
      await scenario(`Lancement de l’app, ${vn}, avec copie`, vp, ouverture, true)
    }
    await scenario(`ADMIN connexion, ${vn}, sans copie`, vp, login, false, true)
    await scenario(`ADMIN connexion, ${vn}, avec copie`, vp, login, true, true)
    await scenario(`ADMIN lancement de l’app, ${vn}, avec copie`, vp, ouverture, true, true)
  }
  console.log(lines.join('\n'))
  if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, lines.join('\n') + '\n')
  await browser.close()
  await closeSession()
}

// ── Défilement au doigt sur téléphone (29/11/2026, Jason : « l'écran ne veut
// pas descendre, ou avec difficulté ») : geste tactile simulé (CDP
// synthesizeScrollGesture) sur un iPhone virtuel, avant et après ouverture et
// fermeture du menu « Plus » et du « + ». Relève le défilement obtenu, ce qui
// est sous le doigt et les éléments fixés qui couvrent l'écran (sélecteurs
// seulement, aucun texte).
const SCROLL_PAGES = ['/dashboard', '/dashboard/calendrier', '/dashboard/reservations', '/dashboard/apprendre/formations', '/dashboard/voyageurs', '/dashboard/contrats', '/dashboard/finances/revenus', '/dashboard/ma-fiche-menage']
async function scrollTest() {
  const { devices } = require('playwright')
  const browser = await chromium.launch()
  const cookies = await appSessionCookies()
  const lines = ['## Défilement au doigt (iPhone 13 simulé)', '', '| Page | Moment | Hauteur page / écran | Défilé (px, ~385 attendus) | Sous le doigt | Couvre l’écran | Verrous |', '|---|---|---|---|---|---|---|']
  const probe = page => page.evaluate(() => {
    const sel = e => !e ? '-' : (e.tagName.toLowerCase() + (e.id ? '#' + e.id : '') + [...e.classList].slice(0, 2).map(c => '.' + c).join('')).replace(/[0-9a-f]{8,}/g, '[id]')
    const x = innerWidth / 2, y = innerHeight * 0.7
    const under = document.elementFromPoint(x, y)
    let sc = under, scroller = null
    while (sc && sc !== document.documentElement) { const cs = getComputedStyle(sc); if (/(auto|scroll)/.test(cs.overflowY) && sc.scrollHeight > sc.clientHeight + 2) { scroller = sc; break } sc = sc.parentElement }
    const covers = []
    for (const e of document.querySelectorAll('body *')) {
      const cs = getComputedStyle(e)
      if (cs.position !== 'fixed' || cs.display === 'none' || cs.visibility === 'hidden' || cs.pointerEvents === 'none') continue
      const r = e.getBoundingClientRect()
      if (r.left <= x && r.right >= x && r.top <= y && r.bottom >= y && r.height > innerHeight * 0.5) covers.push(sel(e) + ' z' + cs.zIndex + ' o' + Math.round(parseFloat(cs.opacity) * 100))
    }
    const locks = []
    for (const e of [document.documentElement, document.body]) { const cs = getComputedStyle(e); if (/hidden|clip/.test(cs.overflowY)) locks.push(sel(e) + ' overflow-y:' + cs.overflowY); if (cs.touchAction && cs.touchAction !== 'auto') locks.push(sel(e) + ' touch-action:' + cs.touchAction); if (cs.position === 'fixed') locks.push(sel(e) + ' fixed') }
    return { sh: document.documentElement.scrollHeight, ih: innerHeight, sy: scrollY, under: sel(under), scroller: scroller ? sel(scroller) + ' ' + scroller.scrollTop : '', covers: covers.slice(0, 4).join(', ') || '-', locks: locks.join(', ') || '-', bar: document.documentElement.classList.contains('jm-tabbar-on') }
  })
  for (const path of SCROLL_PAGES) {
    const ctx = await browser.newContext({ ...devices['iPhone 13'] })
    await ctx.addCookies(cookies)
    await ctx.addInitScript(() => { try { localStorage.setItem('cookie_consent_v2', JSON.stringify({ essential: true, analytics: false, t: Date.now() })); localStorage.setItem('jm-iw-dismissed', String(Date.now())) } catch { /* ignore */ } })
    await ctx.route('**/*', route => (route.request().method() === 'GET' ? route.continue() : route.abort()))
    const page = await ctx.newPage()
    const cdp = await ctx.newCDPSession(page)
    const swipe = async () => {
      const b = await probe(page)
      // Vrai toucher (doigt posé, glissé de 390 px vers le haut, levé) : le
      // geste « synthesizeScrollGesture » tactile ne défile pas sans écran.
      // Référence sur une page simple : environ 385 px défilés.
      const y0 = Math.round(b.ih * 0.7), pt = y => [{ x: 195, y }]
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: pt(y0) }).catch(() => {})
      for (let y = y0 - 15; y >= y0 - 390; y -= 15) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: pt(y) }).catch(() => {}); await page.waitForTimeout(8) }
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }).catch(() => {})
      await page.waitForTimeout(900)
      const a = await probe(page)
      const moved = a.sy - b.sy
      const inner = b.scroller && a.scroller ? ` (bloc ${b.scroller} → ${a.scroller.split(' ').pop()})` : ''
      return { b, a, moved, inner }
    }
    const row = (moment, r) => lines.push(`| ${path} | ${moment} | ${r.b.sh} / ${r.b.ih} | ${r.moved}${r.inner} | ${r.b.under} | ${r.b.covers} | ${r.b.locks}${r.b.bar ? '' : ' (sans barre)'} |`)
    try {
      await page.goto('https://app.guidhote.fr' + path, { waitUntil: 'domcontentloaded', timeout: 60_000 })
      await page.waitForFunction(() => !document.querySelector('.jm-splash:not(.jm-splash--out)'), null, { timeout: 30_000 }).catch(() => {})
      await page.waitForTimeout(4000)
      row('arrivée', await swipe())
      await page.evaluate(() => scrollTo(0, 0)); await page.waitForTimeout(300)
      row('2e geste', await swipe())
      const plus = page.locator('.jm-tb-row button.jm-tb-tab')
      if (await plus.count()) {
        await page.evaluate(() => scrollTo(0, 0))
        await plus.first().tap(); await page.waitForTimeout(600)
        // Fermée par le même bouton (la page « Plus » couvre l'écran : un toucher ailleurs ouvrirait une page)
        await plus.first().tap(); await page.waitForTimeout(600)
        row('après menu Plus', await swipe())
      }
      const fab = page.locator('button.jm-tb-fab')
      if (await fab.count()) {
        await page.evaluate(() => scrollTo(0, 0))
        await fab.tap(); await page.waitForTimeout(500); await fab.tap(); await page.waitForTimeout(500)
        row('après « + »', await swipe())
      }
    } catch (e) { lines.push(`| ${path} | erreur | ${String(e.message).slice(0, 60)} | | | | |`) }
    await ctx.close()
  }
  console.log(lines.join('\n'))
  if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, lines.join('\n') + '\n')
  await browser.close()
  await closeSession()
}

if (process.argv.includes('--scroll')) scrollTest().catch(e => { console.error('Test impossible :', e.message); process.exit(1) })
else if (process.argv.includes('--launch')) launchTimeline().catch(e => { console.error('Relevé impossible :', e.message); process.exit(1) })
else if (process.argv.includes('--nav')) navTimeline().catch(e => { console.error('Parcours impossible :', e.message); process.exit(1) })
else main().catch(e => { console.error('Audit impossible :', e.message); process.exit(1) })
