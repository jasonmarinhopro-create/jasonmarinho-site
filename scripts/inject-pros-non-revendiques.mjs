#!/usr/bin/env node
// Bloc « Autres <pros> à <ville> » des pages de ville (14/12/2026, accord de
// Jason : « commence par 2 ou 3 villes en lignes simples »). Pros pas encore
// inscrits, en simples lignes : nom commercial, activité, ville et l'étiquette
// « Fiche non revendiquée ». Ni photo, ni avis, ni prix, ni lien vers leur site
// (comme les fiches gratuites, qui le masquent). Chaque ligne mène à la page
// « C'est vous ? » de l'app (compléter ou retirer). Cadre légal :
// docs/claude/fiches-non-revendiquees.md.
//
// Lancé par scripts/build-site.sh. Lit Supabase (service role, comme
// build-cleaners.mjs). Sans accès ou en cas d'erreur : aucune page touchée
// (jamais un bloc vidé sur une panne). Une fiche retirée disparaît tout de suite
// pour les visiteurs grâce au petit script du bloc, puis du HTML à la mise en
// ligne suivante (chaque nuit).
//
// Usage : node scripts/inject-pros-non-revendiques.mjs [--check]
import fs from 'node:fs'
import path from 'node:path'

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..')
const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL
const SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY
const APP = 'https://app.guidhote.fr'
const START = '<!-- NON-REVENDIQUES:START -->'
const END = '<!-- NON-REVENDIQUES:END -->'
const ANCRE = '<!-- DEMANDE:START -->'
const MAX_LIGNES = 30

export const METIERS = {
  photographer: { prefixe: 'photographe', titre: 'Autres photographes et vidéastes', ligne: 'Photographe ou vidéaste', icone: 'ph-camera' },
  cleaner: { prefixe: 'menage', titre: 'Autres équipes de ménage', ligne: 'Ménage et entretien', icone: 'ph-sparkle' },
  depannage: { prefixe: 'depannage', titre: 'Autres pros du dépannage', ligne: 'Dépannage et maintenance', icone: 'ph-wrench' },
}

const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;')

const CSS = '.nr-box{margin-top:22px;background:#fff;border:1px solid var(--bd);border-radius:20px;padding:8px clamp(10px,2vw,16px)}'
  + '.nr-list{list-style:none;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));column-gap:28px}'
  + '.nr-row{display:flex;align-items:center;gap:14px;padding:14px 6px;border-bottom:1px solid var(--bd);min-width:0}'
  + '.nr-ic{flex:none;width:42px;height:42px;border-radius:13px;background:#EEF1EA;color:var(--g);display:flex;align-items:center;justify-content:center;font-size:19px}'
  + '.nr-m{flex:1;min-width:0}.nr-m b{display:block;font-size:15px;font-weight:600;color:var(--td);overflow-wrap:anywhere;line-height:1.35}'
  + '.nr-m span{display:flex;flex-wrap:wrap;align-items:center;gap:4px 8px;margin-top:3px;font-size:13px;color:var(--tl)}'
  + '.nr-m em{font-style:normal;font-size:11.5px;font-weight:600;color:#6B7A68;background:#F1F4EF;border-radius:999px;padding:2px 9px}'
  + '.nr-c{flex:none;font-size:13px;font-weight:600;color:var(--g);text-decoration:none;padding:8px 12px;border-radius:10px;border:1px solid rgba(0,76,63,.16);transition:background .2s}'
  + '.nr-c:hover{background:#E8F1EC}'
  + '.sec .nr-n{margin-top:14px;font-size:13px;line-height:1.6;color:var(--tl);max-width:none}.nr-n a{color:var(--g);font-weight:600}'
  + '.nr-row:last-child,.nr-row:nth-last-child(2):nth-child(odd){border-bottom:0}'
  + '@media(max-width:760px){.nr-list{grid-template-columns:minmax(0,1fr)}.nr-row:nth-last-child(2):nth-child(odd){border-bottom:1px solid var(--bd)}.nr-row:last-child{border-bottom:0}}'
  + '@media(max-width:420px){.nr-c{padding:7px 10px}}'

// Masque tout de suite une fiche retirée (l'app répond avec les identifiants encore visibles) ;
// sans réponse, les lignes restent.
const SCRIPT = '<script>(function(){var s=document.currentScript&&document.currentScript.closest("section");if(!s||!window.fetch)return;'
  + `fetch("${APP}/api/public/fiches-visibles?ville="+encodeURIComponent(s.getAttribute("data-ville"))).then(function(r){return r.ok?r.json():null}).then(function(d){`
  + 'if(!d||!d.visibles||!d.visibles.forEach)return;var ok={},n=0;d.visibles.forEach(function(i){ok[i]=1});'
  + 's.querySelectorAll(".nr-row").forEach(function(r){if(ok[r.getAttribute("data-id")])n++;else r.parentNode.removeChild(r)});'
  + 'if(!n)s.parentNode.removeChild(s)}).catch(function(){})})();</script>'

export function blocHtml(metier, ville, villeSlug, fiches) {
  const m = METIERS[metier]
  const lignes = fiches.slice(0, MAX_LIGNES).map(f => `<li class="nr-row" data-id="${esc(f.public_id)}">`
    + `<span class="nr-ic"><i class="ph-bold ${m.icone}"></i></span>`
    + `<div class="nr-m"><b>${esc(f.nom)}</b><span>${esc(m.ligne)} · ${esc(ville)} <em>Fiche non revendiquée</em></span></div>`
    + `<a class="nr-c" href="${APP}/fiche-pro/${esc(f.public_id)}" rel="nofollow">C’est vous ?</a></li>`).join('')
  return `${START}
<section class="sec" id="autres-pros" data-ville="${esc(villeSlug)}" style="padding-bottom:0">
  <div class="s-in"><style>${CSS}</style>
    <span class="lbl dk">Annuaire public</span>
    <h2>${esc(m.titre)} <em>à ${esc(ville)}</em></h2>
    <p>Ces entreprises n’ont pas encore créé leur fiche sur Guidhôte. J’affiche seulement leurs informations publiques : nom, activité et ville.</p>
    <div class="nr-box"><ul class="nr-list">${lignes}</ul></div>
    <p class="nr-n">Sources : site de chaque entreprise et répertoire SIRENE de l’INSEE. Vous êtes l’un de ces pros ? « C’est vous ? » permet de compléter votre fiche gratuitement ou de la retirer en un clic. <a href="/politique-de-confidentialite#annuaire-public">Vos droits</a></p>
  </div>
  ${SCRIPT}
</section>
${END}
`
}

export function injecter(html, bloc) {
  const i = html.indexOf(START)
  if (i !== -1) {
    const j = html.indexOf(END, i)
    if (j === -1) return html
    let fin = j + END.length
    if (html[fin] === '\n') fin++
    return html.slice(0, i) + (bloc ?? '') + html.slice(fin)
  }
  if (!bloc) return html
  const k = html.indexOf(ANCRE)
  return k === -1 ? html : html.slice(0, k) + bloc + html.slice(k)
}

async function lireFiches() {
  const res = await fetch(`${SUPABASE_URL}/rest/v1/pros_non_revendiques?statut=eq.visible&select=metier,nom,ville,ville_slug,public_id&order=nom.asc&limit=5000`, {
    headers: { apikey: SERVICE_KEY, Authorization: `Bearer ${SERVICE_KEY}` },
    signal: AbortSignal.timeout(20_000),
  })
  if (!res.ok) throw new Error(`Supabase ${res.status}`)
  return res.json()
}

async function main() {
  const check = process.argv.includes('--check')
  if (!SUPABASE_URL || !SERVICE_KEY) { console.log('inject-pros-non-revendiques : pas d’accès Supabase, pages inchangées'); return }
  let fiches
  try { fiches = await lireFiches() } catch (e) { console.log(`inject-pros-non-revendiques : lecture impossible (${e.message}), pages inchangées`); return }

  const parPage = new Map()
  for (const f of fiches) {
    const m = METIERS[f.metier]
    if (!m || !/^[a-z0-9-]+$/.test(f.ville_slug)) continue
    const page = `${m.prefixe}-lcd-${f.ville_slug}`
    if (!parPage.has(page)) parPage.set(page, { metier: f.metier, ville: f.ville, slug: f.ville_slug, fiches: [] })
    parPage.get(page).fiches.push(f)
  }
  // Pages qui ont déjà le bloc : mises à jour, ou bloc retiré s'il n'y a plus personne
  const avecBloc = fs.readdirSync(ROOT).filter(d => /^(photographe|menage|depannage)-lcd-[a-z0-9-]+$/.test(d))
    .filter(d => { try { return fs.readFileSync(path.join(ROOT, d, 'index.html'), 'utf8').includes(START) } catch { return false } })
  const pages = new Set([...parPage.keys(), ...avecBloc])
  let modifiees = 0, lignes = 0
  for (const page of pages) {
    const file = path.join(ROOT, page, 'index.html')
    if (!fs.existsSync(file)) continue
    const html = fs.readFileSync(file, 'utf8')
    const p = parPage.get(page)
    const bloc = p ? blocHtml(p.metier, p.ville, p.slug, p.fiches) : null
    const out = injecter(html, bloc)
    if (p) lignes += Math.min(p.fiches.length, MAX_LIGNES)
    if (out !== html) {
      modifiees++
      if (!check) fs.writeFileSync(file, out)
    }
  }
  console.log(`inject-pros-non-revendiques : ${parPage.size} page(s) avec des fiches, ${lignes} ligne(s), ${modifiees} page(s) ${check ? 'à modifier' : 'modifiée(s)'}`)
  if (check && modifiees) process.exitCode = 1
}

if (import.meta.url === `file://${process.argv[1]}`) main()
