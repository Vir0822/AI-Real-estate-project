import { describe, expect, it } from "vitest"
import { isSameOriginRequest } from "@/lib/server/request-origin"

const headers = (values: Record<string, string>) => new Headers(values)

describe("isSameOriginRequest", () => {
  it("accepts a request whose Origin matches the Host", () => {
    expect(isSameOriginRequest(headers({ origin: "https://inmoai.app", host: "inmoai.app" }))).toBe(true)
  })

  it("rejects a request from another site (CSRF)", () => {
    expect(isSameOriginRequest(headers({ origin: "https://evil.com", host: "inmoai.app" }))).toBe(false)
  })

  it("rejects a request without Origin", () => {
    expect(isSameOriginRequest(headers({ host: "inmoai.app" }))).toBe(false)
  })

  it("rejects the opaque 'null' origin sent by sandboxed iframes", () => {
    expect(isSameOriginRequest(headers({ origin: "null", host: "inmoai.app" }))).toBe(false)
  })

  it("compares hosts, not substrings (host smuggled into the path)", () => {
    expect(isSameOriginRequest(headers({ origin: "https://evil.com/inmoai.app", host: "inmoai.app" }))).toBe(false)
  })

  it("treats a different port as a different origin", () => {
    expect(isSameOriginRequest(headers({ origin: "http://localhost:4000", host: "localhost:3000" }))).toBe(false)
  })
})
