// Connexions gardées ouvertes vers Supabase, Stripe, etc. (13/12/2026, serveur
// OVH). Par défaut, Node ferme une connexion inutilisée au bout de 4 s : la
// requête suivante repaie la recherche DNS, la connexion et le chiffrement
// (environ 40 ms mesurés depuis le serveur, contre 6 ms de trajet). Ici, les
// connexions restent ouvertes 60 s et les adresses DNS sont gardées 60 s.
// Sur Vercel, rien ne change (chaque fonction vit peu de temps).
import { Agent, setGlobalDispatcher } from 'undici'
import dns from 'node:dns'

type LookupCb = (err: NodeJS.ErrnoException | null, address: string | dns.LookupAddress[], family?: number) => void
const cache = new Map<string, { at: number; addrs: dns.LookupAddress[] }>()
const TTL_MS = 60_000

/** dns.lookup avec mémoire de 60 s (repli sur la résolution normale en cas d'erreur) */
export function cachedLookup(host: string, opts: dns.LookupOptions, cb: LookupCb): void {
  const key = `${host}|${opts.family ?? 0}`
  const hit = cache.get(key)
  const reply = (addrs: dns.LookupAddress[]) => (opts.all ? cb(null, addrs) : cb(null, addrs[0].address, addrs[0].family))
  if (hit && Date.now() - hit.at < TTL_MS && hit.addrs.length) return reply(hit.addrs)
  dns.lookup(host, { ...opts, all: true }, (err, addrs) => {
    if (err || !addrs.length) {
      if (hit?.addrs.length) return reply(hit.addrs) // DNS en panne : dernière adresse connue
      return cb(err ?? new Error(`DNS ${host}`), opts.all ? [] : '')
    }
    cache.set(key, { at: Date.now(), addrs })
    reply(addrs)
  })
}

let installed = false
export function installKeepAlive(): void {
  if (installed) return
  installed = true
  setGlobalDispatcher(new Agent({
    keepAliveTimeout: 60_000,
    keepAliveMaxTimeout: 120_000,
    connections: 64,
    connect: { lookup: cachedLookup as never, timeout: 10_000 },
  }))
}
