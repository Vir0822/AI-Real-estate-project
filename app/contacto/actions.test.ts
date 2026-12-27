import { createHmac } from "node:crypto"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

// Server-action tests: the request headers, the rate limiter and the outgoing webhook are replaced with
// fakes so each security rule can be checked on its own.
const checkRateLimit = vi.fn()
let requestHeaders: Record<string, string> = {}
const fetchMock = vi.fn()

vi.mock("next/headers", () => ({
  headers: async () => ({ get: (name: string) => requestHeaders[name.toLowerCase()] ?? null }),
}))

vi.mock("@/lib/server/rate-limit", async () => ({
  ...(await vi.importActual<typeof import("@/lib/server/rate-limit")>("@/lib/server/rate-limit")),
  checkRateLimit: (...args: unknown[]) => checkRateLimit(...args),
}))

// A minimal stand-in that starts empty in each test, as they all send the same message (see send-once.test.ts).
const sent = new Map<string, "sending" | "sent">()
vi.mock("@/lib/server/send-once", () => ({
  beginSend: async (key: string) => {
    const status = sent.get(key) ?? "new"
    if (status === "new") sent.set(key, "sending")
    return status
  },
  finishSend: async (key: string, delivered: boolean) => void (delivered ? sent.set(key, "sent") : sent.delete(key)),
}))

import { sendContactMessage, type ContactFormState } from "@/app/contacto/actions"

const idle: ContactFormState = { status: "idle", message: "" }

function formWith(overrides: Record<string, string> = {}): FormData {
  const data = new FormData()
  const fields = {
    name: "Ana López",
    email: "ana@example.com",
    phone: "5512345678",
    message: "Hola, me interesa la propiedad.",
    propertyId: "7",
    company: "",
    ...overrides,
  }
  for (const [key, value] of Object.entries(fields)) data.set(key, value)
  return data
}

describe("sendContactMessage", () => {
  beforeEach(() => {
    sent.clear()
    requestHeaders = { origin: "https://inmoai.example", host: "inmoai.example", "x-forwarded-for": "203.0.113.9" }
    checkRateLimit.mockReset().mockResolvedValue({ allowed: true, retryAfterMs: 0 })
    fetchMock.mockReset().mockResolvedValue(new Response("ok", { status: 200 }))
    vi.stubGlobal("fetch", fetchMock)
    vi.stubEnv("CONTACT_WEBHOOK_URL", "https://hook.example.com/abc")
    vi.stubEnv("CONTACT_WEBHOOK_SECRET", "s3cret-value")
    vi.spyOn(console, "error").mockImplementation(() => {})
    vi.spyOn(console, "warn").mockImplementation(() => {})
  })

  afterEach(() => {
    vi.unstubAllEnvs()
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  })

  it.each([undefined, null, "text", {}])("answers with an error, not a crash, when it is called with %s instead of a form", async (input) => {
    const result = await sendContactMessage(idle, input as unknown as FormData)
    expect(result).toEqual({ status: "error", message: "Solicitud inválida." })
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it("rejects a request whose Origin is another site, before doing anything else", async () => {
    requestHeaders.origin = "https://evil.example"
    const result = await sendContactMessage(idle, formWith())

    expect(result).toMatchObject({ status: "error", message: "Solicitud inválida." })
    expect(checkRateLimit).not.toHaveBeenCalled()
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it("rejects a request with no Origin header", async () => {
    delete requestHeaders.origin
    expect((await sendContactMessage(idle, formWith())).status).toBe("error")
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it("pretends success to a bot that fills the honeypot, without sending anything", async () => {
    const result = await sendContactMessage(idle, formWith({ company: "ACME Spam Ltd" }))

    expect(result.status).toBe("success")
    expect(fetchMock).not.toHaveBeenCalled()
    expect(checkRateLimit).not.toHaveBeenCalled()
  })

  it("stops visitors over the rate limit and tells them how long to wait", async () => {
    checkRateLimit.mockResolvedValue({ allowed: false, retryAfterMs: 4 * 60_000 })
    const result = await sendContactMessage(idle, formWith())

    expect(result.status).toBe("error")
    expect(result.message).toContain("4 minuto(s)")
    expect(fetchMock).not.toHaveBeenCalled()
    expect(checkRateLimit).toHaveBeenCalledWith("contact:203.0.113.9")
  })

  it("sends nothing once the global daily cap is reached, whatever the visitor's address", async () => {
    checkRateLimit.mockImplementation(async (key: string) => ({ allowed: key !== "contact-global", retryAfterMs: 60_000 }))
    const result = await sendContactMessage(idle, formWith())

    expect(result.status).toBe("error")
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it("caps the messages from everybody together at 100 a day", async () => {
    await sendContactMessage(idle, formWith())
    expect(checkRateLimit).toHaveBeenCalledWith("contact-global", { maxRequests: 100, windowMs: 24 * 60 * 60 * 1000 })
  })

  it("doesn't count invalid submissions against the global cap", async () => {
    await sendContactMessage(idle, formWith({ email: "no-es-un-email" }))
    expect(checkRateLimit.mock.calls.map(([key]) => key)).not.toContain("contact-global")
  })

  it("sends a message written from the menu, without a property or a phone", async () => {
    const form = formWith()
    form.delete("propertyId")
    form.delete("phone")
    const result = await sendContactMessage(idle, form)

    expect(result.status).toBe("success")
    expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toMatchObject({ name: "Ana López" })
  })

  it("sends one email for two simultaneous copies of a message, and for a later repeat", async () => {
    const results = await Promise.all([sendContactMessage(idle, formWith()), sendContactMessage(idle, formWith())])
    expect(results.map((result) => result.status).sort()).toEqual(["error", "success"])
    expect((await sendContactMessage(idle, formWith())).status).toBe("success")
    expect(fetchMock).toHaveBeenCalledTimes(1)

    await sendContactMessage(idle, formWith({ message: "Otra pregunta distinta." }))
    expect(fetchMock).toHaveBeenCalledTimes(2)
  })

  it.each([
    ["an error answer", () => fetchMock.mockResolvedValueOnce(new Response("", { status: 500 }))],
    ["no answer", () => fetchMock.mockRejectedValueOnce(new TypeError("fetch failed"))],
    ["the global cap", () => checkRateLimit.mockResolvedValueOnce({ allowed: true }).mockResolvedValueOnce({ allowed: false })],
  ])("never takes a failed message for a sent one: it can be retried after %s", async (_, fail) => {
    fail()
    expect((await sendContactMessage(idle, formWith())).status).toBe("error")
    fetchMock.mockClear()
    expect((await sendContactMessage(idle, formWith())).status).toBe("success")
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  it("drops a property that isn't in the catalog, but still delivers the message", async () => {
    const result = await sendContactMessage(idle, formWith({ propertyId: "ZZZ-999" }))

    expect(result.status).toBe("success")
    expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toMatchObject({ name: "Ana López", propertyId: "" })
  })

  it("returns field errors for invalid data and sends nothing", async () => {
    const result = await sendContactMessage(idle, formWith({ email: "no-es-un-email" }))

    expect(result.status).toBe("error")
    expect(result.fieldErrors?.email).toBeDefined()
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it("shows the generic error when no webhook is configured", async () => {
    vi.stubEnv("CONTACT_WEBHOOK_URL", "")
    const result = await sendContactMessage(idle, formWith())

    expect(result).toMatchObject({ status: "error", message: expect.stringContaining("No pudimos enviar") })
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it("posts only the validated fields as JSON, with a time limit", async () => {
    const result = await sendContactMessage(idle, formWith())

    expect(result.status).toBe("success")
    expect(fetchMock).toHaveBeenCalledTimes(1)
    const [url, init] = fetchMock.mock.calls[0]
    expect(url).toBe("https://hook.example.com/abc")
    expect(init.method).toBe("POST")
    expect(JSON.parse(init.body)).toEqual({
      name: "Ana López",
      email: "ana@example.com",
      phone: "5512345678",
      message: "Hola, me interesa la propiedad.",
      propertyId: "7",
    })
    expect(init.signal).toBeInstanceOf(AbortSignal)
  })

  it("refuses to send without a webhook secret, so the URL alone can't be abused", async () => {
    vi.stubEnv("CONTACT_WEBHOOK_SECRET", "")
    const result = await sendContactMessage(idle, formWith())

    expect(result).toMatchObject({ status: "error", message: expect.stringContaining("No pudimos enviar") })
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it("signs the timestamp and every field with an HMAC, in the order Make checks them", async () => {
    await sendContactMessage(idle, formWith())

    const { headers, redirect } = fetchMock.mock.calls[0][1]
    expect(redirect).toBe("error")
    const timestamp = headers["x-webhook-timestamp"]
    expect(Math.abs(Date.now() - Number(timestamp))).toBeLessThan(5_000)
    const expected = createHmac("sha256", "s3cret-value").update(`contact:v1\n${timestamp}\n7\n5512345678\nana@example.com\nAna López\nHola, me interesa la propiedad.`).digest("hex")
    expect(headers["x-webhook-signature"]).toBe(expected)
  })

  it("signs a missing phone and property as empty lines, and sends them as empty text", async () => {
    const form = formWith()
    form.delete("propertyId")
    form.delete("phone")
    await sendContactMessage(idle, form)

    const { headers, body } = fetchMock.mock.calls[0][1]
    expect(JSON.parse(body)).toMatchObject({ phone: "", propertyId: "" })
    const signed = `contact:v1\n${headers["x-webhook-timestamp"]}\n\n\nana@example.com\nAna López\nHola, me interesa la propiedad.`
    expect(headers["x-webhook-signature"]).toBe(createHmac("sha256", "s3cret-value").update(signed).digest("hex"))
  })

  it("refuses to send the visitor's data to a webhook without https", async () => {
    vi.stubEnv("CONTACT_WEBHOOK_URL", "http://hook.example.com/abc")
    expect((await sendContactMessage(idle, formWith())).status).toBe("error")
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it("never sends the shared secret itself", async () => {
    await sendContactMessage(idle, formWith())
    expect(JSON.stringify(fetchMock.mock.calls[0])).not.toContain("s3cret-value")
  })

  it("logs security events without personal data", async () => {
    await sendContactMessage(idle, formWith({ company: "ACME Spam Ltd" }))
    requestHeaders.origin = "https://evil.example"
    await sendContactMessage(idle, formWith())

    const logged = (console.warn as ReturnType<typeof vi.fn>).mock.calls.map(([line]) => JSON.parse(line as string))
    expect(logged.map((entry) => entry.event)).toEqual(["honeypot_triggered", "origin_rejected"])
    const raw = JSON.stringify(logged)
    expect(raw).not.toContain("203.0.113.9")
    expect(raw).not.toContain("ana@example.com")
  })

  it("shows the generic error when the webhook answers with a failure, without logging its body", async () => {
    fetchMock.mockResolvedValue(new Response("body that echoes ana@example.com", { status: 500 }))
    const result = await sendContactMessage(idle, formWith())

    expect(result.status).toBe("error")
    const logged = JSON.stringify((console.error as ReturnType<typeof vi.fn>).mock.calls)
    expect(logged).toContain("500")
    expect(logged).not.toContain("ana@example.com")
  })

  it("shows the generic error when the webhook is unreachable or times out", async () => {
    fetchMock.mockRejectedValue(new DOMException("The operation timed out", "TimeoutError"))
    const result = await sendContactMessage(idle, formWith())

    expect(result).toMatchObject({ status: "error", message: expect.stringContaining("No pudimos enviar") })
  })
})
