import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

// The Upstash libraries are replaced with fakes: these tests check how our code uses them and what it does
// when they fail, not Upstash itself.
const limit = vi.fn()
const incr = vi.fn()
const expire = vi.fn()

vi.mock("@upstash/redis", () => ({
  Redis: class {
    incr = incr
    expire = expire
  },
}))

vi.mock("@upstash/ratelimit", () => ({
  Ratelimit: class {
    static slidingWindow = vi.fn(() => "sliding-window")
    limit = limit
  },
}))

import { checkRateLimit, consumeDailyBudget } from "@/lib/server/rate-limit"

describe("with Upstash configured", () => {
  beforeEach(() => {
    vi.stubEnv("UPSTASH_REDIS_REST_URL", "https://example.upstash.io")
    vi.stubEnv("UPSTASH_REDIS_REST_TOKEN", "test-token")
    vi.spyOn(console, "error").mockImplementation(() => {})
    limit.mockReset()
    incr.mockReset()
    expire.mockReset()
  })

  afterEach(() => {
    vi.unstubAllEnvs()
    vi.restoreAllMocks()
  })

  it("uses the shared store and reports a block with the time left", async () => {
    vi.spyOn(Date, "now").mockReturnValue(1_000_000)
    limit.mockResolvedValue({ success: false, reset: 1_000_000 + 90_000 })

    const result = await checkRateLimit("contact:1.2.3.4")

    expect(limit).toHaveBeenCalledTimes(1)
    expect(result).toEqual({ allowed: false, retryAfterMs: 90_000 })
  })

  it.each(["", "a-salt"])("stores a hash instead of the visitor's IP (LOG_SALT=%j)", async (salt) => {
    vi.stubEnv("LOG_SALT", salt)
    limit.mockResolvedValue({ success: true, reset: 0 })
    await checkRateLimit("contact:203.0.113.77")
    await checkRateLimit("contact:203.0.113.78")
    await checkRateLimit("assistant:203.0.113.77")
    // A fresh copy of the module stands for another serverless instance: it must count on the same key.
    vi.resetModules()
    const otherInstance = await import("@/lib/server/rate-limit")
    await otherInstance.checkRateLimit("contact:203.0.113.77")

    const [first, otherIp, otherScope, sameVisitor] = limit.mock.calls.map(([key]) => String(key))
    expect(first).toMatch(/^[0-9a-f]{64}$/)
    expect(new Set([first, otherIp, otherScope]).size).toBe(3)
    expect(sameVisitor).toBe(first)
  })

  it("allows the request when the shared store says so", async () => {
    limit.mockResolvedValue({ success: true, reset: 0 })
    expect(await checkRateLimit("contact:5.6.7.8")).toEqual({ allowed: true, retryAfterMs: 0 })
  })

  it("falls back to the in-memory limiter if Upstash fails, instead of breaking the request", async () => {
    limit.mockRejectedValue(new Error("network down"))
    const key = `fallback:${Math.random()}`

    expect((await checkRateLimit(key, { maxRequests: 1 })).allowed).toBe(true)
    expect((await checkRateLimit(key, { maxRequests: 1 })).allowed).toBe(false)
  })

  it("falls back to the in-memory limiter if Upstash times out (it answers \"allowed\" without counting)", async () => {
    limit.mockResolvedValue({ success: true, reset: 0, reason: "timeout" })
    const key = `timeout:${Math.random()}`

    expect((await checkRateLimit(key, { maxRequests: 1 })).allowed).toBe(true)
    expect((await checkRateLimit(key, { maxRequests: 1 })).allowed).toBe(false)
  })

  it("never logs the visitor's IP when Upstash's error message includes the command", async () => {
    limit.mockRejectedValue(new Error('WRONGPASS invalid token, command was: ["evalsha","inmoai:rl:contact:203.0.113.77"]'))
    await checkRateLimit("contact:203.0.113.77")

    const logged = JSON.stringify((console.error as ReturnType<typeof vi.fn>).mock.calls)
    expect(logged).toContain("WRONGPASS")
    expect(logged).not.toContain("203.0.113.77")
  })

  it("never logs the Redis token when it was pasted wrong and the error message includes it", async () => {
    const error = new TypeError('Headers.append: "Bearer secret-token\\nrest" is an invalid header value.')
    limit.mockRejectedValue(error)
    incr.mockRejectedValue(error)
    await checkRateLimit("contact:1.2.3.4")
    await consumeDailyBudget("token-leak", 5)

    const logged = JSON.stringify((console.error as ReturnType<typeof vi.fn>).mock.calls)
    expect(logged).toContain("TypeError")
    expect(logged).not.toContain("secret-token")
  })

  it("counts the daily budget in the shared store and sets its expiry on the first use", async () => {
    incr.mockResolvedValueOnce(1).mockResolvedValueOnce(2).mockResolvedValueOnce(3)

    expect(await consumeDailyBudget("assistant", 2)).toBe(true)
    expect(expire).toHaveBeenCalledTimes(1)
    expect(await consumeDailyBudget("assistant", 2)).toBe(true)
    expect(await consumeDailyBudget("assistant", 2)).toBe(false)
    expect(expire).toHaveBeenCalledTimes(1)
  })

  it("refuses the daily budget in production if Upstash fails (fail closed), instead of counting per instance", async () => {
    vi.stubEnv("NODE_ENV", "production")
    incr.mockRejectedValue(new Error("network down"))

    expect(await consumeDailyBudget(`closed-${Math.random()}`, 100)).toBe(false)
  })

  it("falls back to memory for the daily budget if Upstash fails outside production", async () => {
    incr.mockRejectedValue(new Error("network down"))
    const name = `fallback-${Math.random()}`

    expect(await consumeDailyBudget(name, 1)).toBe(true)
    expect(await consumeDailyBudget(name, 1)).toBe(false)
  })
})
