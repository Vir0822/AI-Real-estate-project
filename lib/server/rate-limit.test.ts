import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { checkRateLimit, consumeDailyBudget, getClientIp, retryAfterMinutes } from "@/lib/server/rate-limit"

function headersFrom(values: Record<string, string>) {
  return { get: (name: string) => values[name] ?? null }
}

describe("getClientIp", () => {
  it("uses the last address in x-forwarded-for (the trusted hop, not the client-claimed one)", () => {
    expect(getClientIp(headersFrom({ "x-forwarded-for": "1.2.3.4, 5.6.7.8" }))).toBe("5.6.7.8")
  })

  it("works with a single address (no proxy chain)", () => {
    expect(getClientIp(headersFrom({ "x-forwarded-for": "1.2.3.4" }))).toBe("1.2.3.4")
  })

  it("falls back to x-real-ip when x-forwarded-for is missing", () => {
    expect(getClientIp(headersFrom({ "x-real-ip": "9.9.9.9" }))).toBe("9.9.9.9")
  })

  it("falls back to \"unknown\" when neither header is present", () => {
    expect(getClientIp(headersFrom({}))).toBe("unknown")
  })

  describe("x-vercel-forwarded-for", () => {
    const headers = headersFrom({ "x-vercel-forwarded-for": "203.0.113.9", "x-forwarded-for": "9.9.9.9, 198.51.100.1" })

    afterEach(() => {
      vi.unstubAllEnvs()
    })

    it("wins over x-forwarded-for on Vercel, where the client can't forge it", () => {
      vi.stubEnv("VERCEL", "1")
      expect(getClientIp(headers)).toBe("203.0.113.9")
    })

    it("is ignored anywhere else, where the client can", () => {
      vi.stubEnv("VERCEL", "")
      expect(getClientIp(headers)).toBe("198.51.100.1")
    })
  })

  it("groups IPv6 by /64, so rotating addresses inside one connection doesn't dodge the limit", () => {
    const ipFrom = (ip: string) => getClientIp(headersFrom({ "x-forwarded-for": ip }))
    expect(ipFrom("2001:db8:1:1::5")).toBe("2001:db8:1:1::/64")
    expect(ipFrom("2001:0DB8:0001:0001:ffff:1:2:3")).toBe("2001:db8:1:1::/64")
    expect(ipFrom("2001:db8:1:2::5")).toBe("2001:db8:1:2::/64")
    expect(ipFrom("2001:db8::5")).toBe("2001:db8:0:0::/64")
  })

  it("reads an IPv4 address written as IPv6 as that IPv4", () => {
    expect(getClientIp(headersFrom({ "x-forwarded-for": "::ffff:203.0.113.9" }))).toBe("203.0.113.9")
  })

  describe("with several trusted proxies (TRUSTED_PROXY_HOPS)", () => {
    afterEach(() => {
      vi.unstubAllEnvs()
    })

    it("skips the proxies' own entries and reads the client's", () => {
      vi.stubEnv("TRUSTED_PROXY_HOPS", "2")
      // client spoof, real client (added by the CDN), CDN (added by the platform)
      const headers = headersFrom({ "x-forwarded-for": "6.6.6.6, 203.0.113.50, 104.16.0.1" })
      expect(getClientIp(headers)).toBe("203.0.113.50")
    })

    it("doesn't trust a chain shorter than the proxies configured", () => {
      vi.stubEnv("TRUSTED_PROXY_HOPS", "2")
      expect(getClientIp(headersFrom({ "x-forwarded-for": "6.6.6.6", "x-real-ip": "203.0.113.7" }))).toBe("203.0.113.7")
    })

    it("ignores an invalid setting and assumes one proxy", () => {
      vi.stubEnv("TRUSTED_PROXY_HOPS", "abc")
      expect(getClientIp(headersFrom({ "x-forwarded-for": "1.2.3.4, 5.6.7.8" }))).toBe("5.6.7.8")
    })
  })
})

describe("checkRateLimit", () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date("2026-01-01T00:00:00.000Z"))
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it("allows requests while the max isn't exceeded", async () => {
    const key = `test:${Math.random()}`
    for (let i = 0; i < 5; i++) {
      expect((await checkRateLimit(key, { maxRequests: 5 })).allowed).toBe(true)
    }
  })

  it("blocks the request that exceeds the max within the window", async () => {
    const key = `test:${Math.random()}`
    for (let i = 0; i < 3; i++) await checkRateLimit(key, { maxRequests: 3 })

    const result = await checkRateLimit(key, { maxRequests: 3 })
    expect(result.allowed).toBe(false)
    expect(result.retryAfterMs).toBeGreaterThan(0)
  })

  it("allows requests again once the time window has passed", async () => {
    const key = `test:${Math.random()}`
    await checkRateLimit(key, { windowMs: 1_000, maxRequests: 1 })
    expect((await checkRateLimit(key, { windowMs: 1_000, maxRequests: 1 })).allowed).toBe(false)

    vi.setSystemTime(new Date("2026-01-01T00:00:01.001Z"))
    expect((await checkRateLimit(key, { windowMs: 1_000, maxRequests: 1 })).allowed).toBe(true)
  })

  it("counts over 15 minutes when no window is given, as the contact form does", async () => {
    const key = `test-${crypto.randomUUID()}`
    await checkRateLimit(key, { maxRequests: 1 })

    vi.advanceTimersByTime(15 * 60 * 1000 - 1)
    expect((await checkRateLimit(key, { maxRequests: 1 })).allowed).toBe(false)

    vi.advanceTimersByTime(1)
    expect((await checkRateLimit(key, { maxRequests: 1 })).allowed).toBe(true)
  })

  it("keeps a long window's hits beyond the cache's 1 h default lifetime", async () => {
    const key = `day:${Math.random()}`
    const day = { windowMs: 24 * 60 * 60 * 1000, maxRequests: 1 }
    await checkRateLimit(key, day)

    vi.setSystemTime(new Date("2026-01-01T03:00:00.000Z"))
    expect((await checkRateLimit(key, day)).allowed).toBe(false)
  })

  it("tracks each key independently", async () => {
    const keyA = `a:${Math.random()}`
    const keyB = `b:${Math.random()}`
    await checkRateLimit(keyA, { maxRequests: 1 })

    expect((await checkRateLimit(keyA, { maxRequests: 1 })).allowed).toBe(false)
    expect((await checkRateLimit(keyB, { maxRequests: 1 })).allowed).toBe(true)
  })
})

describe("consumeDailyBudget", () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date("2026-03-10T12:00:00.000Z"))
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it("allows uses up to the limit and refuses the next one", async () => {
    const name = `budget-${Math.random()}`
    expect(await consumeDailyBudget(name, 2)).toBe(true)
    expect(await consumeDailyBudget(name, 2)).toBe(true)
    expect(await consumeDailyBudget(name, 2)).toBe(false)
  })

  it("starts a fresh budget on the next UTC day", async () => {
    const name = `budget-${Math.random()}`
    expect(await consumeDailyBudget(name, 1)).toBe(true)
    expect(await consumeDailyBudget(name, 1)).toBe(false)

    vi.setSystemTime(new Date("2026-03-11T00:00:01.000Z"))
    expect(await consumeDailyBudget(name, 1)).toBe(true)
  })

  it("refuses in production when no shared store is configured (fail closed)", async () => {
    vi.stubEnv("NODE_ENV", "production")
    vi.stubEnv("UPSTASH_REDIS_REST_URL", "")
    vi.spyOn(console, "error").mockImplementation(() => {})
    try {
      expect(await consumeDailyBudget(`budget-${Math.random()}`, 100)).toBe(false)
    } finally {
      vi.unstubAllEnvs()
      vi.restoreAllMocks()
    }
  })

  it("keeps separate budgets per name", async () => {
    const a = `a-${Math.random()}`
    const b = `b-${Math.random()}`
    expect(await consumeDailyBudget(a, 1)).toBe(true)
    expect(await consumeDailyBudget(a, 1)).toBe(false)
    expect(await consumeDailyBudget(b, 1)).toBe(true)
  })
})

describe("retryAfterMinutes", () => {
  it("rounds up to whole minutes and never shows less than 1", () => {
    expect(retryAfterMinutes(0)).toBe(1)
    expect(retryAfterMinutes(5_000)).toBe(1)
    expect(retryAfterMinutes(60_001)).toBe(2)
    expect(retryAfterMinutes(15 * 60_000)).toBe(15)
  })
})
