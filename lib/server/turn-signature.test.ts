import { createHmac } from "node:crypto"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { signTurn, verifyTurn } from "@/lib/server/turn-signature"

describe("turn signatures", () => {
  beforeEach(() => {
    vi.stubEnv("ASSISTANT_TURN_SECRET", "")
    vi.stubEnv("ANTHROPIC_API_KEY", "test-key")
  })

  afterEach(() => {
    vi.unstubAllEnvs()
  })

  it("verifies a text with its own signature", () => {
    expect(verifyTurn("Hola", signTurn("Hola"))).toBe(true)
  })

  it("rejects a changed text, a missing signature or one of another length", () => {
    const sig = signTurn("Hola")
    expect(verifyTurn("Hola!", sig)).toBe(false)
    expect(verifyTurn("Hola", undefined)).toBe(false)
    expect(verifyTurn("Hola", "corta")).toBe(false)
  })

  it("never uses the API key itself as the signing key", () => {
    expect(signTurn("Hola")).not.toBe(createHmac("sha256", "test-key").update("Hola").digest("base64url"))
  })

  it("uses ASSISTANT_TURN_SECRET when it is set, so rotating the API key doesn't need to end conversations", () => {
    vi.stubEnv("ASSISTANT_TURN_SECRET", "dedicated-secret")
    const sig = signTurn("Hola")
    vi.stubEnv("ANTHROPIC_API_KEY", "rotated-key")
    expect(verifyTurn("Hola", sig)).toBe(true)
  })

  it("verifies nothing when there is no key at all", () => {
    vi.stubEnv("ANTHROPIC_API_KEY", "")
    expect(verifyTurn("Hola", "AAAA")).toBe(false)
    expect(() => signTurn("Hola")).toThrow()
  })
})
