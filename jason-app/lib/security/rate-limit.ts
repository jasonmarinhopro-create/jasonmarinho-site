import { Ratelimit } from '@upstash/ratelimit'
import { Redis } from '@upstash/redis'

// Vercel × Upstash integration creates <prefix>_REST_API_* vars.
// 08/12/2026 : nouvelle base à Francfort (UE, Upstash n'a pas Paris), préfixe KV ; l'ancienne
// (Washington, préfixe UPSTASH_REDIS_REST_KV) sert de repli tant qu'elle est branchée.
const UPSTASH_URL =
  process.env.KV_REST_API_URL ||
  process.env.UPSTASH_REDIS_REST_URL ||
  process.env.UPSTASH_REDIS_REST_KV_REST_API_URL

const UPSTASH_TOKEN =
  process.env.KV_REST_API_TOKEN ||
  process.env.UPSTASH_REDIS_REST_TOKEN ||
  process.env.UPSTASH_REDIS_REST_KV_REST_API_TOKEN

const HAS_UPSTASH = !!(UPSTASH_URL && UPSTASH_TOKEN)

const redis = HAS_UPSTASH ? new Redis({ url: UPSTASH_URL!, token: UPSTASH_TOKEN! }) : null

// Cache one Ratelimit instance per (bucket, max, windowMs) tuple
const upstashCache = new Map<string, Ratelimit>()

function getUpstashLimiter(bucket: string, max: number, windowMs: number): Ratelimit {
  const cacheKey = `${bucket}:${max}:${windowMs}`
  let limiter = upstashCache.get(cacheKey)
  if (!limiter) {
    limiter = new Ratelimit({
      redis: redis!,
      limiter: Ratelimit.slidingWindow(max, `${windowMs} ms`),
      analytics: false,
      prefix: `rl:${bucket}`,
    })
    upstashCache.set(cacheKey, limiter)
  }
  return limiter
}

// ── In-memory fallback (per-instance) ──────────────────────────
type Entry = { count: number; resetAt: number }
const BUCKETS = new Map<string, Map<string, Entry>>()

function getBucket(name: string): Map<string, Entry> {
  let bucket = BUCKETS.get(name)
  if (!bucket) {
    bucket = new Map()
    BUCKETS.set(name, bucket)
  }
  return bucket
}

function sweep(bucket: Map<string, Entry>, now: number) {
  if (bucket.size < 500) return
  for (const [k, v] of bucket) if (v.resetAt < now) bucket.delete(k)
}

function memoryRateLimit(
  bucketName: string,
  key: string,
  max: number,
  windowMs: number,
): RateLimitResult {
  const bucket = getBucket(bucketName)
  const now = Date.now()
  sweep(bucket, now)
  const entry = bucket.get(key)
  if (!entry || entry.resetAt < now) {
    bucket.set(key, { count: 1, resetAt: now + windowMs })
    return { allowed: true, remaining: max - 1, resetAt: now + windowMs }
  }
  if (entry.count >= max) {
    return { allowed: false, remaining: 0, resetAt: entry.resetAt }
  }
  entry.count++
  return { allowed: true, remaining: max - entry.count, resetAt: entry.resetAt }
}

// ── Public API ─────────────────────────────────────────────────
export interface RateLimitResult {
  allowed: boolean
  remaining: number
  resetAt: number
}

export async function rateLimit(
  bucketName: string,
  key: string,
  max: number,
  windowMs: number,
): Promise<RateLimitResult> {
  if (HAS_UPSTASH) {
    try {
      const limiter = getUpstashLimiter(bucketName, max, windowMs)
      const r = await limiter.limit(key)
      return {
        allowed: r.success,
        remaining: r.remaining,
        resetAt: r.reset,
      }
    } catch {
      // Network blip → fall back to memory rather than blocking the user
      return memoryRateLimit(bucketName, key, max, windowMs)
    }
  }
  return memoryRateLimit(bucketName, key, max, windowMs)
}

export function getClientIp(req: Request | { headers: Headers }): string {
  const h = req.headers
  // On privilégie `x-real-ip`, posé par l'infrastructure Vercel avec la vraie
  // IP du client et non falsifiable par l'appelant. `x-forwarded-for` est
  // laissé en dernier recours (dev local / autres hébergeurs) : son premier
  // élément est contrôlable par le client et servirait sinon à contourner le
  // rate-limiting en changeant l'en-tête à chaque requête.
  return (
    h.get('x-real-ip')?.trim() ||
    h.get('cf-connecting-ip')?.trim() ||
    h.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    'unknown'
  )
}
