// Compresse à l'avance (Brotli, niveau maximal) les pages et fichiers texte
// du site, à la construction de l'image. Le serveur les envoie tels quels aux
// navigateurs qui acceptent Brotli : 15 à 25 % plus légers que la compression
// faite à la volée par Caddy, et aucun calcul à chaque visite.
//   node precompresser.mjs <dossier>
import fs from 'node:fs'
import path from 'node:path'
import zlib from 'node:zlib'

const racine = process.argv[2]
if (!racine) { console.error('dossier manquant'); process.exit(2) }
const EXT = new Set(['.html', '.css', '.js', '.mjs', '.svg', '.xml', '.txt', '.json', '.webmanifest', '.ico'])
let n = 0, avant = 0, apres = 0
const parcourir = dir => {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name)
    if (e.isDirectory()) { parcourir(p); continue }
    if (!EXT.has(path.extname(e.name).toLowerCase())) continue
    const brut = fs.readFileSync(p)
    if (brut.length < 1024) continue
    const br = zlib.brotliCompressSync(brut, { params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 11, [zlib.constants.BROTLI_PARAM_SIZE_HINT]: brut.length } })
    if (br.length >= brut.length * 0.95) continue
    fs.writeFileSync(`${p}.br`, br)
    n++; avant += brut.length; apres += br.length
  }
}
parcourir(racine)
console.log(`Brotli : ${n} fichiers, ${Math.round(avant / 1048576)} Mo → ${Math.round(apres / 1048576)} Mo`)
