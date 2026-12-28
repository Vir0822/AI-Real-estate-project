import 'server-only';
import { createHmac } from "node:crypto"
import { isIPv6 } from "node:net"
import { LRUCache } from "lru-cache"
import { Ratelimit, type Duration } from "@upstash/ratelimit"
import { Redis } from "@upstash/redis"
import { describeError } from "@/lib/server/describe-error"

/**
 * Sliding-window rate limiter keyed by an arbitrary string (e.g. `contact:<ip>`), plus a global
 * daily budget counter.
 *
 * Two backends, picked at call time:
 * - Upstash Redis (when UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN are set): the counters are
 *   shared by every serverless instance, so the limit can't be dodged by hitting a different instance.
 * - In-memory LRU (local development, tests, or if Upstash is unreachable): per-process only. It is
 *   the fallback, not the production plan — on multi-instance platforms each instance counts separately.
 *
 * A Redis outage must never take the site down, so errors fall back to the in-memory backend.
 */
const DEFAULT_WINDOW_MS = 15 * 60 * 1000
const DEFAULT_MAX_REQUESTS = 5
/** Start of every key this site stores in Redis. */
export const KEY_PREFIX = "inmoai"

const memoryHits = new LRUCache<string, number[]>({
  max: 10_000,
  ttl: 60 * 60 * 1000,
})

const memoryBudget = new LRUCache<string, number>({
  max: 100,
  ttl: 48 * 60 * 60 * 1000,
})

let redisClient: Redis | undefined
const limiters = new Map<string, Ratelimit>()

export function getRedis(): Redis | null {
  const url = process.env.UPSTASH_REDIS_REST_URL
  const token = process.env.UPSTASH_REDIS_REST_TOKEN
  if (!url || !token) return null
  redisClient ??= new Redis({ url, token })
  return redisClient
}

function getLimiter(redis: Redis, maxRequests: number, windowMs: number): Ratelimit {
  const id = `${maxRequests}:${windowMs}`
  let limiter = limiters.get(id)
  if (!limiter) {
    limiter = new Ratelimit({
      redis,
      limiter: Ratelimit.slidingWindow(maxRequests, `${windowMs} ms` as Duration),
      prefix: `${KEY_PREFIX}:rl`,
    })
    limiters.set(id, limiter)
  }
  return limiter
}

/**
 * The key as stored in Redis: hashed, because most keys carry the visitor's IP, which is personal data. The
 * secret must be the same on every instance, or each one would count the same visitor separately: that rules
 * out security-log's random fallback salt, so without LOG_SALT the Redis token (always set here) is used.
 */
export function toStoredKey(key: string): string {
  const secret = process.env.LOG_SALT || process.env.UPSTASH_REDIS_REST_TOKEN || ""
  return createHmac("sha256", secret).update(`rate-limit:${key}`).digest("hex")
}

function isProduction(): boolean {
  return process.env.NODE_ENV === "production"
}

/** How many trusted proxies sit in front of the app (TRUSTED_PROXY_HOPS, default 1). */
function trustedProxyHops(): number {
  const configured = Number(process.env.TRUSTED_PROXY_HOPS)
  return Number.isInteger(configured) && configured > 0 ? configured : 1
}

/**
 * The address as a rate-limit key. An IPv6 connection usually owns a whole /64 (2^64 addresses), so keying
 * by the full address would let one visitor use a new one per request: the /64 network is the key instead.
 */
function toRateLimitAddress(ip: string): string {
  if (!isIPv6(ip)) return ip
  const mappedIpv4 = /^::ffff:(\d+\.\d+\.\d+\.\d+)$/i.exec(ip)
  if (mappedIpv4) return mappedIpv4[1]

  // "::" stands for as many zero groups as needed to reach eight.
  const [head, tail] = ip.split("::").map((part) => part.split(":").filter(Boolean))
  const groups = tail ? [...head, ...Array<string>(Math.max(0, 8 - head.length - tail.length)).fill("0"), ...tail] : head
  return `${groups.slice(0, 4).map((group) => parseInt(group, 16).toString(16)).join(":")}::/64`
}

/**
 * Reads the caller's IP from forwarding headers, to use as a rate-limit key (IPv6 grouped by /64). Falls
 * back to "unknown".
 *
 * 1. `x-vercel-forwarded-for`: set by Vercel's edge, which overwrites anything the client sent, so it
 *    holds the real client address even when another CDN sits in front of Vercel. Read only when running
 *    on Vercel (it sets VERCEL=1): anywhere else nobody overwrites it, so a client could forge it.
 * 2. `x-forwarded-for`: a comma-separated list where each hop APPENDS the address it saw. The first
 *    entries are whatever the client claimed (spoofable); only the entries added by our own proxies can
 *    be trusted. With N trusted proxies (TRUSTED_PROXY_HOPS, default 1) the client is the N-th entry
 *    from the end. Reading the wrong one either lets a client pick a new IP per request (bypassing the
 *    limit) or puts every visitor in the proxy's bucket (letting one client block everybody).
 * 3. `x-real-ip`, then "unknown" — a bucket every header-less request shares, so it is logged in production.
 */
export function getClientIp(headers: { get(name: string): string | null }): string {
  const vercelIp = process.env.VERCEL ? headers.get("x-vercel-forwarded-for")?.split(",")[0]?.trim() : undefined
  if (vercelIp) return toRateLimitAddress(vercelIp)

  const hops = (headers.get("x-forwarded-for") ?? "")
    .split(",")
    .map((hop) => hop.trim())
    .filter(Boolean)
  const trusted = trustedProxyHops()
  if (hops.length >= trusted) return toRateLimitAddress(hops[hops.length - trusted])

  const realIp = headers.get("x-real-ip")
  if (realIp) return toRateLimitAddress(realIp)

  if (isProduction()) console.warn("[security] client IP unavailable: request rate-limited in the shared \"unknown\" bucket")
  return "unknown"
}

/**
 * What to log about a store error: never its message, which can hold the Redis token or URL (when they were
 * pasted wrong) or the visitor's raw IP (Upstash appends the command). Only Redis's own code for a rejected
 * credential is kept, to tell a wrong token from an outage.
 */
export function describeStoreError(error: unknown): string {
  const code = error instanceof Error ? /^(WRONGPASS|NOAUTH|NOPERM)\b/.exec(error.message)?.[1] : undefined
  return code ? `${describeError(error)} ${code}` : describeError(error)
}

/** Whole minutes to show in a "try again in N minute(s)" message; never less than 1. */
export function retryAfterMinutes(retryAfterMs: number): number {
  return Math.max(1, Math.ceil(retryAfterMs / 60_000))
}

function checkMemoryRateLimit(key: string, windowMs: number, maxRequests: number): { allowed: boolean; retryAfterMs: number } {
  const now = Date.now()
  const timestamps = (memoryHits.get(key) ?? []).filter((timestamp) => now - timestamp < windowMs)

  if (timestamps.length >= maxRequests) {
    const retryAfterMs = windowMs - (now - timestamps[0])
    return { allowed: false, retryAfterMs }
  }

  timestamps.push(now)
  // The entry must live as long as its window: with the cache's 1 h default a 24 h limit would reset
  // after an hour without requests.
  memoryHits.set(key, timestamps, { ttl: Math.max(windowMs, 60 * 60 * 1000) })
  return { allowed: true, retryAfterMs: 0 }
}

export async function checkRateLimit(
  key: string,
  options?: { windowMs?: number; maxRequests?: number }
): Promise<{ allowed: boolean; retryAfterMs: number }> {
  const windowMs = options?.windowMs ?? DEFAULT_WINDOW_MS
  const maxRequests = options?.maxRequests ?? DEFAULT_MAX_REQUESTS

  try {
    // Inside the try: creating the client throws if the URL is malformed.
    const redis = getRedis()
    if (redis) {
      const { success, reset, reason } = await getLimiter(redis, maxRequests, windowMs).limit(toStoredKey(key))
      // When Redis is slow, Upstash answers "allowed" without having counted anything: treat it as an outage.
      if (reason === "timeout") throw new DOMException("Rate limit store timed out", "TimeoutError")
      return { allowed: success, retryAfterMs: success ? 0 : Math.max(0, reset - Date.now()) }
    }
  } catch (error) {
    console.error("Rate limit store unavailable, using the in-memory fallback:", describeStoreError(error))
  }

  return checkMemoryRateLimit(key, windowMs, maxRequests)
}

/**
 * Counts one use against a global per-day budget (UTC day) and says whether it still fits.
 * Unlike the per-IP limit, this one can't be dodged by rotating addresses: it caps the total spend.
 *
 * In production it FAILS CLOSED: without the shared store (missing config or an outage), each serverless
 * instance would count from zero and the cap on spend would be multiplied by the number of instances.
 * Refusing is the safe answer here, unlike the per-IP limiter, whose fallback only keeps the site usable.
 * Outside production the in-memory counter is used, so development and tests need no Redis.
 */
export async function consumeDailyBudget(name: string, limit: number): Promise<boolean> {
  const day = new Date().toISOString().slice(0, 10)
  const key = `${KEY_PREFIX}:budget:${name}:${day}`

  try {
    const redis = getRedis()
    if (redis) {
      const count = await redis.incr(key)
      if (count === 1) await redis.expire(key, 48 * 60 * 60)
      return count <= limit
    }
    if (isProduction()) {
      console.error("[security] budget store not configured (UPSTASH_REDIS_REST_URL/TOKEN): refusing the request (fail closed)")
      return false
    }
  } catch (error) {
    if (isProduction()) {
      console.error("[security] budget store unavailable: refusing the request (fail closed):", describeStoreError(error))
      return false
    }
    console.error("Budget store unavailable, using the in-memory fallback:", describeStoreError(error))
  }

  const count = (memoryBudget.get(key) ?? 0) + 1
  memoryBudget.set(key, count)
  return count <= limit
}
