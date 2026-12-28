import { createHash } from "node:crypto"
import { describe, expect, it } from "vitest"
import { addInlineScriptPolicy, hasInlineScriptPolicy } from "@/lib/config/inline-script-csp"

const sha = (code: string) => `'sha256-${createHash("sha256").update(code).digest("base64")}'`
const page = (body: string) => `<html><head><meta charSet="utf-8"/><title>x</title></head><body>${body}</body></html>`

describe("addInlineScriptPolicy", () => {
  it("allows each inline script by its hash, once, and never 'unsafe-inline'", () => {
    const html = addInlineScriptPolicy(page(`<script>a("ñ")</script><script id="b">b()\n</script><script>a("ñ")</script>`))
    expect(html).toContain(`content="script-src 'self' ${sha('a("ñ")')} ${sha("b()\n")}"`)
    expect(html).not.toContain("unsafe-inline")
  })

  it("leaves script files to 'self' and the rest of the page untouched", () => {
    const original = page(`<script src="/_next/x.js" async=""></script>`)
    const html = addInlineScriptPolicy(original)
    expect(html).toContain(`content="script-src 'self'"`)
    expect(html.replace(/<meta http-equiv[^>]*>/, "")).toBe(original)
    // So a second pass over the same page can skip it.
    expect(hasInlineScriptPolicy(original)).toBe(false)
    expect(hasInlineScriptPolicy(html)).toBe(true)
  })

  it("refuses a page it can't protect", () => {
    expect(() => addInlineScriptPolicy("<html><head></head></html>")).toThrow()
    expect(() => addInlineScriptPolicy(`<script>x()</script>${page("")}`)).toThrow()
  })
})
