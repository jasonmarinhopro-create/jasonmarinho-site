// Lit un fichier .env au format docker compose (KEY="valeur" avec \n, \", \\
// et $$) et l'écrit en commandes « export » sûres pour sh, sans rien afficher
// d'autre. Utilisé pendant la construction de l'image : eval "$(node …)".
import { readFileSync, existsSync } from 'node:fs'
const f = process.argv[2]
if (!f || !existsSync(f)) process.exit(0)
const q = s => `'${s.replace(/'/g, `'\\''`)}'`
for (const ligne of readFileSync(f, 'utf8').split('\n')) {
  const m = ligne.match(/^([A-Z0-9_]+)=(.*)$/)
  if (!m) continue
  let v = m[2]
  if (v.startsWith('"') && v.endsWith('"')) {
    v = v.slice(1, -1).replace(/\$\$/g, '$').replace(/\\(.)/g, (_, c) => (c === 'n' ? '\n' : c))
  } else if (v.startsWith("'") && v.endsWith("'")) v = v.slice(1, -1)
  process.stdout.write(`export ${m[1]}=${q(v)}\n`)
}
