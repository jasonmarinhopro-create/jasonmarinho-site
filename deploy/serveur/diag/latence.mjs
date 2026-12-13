// Mesure de latence depuis le conteneur de l'app (diagnostic manuel).
// N'affiche que des durées en millisecondes, jamais de clé ni de donnée.
import dns from 'node:dns/promises'
const url = process.env.NEXT_PUBLIC_SUPABASE_URL
const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
const host = new URL(url).host
const t = async f => { const s = performance.now(); try { await f() } catch (e) { return `erreur ${e.cause?.code || e.message}` } return Math.round(performance.now() - s) }
console.log('Node', process.version)
console.log('DNS (4 fois) :', [await t(() => dns.lookup(host)), await t(() => dns.lookup(host)), await t(() => dns.lookup(host, { all: true })), await t(() => dns.lookup(host))].join(' '))
const appel = () => fetch(`${url}/auth/v1/health`, { headers: { apikey: key }, cache: 'no-store' }).then(r => r.arrayBuffer())
const seq = []; for (let i = 0; i < 8; i++) seq.push(await t(appel))
console.log('Supabase, 8 appels à la suite (ms) :', seq.join(' '))
const par = await Promise.all(Array.from({ length: 30 }, () => t(appel)))
par.sort((a, b) => a - b)
console.log('Supabase, 30 appels en même temps (ms) : min', par[0], 'médiane', par[15], 'max', par[29])
const rest = () => fetch(`${url}/rest/v1/formations?select=id&limit=1`, { headers: { apikey: key, Authorization: `Bearer ${key}` }, cache: 'no-store' }).then(r => r.arrayBuffer())
const r2 = []; for (let i = 0; i < 5; i++) r2.push(await t(rest))
console.log('Supabase lecture de table, 5 à la suite (ms) :', r2.join(' '))

// Résolution des noms vers chaque service (lookup = méthode de Node, via le
// système ; resolve4 = requête DNS directe), 3 fois chacun, puis 40 en même temps
const hotes = [host, 'api.stripe.com', 'api.affilae.com', 'api.github.com', 'oauth2.googleapis.com', 'searchconsole.googleapis.com', 'api.brevo.com', 'api.resend.com', 'app.guidhote.fr']
for (const h of hotes) {
  const l = []; for (let i = 0; i < 3; i++) l.push(await t(() => dns.lookup(h)))
  const r = []; for (let i = 0; i < 2; i++) r.push(await t(() => dns.resolve4(h)))
  const six = await t(() => dns.resolve6(h))
  console.log(`DNS ${h} : lookup ${l.join(' ')} | resolve4 ${r.join(' ')} | resolve6 ${six}`)
}
const rafale = await Promise.all(hotes.flatMap(h => Array.from({ length: 5 }, () => t(() => dns.lookup(h)))))
rafale.sort((a, b) => (typeof a === 'number' ? a : 1e9) - (typeof b === 'number' ? b : 1e9))
console.log('DNS, 45 en même temps : médiane', rafale[22], 'pire', rafale[44])
