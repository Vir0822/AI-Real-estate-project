import { afterEach, describe, expect, it, vi } from "vitest"
import { config, proxy } from "@/proxy"

function policy(): Map<string, string> {
  const header = proxy().headers.get("Content-Security-Policy") ?? ""
  return new Map(
    header.split(";").map((directive) => {
      const [name, ...values] = directive.trim().split(/\s+/)
      return [name, values.join(" ")] as const
    })
  )
}

describe("Content-Security-Policy", () => {
  afterEach(() => {
    vi.unstubAllEnvs()
  })

  it("blocks inline event handlers (onerror=, onclick=...) even though inline scripts are allowed", () => {
    expect(policy().get("script-src-attr")).toBe("'none'")
  })

  it("never allows eval in production", () => {
    vi.stubEnv("NODE_ENV", "production")
    expect(policy().get("script-src")).not.toContain("'unsafe-eval'")
  })

  it("blocks plugins, frames, foreign base URLs, foreign form targets and being framed", () => {
    const csp = policy()
    expect(csp.get("object-src")).toBe("'none'")
    expect(csp.get("frame-src")).toBe("'none'")
    expect(csp.get("base-uri")).toBe("'self'")
    expect(csp.get("form-action")).toBe("'self'")
    expect(csp.get("frame-ancestors")).toBe("'none'")
  })

  it("only lets the page talk to its own server", () => {
    expect(policy().get("connect-src")).toBe("'self'")
    expect(policy().get("img-src")).toBe("'self' data:")
  })

  it("covers every page, and no request header can opt out of it", () => {
    expect(config.matcher).toHaveLength(1)
    // A plain string has no `has` / `missing` conditions on headers.
    const matcher = new RegExp(`^${config.matcher[0]}$`)
    const lookalikes = ["/apifoo", "/_next/staticfoo", "/_next/imagefoo", "/favicon.ico"] // each one is a 404 page
    for (const page of ["/", "/contacto", "/propiedades/1", ...lookalikes]) expect(matcher.test(page)).toBe(true)
    for (const other of ["/api/assistant", "/_next/static/x.js", "/_next/image"]) expect(matcher.test(other)).toBe(false)
  })
})
