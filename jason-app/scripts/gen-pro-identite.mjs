// Génère scripts/lib/pro-identite.cjs (site statique) depuis lib/pros/identite.ts (app).
// Une seule source pour les règles d'identité des pros. Relancer après toute
// modification de identite.ts : node scripts/gen-pro-identite.mjs (dans jason-app/).
// identite.test.ts échoue si le fichier généré n'est plus à jour.
import { transformSync } from 'esbuild'
import { readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const here = p => fileURLToPath(new URL(p, import.meta.url))
export const SRC = here('../lib/pros/identite.ts')
export const OUT = here('../../scripts/lib/pro-identite.cjs')

export function generer() {
  const { code } = transformSync(readFileSync(SRC, 'utf8'), { loader: 'ts', format: 'cjs', target: 'node18' })
  return '// FICHIER GÉNÉRÉ depuis jason-app/lib/pros/identite.ts par jason-app/scripts/gen-pro-identite.mjs.\n// Ne pas modifier à la main.\n' + code
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  writeFileSync(OUT, generer())
  console.log('écrit :', OUT)
}
