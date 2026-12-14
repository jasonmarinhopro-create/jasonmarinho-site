// Pointe des noms de domaine OVH vers le serveur, par l'API OVH.
// Ne touche qu'aux enregistrements A, AAAA et CNAME des noms listés :
// les MX, SPF et autres (boîte mail OVH) restent intacts.
//
//   node ovh-dns.mjs guidhote.fr:@,www,app guidehote.fr:@,www
//
// Variables : OVH_APPLICATION_KEY, OVH_APPLICATION_SECRET, OVH_CONSUMER_KEY,
// SERVEUR_IPV4, SERVEUR_IPV6. Sortie sans aucun secret (dépôt public).
import { createHash } from 'node:crypto'

const API = 'https://eu.api.ovh.com/1.0'
const { OVH_APPLICATION_KEY: AK, OVH_APPLICATION_SECRET: AS, OVH_CONSUMER_KEY: CK } = process.env
const V4 = process.env.SERVEUR_IPV4, V6 = process.env.SERVEUR_IPV6
if (!AK || !AS || !CK || (!V4 && !process.argv.includes('--fichier'))) { console.error('Clés OVH ou adresse du serveur manquantes.'); process.exit(1) }

let decalage = 0
async function ovh(methode, chemin, corps) {
  const url = API + chemin
  const body = corps === undefined ? '' : JSON.stringify(corps)
  for (let essai = 1; ; essai++) {
    const ts = String(Math.round(Date.now() / 1000) + decalage)
    const sig = '$1$' + createHash('sha1').update([AS, CK, methode, url, body, ts].join('+')).digest('hex')
    try {
      const r = await fetch(url, {
        method: methode, cache: 'no-store', body: body || undefined,
        headers: { 'Content-Type': 'application/json', 'X-Ovh-Application': AK, 'X-Ovh-Consumer': CK, 'X-Ovh-Timestamp': ts, 'X-Ovh-Signature': sig },
      })
      const texte = await r.text()
      if (r.status >= 500 && essai < 4) { await new Promise(s => setTimeout(s, 2000 * essai)); continue }
      if (!r.ok) throw new Error(`${methode} ${chemin} : HTTP ${r.status} ${texte.slice(0, 200)}`)
      return texte ? JSON.parse(texte) : null
    } catch (e) {
      if (essai < 4 && !String(e.message).includes('HTTP 4')) { await new Promise(s => setTimeout(s, 2000 * essai)); continue }
      throw e
    }
  }
}

const t = await fetch(API + '/auth/time', { cache: 'no-store' }).then(r => r.text())
decalage = Number(t) - Math.round(Date.now() / 1000)

const nettoie = (v) => String(v).replace(/^"|"$/g, '').replace(/"\s*"/g, '').trim()

// Enregistrements précis (e-mails…) : node ovh-dns.mjs --fichier dns/guidhote.fr.json
// SPF : OVH range les SPF sous le type « SPF » ou « TXT » ; on cherche les deux.
async function enregistrements(fichier) {
  const zone = fichier.split('/').pop().replace(/\.json$/, '')
  if (absente(zone)) return
  const { readFileSync } = await import('node:fs')
  let modifie = false
  for (const e of JSON.parse(readFileSync(fichier, 'utf8'))) {
    const types = e.type === 'SPF' || (e.type === 'TXT' && /^v=spf1/.test(e.cible)) ? ['SPF', 'TXT'] : [e.type]
    const presents = []
    for (const t of types) {
      for (const id of await ovh('GET', `/domain/zone/${zone}/record?fieldType=${t}&subDomain=${encodeURIComponent(e.sous)}`)) {
        presents.push(await ovh('GET', `/domain/zone/${zone}/record/${id}`))
      }
    }
    const nom = `${e.type} ${e.sous}.${zone}`
    // Pour TXT, ne regarde que les valeurs de même nature (DKIM, SPF, DMARC)
    const famille = (v) => nettoie(v).split(/[;\s]/)[0]
    const memes = presents.filter((a) => e.type !== 'TXT' || famille(a.target) === famille(e.cible))
    if (memes.some((a) => nettoie(a.target) === nettoie(e.cible))) { console.log(`${nom} : déjà bon`); continue }
    if (e.siAbsent && memes.length) { console.log(`${nom} : une valeur existe déjà, gardée`); continue }
    if (e.remplacer) for (const a of memes) await ovh('DELETE', `/domain/zone/${zone}/record/${a.id}`)
    await ovh('POST', `/domain/zone/${zone}/record`, { fieldType: e.type, subDomain: e.sous, target: e.cible, ttl: 300 })
    console.log(`${nom} : ajouté${memes.length && e.remplacer ? ` (${memes.length} ancien(s) remplacé(s))` : ''}`)
    modifie = true
  }
  if (modifie) await ovh('POST', `/domain/zone/${zone}/refresh`)
}
// Une zone pas encore créée chez OVH (ex. jasonmarinho.com avant son déménagement) est sautée sans erreur.
const zonesOvh = new Set(await ovh('GET', '/domain/zone'))
const absente = (zone) => { if (zonesOvh.has(zone)) return false; console.log(`${zone} : zone pas encore créée chez OVH, sautée`); return true }

// Republier une zone (sa version servie par les serveurs OVH) : --rafraichir jasonmarinho.com
const iR = process.argv.indexOf('--rafraichir')
if (iR > 0) {
  for (const zone of process.argv.slice(iR + 1)) {
    if (absente(zone)) continue
    console.log(zone, 'état :', JSON.stringify(await ovh('GET', `/domain/zone/${zone}/status`)))
    await ovh('POST', `/domain/zone/${zone}/refresh`)
    console.log(zone, ': zone republiée')
  }
  process.exit(0)
}

// Lecture seule : node ovh-dns.mjs --lister jasonmarinho.com (données DNS publiques)
const iL = process.argv.indexOf('--lister')
if (iL > 0) {
  for (const zone of process.argv.slice(iL + 1)) {
    if (absente(zone)) continue
    const ids = await ovh('GET', `/domain/zone/${zone}/record`)
    const lignes = []
    for (const id of ids) { const r = await ovh('GET', `/domain/zone/${zone}/record/${id}`); lignes.push(`${r.fieldType.padEnd(6)} ${(r.subDomain || '@').padEnd(28)} ${String(r.target).slice(0, 90)}`) }
    console.log(`== ${zone} (${ids.length} enregistrements)\n` + lignes.sort().join('\n'))
  }
  process.exit(0)
}

const iF = process.argv.indexOf('--fichier')
if (iF > 0) {
  for (const f of process.argv.slice(iF + 1)) await enregistrements(f)
  process.exit(0)
}

let change = false
for (const arg of process.argv.slice(2)) {
  const [zone, noms] = arg.split(':')
  if (absente(zone)) continue
  for (const nom of noms.split(',')) {
    const sous = nom === '@' ? '' : nom
    const voulu = [{ type: 'A', cible: V4 }, ...(V6 ? [{ type: 'AAAA', cible: V6 }] : [])]
    const ids = []
    for (const type of ['A', 'AAAA', 'CNAME']) {
      ids.push(...(await ovh('GET', `/domain/zone/${zone}/record?fieldType=${type}&subDomain=${encodeURIComponent(sous)}`)).map(id => ({ id, type })))
    }
    const actuels = await Promise.all(ids.map(({ id }) => ovh('GET', `/domain/zone/${zone}/record/${id}`)))
    const ok = voulu.every(v => actuels.some(a => a.fieldType === v.type && a.target === v.cible)) && actuels.length === voulu.length
    const affiche = `${sous || '@'}.${zone}`
    if (ok) { console.log(`${affiche} : déjà bon`); continue }
    for (const a of actuels) await ovh('DELETE', `/domain/zone/${zone}/record/${a.id}`)
    for (const v of voulu) await ovh('POST', `/domain/zone/${zone}/record`, { fieldType: v.type, subDomain: sous, target: v.cible, ttl: 300 })
    console.log(`${affiche} : ${actuels.length} ancien(s) remplacé(s) par ${voulu.map(v => v.type).join(' + ')}`)
    change = true
  }
  if (change) await ovh('POST', `/domain/zone/${zone}/refresh`)
}
console.log(change ? 'Zone(s) mise(s) à jour.' : 'Rien à changer.')
