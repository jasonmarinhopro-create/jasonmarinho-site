#!/usr/bin/env node
// Bloc « Repères locaux » des pages ménage, photographe et dépannage (22/12/2026).
// Données publiques relevées par scripts/build-reperes-locaux.mjs dans
// scripts/data/reperes-locaux.json (Hub'Eau, Météo-France, Géorisques).
// Posé juste avant « Le tourisme en chiffres » (CHIFFRES-VILLE:START), même
// gabarit visuel (chiffres en grand). Idempotent (REPERES:START/END).
// Méthode et règles : docs/claude/contenu-local-pages-ville.md.
//   node scripts/inject-reperes-locaux.mjs [--check]
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const CHECK = process.argv.includes('--check')
const DATA = JSON.parse(fs.readFileSync(path.join(ROOT, 'scripts/data/reperes-locaux.json'), 'utf8'))
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
const MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre']
const MOIS3 = ['J', 'F', 'M', 'A', 'M', 'J', 'J', 'A', 'S', 'O', 'N', 'D']
const nb = (x, d = 0) => Number(x).toLocaleString('fr-FR', { maximumFractionDigits: d, minimumFractionDigits: 0 }).replace(/\u202f/g, ' ')
const an = s => s.slice(0, 4)
const station = s => s.toLowerCase().replace(/(^|[\s-])([a-zà-ÿ])/g, (m, a, b) => a + b.toUpperCase()).replace(/\((\d+[ab]?)\)/i, '($1)')
const de = nom => (/^[AEIOUYÉÈÂ]/i.test(nom) ? `d’${nom}` : `de ${nom}`)
// Article des villes à article (Le Touquet, La Baule…) : « à La Baule », « au Touquet »
const a = nom => nom.replace(/^Le /, 'au ').replace(/^Les /, 'aux ').replace(/^(?!au |aux )/, 'à ')

// Rang de la dureté de l'eau parmi les villes du site (terciles des médianes)
const durs = Object.values(DATA.villes).filter(v => v.eau).map(v => v.eau.med).sort((x, y) => x - y)
const T1 = durs[Math.floor(durs.length / 3)], T2 = durs[Math.floor(durs.length * 2 / 3)]
const MED = durs[durs.length >> 1]
const niveau = med => (med >= T2 ? 'haut' : med <= T1 ? 'bas' : 'moyen')

const SRC = {
  eau: v => `<a href="https://hubeau.eaufrance.fr/page/api-qualite-eau-potable" rel="nofollow noopener" target="_blank">Hub’Eau, contrôle sanitaire de l’eau du robinet (ARS), ${v.eau.n} mesures du titre hydrotimétrique entre ${an(v.eau.premiere)} et ${an(v.eau.derniere)}</a>`,
  meteo: c => `<a href="https://www.data.gouv.fr/fr/datasets/684c2d56f3861808c0a5d465/" rel="nofollow noopener" target="_blank">Météo-France, fiche climatologique de la station ${esc(station(c.station))}${c.km > 5 ? ` (à ${c.km} km)` : ''}, normales 1991-2020</a>`,
  geo: () => `<a href="https://www.georisques.gouv.fr/" rel="nofollow noopener" target="_blank">Géorisques (ministère de la Transition écologique), risques et arrêtés de catastrophe naturelle de la commune</a>`,
}
const carte = (icone, chiffre, texte) => `<div class="rl-card"><h3><i class="ph-bold ph-${icone}"></i>${chiffre}</h3><p>${texte}</p></div>`

function carteEau(v, usage) {
  const e = v.eau, n = niveau(e.med)
  const comp = n === 'haut' ? 'parmi les eaux les plus calcaires des villes du site' : n === 'bas' ? 'parmi les eaux les moins calcaires des villes du site' : 'dans la moyenne des villes du site'
  return carte('waves', `${nb(e.med, 1)} °f`, `dureté de l’eau du robinet (valeur médiane), ${comp} (médiane : ${nb(MED, 1)} °f)`)
    + (usage ? '' : '')
}
function phraseEau(v, metier) {
  const n = niveau(v.eau.med)
  if (metier === 'menage') return n === 'haut'
    ? 'Eau plus calcaire que dans la plupart des villes du site : traces blanches rapides sur la robinetterie, les parois de douche et les verres. Un passage d’anticalcaire à chaque ménage, et un détartrage de la bouilloire et de la cafetière entre deux séjours, évitent les remarques dans les avis.'
    : n === 'bas'
      ? 'Eau parmi les moins calcaires des villes du site : peu de traces blanches à craindre. Le séchage des parois de douche et des vitres suffit le plus souvent.'
      : 'Eau dans la moyenne des villes du site : un anticalcaire sur la robinetterie et la douche une fois par semaine en saison garde les surfaces nettes.'
  return n === 'haut'
    ? 'Eau plus calcaire que dans la plupart des villes du site : le chauffe-eau, les mitigeurs et les pommeaux de douche s’entartrent plus vite. Un entretien régulier du chauffe-eau évite les pannes d’eau chaude en pleine saison.'
    : n === 'bas'
      ? 'Eau parmi les moins calcaires des villes du site : peu d’entartrage à craindre sur le chauffe-eau et la robinetterie.'
      : 'Eau dans la moyenne des villes du site : le chauffe-eau et les mitigeurs s’entartrent avec les années, un contrôle à l’entretien suffit.'
}
// Risques naturels de la base Gaspar, regroupés et dits simplement (les risques
// technologiques, déjà connus des habitants et hors sujet pour un dépannage, sont laissés de côté).
function risquesNaturels(liste) {
  const has = l => liste.includes(l)
  const out = []
  const inond = [['Par une crue à débordement lent de cours d\'eau', 'débordement de cours d’eau'], ['Par une crue torrentielle ou à montée rapide de cours d\'eau', 'crue rapide'], ['Par ruissellement et coulée de boue', 'ruissellement'], ['Par remontées de nappes naturelles', 'remontées de nappe'], ['Par submersion marine', 'submersion marine'], ['Par lave torrentielle (torrent et talweg)', 'lave torrentielle']].filter(([l]) => has(l)).map(x => x[1])
  if (has('Inondation') || inond.length) out.push(`inondation${inond.length ? ` (${inond.join(', ')})` : ''}`)
  const mvt = [['Tassements différentiels', 'tassements des sols'], ['Glissement de terrain', 'glissement de terrain'], ['Eboulement ou chutes de pierres et de blocs', 'chutes de pierres'], ['Affaissements et effondrements d\'origine naturelle (cavités souterraines)', 'cavités souterraines'], ['Affaissements et effondrements d\'origine anthropique (anciennes carrières souterraines, hors mines)', 'anciennes carrières'], ['Recul du trait de côte et de falaises', 'recul du trait de côte'], ['Avancée dunaire', 'avancée des dunes']].filter(([l]) => has(l)).map(x => x[1])
  if (has('Mouvement de terrain') || mvt.length) out.push(`mouvements de terrain${mvt.length ? ` (${mvt.join(', ')})` : ''}`)
  for (const [l, t] of [['Tempête et grains (vent)', 'tempête'], ['Neige et pluies verglaçantes', 'neige et verglas'], ['Grêle', 'grêle'], ['Feu de forêt', 'feu de forêt'], ['Avalanche', 'avalanche'], ['Radon', 'radon']]) if (has(l)) out.push(t)
  return out
}
function moisMax(t) { let i = 0; for (let k = 1; k < 12; k++) if (t[k] > t[i]) i = k; return i }
function moisMin(t) { let i = 0; for (let k = 1; k < 12; k++) if (t[k] < t[i]) i = k; return i }

function barres(t, unite, titre) {
  const max = Math.max(...t.slice(0, 12))
  const cols = t.slice(0, 12).map((x, i) => `<div class="rl-col" title="${MOIS[i]} : ${nb(x)} ${unite}"><span class="rl-bar" style="height:${Math.max(4, Math.round(x / max * 100))}%"></span><span class="rl-m">${MOIS3[i]}</span></div>`).join('')
  return `<div class="rl-chart" role="img" aria-label="${esc(titre)}"><p class="rl-ct">${esc(titre)}</p><div class="rl-cols">${cols}</div></div>`
}

function contenu(slug, metier, v) {
  const A = a(v.nom)
  const cartes = [], phrases = [], sources = []
  let chart = ''
  const cg = v.climat?.gel, ci = v.climat?.insol
  if (metier === 'menage') {
    if (v.eau) { cartes.push(carteEau(v)); phrases.push(phraseEau(v, metier)); sources.push(SRC.eau(v)) }
    if (cg) {
      const m = moisMax(cg.pluie)
      cartes.push(carte('umbrella', `${nb(cg.pluie[12])} jours`, `de pluie par an (au moins 1 mm), ${nb(cg.pluie[m], 1)} jours en ${MOIS[m]}, le mois le plus pluvieux`))
      phrases.push(`En ${MOIS[m]}, les voyageurs rentrent plus souvent mouillés : un tapis d’entrée, un égouttoir à parapluie et un passage de serpillière sur l’entrée à chaque ménage gardent le logement propre.`)
      sources.push(SRC.meteo(cg))
    }
  }
  if (metier === 'photographe') {
    if (ci && cg) {
      const top = ci.insol.slice(0, 12).map((x, i) => [x, i]).sort((p, q) => q[0] - p[0]).slice(0, 3).map(p => p[1]).sort((p, q) => p - q)
      const mn = moisMin(ci.insol)
      cartes.push(carte('sun', `${nb(ci.insol[12])} h`, `de soleil par an, de ${nb(ci.insol[mn])} h en ${MOIS[mn]} à ${nb(ci.insol[moisMax(ci.insol)])} h en ${MOIS[moisMax(ci.insol)]}`))
      cartes.push(carte('umbrella', `${nb(cg.pluie[12])} jours`, `de pluie par an (au moins 1 mm), ${nb(Math.min(...cg.pluie.slice(0, 12)), 1)} jours en ${MOIS[moisMin(cg.pluie)]}, le mois le plus sec`))
      chart = barres(ci.insol, 'heures de soleil', `Heures de soleil par mois ${A} (station ${station(ci.station)})`)
      phrases.push(`Pour les photos d’extérieur (façade, terrasse, vue), les mois les plus lumineux sont ${top.map(i => MOIS[i]).join(', ').replace(/, ([^,]*)$/, ' et $1')}. En ${MOIS[mn]}, avec ${nb(ci.insol[mn])} heures de soleil sur le mois, mieux vaut caler la séance en milieu de journée et soigner l’éclairage intérieur.`)
      sources.push(SRC.meteo(ci))
      if (cg.num !== ci.num) sources.push(SRC.meteo(cg))
    } else if (cg) {
      const sec = moisMin(cg.pluie)
      cartes.push(carte('umbrella', `${nb(cg.pluie[12])} jours`, `de pluie par an (au moins 1 mm), ${nb(cg.pluie[sec], 1)} jours en ${MOIS[sec]}, le mois le plus sec`))
      chart = barres(cg.pluie, 'jours de pluie', `Jours de pluie par mois ${A} (station ${station(cg.station)})`)
      phrases.push(`Pour les photos d’extérieur, ${MOIS[sec]} est le mois où le risque de pluie est le plus faible. Prévois toujours une date de repli.`)
      sources.push(SRC.meteo(cg))
    }
  }
  if (metier === 'depannage') {
    if (v.eau) { cartes.push(carteEau(v)); phrases.push(phraseEau(v, metier)); sources.push(SRC.eau(v)) }
    if (cg) {
      const g = cg.gel[12]
      cartes.push(carte('snowflake', `${nb(g, g < 10 ? 1 : 0)} jours`, `de gel par an en moyenne (température minimale à 0 °C ou moins)`))
      phrases.push(g >= 20
        ? `Avec ${nb(g)} jours de gel par an, un logement vide en hiver risque les canalisations gelées : garde un chauffage en mode hors gel, protège le compteur d’eau et coupe l’eau entre deux séjours longs.`
        : g >= 5
          ? `Le gel reste occasionnel (${nb(g, 1)} jours par an) : entre deux séjours en hiver, un chauffage en mode hors gel suffit à protéger les canalisations.`
          : `Le gel est rare (${nb(g, 1)} jour${g >= 2 ? 's' : ''} par an en moyenne) : le risque de canalisations gelées est faible, mais un compteur d’eau extérieur mérite d’être protégé.`)
      sources.push(SRC.meteo(cg))
    }
    const r = v.risques
    if (r && r.catnat) {
      // Les « chocs mécaniques liés à l'action des vagues » accompagnent souvent un arrêté
      // inondation, même loin de la mer (tempête de 1999) : on ne les met pas en avant.
      const types = Object.entries(r.types).filter(([t]) => !/Vagues|Divers/.test(t)).sort((p, q) => q[1] - p[1])
      const lib = t => t.replace('Inondations et/ou Coulées de Boue', 'inondations et coulées de boue').replace('Inondations Remontée Nappe', 'remontées de nappe').replace("Chocs Mécaniques liés à l'action des Vagues", 'chocs des vagues').toLowerCase()
      cartes.push(carte('warning', `${nb(r.catnat)}`, `arrêtés de catastrophe naturelle pour la commune, surtout : ${types.slice(0, 2).map(([t, n]) => `${lib(t)} (${n})`).join(', ')}`))
      const inond = types.some(([t]) => /Inondation/.test(t)), sech = types.some(([t]) => /Sécheresse/.test(t))
      phrases.push(`${inond ? 'Les inondations reviennent dans l’histoire de la commune : un artisan capable d’intervenir vite sur un dégât des eaux (pompage, séchage, électricité) est précieux. ' : ''}${sech ? 'Les arrêtés « sécheresse » signalent des sols argileux qui bougent : des fissures sur les murs ou des portes qui frottent méritent l’avis d’un pro. ' : ''}En cas de sinistre, garde les photos et la facture de l’artisan pour ton assurance.`)
      sources.push(SRC.geo())
    }
    // Zone de sismicité (zonage réglementaire, de 1 très faible à 5 forte) et risques naturels recensés
    if (r?.sismique) {
      const [z, l] = r.sismique.split(' - ')
      const libz = { 'TRES FAIBLE': 'très faible', FAIBLE: 'faible', MODEREE: 'modérée', MOYENNE: 'moyenne', FORTE: 'forte' }[l] || l.toLowerCase()
      cartes.push(carte('house-line', `Zone ${z}`, `de sismicité, ${libz}, sur une échelle de 1 (très faible) à 5 (forte)`))
      if (!sources.includes(SRC.geo())) sources.push(SRC.geo())
    }
    const nat = risquesNaturels(r?.liste || [])
    if (nat.length) {
      const conseils = []
      if (r.liste.includes('Radon')) conseils.push('Le radon, un gaz naturel venu du sol, s’accumule dans les pièces mal aérées : une ventilation entretenue (VMC, grilles d’aération) compte, surtout en rez-de-chaussée.')
      if (r.liste.includes('Par submersion marine') || r.liste.includes('Recul du trait de côte et de falaises')) conseils.push('Près du littoral, garde le numéro d’un artisan disponible après une tempête (volets, toiture, infiltrations).')
      if (r.liste.includes('Feu de forêt')) conseils.push('Avec le risque de feu de forêt, le débroussaillage autour d’une maison peut être imposé : renseigne-toi en mairie.')
      phrases.push(`Risques naturels recensés pour la commune : ${nat.join(', ')}. ${conseils.join(' ')}`.trim())
      if (!sources.includes(SRC.geo())) sources.push(SRC.geo())
    }
  }
  if (!cartes.length) return null
  const titres = {
    menage: [`L’eau et la météo ${A}`, `ce qui change pour le ménage`],
    photographe: [`La lumière ${A}`, `quand faire les photos`],
    depannage: [`L’eau, le gel et les risques ${A}`, `ce qui use un logement`],
  }
  if (metier === 'photographe' && !ci) titres.photographe = [`La météo ${A}`, `quand faire les photos`]
  const [t1, t2] = titres[metier]
  return `<!-- REPERES:START --><div class="rl-wrap"><section class="rl"><h2>${esc(t1)} : <em>${esc(t2)}</em></h2>
<p>Des chiffres publics et officiels, propres ${esc(A)}, pour préparer ton logement.</p>
<div class="rl-cards">${cartes.join('')}</div>${chart}
<ul class="rl-list">${phrases.map(p => `<li><i class="ph-bold ph-check-circle"></i><span>${esc(p)}</span></li>`).join('')}</ul>
<p class="rl-src">Relevé en ${esc(MOIS[Number(DATA.releve.slice(5, 7)) - 1])} ${esc(DATA.releve.slice(0, 4))}. Sources : ${sources.join(' · ')}.</p></section></div><style>${CSS}</style><!-- REPERES:END -->
`
}

const CSS = '.rl-wrap{max-width:1100px;margin:0 auto;padding:clamp(28px,4vw,48px) clamp(16px,5vw,48px) 0}main .rl-wrap{padding-left:0;padding-right:0}'
  + '.rl-wrap .rl{margin:0;padding:0}.rl-wrap h2{font-family:Fraunces,Fraunces Fallback,serif;font-weight:400;font-size:clamp(22px,2.6vw,30px);color:var(--td,#0F1A0D);margin:0 0 6px;line-height:1.2}.rl-wrap h2 em{color:var(--g,#004C3F);font-style:italic}'
  + '.rl-wrap .rl>p{color:var(--tm,#4a5a4f);font-size:14.5px;line-height:1.6;margin:0 0 16px;max-width:760px}'
  + '.rl-cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,220px),1fr));gap:12px}.rl-card{background:#fff;border:1px solid rgba(0,76,63,.1);border-radius:14px;padding:16px 18px;min-width:0}'
  + '.rl-card h3{font-family:Fraunces,Fraunces Fallback,serif;font-size:24px;font-weight:400;color:var(--td,#0F1A0D);margin:0 0 6px;display:flex;align-items:center;gap:8px}.rl-card h3 i{color:var(--g,#004C3F)}.rl-card p{margin:0;color:var(--tm,#4a5a4f);font-size:13.5px;line-height:1.55}'
  + '.rl-chart{background:#fff;border:1px solid rgba(0,76,63,.1);border-radius:14px;padding:16px 18px;margin-top:12px}.rl-ct{font-size:13px;font-weight:600;color:var(--td,#0F1A0D);margin:0 0 10px}'
  + '.rl-cols{display:grid;grid-template-columns:repeat(12,minmax(0,1fr));gap:6px;height:120px;align-items:end}.rl-col{display:flex;flex-direction:column;align-items:center;justify-content:flex-end;height:100%;gap:4px;min-width:0}'
  + '.rl-bar{display:block;width:100%;max-width:34px;background:var(--g,#004C3F);opacity:.85;border-radius:5px 5px 2px 2px}.rl-m{font-size:11.5px;color:var(--tl,#7a877e);line-height:1}'
  + '.rl-list{list-style:none;padding:0;margin:16px 0 0;max-width:820px;display:grid;gap:10px}.rl-list li{display:flex;gap:10px;align-items:flex-start;color:var(--td,#0F1A0D);font-size:14.5px;line-height:1.6}.rl-list li i{color:var(--g,#004C3F);margin-top:4px;flex:none}'
  + '.rl-src{font-size:12px!important;color:var(--tl,#7a877e)!important;margin:20px 0 0!important;line-height:1.6!important}.rl-src a{color:inherit}'

const RE = /<!-- REPERES:START -->[\s\S]*?<!-- REPERES:END -->\n?/
let ecrites = 0, poses = 0
const ecarts = []
for (const [slug, v] of Object.entries(DATA.villes)) {
  for (const metier of ['menage', 'photographe', 'depannage']) {
    const file = path.join(ROOT, `${metier}-lcd-${slug}`, 'index.html')
    if (!fs.existsSync(file)) continue
    const html = fs.readFileSync(file, 'utf8')
    const b = contenu(slug, metier, v)
    const sans = html.replace(RE, '')
    let out = sans
    if (b) {
      if (!sans.includes('<!-- CHIFFRES-VILLE:START -->')) throw new Error(`Point d'insertion introuvable : ${metier}-lcd-${slug}`)
      out = sans.replace('<!-- CHIFFRES-VILLE:START -->', b + '<!-- CHIFFRES-VILLE:START -->')
      poses++
    }
    if (out === html) continue
    if (CHECK) ecarts.push(`${metier}-lcd-${slug}`)
    else { fs.writeFileSync(file, out); ecrites++ }
  }
}
if (CHECK && ecarts.length) { console.error(`Repères locaux à mettre à jour : ${ecarts.slice(0, 10).join(', ')}${ecarts.length > 10 ? '…' : ''} (node scripts/inject-reperes-locaux.mjs)`); process.exit(1) }
console.log(`Repères locaux : ${poses} pages, ${ecrites} écrites`)
