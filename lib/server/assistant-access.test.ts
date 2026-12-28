import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { ACCESS_TTL_MS, accessStatus, createAccessPass, isAccessCodeValid } from "@/lib/server/assistant-access"

describe("assistant access code", () => {
  beforeEach(() => vi.stubEnv("ASSISTANT_ACCESS_CODE", "clave-de-prueba"))
  afterEach(() => vi.unstubAllEnvs())

  it("accepts only the exact code", () => {
    expect(isAccessCodeValid("clave-de-prueba")).toBe(true)
    expect(isAccessCodeValid("clave-de-prueba ")).toBe(false)
    expect(isAccessCodeValid("CLAVE-DE-PRUEBA")).toBe(false)
    expect(isAccessCodeValid("")).toBe(false)
  })

  it("grants a pass it signed, until it expires", () => {
    const now = Date.now()
    const pass = createAccessPass(now)!
    expect(accessStatus(pass, now)).toBe("granted")
    expect(accessStatus(pass, now + ACCESS_TTL_MS + 1)).toBe("required")
  })

  it("asks for the code when there is no pass", () => {
    expect(accessStatus(undefined)).toBe("required")
  })

  it("rejects a pass whose expiry was pushed forward or whose signature was made up", () => {
    const now = Date.now()
    const [expiry, signature] = createAccessPass(now)!.split(".")
    expect(accessStatus(`${Number(expiry) + ACCESS_TTL_MS}.${signature}`, now)).toBe("required")
    expect(accessStatus(`${expiry}.firma-inventada`, now)).toBe("required")
    expect(accessStatus("sin-punto", now)).toBe("required")
  })

  it("invalidates every pass when the code changes", () => {
    const pass = createAccessPass()!
    vi.stubEnv("ASSISTANT_ACCESS_CODE", "clave-nueva")
    expect(accessStatus(pass)).toBe("required")
  })

  it("refuses a short code in production", () => {
    vi.stubEnv("NODE_ENV", "production")
    vi.stubEnv("ASSISTANT_ACCESS_CODE", "corta")
    expect(accessStatus(undefined)).toBe("unavailable")
    expect(isAccessCodeValid("corta")).toBe(false)
    vi.stubEnv("ASSISTANT_ACCESS_CODE", "x".repeat(15))
    expect(accessStatus(undefined)).toBe("unavailable")
    vi.stubEnv("ASSISTANT_ACCESS_CODE", "x".repeat(16))
    expect(accessStatus(undefined)).toBe("required")
  })

  it("without a configured code, is closed in production and open elsewhere", () => {
    vi.stubEnv("ASSISTANT_ACCESS_CODE", "")
    expect(isAccessCodeValid("")).toBe(false)
    expect(createAccessPass()).toBeNull()
    vi.stubEnv("NODE_ENV", "production")
    expect(accessStatus(undefined)).toBe("unavailable")
    vi.stubEnv("NODE_ENV", "development")
    expect(accessStatus(undefined)).toBe("granted")
  })
})
