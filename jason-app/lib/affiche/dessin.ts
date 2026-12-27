// Dessin de l'affiche A4, un seul pour l'écran, l'impression, le PDF et la page
// de l'affiche. Refait le 27/12/2026 (Jason : « un truc vraiment plus simple »,
// « moderniser ces affiches un peu trop vieillottes ») : aucun décor dessiné,
// une seule police, un grand bloc avec Bienvenue et le Wi-Fi, puis des repères
// courts. La taille du texte s'adapte à ce qu'il y a à dire.
import { contenuQr, lienComplet } from '@/lib/qr/contenu'
import { dessinerQr } from '@/lib/qr/dessin'
import { ICONES } from './icones'
import { REGLES, type AfficheData, type CleBloc } from './types'

export const L = 794, H = 1123
type Ctx = CanvasRenderingContext2D

const T = {
  bienvenue: ['Bienvenue', 'Welcome'], mot: ['Faites comme chez vous.', 'Make yourself at home.'], wifi: ['Wi-Fi', 'Wi-Fi'],
  scan: ['Visez le code pour vous connecter.', 'Scan the code to connect.'],
  reseau: ['Réseau', 'Network'], mdp: ['Mot de passe', 'Password'], host: ['Une question ?', 'Any question?'], checkout: ['Départ', 'Check-out'], avant: ['Avant', 'Before'],
  parking: ['Se garer', 'Parking'], waste: ['Poubelles', 'Bins'], climate: ['Chauffage et clim', 'Heating and AC'], guide: ['Tout le reste est ici', 'Everything else is here'],
  scanGuide: ['Visez le code pour ouvrir le livret d’accueil.', 'Scan the code to open the guest guide.'],
  urgences: ['Urgences', 'Emergency'], samu: ['Samu', 'Medical'], pompiers: ['Pompiers', 'Fire'], police: ['Police', 'Police'],
} as const

const rvb = (h: string) => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16))
/** Mélange de deux couleurs : 0 = la première, 1 = la seconde */
export const melange = (a: string, b: string, t: number) => { const x = rvb(a), y = rvb(b); return `#${x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join('')}` }

const lum = (h: string) => { const [r, v, b] = rvb(h).map(x => { const k = x / 255; return k <= 0.03928 ? k / 12.92 : ((k + 0.055) / 1.055) ** 2.4 }); return 0.2126 * r + 0.7152 * v + 0.0722 * b }

function forme(c: Ctx, couleur: string, dessin: () => void) { c.fillStyle = couleur; c.beginPath(); dessin(); c.fill() }
function icone(c: Ctx, cle: string, x: number, y: number, t: number, couleur: string) {
  c.save(); c.translate(x, y); c.scale(t / 256, t / 256); c.fillStyle = couleur; c.fill(new Path2D(ICONES[cle])); c.restore()
}
function qr(c: Ctx, texte: string, x: number, y: number, t: number, couleur: string) {
  const q = dessinerQr(texte)
  c.save(); c.translate(x, y); c.scale(t / q.taille, t / q.taille); c.fillStyle = couleur; c.fill(new Path2D(q.trace), 'evenodd'); c.restore()
}

// ─── Le texte ───────────────────────────────────────────────────────────────
function lignes(c: Ctx, texte: string, large: number): string[] {
  const out: string[] = []
  for (const para of texte.split('\n')) {
    let l = ''
    for (let mot of para.split(/\s+/).filter(Boolean)) {
      if (c.measureText(l ? `${l} ${mot}` : mot).width <= large) { l = l ? `${l} ${mot}` : mot; continue }
      if (l) out.push(l)
      while (c.measureText(mot).width > large) { let k = mot.length - 1; while (k > 1 && c.measureText(mot.slice(0, k)).width > large) k--; out.push(mot.slice(0, k)); mot = mot.slice(k) }
      l = mot
    }
    if (l) out.push(l)
  }
  return out
}
/** Taille la plus grande qui tient sur une ligne */
function tenir(c: Ctx, texte: string, police: (t: number) => string, max: number, min: number, large: number): number {
  let t = max
  for (; t > min; t -= 1) { c.font = police(t); if (c.measureText(texte).width <= large) break }
  c.font = police(t)
  return t
}
const image = (src: string) => new Promise<HTMLImageElement | null>(ok => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src })

export const affichePleine = (cle: CleBloc, d: AfficheData) => {
  const b = d.blocks[cle]
  return !!b?.enabled && !!(cle === 'host' ? b.phone?.trim() || b.name?.trim() : cle === 'checkout' ? b.time?.trim() || b.text?.trim() : cle === 'guide' ? contenuQr('lien', { url: b.url }) : b.text?.trim())
}
export const qrWifi = (d: AfficheData) => d.sansWifi || !d.wifiSsid?.trim() ? null : contenuQr('wifi', d.wifiPassword ? { ssid: d.wifiSsid, mdp: d.wifiPassword } : { ssid: d.wifiSsid, ouvert: true })

export async function dessinerAffiche(d: AfficheData, { filigrane = false, echelle = 2 }: { filigrane?: boolean; echelle?: number } = {}): Promise<HTMLCanvasElement> {
  const css = getComputedStyle(document.body)
  const police = `${css.getPropertyValue('--font-outfit').trim() || 'Outfit'}, Arial`
  const texte = (t: number, g = 400) => `${g} ${t}px ${police}`
  await Promise.all([400, 500, 600].map(g => document.fonts.load(texte(20, g), 'Aé').catch(() => [])))
  const logo = d.logoUrl ? await image(d.logoUrl) : null

  const toile = document.createElement('canvas')
  toile.width = Math.round(L * echelle); toile.height = Math.round(H * echelle)
  const c = toile.getContext('2d')!
  c.scale(toile.width / L, toile.height / H)
  const en = d.language === 'en' ? 1 : 0, t = (k: keyof typeof T) => T[k][en]
  // Une couleur claire (le jaune) porte un texte foncé, et s'assombrit sur le blanc
  const vive = d.accentColor, claire = lum(vive) > 0.45, a = claire ? melange(vive, '#10130F', 0.55) : vive
  const style = d.style ?? 'couleur', plein = style === 'couleur', surFonce = plein && !claire
  const encre = melange(a, '#10130F', 0.72), gris = melange(encre, '#FFFFFF', 0.38), doux = claire ? melange(vive, '#FFFFFF', 0.78) : melange(a, '#FFFFFF', 0.92)
  // Le bloc du haut : couleur franche, teinte claire, ou simple contour
  const fond = plein ? vive : style === 'doux' ? melange(vive, '#FFFFFF', claire ? 0.62 : 0.86) : '#FFFFFF'
  const fort = surFonce ? '#FFFFFF' : encre, faible = surFonce ? 'rgba(255,255,255,.8)' : plein ? melange(encre, vive, 0.2) : gris
  c.fillStyle = '#FFFFFF'; c.fillRect(0, 0, L, H)
  c.textBaseline = 'alphabetic'; c.textAlign = 'left'
  const ecris = (x: string, px: number, py: number, f: string, couleur: string) => { c.font = f; c.fillStyle = couleur; c.fillText(x, px, py) }
  const espace = (v: number) => { try { (c as Ctx & { letterSpacing: string }).letterSpacing = `${v}px` } catch { /* navigateur ancien */ } }

  const wifi = qrWifi(d)
  const blocs = (['checkout', 'host', 'parking', 'waste', 'climate'] as CleBloc[]).filter(k => affichePleine(k, d))
  const guide = affichePleine('guide', d), regles = d.selectedRules.map(r => REGLES.find(x => x.v === r)!).filter(Boolean)
  const nums: [string, string][] = !d.showEmergency ? [] : (d.pays ?? 'FR').toUpperCase() === 'FR' ? [['112', t('urgences')], ['15', t('samu')], ['18', t('pompiers')], ['17', t('police')]] : [['112', t('urgences')]]
  const B = 36, X = B + 44, W = L - 2 * X, PIED = nums.length ? 84 : 44

  /** Le bas de l'affiche : repères, règles, livret. `sec` : mesure seulement */
  const corps = (haut: number, s: number, trou: number, sec: boolean): number => {
    let y = haut
    const dire = (x: string, px: number, py: number, f: string, couleur: string) => { c.font = f; if (!sec) { c.fillStyle = couleur; c.fillText(x, px, py) } }
    if (blocs.length) {
      const ecart = 44, w = blocs.length === 1 ? W : (W - ecart) / 2
      for (let i = 0; i < blocs.length; i += 2) {
        let bas = y
        blocs.slice(i, i + 2).forEach((k, j) => {
          const x = X + j * (w + ecart), b = d.blocks[k]
          const gros = k === 'host' ? b.phone?.trim() : k === 'checkout' && b.time?.trim() ? `${t('avant')} ${b.time.trim()}` : ''
          const petit = k === 'host' ? b.name?.trim() : b.text?.trim()
          let z = y + 13 * s
          dire(t(k as 'host'), x, z, texte(15 * s, 500), a); z += 5 * s
          if (gros) { z += 28 * s; tenir(c, gros, n => texte(n, 600), 27 * s, 12, w); if (!sec) { c.fillStyle = encre; c.fillText(gros, x, z) } }
          if (petit) { c.font = texte(17.5 * s); for (const l of lignes(c, petit, w)) { z += 24 * s; dire(l, x, z, texte(17.5 * s), gros ? gris : encre) } }
          bas = Math.max(bas, z + 5 * s)
        })
        y = bas + trou
      }
    }
    if (regles.length) {
      // Des étiquettes, à la suite, sans titre
      const h = 42 * s, ec = 9 * s; let x = X
      for (const r of regles) {
        const nom = en ? r.en : r.fr, n = 21 * s
        c.font = texte(16 * s, 500)
        const w = c.measureText(nom).width + n + 40 * s
        if (x > X && x + w > X + W) { x = X; y += h + ec }
        if (!sec) {
          forme(c, doux, () => c.roundRect(x, y, w, h, h / 2))
          icone(c, r.v, x + 15 * s, y + (h - n) / 2, n, a)
          if (r.barre) { const x1 = x + 16 * s, y1 = y + (h - n) / 2 + 1, m = n - 2; for (const [cl, lw] of [[doux, 4.4], [a, 1.8]] as [string, number][]) { c.strokeStyle = cl; c.lineWidth = lw * s; c.lineCap = 'round'; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x1 + m, y1 + m); c.stroke() } }
          ecris(nom, x + 15 * s + n + 8 * s, y + h / 2 + 5.6 * s, texte(16 * s, 500), encre)
        }
        x += w + ec
      }
      y += h + trou
    }
    if (guide) {
      const q = 92 * s
      if (!sec) qr(c, lienComplet(d.blocks.guide.url!), X, y, q, encre)
      dire(t('guide'), X + q + 24, y + q * 0.44, texte(21 * s, 600), encre)
      dire(lignes(c, d.blocks.guide.text?.trim() || t('scanGuide'), W - q - 30)[0] ?? '', X + q + 24, y + q * 0.44 + 27 * s, texte(16.5 * s), gris)
      y += q + trou
    }
    return y - trou
  }

  // Le bloc du haut prend la place que le reste lui laisse
  const vide = !blocs.length && !regles.length && !guide, bas = H - PIED - 34, mini = wifi ? 530 : 320
  let s = wifi ? 1.2 : 1.5, trou = 38
  while (!vide && corps(0, s, trou, true) > bas - B - mini - 40 && s > 0.6) { s -= 0.02; trou = Math.max(18, trou - 1) }
  const besoin = vide ? 0 : corps(0, s, trou, true)
  const hb = vide ? bas - B : Math.min(wifi ? 680 : 350, Math.max(mini, bas - B - besoin - 44))
  // Ce qui reste encore s'étale entre les blocs
  const rangs = Math.ceil(blocs.length / 2) + (regles.length ? 1 : 0) + (guide ? 1 : 0)
  const libre = Math.max(0, bas - B - hb - 44 - besoin)
  if (rangs > 1) trou += Math.min(wifi ? 20 : 60, libre / rangs)

  if (style === 'blanc') { c.strokeStyle = melange(a, '#FFFFFF', 0.72); c.lineWidth = 1.5; c.beginPath(); c.roundRect(B, B, L - 2 * B, hb, 40); c.stroke() }
  else forme(c, fond, () => c.roundRect(B, B, L - 2 * B, hb, 40))

  // En haut : le nom, puis Bienvenue en très grand
  let y = B + 58
  const kl = logo ? Math.min(130 / logo.width, 46 / logo.height) : 0
  const nom = d.logementNom.trim()
  if (nom) { tenir(c, nom, n => texte(n, 500), 21, 13, W - (logo ? 150 : 0)); c.fillStyle = fort; c.fillText(nom, X, y) }
  if (logo) {
    const lw = logo.width * kl, lh = logo.height * kl
    if (plein) forme(c, '#FFFFFF', () => c.roundRect(X + W - lw - 12, y - 12 - lh / 2 - 4, lw + 16, lh + 8, 12))
    c.drawImage(logo, X + W - lw - 4, y - 12 - lh / 2, lw, lh)
  }
  espace(-5)
  const g = tenir(c, t('bienvenue'), n => texte(n, 600), 148, 60, W + 4)
  y += g * 0.72 + 44
  ecris(t('bienvenue'), X + Math.min(0, c.measureText(t('bienvenue')).actualBoundingBoxLeft), y, texte(g, 600), fort)
  espace(0)
  c.font = texte(23)
  y += 14
  for (const l of lignes(c, d.tagline?.trim() || t('mot'), W).slice(0, 2)) { y += 30; ecris(l, X, y, texte(23), faible) }

  // En bas du bloc : le Wi-Fi, code à gauche, réseau à droite
  if (wifi) {
    const q = Math.min(214, B + hb - 40 - y - 40 - 28), p = 16, qy = B + hb - 40 - q - 2 * p
    if (style !== 'blanc') forme(c, '#FFFFFF', () => c.roundRect(X, qy, q + 2 * p, q + 2 * p, 28))
    const dx = style === 'blanc' ? 0 : p
    qr(c, wifi, X + dx, qy + p, q, encre)
    const x = X + q + 2 * p + 34, large = X + W - x
    let z = qy + 30
    ecris(t('wifi'), x, z, texte(27, 600), fort)
    c.font = texte(16); for (const l of lignes(c, t('scan'), large).slice(0, 2)) { z += 23; ecris(l, x, z, texte(16), faible) }
    const champ = (n: string, v: string, py: number) => { ecris(n, x, py - 27, texte(14.5), faible); tenir(c, v, k => texte(k, 600), 25, 11, large); c.fillStyle = fort; c.fillText(v, x, py) }
    const pied = qy + q + 2 * p - 8
    if (d.wifiPassword) { champ(t('reseau'), d.wifiSsid!.trim(), pied - 66); champ(t('mdp'), d.wifiPassword, pied) } else champ(t('reseau'), d.wifiSsid!.trim(), pied)
  }

  if (!vide) corps(B + hb + 44, s, trou, false)

  // Le pied : une seule ligne
  const py = H - 44
  if (nums.length) {
    c.strokeStyle = melange(a, '#FFFFFF', 0.84); c.lineWidth = 1; c.beginPath(); c.moveTo(X, H - PIED); c.lineTo(X + W, H - PIED); c.stroke()
    let x = X
    for (const [n, q] of nums) { ecris(n, x, py + 2, texte(19, 600), a); x += c.measureText(n).width + 7; ecris(q, x, py + 2, texte(15), gris); x += c.measureText(q).width + 26 }
  }
  c.textAlign = 'right'; ecris('guidhote.fr', X + W, py + 1, texte(11), melange(gris, '#FFFFFF', 0.35))

  if (filigrane) {
    c.save(); c.globalAlpha = 0.08; c.font = texte(50, 600); c.fillStyle = '#000000'; c.textAlign = 'center'; c.translate(L / 2, H / 2); c.rotate(-Math.PI / 5)
    for (let i = -2; i <= 2; i++) c.fillText('APERÇU · STANDARD', 0, i * 130)
    c.restore()
  }
  return toile
}
