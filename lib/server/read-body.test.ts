import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { z } from "zod"
import { readJsonBody } from "@/lib/server/read-body"

const read = (body: BodyInit) =>
  readJsonBody(
    // "duplex" is required by Node to send a stream, and missing from the DOM types.
    new Request("https://inmoai.example/api", { method: "POST", body, duplex: "half" } as RequestInit),
    z.object({ code: z.string() }),
    { maxBytes: 50, ip: "203.0.113.9", route: "test" }
  )

describe("readJsonBody", () => {
  beforeEach(() => void vi.spyOn(console, "warn").mockImplementation(() => {}))
  afterEach(() => void vi.restoreAllMocks())

  it("returns the validated data", async () => {
    expect(await read('{"code":"x"}')).toEqual({ ok: true, data: { code: "x" } })
  })

  it("answers 400, instead of failing, when the connection is cut halfway", async () => {
    const cut = new ReadableStream({
      start: (controller) => controller.enqueue(new TextEncoder().encode('{"co')),
      pull: (controller) => controller.error(new Error("aborted")),
    })
    expect(await read(cut)).toMatchObject({ ok: false, response: { status: 400 } })
  })

  it("answers 413 when a stream that declares no length goes over the limit", async () => {
    const long = new ReadableStream({
      start: (controller) => {
        controller.enqueue(new TextEncoder().encode("x".repeat(51)))
        controller.close()
      },
    })
    expect(await read(long)).toMatchObject({ ok: false, response: { status: 413 } })
  })
})
