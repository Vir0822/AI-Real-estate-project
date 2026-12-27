import { afterEach, beforeEach, expect, it, vi } from "vitest"
import { checkRateLimit, consumeDailyBudget } from "@/lib/server/rate-limit"

// With the real Upstash client (its own file: rate-limit-upstash.test.ts fakes it): it refuses a URL without
// https:// as soon as it is created, with an error that quotes the URL. No request ever leaves.
beforeEach(() => {
  vi.stubEnv("UPSTASH_REDIS_REST_URL", "secret-host.upstash.io")
  vi.stubEnv("UPSTASH_REDIS_REST_TOKEN", "secret-token")
  vi.spyOn(console, "error").mockImplementation(() => {})
})

afterEach(() => {
  vi.unstubAllEnvs()
  vi.restoreAllMocks()
})

it("survives a malformed Redis URL without logging it", async () => {
  vi.stubEnv("NODE_ENV", "production")

  expect((await checkRateLimit("contact:1.2.3.4")).allowed).toBe(true)
  expect(await consumeDailyBudget("bad-url", 5)).toBe(false)

  const logged = JSON.stringify((console.error as ReturnType<typeof vi.fn>).mock.calls)
  expect(logged).toContain("UrlError")
  expect(logged).not.toContain("secret-")
})
