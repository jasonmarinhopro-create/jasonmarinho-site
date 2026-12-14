// Lit les exports CSV des Carif-Oref par région (scripts/centres-carif-regions.cjs) et
// en tire, par certification, les organismes, leurs lieux et sessions, l'adresse de la
// page publique d'une de leurs formations (vérifiée) et le site de l'organisme quand la
// page le donne (14/12/2026). Données publiques d'organismes ; journal : nombres seulement.
//   CERTIFS=118243,116399,87833 node scripts/centres-carif.mjs
import { readFileSync, writeFileSync, readdirSync, existsSync, mkdirSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const DIR = path.join(ROOT, 'data/centres-formation')
const CERTIFS = (process.env.CERTIFS || '118243').split(',').filter(Boolean)
const NOMS = { 118243: 'Premiers secours citoyen', 116399: 'Hygiène alimentaire dans les établissements de restauration commerciale', 87833: 'Permis d’exploitation pour les loueurs de chambres d’hôtes' }
const pause = ms => new Promise(r => setTimeout(r, ms))
const slug = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[’']/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
const decode = s => s.replace(/&amp;/g, '&').replace(/&#0?39;|&rsquo;/g, '’').replace(/&quot;/g, '"').replace(/&nbsp;/g, ' ')
const coupe = l => { const out = []; let cur = '', q = false; for (const ch of l) { if (ch === '"') q = !q; else if (ch === ';' && !q) { out.push(cur); cur = '' } else cur += ch } out.push(cur); return out.map(x => x.trim()) }
const lire = f => { const b = readFileSync(f); const t = b.toString('utf8'); return (t.includes('�') ? b.toString('latin1') : t).replace(/^﻿/, '') }
async function get(url) {
  for (let essai = 1; essai <= 3; essai++) {
    await pause(800)
    try {
      const r = await fetch(url, { cache: 'no-store', redirect: 'follow', headers: { 'user-agent': 'Mozilla/5.0 (compatible; releve-formations)' } })
      if (r.status >= 500 && essai < 3) { await pause(3000 * essai); continue }
      return { status: r.status, url: r.url, html: r.status === 200 ? await r.text() : '' }
    } catch { if (essai === 3) return { status: 0, url, html: '' }; await pause(3000) }
  }
}
// Site de l'organisme sur la page d'une formation : lien externe annoncé comme site
function siteDe(html) {
  const liens = [...html.matchAll(/<a\b[^>]*href="(https?:\/\/[^"]+)"[^>]*>([\s\S]*?)<\/a>/gi)].map(m => ({ url: decode(m[1]), texte: decode(m[2].replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim() }))
  const ext = liens.filter(l => !/intercariforef|carif|oref|linkedin|youtube|facebook|twitter|instagram|matomo|service-public|gouv\.fr|onisep|francecompetences|moncompteformation|google|lheo/i.test(l.url))
  return (ext.find(l => /site|web|internet|www\./i.test(l.texte)) || ext[0] || {}).url || null
}

for (const certif of CERTIFS) {
  const d = `/tmp/carif/${certif}`
  if (!existsSync(d)) { console.log(`${certif} : aucun export`); continue }
  const orgs = new Map()
  let lignes = 0
  for (const f of readdirSync(d).filter(n => n.endsWith('.csv'))) {
    const region = f.replace(/\.csv$/, '').replace(/_/g, ' ')
    const rows = lire(path.join(d, f)).split(/\r?\n/).filter(Boolean).map(coupe)
    const tete = rows[0].map(h => h.normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase())
    const col = re => tete.findIndex(h => re.test(h))
    const C = { titre: col(/^INTITULE/), dep: col(/DEPARTEMENT/), ville: col(/^VILLE/), debut: col(/^DEBUT/), fin: col(/^FIN/), org: col(/ORGANISME/), form: col(/N. FORMATION/), action: col(/N. ACTION/), session: col(/N. SESSION/) }
    for (const r of rows.slice(1)) {
      if (!r[C.org]) continue
      lignes++
      const k = `${slug(r[C.org])}|${region}`
      const o = orgs.get(k) || { nom: r[C.org], region, lieux: new Map(), sessions: 0, offres: [] }
      o.lieux.set(`${r[C.dep]}|${r[C.ville]}`, { departement: String(r[C.dep] || '').padStart(2, '0'), ville: r[C.ville] })
      o.sessions++
      if (o.offres.length < 3) o.offres.push({ titre: r[C.titre], form: r[C.form], action: r[C.action], session: r[C.session], debut: r[C.debut], fin: r[C.fin], ville: r[C.ville] })
      orgs.set(k, o)
    }
  }
  // Page publique d'une formation : adresse construite comme celles du site, vérifiée
  let verifiees = 0, sites = 0, exemple = null
  for (const o of orgs.values()) {
    for (const of of o.offres.slice(0, 2)) {
      const candidats = [
        `https://www.intercariforef.org/formations/${slug(of.titre)}/${slug(o.nom)}/formation-${of.form}_${of.session}.html`,
        `https://www.intercariforef.org/formations/${slug(of.titre)}/${slug(o.nom)}/formation-${of.form}_${of.action}.html`,
      ]
      for (const u of candidats) {
        const r = await get(u)
        if (r.status === 200 && /formation/i.test(r.html)) {
          o.offre_url = r.url; o.site = siteDe(r.html); verifiees++; if (o.site) sites++
          if (!exemple) exemple = { url: r.url, liens_externes: [...r.html.matchAll(/<a\b[^>]*href="(https?:\/\/[^"]+)"[^>]*>([\s\S]*?)<\/a>/gi)].map(m => `${decode(m[2].replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim().slice(0, 40)} -> ${m[1].slice(0, 100)}`).filter(x => !/intercariforef/.test(x)).slice(0, 25) }
          break
        }
      }
      if (o.offre_url) break
    }
  }
  mkdirSync(DIR, { recursive: true })
  writeFileSync(path.join(DIR, `carif-${certif}.json`), JSON.stringify({ releve: new Date().toISOString().slice(0, 10), certification: { numero: certif, titre: NOMS[certif] || certif, url: `https://www.intercariforef.org/formations/certification-${certif}.html` }, source: { titre: 'Catalogue public des Carif-Oref, export CSV par région', url: `https://www.intercariforef.org/outils/recherche-offreinfo/formations/?certifinfo=${certif}` }, exemple, organismes: [...orgs.values()].map(o => ({ ...o, lieux: [...o.lieux.values()] })).sort((a, b) => b.sessions - a.sessions) }, null, 2) + '\n')
  console.log(`${certif} : ${lignes} session(s), ${orgs.size} organisme(s) par région, ${verifiees} page(s) vérifiée(s), ${sites} site(s)`)
}
