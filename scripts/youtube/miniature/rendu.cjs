// Miniature d'une vidéo YouTube (22/12/2026), 1920 x 1080 :
//   node scripts/youtube/miniature/rendu.cjs <video.json> <sortie.jpg>
// Champ « miniature » de la vidéo :
//   { "modele": "geant", "geant": "100", "signe": "€", "phrase": "il t’en reste *43*", "fond": "/img/blog/….webp" }
//   { "modele": "duel", "geant": "22", "signe": "€", "bras": ["Airbnb", "Mairie"] }  (29/12/2026)
//   { "modele": "mains", "bras": ["Airbnb", "Ménage", "Impôts"] }
// Jason détouré : detourer.py (BiRefNet, modèle des releases danielgatis/rembg).
const { chromium } = require('playwright'), fs = require('fs'), path = require('path')
const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
const jaune = s => esc(s).replace(/\*([^*]+)\*/g, '<span style="color:#FFC933">$1</span>')

function remplir(m) {
  if (!['geant', 'mains', 'duel'].includes(m?.modele)) throw new Error('miniature : modele « geant », « mains » ou « duel » attendu')
  const bras = Object.fromEntries((m.bras ?? []).map((b, i) => [`BRAS${i + 1}`, esc(b)]))
  const champs = m.modele === 'duel' ? { GEANT: esc(m.geant), SIGNE: esc(m.signe), ...bras } : m.modele === 'geant' ? { GEANT: esc(m.geant), SIGNE: esc(m.signe), PHRASE: jaune(m.phrase) } : bras
  if (m.modele === 'geant' && (!m.geant || String(m.geant).length > 5 || !m.phrase)) throw new Error('miniature : geant (5 caractères au plus) et phrase attendus')
  if (m.modele === 'duel' && (!m.geant || String(m.geant).length > 3 || m.bras?.length !== 2)) throw new Error('miniature : geant (3 caractères au plus) et deux bras attendus')
  if (m.modele === 'mains' && m.bras?.length !== 3) throw new Error('miniature : trois bras attendus')
  let h = fs.readFileSync(path.join(__dirname, `${m.modele}.html`), 'utf8').replace(/\{\{(\w+)\}\}/g, (_, k) => champs[k] ?? '')
  if (m.fond) {
    const f = path.join(__dirname, '../../..', m.fond)
    if (!m.fond.startsWith('/img/') || !fs.existsSync(f)) throw new Error(`miniature : fond introuvable ${m.fond}`)
    h = h.replace(/url\(\.\.\/\.\.\/\.\.\/img[^)]+\)/, `url(../../..${m.fond})`)
  }
  return h
}

;(async () => {
  const [video, sortie] = process.argv.slice(2)
  const page = path.join(__dirname, `.rendu-${process.pid}.html`)
  fs.writeFileSync(page, remplir(JSON.parse(fs.readFileSync(video, 'utf8')).miniature))
  const b = await chromium.launch({ args: ['--allow-file-access-from-files'] })
  try {
    const p = await b.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1.5 })
    await p.goto('file://' + page, { waitUntil: 'networkidle' }); await p.evaluate(() => document.fonts.ready)
    // Un texte trop long rétrécit au lieu de déborder
    await p.evaluate(() => document.querySelectorAll('[data-max]').forEach(e => {
      const r = document.createRange(); r.selectNodeContents(e); const w = r.getBoundingClientRect().width, t = getComputedStyle(e).transform === 'none' ? w : e.offsetWidth
      if (t > +e.dataset.max) e.style.fontSize = `${parseFloat(getComputedStyle(e).fontSize) * e.dataset.max / t}px`
    }))
    await p.screenshot({ path: sortie, type: 'jpeg', quality: 92 })
  } finally { await b.close(); fs.rmSync(page, { force: true }) }
})().catch(e => { console.error(e.message); process.exit(1) })
