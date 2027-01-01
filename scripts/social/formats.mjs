// Dimensions de chaque visuel envoyé, réseau par réseau (02/01/2027). Le
// 31/12, un carrousel LinkedIn est parti en images séparées : LinkedIn en a
// fait une mosaïque, logo et adresse coupés. Ce fichier fait foi : un visuel
// d'une autre taille n'est pas envoyé (publish-queue.mjs).
import fs from 'node:fs'

export const FORMATS_ENVOI = {
  // Carrousel et photo Instagram, photo Facebook, visuel Threads : affichés entiers (4:5)
  feed: { w: 1080, h: 1350 },
  // Carrousel Facebook (mosaïque de cases carrées) et image seule LinkedIn : carré
  carre: { w: 1350, h: 1350 },
  // Stories et couverture de Reel
  vertical: { w: 1080, h: 1920 },
}
/** Document LinkedIn : une page par diapositive, toutes en 4:5. Limites de LinkedIn : 100 Mo, 300 pages ; stockage : 50 Mo. */
export const DOCUMENT = { w: 1080, h: 1350, pagesMax: 20, octetsMax: 45 * 1024 * 1024, titreMax: 100 }

/** Largeur et hauteur d'un PNG ou d'un JPEG, lues dans le fichier. */
export function dimensions(buf) {
  if (buf.length > 24 && buf.readUInt32BE(0) === 0x89504e47) return { w: buf.readUInt32BE(16), h: buf.readUInt32BE(20) }
  if (buf[0] === 0xff && buf[1] === 0xd8) {
    for (let i = 2; i + 9 < buf.length;) {
      if (buf[i] !== 0xff) { i++; continue }
      const m = buf[i + 1]
      if (m >= 0xc0 && m <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(m)) return { h: buf.readUInt16BE(i + 5), w: buf.readUInt16BE(i + 7) }
      if (m === 0xff || (m >= 0xd0 && m <= 0xd9)) { i += m === 0xff ? 1 : 2; continue }
      i += 2 + buf.readUInt16BE(i + 2)
    }
  }
  return null
}

/** Refuse l'envoi si un visuel n'a pas exactement la taille prévue. */
export function verifieImages(fichiers, format) {
  const f = FORMATS_ENVOI[format]
  for (const x of fichiers) {
    const d = dimensions(fs.readFileSync(x))
    if (!d || d.w !== f.w || d.h !== f.h) throw new Error(`visuel aux mauvaises dimensions (${d ? `${d.w} x ${d.h}` : 'illisible'} au lieu de ${f.w} x ${f.h}, format ${format})`)
  }
  return fichiers
}

/** Pages d'un PDF produit par Chromium : [{ w, h }] en points. */
export function pagesPdf(buf) {
  const s = buf.toString('latin1')
  return [...s.matchAll(/\/MediaBox\s*\[\s*([\d.]+)\s+([\d.]+)\s+([\d.]+)\s+([\d.]+)\s*\]/g)].map(m => ({ w: Number(m[3]) - Number(m[1]), h: Number(m[4]) - Number(m[2]) }))
}

/** Refuse un document dont le nombre, la taille ou la forme des pages ne convient pas. */
export function verifieDocument(buf, attendues) {
  const p = pagesPdf(buf)
  if (p.length !== attendues || p.length > DOCUMENT.pagesMax) throw new Error(`document LinkedIn : ${p.length} pages au lieu de ${attendues} (${DOCUMENT.pagesMax} au plus)`)
  if (buf.length > DOCUMENT.octetsMax) throw new Error(`document LinkedIn trop lourd (${Math.round(buf.length / 1048576)} Mo)`)
  const ratio = DOCUMENT.w / DOCUMENT.h
  if (p.some(x => x.w !== p[0].w || x.h !== p[0].h || Math.abs(x.w / x.h - ratio) > 0.005)) throw new Error('document LinkedIn : pages de tailles différentes ou pas en 4:5')
  return p.length
}

/** Titre affiché par LinkedIn au-dessus du document : celui de la couverture, sans les étoiles. */
export function titreDocument(spec) {
  const t = String(spec.slides?.[0]?.titre ?? '').replace(/\*/g, '').replace(/\s+/g, ' ').trim()
  return t.length <= DOCUMENT.titreMax ? t : `${t.slice(0, DOCUMENT.titreMax - 1).replace(/\s+\S*$/, '')}…`
}
