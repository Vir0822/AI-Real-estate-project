import { afterEach, describe, expect, it, vi } from "vitest"
import { pseudonymizeIp, securityEvent } from "@/lib/server/security-log"

describe("security log", () => {
  afterEach(() => {
    vi.unstubAllEnvs()
    vi.restoreAllMocks()
  })

  it("writes one JSON line with the event and a pseudonymized IP, never the IP itself", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {})
    securityEvent("rate_limited", "198.51.100.7", { route: "contact" })

    const line = warn.mock.calls[0][0] as string
    expect(JSON.parse(line)).toMatchObject({ type: "security", event: "rate_limited", route: "contact" })
    expect(line).not.toContain("198.51.100.7")
  })

  it("gives the same visitor the same hash, and different visitors different ones", () => {
    vi.stubEnv("LOG_SALT", "salt-a")
    expect(pseudonymizeIp("198.51.100.7")).toBe(pseudonymizeIp("198.51.100.7"))
    expect(pseudonymizeIp("198.51.100.7")).not.toBe(pseudonymizeIp("198.51.100.8"))
  })

  it("depends on the salt, so a hash can't be matched against a table of all IPs", () => {
    vi.stubEnv("LOG_SALT", "salt-a")
    const a = pseudonymizeIp("198.51.100.7")
    vi.stubEnv("LOG_SALT", "salt-b")
    expect(pseudonymizeIp("198.51.100.7")).not.toBe(a)
  })
})
