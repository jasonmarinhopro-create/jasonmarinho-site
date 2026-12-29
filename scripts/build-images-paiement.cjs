// Images des pages de paiement Stripe : fond #004c3f, celui de la page Stripe, pour se fondre dedans.
// Affichées à 300 px (160 px sur téléphone) : peu de texte, en gros. Lignes = faits de /tarifs et des pages « devenir ».
// NODE_PATH=$(npm root -g) node scripts/build-images-paiement.cjs
const { chromium } = require('playwright'), fs = require('fs'), path = require('path')
const R = path.join(__dirname, '..') + '/', b64 = f => fs.readFileSync(R + f).toString('base64')
const police = (n, w, f) => `@font-face{font-family:${n};font-weight:${w};src:url(data:font/woff2;base64,${b64('fonts/gf/' + f)})}`
const css = fs.readdirSync(R + 'fonts/gf').filter(f => /^outfit-normal-\d+-latin\.woff2$/.test(f)).map(f => police('OU', f.match(/\d+/)[0], f)).join('')
const img = f => `<img src="data:image/${f.endsWith('webp') ? 'webp' : 'jpeg'};base64,${b64('img/' + f)}">`
const tick = '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="12" fill="#FFD56B"/><path d="M7 12.5l3.3 3.3L17 9" fill="none" stroke="#003329" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>'
const PRO = ['Toutes les demandes de ta zone', 'Aucune commission', 'Ton téléphone et ton site visibles']
const IMAGES = {
  'refonte/paiement': { a: ['refonte/sdb.webp', 'Avant', 'SUPERBE T2 !!!'], b: ['refonte/salon.webp', 'Après', 'T2 calme à 8 min à pied du Capitole, pour deux'], l: ['Titre, textes et photos revus', 'Mise en ligne à ta place', '14 jours pour changer d’avis'] },
  'refonte/paiement-creation': { a: ['exemple-fiches/photo-chambre-3.jpg', 'Tes photos', 'Triées'], b: ['refonte/salon.webp', 'Ton annonce', 'T2 calme à 8 min à pied du Capitole, pour deux'], l: ['Titre, textes et photos prêts', 'Mise en ligne à ta place', '14 jours pour changer d’avis'] },
  'paiement/hote': { a: ['exemple-fiches/photo-chambre-3.jpg', 'Caution', 'Empreinte'], b: ['exemple-fiches/photo-salon-3.jpg', 'Réservation en direct', 'Contrat signé,<br>loyer payé en ligne'], l: ['Contrats et paiements en ligne', 'Toutes les formations', 'Résiliable à tout moment'] },
  'paiement/photographe': { a: ['exemple-fiches/photo-cuisine-2.jpg', 'Demande', 'Photos T3'], b: ['exemple-fiches/photo-interieur-1.jpg', 'Ta fiche', 'Photographe à Lyon,<br>contact direct'], l: PRO },
  'paiement/menage': { a: ['exemple-fiches/photo-chambre-4.jpg', 'Demande', 'Ménage T2'], b: ['exemple-fiches/menage-1.jpg', 'Ta fiche', 'Ménage à Bordeaux,<br>contact direct'], l: PRO },
  'paiement/depannage': { a: ['exemple-fiches/photo-cuisine-2.jpg', 'Demande', 'Fuite d’eau'], b: ['exemple-fiches/photo-sdb-2.jpg', 'Ta fiche', 'Dépannage à Nantes,<br>contact direct'], l: PRO },
}
const carte = (c, [f, s, t]) => `<div class="c ${c}">${img(f)}<div class="t"><small>${s}</small><b>${t}</b></div></div>`
const page = x => `<meta charset=utf8><style>${css}*{box-sizing:border-box;margin:0}body{width:1200px;height:1200px;background:#004c3f;font-family:OU;color:#fff;padding-top:40px;overflow:hidden}
.d{position:relative;height:800px;margin-bottom:56px}.c{position:absolute;background:#fff;color:#0F1A0D;border-radius:34px;overflow:hidden;box-shadow:0 40px 80px -30px rgba(0,0,0,.6)}.c img{display:block;width:100%;object-fit:cover}
.a{width:540px;left:14px;top:14px;transform:rotate(-3deg);transform-origin:0 100%}.a img{height:300px;filter:saturate(.7)}.b{width:830px;right:14px;top:190px}.b img{height:400px}
.t{padding:26px 36px 32px}.t small{font-size:38px;color:#5C6B59}.t b{display:block;font-weight:600;line-height:1.22;margin-top:4px}.a b{font-size:42px}.b b{font-size:54px}
.l div{display:flex;gap:26px;align-items:center;font-size:52px;font-weight:500;margin-bottom:26px}svg{width:56px;height:56px;flex:none}</style>
<div class="d">${carte('a', x.a)}${carte('b', x.b)}</div><div class="l">${x.l.map(t => `<div>${tick}${t}</div>`).join('')}</div>`
;(async () => {
  fs.mkdirSync(R + 'img/paiement', { recursive: true })
  const b = await chromium.launch()
  await Promise.all(Object.entries(IMAGES).map(async ([nom, x]) => {
    const p = await b.newPage({ viewport: { width: 1200, height: 1200 } })
    await p.setContent(page(x)); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(400)
    await p.screenshot({ path: `${R}img/${nom}.jpg`, type: 'jpeg', quality: 90 })
  }))
  await b.close()
})()
