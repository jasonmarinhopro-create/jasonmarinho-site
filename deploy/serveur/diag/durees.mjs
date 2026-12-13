// Résumé des journaux de Caddy (JSON sur l'entrée standard) : pour chaque
// page de l'app, nombre de réponses, médiane et pire durée. Identifiants
// masqués, aucune adresse IP ni paramètre affiché.
import readline from 'node:readline'
const pages = new Map()
for await (const ligne of readline.createInterface({ input: process.stdin })) {
  let j; try { j = JSON.parse(ligne) } catch { continue }
  if (!j.request || j.request.host !== 'app.guidhote.fr' || typeof j.duration !== 'number') continue
  const uri = String(j.request.uri || '').split('?')[0]
  if (uri.startsWith('/_next/static') || /\.(js|css|png|svg|webp|ico|woff2?)$/.test(uri)) continue
  const rsc = /(^|&)_rsc=/.test(String(j.request.uri).split('?')[1] || '') || j.request.headers?.Rsc ? ' (navigation)' : ''
  const cle = uri.replace(/[0-9a-f]{8}-[0-9a-f-]{27}/gi, ':id').replace(/\/\d{2,}(?=\/|$)/g, '/:n') + rsc
  const l = pages.get(cle) ?? []; l.push(j.duration * 1000); pages.set(cle, l)
}
const lignes = [...pages].map(([p, l]) => { l.sort((a, b) => a - b); return { p, n: l.length, med: Math.round(l[l.length >> 1]), max: Math.round(l[l.length - 1]) } })
lignes.sort((a, b) => b.max - a.max)
console.log('page | réponses | médiane ms | pire ms')
for (const x of lignes.slice(0, 40)) console.log(`${x.p} | ${x.n} | ${x.med} | ${x.max}`)
