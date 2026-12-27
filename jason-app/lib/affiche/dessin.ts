// Dessin de l'affiche A4 (26/12/2026, Jason : « la partie affiche, je la trouve
// pas du tout belle »). Un seul dessin pour l'écran, l'impression, le PDF et la
// page de l'affiche : un décor en aplats, le Wi-Fi en grand, puis les repères
// du séjour. La taille du texte s'adapte à ce qu'il y a à dire.
import { contenuQr, lienComplet } from '@/lib/qr/contenu'
import { dessinerQr } from '@/lib/qr/dessin'
import { ICONES } from './icones'
import { REGLES, type AfficheData, type CleBloc, type Decor } from './types'

export const L = 794, H = 1123
const M = 58
type Ctx = CanvasRenderingContext2D

const T = {
  bienvenue: ['Bienvenue', 'Welcome'], wifi: ['Le Wi-Fi', 'Wi-Fi'], scan: ['Visez le code avec l’appareil photo : la connexion se fait seule.', 'Point your camera at the code to connect.'],
  reseau: ['Réseau', 'Network'], mdp: ['Mot de passe', 'Password'], host: ['Votre hôte', 'Your host'], checkout: ['Le départ', 'Check-out'], avant: ['Avant', 'Before'],
  parking: ['Se garer', 'Parking'], waste: ['Les poubelles', 'Bins and recycling'], climate: ['Chauffage et clim', 'Heating and AC'], guide: ['Le livret d’accueil', 'Guest guide'],
  scanGuide: ['Tout le reste est ici : visez le code.', 'Everything else is here: scan the code.'], regles: ['Dans la maison', 'House rules'], urgence: ['En cas d’urgence', 'Emergency'],
  samu: ['Samu', 'Medical'], pompiers: ['Pompiers', 'Fire'], police: ['Police', 'Police'], europe: ['Partout en Europe', 'All of Europe'],
} as const

const rvb = (h: string) => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16))
/** Mélange de deux couleurs : 0 = la première, 1 = la seconde */
export const melange = (a: string, b: string, t: number) => { const x = rvb(a), y = rvb(b); return `#${x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join('')}` }

function forme(c: Ctx, couleur: string, dessin: () => void) { c.fillStyle = couleur; c.beginPath(); dessin(); c.fill() }
const rond = (c: Ctx, x: number, y: number, r: number) => c.arc(x, y, r, 0, Math.PI * 2)
function icone(c: Ctx, cle: string, x: number, y: number, t: number, couleur: string) {
  c.save(); c.translate(x, y); c.scale(t / 256, t / 256); c.fillStyle = couleur; c.fill(new Path2D(ICONES[cle])); c.restore()
}
function qr(c: Ctx, texte: string, x: number, y: number, t: number, couleur: string) {
  const q = dessinerQr(texte)
  c.save(); c.translate(x, y); c.scale(t / q.taille, t / q.taille); c.fillStyle = couleur; c.fill(new Path2D(q.trace), 'evenodd'); c.restore()
}

// ─── Le décor ───────────────────────────────────────────────────────────────
function decor(c: Ctx, quoi: Decor, a: string, papier: string, h: number, texteBas: number) {
  const clair = (t: number) => melange(a, papier, t)
  const ciel = c.createLinearGradient(0, 0, 0, h)
  ciel.addColorStop(0, clair(0.78)); ciel.addColorStop(1, melange('#FFD56B', papier, 0.72))
  c.save(); c.beginPath(); c.rect(0, 0, L, h); c.clip()
  c.fillStyle = ciel; c.fillRect(0, 0, L, h)
  const sx = 618, sy = h * 0.4
  for (const [r, o] of [[150, 0.16], [112, 0.24]]) { c.globalAlpha = o; forme(c, '#FFD56B', () => rond(c, sx, sy, r)) }
  c.globalAlpha = 1; forme(c, '#F7C548', () => rond(c, sx, sy, 72))
  // Vague douce pleine largeur, de haut en bas du décor
  const colline = (couleur: string, y0: number, y1: number, y2: number, y3: number) => forme(c, couleur, () => { c.moveTo(0, y0); c.bezierCurveTo(L * 0.28, y1, L * 0.62, y2, L, y3); c.lineTo(L, h); c.lineTo(0, h) })
  const arbre = (x: number, y: number, t: number, couleur: string) => forme(c, couleur, () => { c.ellipse(x, y - t * 0.6, t * 0.17, t * 0.6, 0, 0, Math.PI * 2); c.rect(x - 1.5, y - 4, 3, 8) })
  const maison = (x: number, y: number, t: number, mur: string, toit: string, vitre: string) => {
    forme(c, mur, () => c.rect(x, y - t * 0.62, t, t * 0.62))
    forme(c, toit, () => { c.moveTo(x - t * 0.1, y - t * 0.6); c.lineTo(x + t * 0.5, y - t * 1.08); c.lineTo(x + t * 1.1, y - t * 0.6) })
    forme(c, vitre, () => { c.rect(x + t * 0.16, y - t * 0.44, t * 0.2, t * 0.2); c.rect(x + t * 0.62, y - t * 0.42, t * 0.22, t * 0.42) })
  }
  const b = h - 34
  if (quoi === 'campagne') {
    colline(clair(0.6), h * 0.68, h * 0.44, h * 0.82, h * 0.6)
    colline(clair(0.36), h * 0.8, h * 0.62, h * 0.74, h * 0.7)
    for (const [x, y, t] of [[520, 0.76, 50], [541, 0.765, 64], [563, 0.77, 44]]) arbre(x, h * y, t, clair(0.12))
    colline(a, h * 0.84, h * 0.96, h * 0.72, h * 0.86)
    maison(628, h * 0.835, 66, '#FFF8E6', melange('#C4502E', papier, 0.05), clair(0.1))
    for (const [x, y, t] of [[712, 0.862, 74], [735, 0.868, 56], [96, 0.89, 56], [118, 0.892, 40]]) arbre(x, h * y, t, melange(a, '#000000', 0.3))
  } else if (quoi === 'mer') {
    forme(c, clair(0.55), () => c.rect(0, h * 0.58, L, h))
    forme(c, clair(0.38), () => c.rect(0, h * 0.68, L, h))
    c.globalAlpha = 0.55; c.fillStyle = '#FFE9AE'
    for (const [i, w] of [92, 74, 52, 30].entries()) c.fillRect(sx - w / 2 + (i % 2 ? 8 : -6), h * 0.6 + i * 13, w, 4)
    c.globalAlpha = 1
    const vx = 470, vy = h * 0.71
    forme(c, '#FFF8E6', () => { c.moveTo(vx, vy - 74); c.lineTo(vx, vy - 9); c.lineTo(vx + 42, vy - 9) })
    forme(c, melange('#C4502E', papier, 0.1), () => { c.moveTo(vx - 5, vy - 62); c.lineTo(vx - 5, vy - 9); c.lineTo(vx - 32, vy - 9) })
    forme(c, melange(a, '#000000', 0.25), () => { c.moveTo(vx - 38, vy - 4); c.lineTo(vx + 48, vy - 4); c.lineTo(vx + 32, vy + 11); c.lineTo(vx - 26, vy + 11) })
    colline(a, h * 0.82, h * 0.74, h * 0.92, h * 0.8)
    colline(melange('#FFD56B', papier, 0.45), h * 0.93, h * 0.8, h * 0.99, h * 0.92)
    c.lineCap = 'round'
    for (const [x, y] of [[96, 0.935], [120, 0.925], [680, 0.955]]) for (const d of [-13, -4, 6, 14]) { c.strokeStyle = clair(0.1); c.lineWidth = 2.6; c.beginPath(); c.moveTo(x, h * y); c.quadraticCurveTo(x + d * 0.4, h * y - 24, x + d, h * y - 36 + Math.abs(d)); c.stroke() }
  } else if (quoi === 'montagne') {
    const pic = (x: number, y: number, w: number, couleur: string, neige: string) => {
      const pied = h * 0.93
      forme(c, couleur, () => { c.moveTo(x - w, pied); c.lineTo(x, y); c.lineTo(x + w, pied) })
      const k = 0.26, dy = (pied - y) * k, dx = w * k
      forme(c, neige, () => { c.moveTo(x, y); c.lineTo(x + dx, y + dy); c.lineTo(x + dx * 0.42, y + dy * 0.8); c.lineTo(x, y + dy * 1.22); c.lineTo(x - dx * 0.4, y + dy * 0.78); c.lineTo(x - dx, y + dy) })
    }
    pic(150, h * 0.56, 250, clair(0.6), '#FFFDF6'); pic(505, h * 0.44, 290, clair(0.5), '#FFFDF6'); pic(720, h * 0.55, 250, clair(0.34), '#FFFDF6'); pic(325, h * 0.6, 220, clair(0.26), '#FFFDF6')
    colline(a, h * 0.87, h * 0.78, h * 0.94, h * 0.82)
    maison(560, h * 0.855, 58, '#FFF8E6', melange('#C4502E', papier, 0.05), clair(0.1))
    const sapin = (x: number, y: number, t: number) => forme(c, melange(a, '#000000', 0.32), () => { for (const [k, w] of [[0, 0.34], [0.28, 0.44], [0.54, 0.54]]) { c.moveTo(x - t * w / 1.6, y - t * (0.56 - k * 0.9)); c.lineTo(x, y - t * (1 - k)); c.lineTo(x + t * w / 1.6, y - t * (0.56 - k * 0.9)) } c.rect(x - 2, y - t * 0.1, 4, t * 0.12) })
    for (const [x, y, t] of [[74, 0.9, 74], [112, 0.905, 54], [676, 0.885, 84], [716, 0.89, 62], [752, 0.885, 76]]) sapin(x, h * y, t)
  } else {
    // Une rue : façades de largeurs et de hauteurs différentes
    let x = -14
    // Les toits restent sous le nom du logement
    const k0 = Math.min(1, (b - texteBas - 40) / (h * 0.4 + 30))
    const rue: [number, number, number][] = [[92, 0.3, 0.6], [74, 0.22, 0.46], [104, 0.34, 0.3], [82, 0.25, 0.56], [98, 0.4, 0.38], [78, 0.29, 0.52], [106, 0.36, 0.26], [86, 0.24, 0.48], [98, 0.33, 0.36]]
    for (const [i, [w, ht, t]] of rue.entries()) {
      const haut = b - h * ht * k0, mur = i === 4 ? '#FFF3D0' : i === 7 ? melange('#C4502E', papier, 0.42) : clair(t)
      forme(c, mur, () => c.rect(x, haut, w, h))
      forme(c, melange(a, '#000000', 0.2), () => { if (i % 3 === 1) { c.moveTo(x - 4, haut); c.lineTo(x + w / 2, haut - 30); c.lineTo(x + w + 4, haut) } else { c.moveTo(x - 3, haut + 2); c.lineTo(x + 9, haut - 20); c.lineTo(x + w - 9, haut - 20); c.lineTo(x + w + 3, haut + 2) } })
      if (i % 3 !== 1) forme(c, melange(a, '#000000', 0.2), () => c.rect(x + w * 0.66, haut - 34, 10, 18))
      const n = w > 90 ? 3 : 2, pas = w / n
      for (let e = 0; haut + 13 + e * 29 < b - 18; e++) for (let k = 0; k < n; k++) forme(c, (i * 3 + e * 2 + k) % 5 === 0 ? '#FFD56B' : i === 4 ? clair(0.35) : melange(mur, i === 7 ? '#FFFFFF' : papier, 0.62), () => c.roundRect(x + pas * (k + 0.5) - 7, haut + 13 + e * 29, 14, 18, [7, 7, 0, 0]))
      x += w
    }
    colline(a, h * 0.93, h * 0.9, h * 0.94, h * 0.91)
  }
  c.restore()
  // Bord doux entre le décor et le papier
  forme(c, papier, () => { c.moveTo(0, h - 20); c.bezierCurveTo(L * 0.3, h + 16, L * 0.66, h - 44, L, h - 12); c.lineTo(L, h + 30); c.lineTo(0, h + 30) })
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
  const famille = (v: string, secours: string) => `${css.getPropertyValue(v).trim() || secours}, ${secours}`
  const F = famille('--font-fraunces', 'Georgia'), O = famille('--font-outfit', 'Arial')
  const titre = (t: number, g = 400) => `${g} ${t}px ${F}`, texte = (t: number, g = 400) => `${g} ${t}px ${O}`
  await Promise.all([titre(80, 300), titre(24), texte(16), texte(16, 600)].map(f => document.fonts.load(f, 'Aé').catch(() => [])))
  const logo = d.logoUrl ? await image(d.logoUrl) : null

  const toile = document.createElement('canvas')
  toile.width = Math.round(L * echelle); toile.height = Math.round(H * echelle)
  const c = toile.getContext('2d')!
  c.scale(toile.width / L, toile.height / H)
  const en = d.language === 'en' ? 1 : 0, t = (k: keyof typeof T) => T[k][en]
  const a = d.accentColor, papier = d.blanc ? '#FFFFFF' : '#FDF9EF', encre = melange(a, '#0B1D16', 0.62), gris = melange(encre, papier, 0.3), carte = d.blanc ? melange(a, '#FFFFFF', 0.95) : '#FFFFFF'
  c.fillStyle = papier; c.fillRect(0, 0, L, H)
  c.textBaseline = 'alphabetic'

  const wifi = qrWifi(d)
  const blocs = (['checkout', 'host', 'parking', 'waste', 'climate'] as CleBloc[]).filter(k => affichePleine(k, d))
  const guide = affichePleine('guide', d), regles = d.selectedRules.map(r => REGLES.find(x => x.v === r)!).filter(Boolean)
  const PIED = d.showEmergency ? 104 : 40

  /** Dessine le corps à une échelle donnée ; `sec` : mesure seulement */
  const corps = (haut: number, s: number, trou: number, sec: boolean): number => {
    let y = haut
    const ecrire = (x: string, px: number, py: number) => { if (!sec) c.fillText(x, px, py) }
    if (wifi) {
      const p = 26 * s, q = 196 * s, hh = q + 2 * p, x = M + p + q + 34, large = L - M - p - x
      if (!sec) {
        c.save(); c.shadowColor = melange(a, papier, 0.72); c.shadowBlur = 26; c.shadowOffsetY = 8
        forme(c, carte, () => c.roundRect(M, y, L - 2 * M, hh, 30)); c.restore()
        c.strokeStyle = melange(a, papier, 0.84); c.lineWidth = 1; c.beginPath(); c.roundRect(M, y, L - 2 * M, hh, 30); c.stroke()
        qr(c, wifi, M + p, y + p, q, encre)
      }
      c.textAlign = 'left'
      let z = y + p + 24 * s
      c.font = titre(31 * s); c.fillStyle = a; ecrire(t('wifi'), x, z)
      c.font = texte(15 * s); c.fillStyle = gris
      for (const l of lignes(c, t('scan'), large)) { z += 21 * s; ecrire(l, x, z) }
      z += 34 * s
      const champ = (nom: string, v: string) => {
        c.font = texte(13.5 * s); c.fillStyle = gris; ecrire(nom, x, z); z += 25 * s
        tenir(c, v, n => texte(n, 600), 24 * s, 11, large); c.fillStyle = encre; ecrire(v, x, z); z += 29 * s
      }
      champ(t('reseau'), d.wifiSsid!.trim())
      if (d.wifiPassword) champ(t('mdp'), d.wifiPassword)
      y += hh + trou
    }
    if (blocs.length) {
      const ecart = 40, w = (L - 2 * M - ecart) / 2, col = [y, y], seul = blocs.length === 1
      for (const k of blocs) {
        const i = col[1] < col[0] - 1 ? 1 : 0, x = M + i * (w + ecart), b = d.blocks[k], large = (seul ? L - 2 * M : w) - 58
        const cle = { checkout: 'depart', host: 'hote', parking: 'parking', waste: 'poubelles', climate: 'chauffage', guide: 'guide' }[k]
        if (!sec) { forme(c, melange(a, papier, 0.88), () => c.roundRect(x, col[i], 44, 44, 15)); icone(c, cle, x + 10, col[i] + 10, 24, a) }
        let z = col[i] + 20 * s
        c.textAlign = 'left'; c.font = titre(22 * s); c.fillStyle = a; ecrire(t(k as 'host'), x + 58, z); z += 5 * s
        const gros = k === 'host' ? b.phone?.trim() : k === 'checkout' && b.time?.trim() ? `${t('avant')} ${b.time.trim()}` : ''
        const petit = k === 'host' ? b.name?.trim() : b.text?.trim()
        if (gros) { z += 23 * s; tenir(c, gros, n => texte(n, 600), 20 * s, 11, large); c.fillStyle = encre; ecrire(gros, x + 58, z) }
        if (petit) { c.font = texte(16 * s); c.fillStyle = encre; for (const l of lignes(c, petit, large)) { z += 22.5 * s; ecrire(l, x + 58, z) } }
        col[i] = Math.max(z + 6, col[i] + 44) + trou * 0.8
      }
      y = Math.max(...col) + trou * 0.2
    }
    if (regles.length) {
      if (y > haut) y += trou * 0.35
      if (!sec && y > haut) { c.strokeStyle = melange(a, papier, 0.78); c.lineWidth = 1; c.beginPath(); c.moveTo(M, y - trou * 0.62); c.lineTo(L - M, y - trou * 0.62); c.stroke() }
      c.textAlign = 'left'; c.font = titre(22 * s); c.fillStyle = a; ecrire(t('regles'), M, y + 20 * s)
      y += 40 * s
      const w = (L - 2 * M) / 3
      regles.forEach((r, i) => {
        const x = M + (i % 3) * w, z = y + Math.floor(i / 3) * 40 * s, n = 25 * s
        if (!sec) {
          icone(c, r.v, x, z, n, a)
          if (r.barre) { c.strokeStyle = papier; c.lineWidth = 5 * s; c.lineCap = 'round'; const trait = () => { c.beginPath(); c.moveTo(x + 2, z + 2); c.lineTo(x + n - 2, z + n - 2); c.stroke() }; trait(); c.strokeStyle = a; c.lineWidth = 1.9 * s; trait() }
        }
        const nom = en ? r.en : r.fr
        tenir(c, nom, q => texte(q), 16 * s, 10, w - n - 26); c.fillStyle = encre; ecrire(nom, x + n + 10, z + n * 0.72)
      })
      y += Math.ceil(regles.length / 3) * 40 * s + trou * 0.7
    }
    if (guide) {
      const q = 92 * s
      if (!sec) { forme(c, melange(a, papier, 0.92), () => c.roundRect(M, y, L - 2 * M, q + 28, 24)); qr(c, lienComplet(d.blocks.guide.url!), M + 16, y + 14, q, encre) }
      c.font = titre(23 * s); c.fillStyle = a; ecrire(t('guide'), M + q + 40, y + 14 + q * 0.42)
      c.font = texte(16 * s); c.fillStyle = encre; ecrire(lignes(c, d.blocks.guide.text?.trim() || t('scanGuide'), L - 2 * M - q - 70)[0] ?? '', M + q + 40, y + 14 + q * 0.7)
      y += q + 28 + trou
    }
    return y - trou
  }

  // La plus grande échelle qui tient ; le reste de place va au décor puis aux espaces
  let s = 1.32, haut = 356, trou = 34
  const bas = H - PIED - 26
  while (corps(haut, s, trou, true) > bas && s > 0.62) { s -= 0.02; if (s < 1) haut = Math.max(d.decor === 'ville' ? 292 : 262, haut - 8); if (s < 0.9) trou = Math.max(18, trou - 2) }
  const libre = Math.max(0, bas - corps(haut, s, trou, true))
  haut += Math.min(110, libre * 0.6)
  const reste = bas - corps(haut, s, trou, true), nb = [wifi, blocs.length, regles.length, guide].filter(Boolean).length
  if (nb > 1) trou += Math.min(26, Math.max(0, reste) / nb * 0.7)

  const hd = haut - 22
  let y0 = Math.max(98, hd * 0.29)
  const kl = logo ? Math.min(150 / logo.width, 50 / logo.height) : 0
  if (logo) y0 = Math.max(y0, 28 + logo.height * kl + 70)
  decor(c, d.decor ?? 'campagne', a, papier, hd, y0 + (d.tagline?.trim() ? 90 : 50))
  c.textAlign = 'left'
  if (logo) c.drawImage(logo, M, 28, logo.width * kl, logo.height * kl)
  c.font = titre(84, 300); c.fillStyle = encre; c.fillText(t('bienvenue'), M - 4, y0)
  const nom = d.logementNom.trim()
  if (nom) { tenir(c, nom, n => titre(n), 34, 17, 470); c.fillStyle = a; c.fillText(nom, M, y0 + 44) }
  if (d.tagline?.trim()) { c.font = texte(16); c.fillStyle = encre; lignes(c, d.tagline.trim(), 420).slice(0, 2).forEach((l, i) => c.fillText(l, M, y0 + 74 + i * 21)) }

  corps(haut, s, trou, false)

  // Le pied : urgences, ou juste une bande
  forme(c, a, () => c.rect(0, H - PIED, L, PIED))
  if (d.showEmergency) {
    const nums: [string, string][] = (d.pays ?? 'FR').toUpperCase() === 'FR' ? [['112', t('europe')], ['15', t('samu')], ['18', t('pompiers')], ['17', t('police')]] : [['112', t('europe')]]
    c.textAlign = 'left'; c.font = titre(21); c.fillStyle = '#FFFFFF'
    lignes(c, t('urgence'), 130).forEach((l, i, tous) => c.fillText(l, M, H - PIED / 2 - 4 + (i - (tous.length - 1) / 2) * 25))
    const x0 = M + 178, w = (L - M - x0) / 4
    nums.forEach(([n, q], i) => { c.font = titre(36, 300); c.fillStyle = '#FFD56B'; c.fillText(n, x0 + i * w, H - PIED + 47); c.font = texte(13.5); c.fillStyle = 'rgba(255,255,255,.86)'; c.fillText(q, x0 + i * w, H - PIED + 67) })
  }
  c.textAlign = 'right'; c.font = texte(10); c.fillStyle = 'rgba(255,255,255,.6)'; c.fillText('Fait avec Guidhôte, guidhote.fr', L - M, H - 14)

  if (filigrane) {
    c.save(); c.globalAlpha = 0.08; c.font = texte(50, 600); c.fillStyle = '#000000'; c.textAlign = 'center'; c.translate(L / 2, H / 2); c.rotate(-Math.PI / 5)
    for (let i = -2; i <= 2; i++) c.fillText('APERÇU · STANDARD', 0, i * 130)
    c.restore()
  }
  return toile
}
