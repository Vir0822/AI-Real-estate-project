import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

const store = new Map<string, string>()
const set = vi.fn()

vi.mock("@upstash/redis", () => ({
  Redis: class {
    set = set
    get = async (key: string) => store.get(key) ?? null
    del = async (key: string) => store.delete(key)
  },
}))

import { beginSend, finishSend } from "@/lib/server/send-once"

describe.each(["memory", "redis"])("sending once (%s)", (backend) => {
  beforeEach(() => {
    store.clear()
    set.mockReset().mockImplementation(async (key: string, value: string, options: { nx?: boolean }) => {
      if (options.nx && store.has(key)) return null
      store.set(key, value)
      return "OK"
    })
    vi.stubEnv("UPSTASH_REDIS_REST_URL", backend === "redis" ? "https://example.upstash.io" : "")
    vi.stubEnv("UPSTASH_REDIS_REST_TOKEN", backend === "redis" ? "test-token" : "")
    vi.spyOn(console, "error").mockImplementation(() => {})
  })

  afterEach(() => {
    vi.unstubAllEnvs()
    vi.restoreAllMocks()
  })

  it("lets only one of two simultaneous requests through", async () => {
    const results = await Promise.all([beginSend(`${backend} a`), beginSend(`${backend} a`)])
    expect(results.sort()).toEqual(["new", "sending"])
  })

  it("recognizes a delivered message, and only that one", async () => {
    await beginSend(`${backend} b`)
    await finishSend(`${backend} b`, true)
    expect(await beginSend(`${backend} b`)).toBe("sent")
    expect(await beginSend(`${backend} c`)).toBe("new")
  })

  it("lets a failed message be retried at once", async () => {
    await beginSend(`${backend} d`)
    await finishSend(`${backend} d`, false)
    expect(await beginSend(`${backend} d`)).toBe("new")
  })
})

describe("sending once, with Redis", () => {
  beforeEach(() => {
    vi.stubEnv("UPSTASH_REDIS_REST_URL", "https://example.upstash.io")
    vi.stubEnv("UPSTASH_REDIS_REST_TOKEN", "test-token")
    vi.spyOn(console, "error").mockImplementation(() => {})
  })

  afterEach(() => {
    vi.unstubAllEnvs()
    vi.restoreAllMocks()
  })

  it("never stores the message itself, and always with an expiry", async () => {
    set.mockReset().mockResolvedValue("OK")
    await beginSend("ana@example.com hola")
    await finishSend("ana@example.com hola", true)
    expect(JSON.stringify(set.mock.calls)).not.toContain("ana@example.com")
    for (const [, , options] of set.mock.calls) expect(options.ex).toBeGreaterThan(0)
  })

  it("still works, in memory, when Redis is down", async () => {
    set.mockReset().mockRejectedValue(new Error("down"))
    expect(await beginSend("outage")).toBe("new")
    await finishSend("outage", true)
    expect(await beginSend("outage")).toBe("sent")
  })
})
