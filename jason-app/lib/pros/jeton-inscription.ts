// Jeton de connexion directe après une inscription gratuite (06/12/2026).
// Fabriqué par le site (scripts/lib/pro-offre.cjs, jetonConnexion), vérifié ici :
// « <userId>.<métier>.<expiration en secondes>.<signature> », valable 15 minutes.
import { isProKind, type ProKind } from './metiers'

export type JetonLu = { userId: string; kind: ProKind }

/** Lit et vérifie le jeton. `signer` = HMAC-SHA256 en base64url avec la clé serveur. */
export function lireJetonInscription(t: string | null | undefined, signer: (m: string) => string, nowMs = Date.now()): JetonLu | null {
  const parts = String(t ?? '').split('.')
  if (parts.length !== 4) return null
  const [userId, kind, exp, sig] = parts
  if (!/^[0-9a-f-]{36}$/.test(userId) || !isProKind(kind) || !/^[0-9]{9,11}$/.test(exp)) return null
  if (Number(exp) * 1000 < nowMs) return null
  const attendu = signer(`apres-inscription:${userId}.${kind}.${exp}`)
  if (attendu.length !== sig.length) return null
  let diff = 0
  for (let i = 0; i < sig.length; i++) diff |= attendu.charCodeAt(i) ^ sig.charCodeAt(i)
  return diff === 0 ? { userId, kind } : null
}
