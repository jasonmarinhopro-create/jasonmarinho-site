// Recopie les variables encore lisibles des projets Vercel dans un fichier .env
// (jamais affiché : le dépôt est public). Les variables « sensibles » de Vercel
// ne sont plus lisibles : elles viennent des secrets GitHub.
//
//   node env-depuis-vercel.mjs <fichier-sortie> <projet> [<projet>...]
// Variables : VERCEL_TOKEN, VERCEL_TEAM_ID.
import { writeFileSync } from 'node:fs'

const [sortie, ...projets] = process.argv.slice(2)
const { VERCEL_TOKEN: jeton, VERCEL_TEAM_ID: equipe } = process.env
if (!jeton) { console.log('Pas de VERCEL_TOKEN : import ignoré.'); writeFileSync(sortie, ''); process.exit(0) }

// Propres à Vercel, à l'adresse, ou recréées par le serveur
const ecarte = k => /^(VERCEL|TURBO|NX_)/.test(k) || /^(NEXT_PUBLIC_)?VAPID_/.test(k) ||
  ['NEXT_PUBLIC_APP_URL', 'CRON_SECRET', 'VERCEL_DEPLOY_HOOK_URL', 'NODE_ENV', 'PORT', 'HOSTNAME'].includes(k)

import { ligneEnv } from './env-ligne.mjs'

// Valeur encore chiffrée par Vercel : JSON {"v":"v2","c":…} en base64
const chiffre = v => /^eyJ2Ijoi/.test(v)

const res = new Map()
let lisibles = 0, illisibles = 0
const nomsIllisibles = new Set()
for (const p of projets) {
  const r = await fetch(`https://api.vercel.com/v10/projects/${p}/env?teamId=${equipe}`, { headers: { Authorization: `Bearer ${jeton}` }, cache: 'no-store' })
  if (!r.ok) { console.error(`Projet ${p} : HTTP ${r.status}`); process.exit(1) }
  const { envs = [] } = await r.json()
  for (const e of envs) {
    if (!(e.target || []).includes('production') || ecarte(e.key)) continue
    // La liste renvoie la valeur chiffrée (« eyJ2IjoidjIi… ») : on lit chaque
    // variable une par une, seule lecture qui donne la vraie valeur.
    let v = null
    if (e.type !== 'sensitive' && e.id) {
      const r1 = await fetch(`https://api.vercel.com/v1/projects/${p}/env/${e.id}?teamId=${equipe}`, { headers: { Authorization: `Bearer ${jeton}` }, cache: 'no-store' })
      if (r1.ok) v = (await r1.json()).value
    }
    if (typeof v !== 'string' || v === '' || chiffre(v)) { illisibles++; nomsIllisibles.add(e.key); continue }
    res.set(e.key, v); lisibles++
  }
}
writeFileSync(sortie, [...res].map(([k, v]) => ligneEnv(k, v)).join('\n') + '\n', { mode: 0o600 })
writeFileSync(sortie + '.illisibles', [...nomsIllisibles].filter(k => !res.has(k)).sort().join('\n') + '\n')
console.log(`Variables recopiées : ${res.size} (lues ${lisibles}, illisibles ${illisibles}).`)
