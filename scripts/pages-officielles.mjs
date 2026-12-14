// Lit des pages officielles publiques (service-public, AGEFICE, VIVEA, Mon Compte Formation)
// depuis le runner GitHub, inaccessibles depuis la session de travail, et garde leur texte
// pour vérifier les faits des pages CPF et fonds d'assurance formation (14/12/2026).
import { writeFileSync, mkdirSync } from 'node:fs'
const URLS = (process.env.URLS || '').split(/\s+/).filter(Boolean)
const OUT = 'data/centres-formation/pages-officielles'
mkdirSync(OUT, { recursive: true })
const texte = h => h.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>|<nav[\s\S]*?<\/nav>|<footer[\s\S]*?<\/footer>/gi, ' ').replace(/<a\b[^>]*href="([^"#][^"]*)"[^>]*>/gi, ' [lien: $1] ').replace(/<(br|p|li|h\d|tr|div)[^>]*>/gi, '\n').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&#0?39;|&rsquo;/g, '’').replace(/&eacute;/g, 'é').replace(/[ \t]+/g, ' ').replace(/\n\s*\n+/g, '\n').trim()
let ok = 0
for (const u of URLS) {
  try {
    const r = await fetch(u, { redirect: 'follow', headers: { 'user-agent': 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/124 Safari/537.36', 'accept-language': 'fr-FR,fr' } })
    const ct = r.headers.get('content-type') || ''
    const nom = u.replace(/^https?:\/\//, '').replace(/[^a-z0-9]+/gi, '_').slice(0, 120)
    if (/pdf/.test(ct)) { writeFileSync(`${OUT}/${nom}.pdf`, Buffer.from(await r.arrayBuffer())) }
    else writeFileSync(`${OUT}/${nom}.txt`, `${u}\n${r.status} ${r.url}\n\n${texte(await r.text())}\n`)
    if (r.status === 200) ok++
    console.log(`${r.status} ${u.slice(0, 90)}`)
  } catch (e) { console.log(`échec ${u.slice(0, 90)}`) }
  await new Promise(r => setTimeout(r, 1000))
}
console.log(`${ok}/${URLS.length} page(s) lues`)
