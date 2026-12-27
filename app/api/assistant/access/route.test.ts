import { NextRequest } from "next/server"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

const checkRateLimit = vi.fn()

vi.mock("@/lib/server/rate-limit", async () => ({
  ...(await vi.importActual<typeof import("@/lib/server/rate-limit")>("@/lib/server/rate-limit")),
  checkRateLimit: (...args: unknown[]) => checkRateLimit(...args),
}))

import { GET, POST } from "@/app/api/assistant/access/route"
import { ACCESS_COOKIE, createAccessPass } from "@/lib/server/assistant-access"

const ACCESS_URL = "http://localhost:3000/api/assistant/access"

function post(body: unknown, headers: Record<string, string> = {}) {
  return new NextRequest(ACCESS_URL, {
    method: "POST",
    headers: { "content-type": "application/json", origin: "http://localhost:3000", host: "localhost:3000", ...headers },
    body: typeof body === "string" ? body : JSON.stringify(body),
  })
}

describe("/api/assistant/access", () => {
  beforeEach(() => {
    vi.stubEnv("ASSISTANT_ACCESS_CODE", "clave-de-prueba")
    checkRateLimit.mockReset().mockResolvedValue({ allowed: true, retryAfterMs: 0 })
    vi.spyOn(console, "error").mockImplementation(() => {})
    vi.spyOn(console, "warn").mockImplementation(() => {})
  })

  afterEach(() => {
    vi.unstubAllEnvs()
    vi.restoreAllMocks()
  })

  it("hands out the pass in an HttpOnly, SameSite=Strict cookie scoped to the assistant's API", async () => {
    const response = await POST(post({ code: "clave-de-prueba" }))
    expect(response.status).toBe(200)
    const cookie = response.headers.get("set-cookie") ?? ""
    expect(cookie).toContain(`${ACCESS_COOKIE}=`)
    expect(cookie).toMatch(/HttpOnly/i)
    expect(cookie).toMatch(/SameSite=strict/i)
    expect(cookie).toMatch(/Path=\/api\/assistant/i)
  })

  it("refuses a wrong code without setting any cookie", async () => {
    const response = await POST(post({ code: "otra-clave" }))
    expect(response.status).toBe(401)
    expect(response.headers.get("set-cookie")).toBeNull()
  })

  it("logs granted and rejected codes, never the code itself", async () => {
    await POST(post({ code: "otra-clave" }))
    await POST(post({ code: "clave-de-prueba" }))

    const lines = vi.mocked(console.warn).mock.calls.map(([line]) => String(line))
    expect(lines.map((line) => JSON.parse(line).event)).toEqual(["access_code_rejected", "access_granted"])
    expect(lines.join()).not.toMatch(/otra-clave|clave-de-prueba/)
  })

  it("stops guessing once the attempt limit is reached, before checking the code", async () => {
    checkRateLimit.mockResolvedValue({ allowed: false, retryAfterMs: 60_000 })
    const response = await POST(post({ code: "clave-de-prueba" }))
    expect(response.status).toBe(429)
    expect(response.headers.get("set-cookie")).toBeNull()
  })

  it("allows 5 attempts per visitor every 15 minutes, and 300 an hour from everybody together", async () => {
    await POST(post({ code: "otra-clave" }, { "x-forwarded-for": "203.0.113.9" }))
    expect(checkRateLimit.mock.calls).toEqual([
      ["assistant-access:203.0.113.9", { maxRequests: 5, windowMs: 15 * 60 * 1000 }],
      ["assistant-access-global", { maxRequests: 300, windowMs: 60 * 60 * 1000 }],
    ])
  })

  it("stops guessing from rotating addresses: past the global cap not even the right code gets in", async () => {
    checkRateLimit.mockImplementation(async (key: string) => ({ allowed: key !== "assistant-access-global", retryAfterMs: 60_000 }))
    const response = await POST(post({ code: "clave-de-prueba" }))
    expect(response.status).toBe(429)
    expect(response.headers.get("set-cookie")).toBeNull()
  })

  it("rejects requests from another site", async () => {
    expect((await POST(post({ code: "clave-de-prueba" }, { origin: "https://evil.example" }))).status).toBe(403)
  })

  it("rejects malformed bodies with a 400", async () => {
    expect((await POST(post("no es json"))).status).toBe(400)
    expect((await POST(post({ code: "" }))).status).toBe(400)
  })

  it("rejects an oversized body with a 413 and logs it", async () => {
    expect((await POST(post({ code: "x".repeat(2_000) }))).status).toBe(413)
    const [line] = vi.mocked(console.warn).mock.calls[0]
    expect(JSON.parse(String(line))).toMatchObject({ event: "body_too_large", route: "assistant-access" })
  })

  it("is unavailable in production when no code is configured", async () => {
    vi.stubEnv("ASSISTANT_ACCESS_CODE", "")
    vi.stubEnv("NODE_ENV", "production")
    expect((await POST(post({ code: "lo-que-sea" }))).status).toBe(503)
  })

  it("tells the panel whether the visitor already holds a valid pass", async () => {
    const withoutPass = await GET(new NextRequest(ACCESS_URL))
    expect(await withoutPass.json()).toEqual({ status: "required" })

    const withPass = await GET(new NextRequest(ACCESS_URL, { headers: { cookie: `${ACCESS_COOKIE}=${createAccessPass()}` } }))
    expect(await withPass.json()).toEqual({ status: "granted" })
  })
})
