// Fichier .zip sans compression (photos et PDF le sont déjà), écrit au fil de
// l'eau : un seul fichier en mémoire à la fois. Sert au dossier de l'année.
const TABLE = (() => {
  const t = new Uint32Array(256)
  for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0 }
  return t
})()

export function crc32(d: Uint8Array): number {
  let c = 0xffffffff
  for (let i = 0; i < d.length; i++) c = TABLE[(c ^ d[i]) & 0xff] ^ (c >>> 8)
  return (c ^ 0xffffffff) >>> 0
}

export interface FichierZip { nom: string; data: Uint8Array }

export async function* zipper(fichiers: AsyncIterable<FichierZip> | Iterable<FichierZip>, date = new Date()): AsyncGenerator<Uint8Array> {
  const heure = (date.getHours() << 11) | (date.getMinutes() << 5) | (date.getSeconds() >> 1)
  const jour = ((date.getFullYear() - 1980) << 9) | ((date.getMonth() + 1) << 5) | date.getDate()
  const index: Uint8Array[] = []
  let position = 0
  // Champs communs aux deux en-têtes : version, UTF-8, sans compression…
  const commun = (v: DataView, o: number, crc: number, taille: number, nom: number) => {
    v.setUint16(o, 20, true); v.setUint16(o + 2, 0x0800, true); v.setUint16(o + 4, 0, true)
    v.setUint16(o + 6, heure, true); v.setUint16(o + 8, jour, true)
    v.setUint32(o + 10, crc, true); v.setUint32(o + 14, taille, true); v.setUint32(o + 18, taille, true); v.setUint16(o + 22, nom, true)
  }
  for await (const f of fichiers) {
    const nom = new TextEncoder().encode(f.nom), crc = crc32(f.data)
    const tete = new Uint8Array(30 + nom.length), v = new DataView(tete.buffer)
    v.setUint32(0, 0x04034b50, true); commun(v, 4, crc, f.data.length, nom.length); tete.set(nom, 30)
    const ligne = new Uint8Array(46 + nom.length), w = new DataView(ligne.buffer)
    w.setUint32(0, 0x02014b50, true); w.setUint16(4, 20, true); commun(w, 6, crc, f.data.length, nom.length)
    w.setUint32(42, position, true); ligne.set(nom, 46)
    index.push(ligne)
    position += tete.length + f.data.length
    yield tete
    yield f.data
  }
  const taille = index.reduce((n, l) => n + l.length, 0)
  for (const l of index) yield l
  const fin = new Uint8Array(22), v = new DataView(fin.buffer)
  v.setUint32(0, 0x06054b50, true); v.setUint16(8, index.length, true); v.setUint16(10, index.length, true)
  v.setUint32(12, taille, true); v.setUint32(16, position, true)
  yield fin
}
