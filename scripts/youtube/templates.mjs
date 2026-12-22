// Écrans des vidéos longues YouTube (1920 x 1080), 22/12/2026.
//
// Une vidéo = un fichier data/youtube/videos/<slug>.json : des scènes, chacune
// avec ses phrases (`dit`) et son type d'écran. La voix (voix.py) donne le
// début exact de chaque phrase ; un élément qui porte data-a="n" apparaît
// quand la phrase n de sa scène commence. Rien n'est minuté à la main.
//
// Le fil rouge : la barre d'argent en bas d'écran, qui traverse les scènes et
// se fait couper sous les yeux du spectateur. Elle est hors des scènes.
//
// Page pilotée par window.aller(t) : même t, même image (rendu en parallèle).
import { fr, assertNoBlank } from '../social/templates.mjs'

const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
const riche = s => esc(fr(s)).replace(/\*([^*]+)\*/g, '<em>$1</em>')
const nb = (v, d = 0) => Number(v).toLocaleString('fr-FR', { minimumFractionDigits: d, maximumFractionDigits: d })
export const TYPES_SCENE = ['accroche', 'fiche', 'coupe', 'etapes', 'resultat', 'comparaison', 'formule', 'points', 'fin']

const CSS = `
@import url('/fonts/site-fonts.css');
*{box-sizing:border-box;margin:0;padding:0}
html,body{width:1920px;height:1080px;overflow:hidden;background:#F6F5F1}
body{font-family:'Outfit','Outfit Fallback',sans-serif;-webkit-font-smoothing:antialiased;color:#0E1A14;font-variant-numeric:tabular-nums}
.sc{position:absolute;inset:0;visibility:hidden;background:#F6F5F1}
.sc.vert{background:#004C3F;color:#F6F5F1}
.sc .in{position:absolute;left:130px;right:130px;top:150px;bottom:150px;display:flex;flex-direction:column;justify-content:center;gap:52px}
.sc.barre .in{bottom:356px;top:140px}
.haut{position:absolute;left:130px;right:130px;top:64px;display:flex;justify-content:space-between;align-items:center}
.haut img{height:40px}.haut span{font-size:28px;font-weight:400;opacity:.62}
h2{font-size:104px;line-height:1.04;font-weight:600;letter-spacing:-3.2px;max-width:1500px;text-wrap:balance}
em{font-style:normal;background:linear-gradient(transparent 20%,#F2BE3D 20%,#F2BE3D 96%,transparent 96%);color:#0E1A14;padding:0 .12em;margin:0 -.04em;box-decoration-break:clone;-webkit-box-decoration-break:clone}
.src{position:absolute;left:130px;bottom:56px;font-size:26px;opacity:.66}
.sc.barre .src{bottom:318px}
.gros{display:flex;align-items:flex-end;gap:90px}
.gros small,.lab{display:block;font-size:40px;font-weight:300;line-height:1.3}
.enorme{font-size:400px;font-weight:600;letter-spacing:-2px;line-height:.82}
.enorme u{text-decoration:none;font-size:.5em;letter-spacing:-6px;margin-left:.12em;vertical-align:.42em}
.jaune{color:#F2BE3D}
.bascule{position:relative;height:62px;font-size:52px!important}.bascule span{position:absolute;left:0;top:0;white-space:nowrap}
.photo{position:absolute;right:-130px;top:-150px;bottom:-150px;width:860px;background-size:cover;background-position:center;clip-path:polygon(22% 0,100% 0,100% 100%,0 100%)}
.suite{display:flex;flex-direction:column;gap:22px;font-size:40px;font-weight:400}
.suite span{display:flex;align-items:center;gap:20px}
.suite span::before{content:'';width:18px;height:18px;border-radius:4px;background:#F2BE3D}
.lg{font-size:52px;font-weight:300}
.lg>div{display:flex;justify-content:space-between;gap:60px;padding:26px 0;border-bottom:2px solid rgba(14,26,20,.14)}
.lg>div b{font-weight:500}
.lg .fort{font-weight:600}.lg .fort b{font-weight:600}
.lg .tot{border-bottom:0;font-weight:600;font-size:64px}.lg .tot b{font-weight:600}
.lg.pt{font-size:42px}.lg.pt>div{padding:13px 0}.lg.pt .tot{font-size:50px;padding-bottom:0}
.sejour{display:grid;grid-template-columns:680px 1fr;gap:110px;align-items:center}
.sejour .note{font-size:36px;font-weight:300;line-height:1.4;margin-top:34px}
.calc{display:flex;align-items:flex-start;gap:56px}
.calc .op{font-size:110px;font-weight:300;line-height:170px;opacity:.6}
.calc .v b{display:block;font-size:170px;line-height:1;font-weight:600;letter-spacing:-4px}
.calc .v span{display:block;font-size:38px;font-weight:300;margin-top:18px}
.calc .v.fort b{color:#004C3F}
.cmp{display:flex;flex-direction:column;gap:34px}
.cmp .r{display:grid;grid-template-columns:470px 1fr;align-items:center;gap:40px;font-size:42px;font-weight:400;line-height:1.2}
.cmp .t{height:150px;display:flex;align-items:center;gap:34px}
.cmp .t i{display:block;height:100%;border-radius:14px;background:#C9CEC6;transform-origin:0 50%}
.cmp .t.ap i{background:#004C3F}
.cmp .t b{font-size:104px;font-weight:600;letter-spacing:-3px;white-space:nowrap}
.cmp .t b small{font-size:38px;font-weight:300;letter-spacing:0;margin-left:14px}
.form{display:flex;align-items:flex-start;gap:50px}
.form .op{font-size:110px;font-weight:300;line-height:160px;opacity:.6}
.form .v b{display:block;font-size:156px;line-height:1;font-weight:600;letter-spacing:-3px;white-space:nowrap}
.form .v span{display:block;font-size:38px;font-weight:300;margin-top:20px}
.form .v:last-child b{color:#004C3F}
.pts{font-size:58px;font-weight:400;display:flex;flex-direction:column}
.pts div{display:flex;align-items:center;gap:34px;padding:28px 0;border-top:2px solid rgba(14,26,20,.14)}
.pts div::before{content:'';width:24px;height:24px;border-radius:6px;background:#F2BE3D;flex:none}
.mention{align-self:flex-start;font-size:38px;font-weight:500;background:#0E1A14;color:#F6F5F1;border-radius:14px;padding:20px 32px}
.abs{display:flex;gap:26px;align-items:center;font-size:38px;font-weight:300}
.abs b{font-weight:500;border:2px dashed rgba(246,245,241,.55);border-radius:14px;padding:14px 26px}
.bouton{align-self:flex-start;background:#F2BE3D;color:#0E1A14;font-weight:600;font-size:46px;border-radius:18px;padding:30px 48px}
.quest{font-size:56px;font-weight:300}
.sc.vert h2{font-size:124px}
/* Barre d'argent */
#barre{position:absolute;left:130px;width:1660px;bottom:72px;height:200px;visibility:hidden}
#barre .ruban{position:absolute;left:0;right:0;top:70px;height:112px}
#barre .seg{position:absolute;top:0;height:100%;display:flex;flex-direction:column;justify-content:center;padding:0 22px;overflow:hidden;white-space:nowrap;border-radius:14px}
#barre .seg.reste{background:#004C3F;color:#F6F5F1}
.vert-actif #barre .seg.reste{background:#F2BE3D;color:#0E1A14}
#barre .seg.cp{background:#F2BE3D;color:#0E1A14;font-size:25px;line-height:1.2;padding:0 18px}
#barre .seg.cp b{font-size:34px;font-weight:600}
#barre .seg.vide{background:none;border:3px dashed rgba(14,26,20,.28);color:inherit}
.vert-actif #barre .seg.cp{background:none;border:3px dashed rgba(246,245,241,.5);color:#F6F5F1}
#barre .tete{position:absolute;left:0;top:0;font-size:36px;font-weight:400}
#barre .tete b{font-weight:600}
.vert-actif #barre{color:#F6F5F1}
#prog{position:absolute;left:0;bottom:0;height:8px;background:#F2BE3D;width:0}
`

// Version verticale (extrait en Short, 1080 x 1920) : mêmes écrans empilés, zones
// des boutons YouTube laissées libres (droite et bas), sous-titres incrustés.
const CSS_SHORT = `
html,body{width:1080px;height:1920px}
.sc .in{left:80px;right:80px;top:250px;bottom:760px;gap:44px}.sc.barre .in{top:250px;bottom:820px}
.sc.accroche .in,.sc.fin .in{bottom:700px}
.haut{left:80px;right:80px;top:130px}.haut span{display:none}.haut img{height:54px}
h2,.sc.vert h2{font-size:104px}.photo{display:none}
.gros{flex-direction:column;align-items:flex-start;gap:40px}.enorme{font-size:430px}
.suite{font-size:50px}
.lg.pt{font-size:44px}.lg.pt>div{padding:26px 0;gap:30px;line-height:1.2}.lg.pt>div b{white-space:nowrap}.lg.pt .tot{font-size:60px}
.src,.sc.barre .src{left:80px;right:80px;bottom:300px;font-size:27px;line-height:1.35}
#barre{left:80px;width:920px;bottom:570px}#barre .seg.cp{font-size:21px;padding:0 10px}#barre .seg.cp b{font-size:26px}
.bouton{font-size:46px}.quest{font-size:58px;line-height:1.25}
#st{position:absolute;left:80px;right:80px;bottom:400px;z-index:8;display:flex;justify-content:center}
#st span{background:#0E1A14;color:#fff;font-size:52px;font-weight:600;line-height:1.2;text-align:center;padding:16px 28px;border-radius:16px;text-wrap:balance}
#prog{display:none}
`

/** Groupes de mots des sous-titres incrustés : 26 caractères au plus, calés au prorata de la phrase. */
export function groupes(temps) {
  const out = []
  for (const sc of temps.scenes) for (const p of sc.phrases) {
    // Groupes de longueurs proches : jamais un mot seul en fin de phrase
    const cible = p.texte.length / Math.ceil(p.texte.length / 25), g = ['']
    for (const m of p.texte.split(' ')) g.at(-1).length + m.length / 2 > cible && g.length < Math.ceil(p.texte.length / 25) ? g.push(m) : g[g.length - 1] = (g.at(-1) + ' ' + m).trim()
    let t = p.debut
    for (const x of g) { const f = t + (p.fin - p.debut) * x.length / g.join('').length; out.push([+t.toFixed(2), +f.toFixed(2), fr(x.replace(/[:,]$/, ''))]); t = f }
  }
  return out
}

const a = (n, fx = 'monte', plus = 0) => `data-a="${n}" data-fx="${fx}" data-plus="${plus}"`

const CORPS = {
  accroche: s => `${s.photo ? `<div class="photo" style="background-image:url('${esc(s.photo)}')"></div>` : ''}<div class="gros"><div ${a(0)}><small class="bascule"><span data-part="1">${riche(s.avant_label)}</span><span ${a(1, 'monte', 0.5)}>${riche(s.apres_label)}</span></small><div class="enorme" style="margin-top:36px"><span data-compte="${s.de},${s.vers}" data-au="1">${s.de}</span><u>${esc(s.unite)}</u></div></div></div>
    <div class="suite">${s.suite.map((x, k) => `<span ${a(2, 'monte', k * 1.5)}>${riche(x)}</span>`).join('')}</div>`,
  fiche: s => `<div class="sejour"><div><h2 ${a(0)}>${riche(s.titre)}</h2><p class="note" ${a(s.beats?.[3] ?? 3)}>${riche(s.note)}</p></div>
    <div class="lg">${s.lignes.map(([n, v], k) => `<div ${a(s.beats?.[k] ?? 1, 'monte', k * 1.3)}><span>${riche(n)}</span><b>${riche(v)}</b></div>`).join('')}<div class="tot" ${a(s.beats?.[2] ?? 2)}><span>${riche(s.total[0])}</span><b>${riche(s.total[1])}</b></div></div></div>`,
  coupe: s => `<h2 ${a(0)}>${riche(s.titre)}</h2><div class="calc">${s.calcul.map(c => `${c.op ? `<div class="op" ${a(c.a)}>${esc(c.op)}</div>` : ''}<div class="v${c.fort ? ' fort' : ''}" ${a(c.a)}><b>${riche(c.grand)}</b><span>${riche(c.petit)}</span></div>`).join('')}</div>`,
  etapes: s => `<h2 style="font-size:80px;margin-bottom:-22px" ${a(0)}>${riche(s.titre)}</h2><div class="lg pt">${s.etapes.map(e => `<div class="${e.total ? 'tot' : e.fort ? 'fort' : ''}" ${a(e.a)}><span>${riche(e.nom)}</span><b>${riche(e.val)}</b></div>`).join('')}</div>`,
  resultat: s => `<div class="gros"><div ${a(0)}><div class="enorme jaune" style="font-size:330px"><span data-compte="0,${s.valeur},${s.decimales ?? 0}" data-au="0">0</span><u>${esc(s.unite)}</u></div></div><div class="lab" style="font-size:52px;padding-bottom:10px"><span ${a(0, 'monte', 0.8)} style="display:block">${riche(s.label)}</span><b style="display:block;font-weight:600;font-size:84px;letter-spacing:-2px" ${a(1)}>${riche(s.puis)}</b></div></div>
    <div class="abs" ${a(2)}><span>Pas encore compté :</span>${s.absents.map((x, k) => `<b ${a(2, 'monte', 0.7 + k * 0.7)}>${riche(x)}</b>`).join('')}</div>`,
  comparaison: s => {
    const max = Math.max(s.avant[1], s.apres[1]), l = v => Math.round(700 * v / max)
    const d = s.decimales ?? 0
    const ligne = ([n, v], n2, ap) => `<div class="r" ${a(n2)}><span>${riche(n)}</span><div class="t${ap ? ' ap' : ''}"><i data-a="${n2}" data-fx="large" data-plus="0.2" style="width:${l(v)}px"></i><b><span data-compte="0,${v},${Number.isInteger(v) ? 0 : d}" data-au="${n2}">0</span><small>${riche(s.unite)}</small></b></div></div>`
    return `<h2 ${a(0)}>${riche(s.titre)}</h2><div class="cmp">${ligne(s.avant, 1, false)}${ligne(s.apres, 2, true)}</div><p class="lab" style="font-size:42px" ${a(3)}>${riche(s.legende)}</p>`
  },
  formule: s => `<h2 ${a(0)}>${riche(s.titre)}</h2><div class="form">${s.formule.map((f, k) => f.length === 1 ? `<div class="op" ${a(k < 3 ? 1 : 2, 'monte', k < 3 ? 1.4 : 0.6)}>${esc(f[0])}</div>` : `<div class="v" ${a(k < 3 ? 1 : 2, 'monte', k === 0 ? 0 : k < 3 ? 1.9 : 1.4)}><b>${riche(f[0])}</b><span>${riche(f[1])}</span></div>`).join('')}</div>`,
  points: s => `<h2 ${a(0)}>${riche(s.titre)}</h2><div class="pts">${s.points.map(p => `<div ${a(p.a, 'monte', p.a === 0 ? 1.4 : 0)}>${riche(p.t)}</div>`).join('')}</div>${s.mention ? `<p class="mention" ${a(s.mention_a)}>${riche(s.mention)}</p>` : ''}`,
  fin: s => `<h2 ${a(0)}>${riche(s.titre)}</h2><div class="bouton" ${a(1)}>${riche(s.bouton)}</div><p class="quest" ${a(2)}>${riche(s.question)}</p>`,
}

/** Page complète de la vidéo, à partir du fichier et des temps de la voix. */
export function pageVideo(v, temps) {
  for (const s of v.scenes) if (!TYPES_SCENE.includes(s.type)) throw new Error(`Type de scène inconnu : ${s.type}`)
  const scenes = v.scenes.map((s, i) => `<section class="sc ${s.type} ${s.fond === 'vert' ? 'vert' : ''} ${s.barre !== undefined ? 'barre' : ''}" data-i="${i}">
<div class="haut"${s.photo ? ' style="right:auto"' : ''}><img src="/marque/guidhote-logo-${s.fond === 'vert' ? 'blanc' : 'clair'}.svg" alt="">${s.photo ? '' : `<span>${riche(s.chapitre)}</span>`}</div>
<div class="in">${CORPS[s.type](s)}</div>${s.source ? `<p class="src" ${a(1)}>Source : ${riche(s.source)}</p>` : s.precision ? `<p class="src" ${a(1)}>${riche(s.precision)}</p>` : ''}</section>`).join('')
  const b = v.barre
  const barre = b ? `<div id="barre"><div class="tete">Il reste <b><span id="reste"></span> ${esc(b.unite)}</b></div><div class="ruban"><div class="seg reste" id="segreste"></div>${b.coupes.map((c, k) => `<div class="seg cp" data-k="${k}"><span>${riche(c.nom)}</span><b>${nb(c.montant, Number.isInteger(c.montant) ? 0 : 2)} ${esc(b.unite)}</b></div>`).join('')}</div></div>` : ''
  const court = v.format === 'short'
  const donnees = JSON.stringify({ temps, largeur: court ? 920 : 1660, sous: court ? groupes(temps) : null, barre: b ?? null, scenes: v.scenes.map(s => ({ barre: s.barre, coupe_au: s.coupe_au, deja: s.deja, vert: s.fond === 'vert' })) })
  // Contrôle des champs manquants sur les écrans seuls : le script contient « undefined »
  assertNoBlank(scenes + barre)
  return `<!doctype html><html lang="fr"><head><meta charset="utf-8"><style>${CSS}${court ? CSS_SHORT : ''}</style></head><body><div id="scene">${scenes}${barre}${court ? '<div id="st"><span></span></div>' : ''}<div id="prog"></div></div>
<script id="d" type="application/json">${donnees.replace(/</g, '\\u003c')}</script><script>(${moteur.toString()})()</script></body></html>`
}

// Exécuté dans la page
function moteur() {
  const D = JSON.parse(document.getElementById('d').textContent)
  const S = [...document.querySelectorAll('.sc')], racine = document.getElementById('scene')
  const borne = x => Math.max(0, Math.min(1, x)), doux = x => 1 - Math.pow(1 - borne(x), 4)
  const fmt = (v, d) => v.toLocaleString('fr-FR', { minimumFractionDigits: d, maximumFractionDigits: d })
  const quand = (i, n) => { const p = D.temps.scenes[i].phrases; return p[Math.min(n, p.length - 1)].debut }
  const el = S.map((s, i) => [...s.querySelectorAll('[data-a]')].map(e => ({ e, fx: e.dataset.fx, t: quand(i, +e.dataset.a) + (+e.dataset.plus || 0) - 0.12 })))
  const cpt = S.map((s, i) => [...s.querySelectorAll('[data-compte]')].map(e => { const [de, a, d = 0] = e.dataset.compte.split(',').map(Number); return { e, de, a, d, t: quand(i, +e.dataset.au) + 0.25 } }))
  const barre = document.getElementById('barre'), L = D.largeur, G = 10
  const coupes = D.barre ? D.barre.coupes.map((c, k) => { const i = D.scenes.findIndex(s => s.barre === k + 1 && s.coupe_au !== undefined); if (i >= 0) return quand(i, D.scenes[i].coupe_au) + 0.15
    const j = D.scenes.findIndex(s => s.deja > k); return j < 0 ? 1e9 : D.temps.scenes[j].debut + 0.6 + k * 0.8 }) : []
  const T0 = 0.5
  window.aller = t => {
    let i = D.temps.scenes.findIndex(s => t < s.fin); if (i < 0) i = S.length - 1
    const debut = D.temps.scenes[i].debut
    S.forEach((s, k) => {
      const vu = k === i || (k === i - 1 && t - debut < T0)
      s.style.visibility = vu ? 'visible' : 'hidden'
      if (!vu) return
      s.style.zIndex = k === i ? 2 : 1
      // Passage d'une scène à l'autre : la nouvelle recouvre l'ancienne par la droite
      s.style.clipPath = k === i && i > 0 && t - debut < T0 ? `inset(0 0 0 ${(100 * (1 - doux((t - debut) / T0))).toFixed(2)}%)` : 'none'
      for (const { e, fx, t: q } of el[k]) {
        const p = doux((t - q) / 0.6)
        if (fx === 'large') e.style.transform = `scaleX(${doux((t - q) / 1.1).toFixed(4)})`
        else { e.style.opacity = p.toFixed(3); e.style.transform = `translateY(${((1 - p) * 34).toFixed(1)}px)` }
      }
      for (const e of s.querySelectorAll('[data-part]')) e.style.opacity = (1 - doux((t - quand(k, +e.dataset.part) - 0.15) / 0.4)).toFixed(3)
      for (const e of s.querySelectorAll('.photo')) e.style.backgroundSize = `auto ${(104 + 8 * borne((t - D.temps.scenes[k].debut) / 14)).toFixed(2)}%`
      for (const c of cpt[k]) { const p = doux((t - c.t) / 1.4); c.e.textContent = fmt(p >= 1 ? c.a : c.de + (c.a - c.de) * p, p >= 1 || c.d ? c.d : 0) }
    })
    racine.classList.toggle('vert-actif', D.scenes[i].vert)
    if (barre) {
      const vue = D.scenes[i].barre !== undefined
      barre.style.visibility = vue ? 'visible' : 'hidden'; barre.style.zIndex = 5
      if (vue) {
        const premiere = D.scenes.findIndex(s => s.barre !== undefined)
        const intro = i === premiere && !D.scenes[i].deja ? doux((t - quand(i, D.temps.scenes[i].phrases.length - 1) + 0.1) / 1) : 1
        barre.style.opacity = intro
        const U = L / D.barre.total
        let reste = D.barre.total
        const seg = [...barre.querySelectorAll('.cp')]
        // Les morceaux coupés s'empilent à droite, dans l'ordre
        let droite = 0
        coupes.forEach((q, k) => {
          const p = doux((t - q) / 0.9), m = D.barre.coupes[k].montant, w = m * U
          reste -= m * p
          const e = seg[k]
          e.style.opacity = p > 0 ? 1 : 0
          e.style.width = `${Math.max(0, w - G)}px`
          e.style.left = `${L - droite - w + G}px`
          const leve = p > 0 && p < 1 ? Math.sin(Math.PI * p) * 34 : 0
          e.style.transform = `translateY(${leve.toFixed(1)}px)`
          const passe = t - q > 2.2 && i > 0 && coupes.some((q2, k2) => k2 > k && t >= q2)
          e.classList.toggle('vide', passe && !D.scenes[i].vert)
          droite += w * (p > 0 ? 1 : 0)
        })
        document.getElementById('segreste').style.width = `${(reste * U * (i === premiere ? intro : 1)).toFixed(1)}px`
        const net = coupes.every(q => t < q || t - q > 0.9)
        document.getElementById('reste').textContent = fmt(reste, net && Math.abs(reste - Math.round(reste)) < 0.005 ? 0 : 2)
      }
    }
    if (D.sous) {
      const g = D.sous.find(x => t >= x[0] - 0.05 && t < x[1] + 0.12), z = document.querySelector('#st span')
      z.style.visibility = g ? 'visible' : 'hidden'; if (g) z.textContent = g[2]
    }
    const pg = document.getElementById('prog'); pg.style.width = `${(1920 * t / D.temps.duree).toFixed(1)}px`; pg.style.zIndex = 6
    return i
  }
  window.aller(0)
}

/** Miniature 1280 x 720 : trois éléments au plus, lisible à 160 px de large. */
export function pageMiniature(v, photo) {
  const m = v.miniature
  return assertNoBlank(`<!doctype html><html lang="fr"><head><meta charset="utf-8"><style>@import url('/fonts/site-fonts.css');
*{box-sizing:border-box;margin:0}body{width:1280px;height:720px;overflow:hidden;font-family:'Outfit',sans-serif;background:#004C3F;color:#fff;position:relative}
.ph{position:absolute;right:0;top:0;bottom:0;width:600px;background:url('${photo}') center/cover;clip-path:polygon(24% 0,100% 0,100% 100%,0 100%)}
.t{position:absolute;left:58px;top:50px;font-weight:600;letter-spacing:-3px;line-height:1}
.a{font-size:92px;position:relative;display:inline-block}.a::after{content:'';position:absolute;left:-8px;right:-8px;top:52%;height:12px;background:#F2BE3D;transform:rotate(-4deg)}
.g{font-size:330px;letter-spacing:-16px;line-height:.92;color:#F2BE3D;margin-top:26px}
.b{font-size:74px;letter-spacing:-2px;margin-top:22px}
img{position:absolute;right:34px;top:32px;height:44px;filter:drop-shadow(0 2px 10px rgba(0,0,0,.6))}</style></head><body>
<div class="ph"></div><div class="t"><div class="a">${esc(m.haut)}</div><div class="g">${esc(m.grand)}</div><div class="b">${esc(fr(m.bas))}</div></div><img src="/marque/guidhote-logo-blanc.svg" alt=""></body></html>`)
}

const mmss = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`
/** Chapitres pour la description : le premier à 0:00, trois au moins, 10 s chacun (règles de YouTube). */
export const chapitres = (v, temps) => v.scenes.map((s, i) => `${mmss(i ? temps.scenes[i].debut : 0)} ${fr(s.chapitre).replace(/\u00A0|\u202F/g, ' ')}`)

/** Sous-titres SRT, une phrase à la fois, coupée si elle dépasse 84 caractères. */
export function srt(temps) {
  const h = s => new Date(Math.round(s * 1000)).toISOString().slice(11, 23).replace('.', ',')
  const out = []
  for (const sc of temps.scenes) for (const p of sc.phrases) {
    const mots = p.texte.split(' '), lignes = ['']
    for (const m of mots) (lignes.at(-1) + ' ' + m).length > 84 ? lignes.push(m) : lignes[lignes.length - 1] = (lignes.at(-1) + ' ' + m).trim()
    const total = p.texte.length; let t = p.debut
    for (const l of lignes) { const f = Math.min(p.fin, t + (p.fin - p.debut) * l.length / total + 0.02); out.push(`${out.length + 1}\n${h(t)} --> ${h(f)}\n${l}\n`); t = f }
  }
  return out.join('\n')
}
