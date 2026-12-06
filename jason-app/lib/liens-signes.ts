// Liens signés des e-mails (06/12/2026) : relance de l'hôte, avis vérifiés,
// désinscription. Un jeton = des valeurs séparées par des points, une date
// d'expiration (secondes, base 36) et une signature HMAC sur le tout, avec
// une portée (« relance », « avis »…) pour qu'un jeton ne serve jamais à autre
// chose. Sans table ni connexion. Module pur, testé (liens-signes.test.ts).
import { createHmac, timingSafeEqual } from 'crypto'

const SAFE = /^[A-Za-z0-9_-]+$/

function sign(scope: string, body: string, secret: string) {
  return createHmac('sha256', secret).update(`${scope}:${body}`).digest('base64url').slice(0, 24)
}

/** `parts` : valeurs sans point (uuid, mots-clés, base64url). `exp` : date d'expiration. */
export function signerLien(scope: string, parts: string[], exp: Date, secret: string): string {
  if (!secret) throw new Error('secret manquant')
  for (const p of parts) if (!SAFE.test(p)) throw new Error(`valeur non signable : ${p}`)
  const body = [...parts, Math.floor(exp.getTime() / 1000).toString(36)].join('.')
  return `${body}.${sign(scope, body, secret)}`
}

export type LienVerifie = { ok: true; parts: string[] } | { ok: false; raison: 'invalide' | 'expire' }

/** Valeurs signées si le jeton est valable pour cette portée et pas expiré. */
export function verifierLien(scope: string, token: string, nbParts: number, secret: string, now = new Date()): LienVerifie {
  const bits = String(token || '').split('.')
  if (!secret || bits.length !== nbParts + 2) return { ok: false, raison: 'invalide' }
  const sig = bits.pop() as string
  const body = bits.join('.')
  const expected = Buffer.from(sign(scope, body, secret))
  const got = Buffer.from(sig)
  if (expected.length !== got.length || !timingSafeEqual(expected, got)) return { ok: false, raison: 'invalide' }
  const exp = parseInt(bits.pop() as string, 36)
  if (!Number.isFinite(exp) || exp * 1000 < now.getTime()) return { ok: false, raison: 'expire' }
  return { ok: true, parts: bits }
}

/** Adresse e-mail en base64url (désinscription) */
export const emailVersPart = (email: string) => Buffer.from(email.trim().toLowerCase(), 'utf8').toString('base64url')
export const partVersEmail = (part: string) => Buffer.from(part, 'base64url').toString('utf8')
