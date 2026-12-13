// Requêtes de l'app de plus de 2 s (journaux Caddy) : heure de fin, page
// (identifiants masqués), statut, durée, taille. Sans IP ni paramètre.
import readline from 'node:readline'
for await (const ligne of readline.createInterface({ input: process.stdin })) {
  let j; try { j = JSON.parse(ligne) } catch { continue }
  if (!j.request || j.request.host !== 'app.guidhote.fr' || !(j.duration > 2)) continue
  const [p, q = ''] = String(j.request.uri).split('?')
  const fin = new Date(j.ts * 1000).toISOString().slice(11, 19)
  const debut = new Date((j.ts - j.duration) * 1000).toISOString().slice(11, 19)
  const h = j.request.headers || {}
  const genre = h['Next-Router-Prefetch'] ? 'préchargement' : (h.Rsc || /_rsc=/.test(q)) ? 'navigation' : 'page'
  console.log(`${debut} → ${fin} ${Math.round(j.duration * 1000)} ms ${j.status} ${j.size} o ${j.request.proto} ${genre} ${p.replace(/[0-9a-f]{8}-[0-9a-f-]{27}/gi, ':id')}`)
}
