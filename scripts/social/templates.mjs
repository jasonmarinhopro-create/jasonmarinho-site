// Visuels des publications Facebook / Instagram de Guidhôte.
// Refonte du 19/12/2026 (Jason : « pas du tout moderne, ça ne fait pas
// sérieux ») : trois thèmes, choisis par le champ `theme` du fichier.
//   - editorial (par défaut) : clair, grotesque grasse, mot clé surligné en
//     jaune, listes numérotées sur filets, barre de progression ;
//   - carte : fond vert profond tramé, contenu dans une carte blanche façon
//     application (pastilles, lignes à icône) ;
//   - magazine : photo en haut, texte en bas, Fraunces, étiquette jaune.
// Couleurs : vert #004C3F, jaune du logo #F2BE3D, encre #0E1A14, blanc cassé
// #F6F5F1. Polices du site : Outfit (300 à 600) et Fraunces.
// Un même gabarit sert au carrousel et à la photo (1080 x 1350), aux scènes
// du Reel et aux stories (1080 x 1920). Spécification : data/social/CONSIGNES.md.

// carre : carrousel Facebook (mosaïque) et image seule LinkedIn, jamais rognés (formats.mjs)
export const SIZES = { feed: { w: 1080, h: 1350 }, carre: { w: 1350, h: 1350 }, reel: { w: 1080, h: 1920 } }
export const THEMES = ['editorial', 'carte', 'magazine']
export const themeOf = spec => (THEMES.includes(spec?.theme) ? spec.theme : 'editorial')

const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
// Typographie française (19/11/2026) : espace insécable avant ? ! ; : » et
// après «, entre un nombre et son unité, pour qu'aucun signe ne parte seul à
// la ligne (« C’est quoi le code Wi-Fi ? » coupé avant le » le 16/11).
export const fr = s => String(s ?? '')
  .replace(/«\s*/g, '«\u00A0').replace(/\s*»/g, '\u00A0»')
  .replace(/\s+([?!;])/g, '\u202F$1').replace(/\s+:/g, '\u00A0:')
  .replace(/(\d)\s+(€|%|h\b|min\b|km\b|m²|nuits?\b|jours?\b|ans?\b|mois\b|séjours?\b|écrans?\b)/g, '$1\u00A0$2')
  .replace(/(\d)\s+(\d{3})\b/g, '$1\u202F$2')
// *mot* : le mot qui compte (surligné, italique ou couleur selon le thème)
const EMPH = { editorial: s => `<mark>${s}</mark>`, carte: s => `<span class="g">${s}</span>`, magazine: s => `<i>${s}</i>` }
const richer = theme => s => esc(fr(s)).replace(/\*([^*]+)\*/g, (_, w) => EMPH[theme](w))
// Texte courant : le mot entre étoiles passe simplement en gras
const plain = s => esc(fr(s)).replace(/\*([^*]+)\*/g, '<b>$1</b>')

/** Numéro affiché sur chaque écran « point » (01, 02…), carrousel comme stories */
export function numberPoints(list) {
  const out = (list ?? []).map(s => ({ ...s }))
  let n = 0
  for (const s of out) if (s.type === 'point') s.num = String(++n).padStart(2, '0')
  return out
}

// Texte visible d'une page rendue : « undefined », « null » ou « NaN » veut dire
// qu'un champ manque (27/10/2026 : stories publiées avec « undefined » à la
// place du numéro). Le rendu refuse l'image plutôt que de la publier.
export function assertNoBlank(html) {
  const text = String(html).replace(/<style[\s\S]*?<\/style>/g, ' ').replace(/<[^>]+>/g, ' ')
  const m = text.match(/\b(undefined|null|NaN)\b/)
  if (m) throw new Error(`Visuel refusé : « ${m[1]} » apparaît dans le texte (champ manquant dans le fichier)`)
  return html
}

/** Diapositives complètes : numéros des points, fin ajoutée si absente. */
export function normalizeSlides(spec) {
  const slides = numberPoints(spec.slides)
  if (spec.format !== 'photo' && !slides.some(s => s.type === 'fin')) {
    slides.push({ type: 'fin', titre: spec.public === 'pros' ? 'Rejoins *l’annuaire*' : 'Tout est sur *le site*', texte: '', bouton: spec.reseau === 'linkedin' || spec.sansGlisse ? 'Lien en commentaire' : 'Lien en bio' })
  }
  return slides
}

// Sur fond jaune, le toit jaune du logo disparaît : variante au toit blanc
const LOGO = { blanc: '/marque/guidhote-logo-blanc.svg', clair: '/marque/guidhote-logo-clair.svg', jaune: '/scripts/social/marque/guidhote-logo-sur-jaune.svg' }
const ICON = { blanc: '/marque/guidhote-icone-blanc.svg', clair: '/marque/guidhote-icone-clair.svg' }
const url = p => `/${esc(String(p).replace(/^\/+/, ''))}`
const two = n => String(n).padStart(2, '0')

// Mise en page selon la taille : carrousel, scène de Reel (boutons d'Instagram
// à droite et légende en bas), story (barres en haut, champ de réponse en bas)
function frame(size, mode) {
  if (mode === 'story') return { w: size.w, h: size.h, pad: '230px 90px 300px', tall: true }
  // Grille du profil Instagram : couverture recadrée en 3:4, soit 240 px perdus en haut et en bas
  if (mode === 'reel') return { w: size.w, h: size.h, pad: '260px 150px 400px 90px', tall: true }
  return { w: size.w, h: size.h, pad: '72px 76px 64px', tall: false }
}

const BASE = ({ w, h }) => `
@import url('/fonts/site-fonts.css');
@import url('/fonts/phosphor-bold.css');
*{box-sizing:border-box;margin:0;padding:0}
html,body{width:${w}px;height:${h}px;overflow:hidden}
body{font-family:'Outfit','Outfit Fallback',sans-serif;-webkit-font-smoothing:antialiased;color:#0E1A14}
.s{position:relative;width:${w}px;height:${h}px;overflow:hidden;display:flex;flex-direction:column}
.s>*{position:relative;z-index:2}
.bg{position:absolute;inset:0;z-index:0;background-size:cover;background-position:center}
.bg::after{content:'';position:absolute;inset:0}
b{font-weight:600}
[data-in]{will-change:opacity,transform}
`

/* ------------------------------------------------------------------------ */
/* A. Éditorial                                                             */
/* ------------------------------------------------------------------------ */
const EDITORIAL_CSS = f => `
.s{background:#F6F5F1;color:#0E1A14;padding:${f.pad}}
.top{display:flex;justify-content:space-between;align-items:center}
.logo{height:${f.tall ? 52 : 46}px;width:auto;display:block}
.idx{font-size:24px;font-weight:500;letter-spacing:1px;opacity:.5;font-variant-numeric:tabular-nums}
.prog{display:flex;gap:8px;margin-top:34px}
.prog i{flex:1;height:5px;border-radius:5px;background:rgba(14,26,20,.1);overflow:hidden}
.prog i.on{background:#004C3F}
.prog i b{display:block;height:100%;width:0;background:#004C3F}
.body{flex:1;display:flex;flex-direction:column;justify-content:center;gap:${f.tall ? 46 : 40}px}
.kick{align-self:flex-start;font-size:${f.tall ? 28 : 24}px;font-weight:600;letter-spacing:3.5px;text-transform:uppercase;color:#004C3F;display:flex;align-items:center;gap:14px}
.kick::before{content:'';width:14px;height:14px;background:#F2BE3D;border-radius:3px;flex:none}
h1,h2{font-weight:600;line-height:1.02;letter-spacing:-3.5px}
h1{font-size:${f.tall ? 118 : 108}px}
h2{font-size:${f.tall ? 100 : 90}px}
mark{background:linear-gradient(transparent 58%,#F2BE3D 58%,#F2BE3D 92%,transparent 92%);color:inherit;padding:0 4px}
.sub{font-size:${f.tall ? 44 : 38}px;line-height:1.42;font-weight:300;max-width:880px}
.txt{font-size:${f.tall ? 48 : 42}px;line-height:1.45;font-weight:300;color:#2E3B33;max-width:900px}
.num{font-size:${f.tall ? 170 : 150}px;font-weight:600;letter-spacing:-6px;line-height:.85;color:#004C3F;font-variant-numeric:tabular-nums}
.num small{display:inline-block;width:18px;height:18px;margin-left:10px;background:#F2BE3D;border-radius:4px}
ol{list-style:none;border-top:2px solid rgba(14,26,20,.12)}
ol li{display:flex;gap:34px;align-items:baseline;padding:${f.tall ? 34 : 30}px 0;border-bottom:2px solid rgba(14,26,20,.12);font-size:${f.tall ? 48 : 42}px;line-height:1.3;font-weight:400}
ol li>span:first-child{font-size:${f.tall ? 30 : 26}px;font-weight:600;color:#004C3F;letter-spacing:1px;min-width:46px;font-variant-numeric:tabular-nums;flex:none}
.box{background:#fff;border:2px solid rgba(14,26,20,.08);border-radius:32px;padding:${f.tall ? '64px 58px' : '56px 54px'};display:flex;flex-direction:column;gap:30px;box-shadow:0 30px 60px rgba(14,26,20,.06)}
.box .ic{width:${f.tall ? 84 : 76}px;height:${f.tall ? 84 : 76}px;border-radius:22px;background:#F2BE3D;color:#0E1A14;display:grid;place-items:center;font-size:${f.tall ? 44 : 40}px}
.box h2{font-size:${f.tall ? 76 : 66}px;letter-spacing:-2.5px}
.box .txt{color:#2E3B33}
.stat{font-size:${f.tall ? 270 : 240}px;font-weight:600;letter-spacing:-10px;line-height:.9}
.stat small{display:block;width:120px;height:10px;background:#F2BE3D;margin-top:32px;border-radius:2px}
.lab{font-size:${f.tall ? 48 : 42}px;line-height:1.35;font-weight:300;max-width:880px}
.src{font-size:${f.tall ? 24 : 22}px;letter-spacing:1px;opacity:.6;text-transform:uppercase}
.dm{display:inline-flex;align-self:flex-start;align-items:center;gap:16px;background:#0E1A14;color:#F6F5F1;font-size:${f.tall ? 36 : 32}px;font-weight:500;padding:26px 38px;border-radius:999px}
.dm i{font-size:36px}
.cta{display:inline-flex;align-self:flex-start;align-items:center;gap:16px;background:#F2BE3D;color:#0E1A14;font-weight:600;font-size:${f.tall ? 42 : 38}px;padding:28px 44px;border-radius:999px}
.mono{width:${f.tall ? 150 : 130}px;height:${f.tall ? 150 : 130}px;object-fit:contain;align-self:flex-start}
.url{font-size:${f.tall ? 38 : 34}px;font-weight:500;letter-spacing:.5px;opacity:.85}
.foot{display:flex;justify-content:space-between;align-items:center;font-size:24px;font-weight:500;padding-top:28px;border-top:2px solid rgba(14,26,20,.12)}
.arrow{width:64px;height:64px;border-radius:50%;background:#0E1A14;color:#F6F5F1;display:grid;place-items:center;font-size:30px}
/* Fond photo */
.photo{color:#fff}
.photo .bg::after{background:linear-gradient(180deg,rgba(8,20,15,.55) 0%,rgba(8,20,15,.3) 26%,rgba(8,20,15,.72) 52%,rgba(8,20,15,.96) 100%)}
.photo h1,.photo h2,.photo .txt,.photo .sub,.photo li{text-shadow:0 2px 20px rgba(0,0,0,.5)}
.photo h1,.photo h2,.green h1,.green h2{line-height:1.12}
.photo .bg.soft::after{background:linear-gradient(180deg,rgba(8,20,15,.8) 0%,rgba(8,20,15,.74) 45%,rgba(8,20,15,.95) 100%)}
.photo .prog i{background:rgba(255,255,255,.3)}.photo .prog i.on,.photo .prog i b{background:#F2BE3D}
.photo .kick{color:#F2BE3D}.photo .kick::before{background:#fff}
.photo .txt,.photo .sub{color:rgba(255,255,255,.88)}
.photo .num{color:#F2BE3D}
.photo mark{background:linear-gradient(transparent 20%,#F2BE3D 20%,#F2BE3D 96%,transparent 96%);color:#0E1A14;padding:0 .1em;-webkit-box-decoration-break:clone;box-decoration-break:clone;text-shadow:none}
.photo ol,.photo ol li{border-color:rgba(255,255,255,.22)}.photo ol li>span:first-child{color:#F2BE3D}
.photo .foot{border-color:rgba(255,255,255,.25)}.photo .arrow{background:#F2BE3D;color:#0E1A14}
/* Fond vert */
.green{background:#004C3F;color:#fff}
.green .prog i{background:rgba(255,255,255,.2)}.green .prog i.on,.green .prog i b{background:#F2BE3D}
.green .kick{color:#F2BE3D}.green .kick::before{background:#fff}
.green .sub,.green .txt{color:rgba(255,255,255,.85)}
.green mark{background:linear-gradient(transparent 20%,#F2BE3D 20%,#F2BE3D 96%,transparent 96%);color:#0E1A14;padding:0 .1em;-webkit-box-decoration-break:clone;box-decoration-break:clone}
.green .foot{border-color:rgba(255,255,255,.2)}.green .arrow{background:#F2BE3D;color:#003329}
/* Fond jaune */
.yellow{background:#F2BE3D}
.yellow .prog i{background:rgba(14,26,20,.15)}.yellow .prog i.on,.yellow .prog i b{background:#0E1A14}
.yellow .kick{color:#0E1A14}.yellow .kick::before{background:#fff}
.yellow mark{background:linear-gradient(transparent 58%,#fff 58%,#fff 92%,transparent 92%)}
.yellow .foot{border-color:rgba(14,26,20,.18)}
/* Le bloc astuce reste blanc sur tous les fonds : son texte garde l'encre
   (20/12/2026, story « droits d'utilisation » publiée blanc sur blanc sur photo) */
.s .box,.s .box h2{color:#0E1A14}
.s .box .txt{color:#2E3B33}
.s .box mark{background:linear-gradient(transparent 58%,#F2BE3D 58%,#F2BE3D 92%,transparent 92%)}
`
function editorial(slide, c) {
  const { i, total, f, mode, spec } = c
  const rich = richer('editorial')
  let d = 0
  const at = () => `data-in="${(d++ * 0.28 + 0.15).toFixed(2)}"`
  const bar = k => mode === 'reel' ? `<i><b data-bar="${k}"></b></i>` : `<i class="${k <= i ? 'on' : ''}"></i>`
  const showProg = mode !== 'story' && spec.format !== 'photo'
  const top = dark => `<div class="top"><img class="logo" src="${dark === 'jaune' ? LOGO.jaune : dark ? LOGO.blanc : LOGO.clair}" alt="">${mode === 'feed' && spec.format === 'carrousel' ? `<span class="idx">${two(i + 1)} / ${two(total)}</span>` : ''}</div>${showProg ? `<div class="prog">${Array.from({ length: total }, (_, k) => bar(k)).join('')}</div>` : ''}`
  const last = i === total - 1
  const foot = mode === 'feed' ? `<div class="foot"><span>guidhote.fr</span>${spec.format === 'carrousel' && !last && !spec.sansGlisse ? '<span class="arrow"><i class="ph-bold ph-arrow-right"></i></span>' : ''}</div>` : ''
  const kick = slide.kicker ? `<div class="kick" ${at()}>${esc(slide.kicker)}</div>` : ''
  switch (slide.type) {
    case 'couverture': {
      const inner = `<div class="body" style="justify-content:flex-end${f.tall ? '' : ';padding-bottom:40px'}">${kick}<h1 ${at()}>${rich(slide.titre)}</h1>${slide.sous_titre ? `<p class="sub" ${at()}>${plain(slide.sous_titre)}</p>` : ''}</div>`
      if (slide.style === 'jaune') return { cls: 'yellow', html: `${top('jaune')}${inner}${foot}` }
      const photo = slide.photo ?? spec.photo
      return photo ? { cls: 'photo', bg: photo, html: `${top(true)}${inner}${foot}` } : { cls: 'green', html: `${top(true)}${inner}${foot}` }
    }
    case 'point':
      return { cls: '', html: `${top(false)}<div class="body"><div class="num" ${at()}>${slide.num ?? ''}<small></small></div><h2 ${at()}>${rich(slide.titre)}</h2>${slide.texte ? `<p class="txt" ${at()}>${plain(slide.texte)}</p>` : ''}</div>${foot}` }
    case 'liste':
      return { cls: '', html: `${top(false)}<div class="body">${kick}<h2 ${at()}>${rich(slide.titre)}</h2><ol>${(slide.items ?? []).map((t, k) => `<li ${at()}><span>${two(k + 1)}</span><span>${plain(t)}</span></li>`).join('')}</ol></div>${foot}` }
    case 'chiffre':
      return { cls: 'green', html: `${top(true)}<div class="body">${kick}<div class="stat" ${at()}>${esc(fr(slide.valeur))}<small></small></div><p class="lab" ${at()}>${plain(slide.label)}</p>${slide.source ? `<p class="src" ${at()}>Source : ${esc(slide.source)}</p>` : ''}</div>${foot}` }
    case 'astuce':
      return { cls: '', html: `${top(false)}<div class="body"><div class="kick" ${at()}>${esc(slide.kicker || 'Astuce')}</div><div class="box" ${at()}><span class="ic"><i class="ph-bold ph-lightbulb"></i></span>${slide.titre ? `<h2>${rich(slide.titre)}</h2>` : ''}<p class="txt">${plain(slide.texte)}</p></div></div>${foot}` }
    case 'question':
      // Pas de sticker sondage par l'API : la question invite à répondre en message
      return { cls: 'yellow', html: `${top('jaune')}<div class="body"><div class="kick" ${at()}>${esc(slide.kicker || 'Ta réponse')}</div><h2 ${at()}>${rich(slide.titre)}</h2><span class="dm" ${at()}><i class="ph-bold ph-paper-plane-tilt"></i>${plain(slide.texte || 'Réponds-moi en message : je lis tout.')}</span></div>${foot}` }
    case 'fin':
    default:
      return { cls: 'green', html: `${top(true)}<div class="body"><img class="mono" src="${ICON.blanc}" alt="" ${at()}><h2 ${at()}>${rich(slide.titre || 'Tout est sur *le site*')}</h2>${slide.texte ? `<p class="sub" ${at()}>${plain(slide.texte)}</p>` : ''}<span class="cta" ${at()}>${esc(slide.bouton || 'Lien en bio')}<i class="ph-bold ph-arrow-up-right"></i></span><span class="url" ${at()}>guidhote.fr</span></div>${mode === 'feed' ? '<div class="foot" style="border:0"><span></span></div>' : ''}` }
  }
}

/* ------------------------------------------------------------------------ */
/* B. Carte                                                                 */
/* ------------------------------------------------------------------------ */
const CARTE_CSS = f => `
.s{padding:${f.pad};gap:36px;color:#0E1A14;background:radial-gradient(circle at 85% 0%,rgba(242,190,61,.18),transparent 45%),radial-gradient(circle at 0% 100%,rgba(0,140,110,.35),transparent 50%),#022B22}
.s::before{content:'';position:absolute;inset:0;z-index:1;background-image:linear-gradient(rgba(255,255,255,.035) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.035) 1px,transparent 1px);background-size:54px 54px}
.top{display:flex;justify-content:space-between;align-items:center}
.logo{height:${f.tall ? 52 : 46}px;width:auto;display:block}
.dots{display:flex;gap:10px;align-items:center}.dots i{width:12px;height:12px;border-radius:12px;background:rgba(255,255,255,.25)}.dots i.on{width:40px;background:#F2BE3D}
.dots i b{display:block;height:100%;width:0;border-radius:12px;background:#F2BE3D}
.card{flex:1;background:#fff;border-radius:52px;padding:${f.tall ? '80px 66px' : '72px 64px'};display:flex;flex-direction:column;justify-content:center;gap:${f.tall ? 44 : 38}px;box-shadow:0 40px 80px rgba(0,0,0,.35)}
.chip{align-self:flex-start;display:inline-flex;align-items:center;gap:12px;background:#E9F2EE;color:#004C3F;font-size:${f.tall ? 30 : 26}px;font-weight:600;padding:14px 26px;border-radius:999px}
.chip i{font-size:${f.tall ? 32 : 28}px}
h1,h2{font-weight:600;letter-spacing:-2.5px;line-height:1.04;color:#0E1A14}
h1{font-size:${f.tall ? 108 : 100}px}h2{font-size:${f.tall ? 92 : 84}px}
.g{color:#004C3F;font-family:'Fraunces','Fraunces Fallback',serif;font-style:italic;font-weight:400;letter-spacing:-2px}
.sub,.txt{font-size:${f.tall ? 44 : 38}px;line-height:1.45;font-weight:300;color:#4A5A52}
.num{display:inline-grid;place-items:center;align-self:flex-start;width:${f.tall ? 120 : 110}px;height:${f.tall ? 120 : 110}px;border-radius:32px;background:#004C3F;color:#F2BE3D;font-size:${f.tall ? 50 : 46}px;font-weight:600}
.rows{display:flex;flex-direction:column;gap:18px}
.row{display:flex;gap:26px;align-items:center;background:#F5F7F4;border-radius:28px;padding:26px 30px;font-size:${f.tall ? 44 : 38}px;line-height:1.3}
.row>span:first-child{flex:none;width:64px;height:64px;border-radius:20px;background:#004C3F;color:#F2BE3D;display:grid;place-items:center;font-size:30px;font-weight:600}
.foot{display:flex;justify-content:space-between;align-items:center;color:#fff;font-size:24px;font-weight:500;opacity:.85}
.foot i{margin-left:10px}
.pcard{flex:1;border-radius:52px;overflow:hidden;position:relative;display:flex;flex-direction:column;justify-content:flex-end;gap:26px;padding:64px;box-shadow:0 40px 80px rgba(0,0,0,.35)}
.pcard .bg::after{background:linear-gradient(180deg,transparent 30%,rgba(2,30,24,.93) 100%)}
.pcard>*:not(.bg){position:relative;z-index:2}
.pcard h1,.pcard h2{color:#fff}.pcard .g{color:#F2BE3D}.pcard .sub,.pcard .txt{color:rgba(255,255,255,.86)}
.pcard .chip{background:#F2BE3D;color:#022B22}
.ycard{background:#F2BE3D}.ycard .chip{background:rgba(255,255,255,.55);color:#0E1A14}.ycard .g{color:#0E1A14}.ycard .sub{color:#0E1A14;opacity:.8}
.stat{font-size:${f.tall ? 240 : 220}px;font-weight:600;letter-spacing:-9px;line-height:.9;color:#004C3F}
.lab{font-size:${f.tall ? 46 : 40}px;line-height:1.38;font-weight:400}
.src{font-size:24px;color:#6B7A72}
.reply{display:flex;align-items:center;gap:22px;border:3px solid #E3E8E0;border-radius:999px;padding:24px 24px 24px 36px;font-size:${f.tall ? 36 : 32}px;color:#6B7A72}
.reply i{margin-left:auto;flex:none;width:64px;height:64px;border-radius:50%;background:#004C3F;color:#fff;display:grid;place-items:center;font-size:28px}
.end{flex:1;display:flex;flex-direction:column;justify-content:center;gap:40px;color:#fff}
.end h2{color:#fff}.end .g{color:#F2BE3D}.end .sub{color:rgba(255,255,255,.85)}
.mono{width:${f.tall ? 150 : 130}px;height:${f.tall ? 150 : 130}px;object-fit:contain}
.cta{display:inline-flex;align-self:flex-start;align-items:center;gap:16px;background:#F2BE3D;color:#022B22;font-weight:600;font-size:${f.tall ? 42 : 38}px;padding:28px 44px;border-radius:999px}
.url{font-size:${f.tall ? 38 : 34}px;font-weight:500;opacity:.85}
`
function carte(slide, c) {
  const { i, total, mode, spec } = c
  const rich = richer('carte')
  let d = 0
  const at = () => `data-in="${(d++ * 0.28 + 0.15).toFixed(2)}"`
  const dots = mode === 'story' || spec.format === 'photo' ? '' : `<div class="dots">${Array.from({ length: total }, (_, k) => mode === 'reel' ? `<i style="width:40px"><b data-bar="${k}"></b></i>` : `<i class="${k === i ? 'on' : ''}"></i>`).join('')}</div>`
  const top = `<div class="top"><img class="logo" src="${LOGO.blanc}" alt="">${dots}</div>`
  const last = i === total - 1
  const foot = mode === 'feed' ? `<div class="foot"><span>guidhote.fr</span><span>${spec.format === 'carrousel' && !last && !spec.sansGlisse ? 'Glisse<i class="ph-bold ph-arrow-right"></i>' : ''}</span></div>` : ''
  const chip = (txt, icon) => txt ? `<span class="chip" ${at()}><i class="ph-bold ${icon}"></i>${esc(txt)}</span>` : ''
  switch (slide.type) {
    case 'couverture': {
      const photo = slide.photo ?? spec.photo
      const inner = `${chip(slide.kicker, 'ph-bookmark-simple')}<h1 ${at()}>${rich(slide.titre)}</h1>${slide.sous_titre ? `<p class="sub" ${at()}>${plain(slide.sous_titre)}</p>` : ''}`
      if (photo && slide.style !== 'jaune') return { cls: '', html: `${top}<div class="pcard"><div class="bg" data-kb style="background-image:url('${url(photo)}')"></div>${inner}</div>${foot}` }
      return { cls: '', html: `${top}<div class="card ycard" style="justify-content:flex-end">${inner}</div>${foot}` }
    }
    case 'point':
      return { cls: '', html: `${top}<div class="card"><span class="num" ${at()}>${slide.num ?? ''}</span><h2 ${at()}>${rich(slide.titre)}</h2>${slide.texte ? `<p class="txt" ${at()}>${plain(slide.texte)}</p>` : ''}</div>${foot}` }
    case 'liste':
      return { cls: '', html: `${top}<div class="card">${chip(slide.kicker, 'ph-list-checks')}<h2 ${at()}>${rich(slide.titre)}</h2><div class="rows">${(slide.items ?? []).map((t, k) => `<div class="row" ${at()}><span>${k + 1}</span><span>${plain(t)}</span></div>`).join('')}</div></div>${foot}` }
    case 'chiffre':
      return { cls: '', html: `${top}<div class="card">${chip(slide.kicker || 'Le chiffre', 'ph-chart-bar')}<div class="stat" ${at()}>${esc(fr(slide.valeur))}</div><p class="lab" ${at()}>${plain(slide.label)}</p>${slide.source ? `<p class="src" ${at()}>Source : ${esc(slide.source)}</p>` : ''}</div>${foot}` }
    case 'astuce':
      return { cls: '', html: `${top}<div class="card">${chip(slide.kicker || 'Astuce', 'ph-lightbulb')}${slide.titre ? `<h2 ${at()}>${rich(slide.titre)}</h2>` : ''}<p class="txt" ${at()}>${plain(slide.texte)}</p></div>${foot}` }
    case 'question':
      return { cls: '', html: `${top}<div class="card">${chip(slide.kicker || 'Ta réponse', 'ph-chat-circle-dots')}<h2 ${at()}>${rich(slide.titre)}</h2><div class="reply" ${at()}>${plain(slide.texte || 'Réponds-moi en message : je lis tout.')}<i class="ph-bold ph-paper-plane-tilt"></i></div></div>${foot}` }
    case 'fin':
    default:
      return { cls: '', html: `${top}<div class="end"><img class="mono" src="${ICON.blanc}" alt="" ${at()}><h2 ${at()}>${rich(slide.titre || 'Tout est sur *le site*')}</h2>${slide.texte ? `<p class="sub" ${at()}>${plain(slide.texte)}</p>` : ''}<span class="cta" ${at()}>${esc(slide.bouton || 'Lien en bio')}<i class="ph-bold ph-arrow-up-right"></i></span><span class="url" ${at()}>guidhote.fr</span></div>${mode === 'feed' ? '<div class="foot"><span></span></div>' : ''}` }
  }
}

/* ------------------------------------------------------------------------ */
/* C. Magazine                                                              */
/* ------------------------------------------------------------------------ */
const MAGAZINE_CSS = f => {
  const px = f.tall ? (f.pad.split(' ').length === 4 ? '150px 0 90px' : '90px') : '72px'
  const sidePad = f.tall ? (f.pad.split(' ').length === 4 ? 'padding-left:90px;padding-right:150px' : 'padding-left:90px;padding-right:90px') : 'padding-left:72px;padding-right:72px'
  const topPad = f.tall ? 230 : 64
  const botPad = f.tall ? (f.pad.split(' ').length === 4 ? 400 : 300) : 50
  return `
.s{background:#fff;color:#0E1A14}
.ph{position:relative;height:${f.tall ? 900 : 640}px;flex:none;overflow:hidden}
.ph .bg::after{background:linear-gradient(180deg,rgba(0,0,0,.4),transparent 32%)}
.ph .hd{position:absolute;left:0;right:0;top:${topPad}px;display:flex;justify-content:space-between;align-items:center;z-index:2;${sidePad}}
.logo{height:${f.tall ? 52 : 44}px;width:auto;display:block}
.idx{font-size:24px;font-weight:600;letter-spacing:1px;color:#fff}
.tag{align-self:flex-start;background:#F2BE3D;color:#0E1A14;font-size:${f.tall ? 28 : 24}px;font-weight:600;letter-spacing:3px;text-transform:uppercase;padding:16px 26px}
.ph .tag{position:absolute;bottom:0;z-index:2;${f.tall ? 'left:90px' : 'left:72px'}}
.hd2{display:flex;justify-content:space-between;align-items:center;padding-top:${topPad}px}
.hd2 .idx{color:#6B7A72}
.dark .hd2 .idx{color:rgba(255,255,255,.55)}
.txt{flex:1;display:flex;flex-direction:column;justify-content:center;gap:${f.tall ? 36 : 30}px;${sidePad};padding-top:50px;padding-bottom:${botPad}px}
.full .txt{padding-top:0}
h1,h2{font-family:'Fraunces','Fraunces Fallback',serif;font-weight:500;letter-spacing:-2.5px;line-height:1.02}
h1{font-size:${f.tall ? 104 : 96}px}h2{font-size:${f.tall ? 92 : 84}px}
h1 i,h2 i{font-style:italic;font-weight:400;color:#004C3F}
.dark h1 i,.dark h2 i{color:#F2BE3D}
.sub,.p{font-size:${f.tall ? 42 : 36}px;line-height:1.45;font-weight:300;color:#3D5038}
.dark .sub,.dark .p{color:rgba(255,255,255,.82)}
.dark{background:#0E1A14;color:#fff}
.cream{background:#F6F5F1}
.full{display:flex;flex-direction:column}
.full>.wrap{flex:1;display:flex;flex-direction:column;${sidePad}}
.big{font-family:'Fraunces','Fraunces Fallback',serif;font-size:${f.tall ? 250 : 230}px;font-weight:400;letter-spacing:-8px;line-height:.9;color:#F2BE3D}
.bignum{font-family:'Fraunces','Fraunces Fallback',serif;font-style:italic;font-size:${f.tall ? 220 : 200}px;font-weight:300;line-height:.85;color:#004C3F}
.lab{font-size:${f.tall ? 46 : 40}px;line-height:1.38;font-weight:300}
.src{font-size:22px;letter-spacing:2px;text-transform:uppercase;opacity:.55}
.list{display:grid;grid-template-columns:1fr 1fr;gap:26px 22px}
.it{border-top:6px solid #004C3F;padding-top:20px;font-size:${f.tall ? 38 : 34}px;line-height:1.3}
.it>span:first-child{display:block;font-family:'Fraunces','Fraunces Fallback',serif;font-style:italic;font-weight:400;font-size:${f.tall ? 64 : 56}px;color:#004C3F;line-height:1;margin-bottom:10px}
.quote{border-left:8px solid #F2BE3D;padding-left:40px;display:flex;flex-direction:column;gap:24px}
.foot{display:flex;justify-content:space-between;font-size:22px;font-weight:600;letter-spacing:2px;text-transform:uppercase;${sidePad};padding-bottom:50px;color:#6B7A72}
.dark .foot{color:rgba(255,255,255,.5)}
.mono{width:${f.tall ? 150 : 130}px;height:${f.tall ? 150 : 130}px;object-fit:contain}
.cta{display:inline-flex;align-self:flex-start;align-items:center;gap:16px;background:#F2BE3D;color:#0E1A14;font-weight:600;font-size:${f.tall ? 42 : 38}px;padding:28px 44px}
.url{font-size:${f.tall ? 38 : 34}px;font-weight:500;opacity:.8}
.bars{display:flex;gap:8px;margin-top:20px}.bars i{flex:1;height:5px;background:rgba(255,255,255,.35)}.bars i b{display:block;height:100%;width:0;background:#F2BE3D}
.cream .bars i,.full:not(.dark) .bars i{background:rgba(14,26,20,.12)}
`
}
function magazine(slide, c) {
  const { i, total, mode, spec } = c
  const rich = richer('magazine')
  let d = 0
  const at = () => `data-in="${(d++ * 0.28 + 0.15).toFixed(2)}"`
  const idx = mode === 'feed' && spec.format === 'carrousel' ? `<span class="idx">${two(i + 1)} / ${two(total)}</span>` : ''
  const bars = mode === 'reel' ? `<div class="bars">${Array.from({ length: total }, (_, k) => `<i><b data-bar="${k}"></b></i>`).join('')}</div>` : ''
  const last = i === total - 1
  const foot = mode === 'feed' ? `<div class="foot"><span>guidhote.fr</span><span>${spec.format === 'carrousel' && !last && !spec.sansGlisse ? 'Glisse' : ''}</span></div>` : ''
  const withPhotoTop = (photo, tag, content, cls = '') => ({ cls, html: `<div class="ph"><div class="bg" data-kb style="background-image:url('${url(photo)}')"></div><div class="hd"><img class="logo" src="${LOGO.blanc}" alt="">${idx}</div>${tag ? `<span class="tag">${esc(tag)}</span>` : ''}</div>${bars ? `<div style="padding:0 ${mode === 'reel' ? '150px 0 90px' : '72px'}">${bars}</div>` : ''}<div class="txt">${content}</div>${foot}` })
  const full = (cls, dark, content) => ({ cls: `full ${cls}`, html: `<div class="wrap"><div class="hd2"><img class="logo" src="${dark ? LOGO.blanc : LOGO.clair}" alt="">${idx}</div>${bars}<div class="txt" style="padding-left:0;padding-right:0">${content}</div></div>${foot}` })
  const photo = slide.type === 'couverture' ? (slide.photo ?? spec.photo) : slide.photo
  switch (slide.type) {
    case 'couverture': {
      const content = `<h1 ${at()}>${rich(slide.titre)}</h1>${slide.sous_titre ? `<p class="sub" ${at()}>${plain(slide.sous_titre)}</p>` : ''}`
      if (photo && slide.style !== 'jaune') return withPhotoTop(photo, slide.kicker, content)
      return full(slide.style === 'jaune' ? '' : 'dark', slide.style !== 'jaune', `${slide.kicker ? `<span class="tag" ${at()}>${esc(slide.kicker)}</span>` : ''}${content}`)
    }
    case 'point': {
      const content = `<div class="bignum" ${at()}>${slide.num ?? ''}</div><h2 ${at()}>${rich(slide.titre)}</h2>${slide.texte ? `<p class="p" ${at()}>${plain(slide.texte)}</p>` : ''}`
      return photo ? withPhotoTop(photo, null, content) : full('', false, content)
    }
    case 'liste': {
      const content = `${slide.kicker && !photo ? `<span class="tag" ${at()}>${esc(slide.kicker)}</span>` : ''}<h2 ${at()}>${rich(slide.titre)}</h2><div class="list">${(slide.items ?? []).map((t, k) => `<div class="it" ${at()}><span>${k + 1}.</span>${plain(t)}</div>`).join('')}</div>`
      return photo ? withPhotoTop(photo, slide.kicker, content) : full('', false, content)
    }
    case 'chiffre':
      return full('dark', true, `${slide.kicker ? `<span class="tag" ${at()}>${esc(slide.kicker)}</span>` : ''}<div class="big" ${at()}>${esc(fr(slide.valeur))}</div><p class="lab" ${at()}>${plain(slide.label)}</p>${slide.source ? `<p class="src" ${at()}>Source : ${esc(slide.source)}</p>` : ''}`)
    case 'astuce':
      return full('cream', false, `<span class="tag" ${at()}>${esc(slide.kicker || 'Astuce')}</span><div class="quote" ${at()}>${slide.titre ? `<h2>${rich(slide.titre)}</h2>` : ''}<p class="p">${plain(slide.texte)}</p></div>`)
    case 'question': {
      const content = `<h2 ${at()}>${rich(slide.titre)}</h2><p class="p" ${at()}>${plain(slide.texte || 'Réponds-moi en message : je lis tout.')}</p>`
      return photo ? withPhotoTop(photo, slide.kicker || 'Ta réponse', content) : full('', false, `<span class="tag" ${at()}>${esc(slide.kicker || 'Ta réponse')}</span>${content}`)
    }
    case 'fin':
    default:
      return full('dark', true, `<img class="mono" src="${ICON.blanc}" alt="" ${at()}><h2 ${at()}>${rich(slide.titre || 'Tout est sur *le site*')}</h2>${slide.texte ? `<p class="sub" ${at()}>${plain(slide.texte)}</p>` : ''}<span class="cta" ${at()}>${esc(slide.bouton || 'Lien en bio')}</span><span class="url" ${at()}>guidhote.fr</span>`)
  }
}

const THEME = {
  editorial: { css: EDITORIAL_CSS, render: editorial },
  carte: { css: CARTE_CSS, render: carte },
  magazine: { css: MAGAZINE_CSS, render: magazine },
}

/** Page HTML d'un écran, quel que soit le support. */
function pageHtml(spec, slide, i, total, size, mode) {
  const theme = themeOf(spec)
  const f = frame(size, mode)
  const { css, render } = THEME[theme]
  // Photo d'un écran autre que la couverture (éditorial : l'écran passe sur la photo, assombrie)
  let s = render(slide, { spec, i, total, f, mode })
  if (theme === 'editorial' && slide.type !== 'couverture' && slide.photo && !s.bg) {
    s = { ...s, cls: 'photo', bg: slide.photo, soft: true, html: s.html.replace(LOGO.clair, LOGO.blanc).replace(LOGO.jaune, LOGO.blanc) }
  }
  const bg = s.bg ? `<div class="bg${s.soft ? ' soft' : ''}" data-kb style="background-image:url('${url(s.bg)}')"></div>` : ''
  return `<!doctype html><html lang="fr"><head><meta charset="utf-8"><style>${BASE(f)}${css(f)}</style></head><body><div class="s ${s.cls}">${bg}${s.html}</div></body></html>`
}

/** Page HTML d'une diapositive (ou d'une scène du Reel). */
export function slideHtml(spec, slides, i, size, { reel = false } = {}) {
  return pageHtml(spec, slides[i], i, slides.length, size, reel ? 'reel' : 'feed')
}

/** Durée d'une scène du Reel (secondes), selon la quantité de texte. */
export function sceneDuration(slide) {
  const words = [slide.titre, slide.texte, slide.sous_titre, slide.label, ...(slide.items ?? [])].join(' ').split(/\s+/).filter(Boolean).length
  return Math.min(5.5, Math.max(3, 1.4 + words * 0.15))
}

/** Écran d'une série de stories (1080 x 1920, marges des zones sûres des stories). */
export function storyFrameHtml(spec, frames, i) {
  const list = numberPoints(frames)
  // Photo du fichier en fond du premier écran (une série qui s'ouvre sur une photo arrête le pouce)
  const slide = { ...list[i] }
  if (!slide.photo && i === 0 && spec.photo) slide.photo = spec.photo
  return pageHtml({ ...spec, photo: null, format: 'stories' }, slide, i, list.length, SIZES.reel, 'story')
}

// Story qui annonce le post (24/10/2026, refaite le 19/12/2026) : la
// couverture du post en carte, une accroche et « sur mon profil ». L'API
// Meta ne pose ni lien ni sticker, d'où le renvoi vers le profil.
// Zones sûres : rien d'important dans les 230 px du haut ni les 300 du bas.
export function storyHtml(spec, coverSrc) {
  const size = SIZES.reel
  const nature = spec.format === 'reel' ? 'Nouveau Reel' : spec.format === 'carrousel' ? 'Nouveau carrousel' : 'Nouveau post'
  const n = spec.format === 'carrousel' ? normalizeSlides(spec).length : 0
  const cover = (spec.slides ?? [])[0] ?? {}
  const texte = spec.story?.texte || cover.sous_titre || 'Tout le détail est *sur mon profil*'
  const theme = themeOf(spec)
  const rich = richer(theme === 'magazine' ? 'magazine' : 'editorial')
  const titleFont = theme === 'magazine' ? "font-family:'Fraunces','Fraunces Fallback',serif;font-weight:500;letter-spacing:-2px" : 'font-weight:600;letter-spacing:-3px'
  const bgCss = theme === 'carte'
    ? 'background:radial-gradient(circle at 85% 0%,rgba(242,190,61,.18),transparent 45%),radial-gradient(circle at 0% 100%,rgba(0,140,110,.35),transparent 50%),#022B22'
    : theme === 'magazine' ? 'background:#0E1A14' : 'background:#004C3F'
  const css = `${BASE(size)}
.s{${bgCss};color:#fff;padding:230px 90px 300px;justify-content:space-between}
.logo{height:52px;width:auto;display:block;align-self:flex-start}
.pill{align-self:flex-start;display:inline-flex;align-items:center;gap:14px;background:#F2BE3D;color:#0E1A14;font-weight:600;font-size:28px;letter-spacing:3px;text-transform:uppercase;padding:16px 28px;border-radius:${theme === 'magazine' ? 0 : 999}px}
.card{align-self:center;width:700px;height:875px;border-radius:${theme === 'magazine' ? 0 : 36}px;overflow:hidden;box-shadow:0 50px 90px rgba(0,0,0,.45)}
.card img{width:100%;height:100%;object-fit:cover;display:block}
h2{${titleFont};font-size:88px;line-height:1.04}
mark{background:linear-gradient(transparent 20%,#F2BE3D 20%,#F2BE3D 96%,transparent 96%);color:#0E1A14;padding:0 .1em;-webkit-box-decoration-break:clone;box-decoration-break:clone}
h2 i{font-style:italic;font-weight:400;color:#F2BE3D}
.go{display:flex;align-items:center;gap:18px;font-size:34px;font-weight:500;color:#F2BE3D}
.go i{font-size:40px}
`
  const body = `<img class="logo" src="${LOGO.blanc}" alt="">
<div class="pill">${esc(nature)}${n ? ` · ${n} images` : ''}</div>
<div class="card"><img src="${esc(coverSrc)}" alt=""></div>
<h2>${rich(texte)}</h2>
<div class="go"><i class="ph-bold ph-arrow-circle-up"></i>À voir sur mon profil</div>`
  return `<!doctype html><html lang="fr"><head><meta charset="utf-8"><style>${css}</style></head><body><div class="s">${body}</div></body></html>`
}
