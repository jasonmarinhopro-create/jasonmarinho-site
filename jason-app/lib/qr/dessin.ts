// Dessin d'un QR code en tracé SVG : le même pour l'écran, l'affiche et les
// fichiers téléchargés (26/12/2026).
import qrcode from 'qrcode-generator'

// Accents des noms de réseau : UTF-8, pas l'alphabet réduit par défaut
const lib = qrcode as unknown as { stringToBytes: (s: string) => number[] }
lib.stringToBytes = s => [...new TextEncoder().encode(s)]

export interface QrDessin { taille: number; trace: string }

/** `creux` : laisse le centre libre pour un logo (correction d'erreur au plus haut) */
export function dessinerQr(texte: string, rond = true, creux = false): QrDessin {
  const q = qrcode(0, creux ? 'H' : 'M')
  q.addData(texte)
  q.make()
  const n = q.getModuleCount()
  let d = ''
  const oeil = (x: number, y: number) => {
    const cadre = (o: number, t: number, r: number) => `M${x + o + r} ${y + o}h${t - 2 * r}a${r} ${r} 0 0 1 ${r} ${r}v${t - 2 * r}a${r} ${r} 0 0 1 ${-r} ${r}h${-(t - 2 * r)}a${r} ${r} 0 0 1 ${-r} ${-r}v${-(t - 2 * r)}a${r} ${r} 0 0 1 ${r} ${-r}z`
    return rond ? cadre(0, 7, 2) + cadre(1, 5, 1.3) + cadre(2, 3, 0.9) : `M${x} ${y}h7v7h-7zM${x + 1} ${y + 1}h5v5h-5zM${x + 2} ${y + 2}h3v3h-3z`
  }
  const dansOeil = (i: number, j: number) => (i < 7 && j < 7) || (i < 7 && j >= n - 7) || (i >= n - 7 && j < 7)
  const c0 = Math.floor(n * 0.39), c1 = n - 1 - c0, auCentre = (i: number, j: number) => creux && i >= c0 && i <= c1 && j >= c0 && j <= c1
  const plein = (i: number, j: number) => j < n && q.isDark(i, j) && !dansOeil(i, j) && !auCentre(i, j)
  // Points voisins d'une même ligne reliés : séparés, un lecteur strict les ratait en grand format
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
    if (!plein(i, j)) continue
    let k = 1
    while (plein(i, j + k)) k++
    d += rond ? `M${j + 0.5} ${i}h${k - 1}a.5 .5 0 0 1 0 1h${1 - k}a.5 .5 0 0 1 0 -1z` : `M${j} ${i}h${k}v1h${-k}z`
    j += k - 1
  }
  return { taille: n, trace: d + oeil(0, 0) + oeil(n - 7, 0) + oeil(0, n - 7) }
}

/** Fichier SVG complet, avec la marge blanche dont un téléphone a besoin */
export function svgQr(q: QrDessin, couleur: string, fond: string | null, logo?: string | null): string {
  const m = 3, t = q.taille + 2 * m, l = q.taille * 0.19
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${-m} ${-m} ${t} ${t}" width="1200" height="1200">${fond ? `<rect x="${-m}" y="${-m}" width="${t}" height="${t}" fill="${fond}"/>` : ''}<path fill="${couleur}" fill-rule="evenodd" d="${q.trace}"/>${logo && /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(logo) ? `<image href="${logo}" x="${(q.taille - l) / 2}" y="${(q.taille - l) / 2}" width="${l}" height="${l}" preserveAspectRatio="xMidYMid meet"/>` : ''}</svg>`
}
