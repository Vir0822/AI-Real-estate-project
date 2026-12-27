import { describe, expect, it } from "vitest"
import { describeError } from "@/lib/server/describe-error"

const failure = (url: string, headers?: Record<string, string>) => fetch(url, { headers }).catch((error: unknown) => error)

describe("describeError", () => {
  it("never repeats a secret held in the URL or in a header", async () => {
    expect(describeError(await failure("hook.example/SECRET"))).not.toContain("SECRET")
    expect(describeError(await failure("http://127.0.0.1:1/", { Authorization: "Bearer SECRET\nKEY" }))).not.toContain("SECRET")
  })

  it("keeps the status and the request id", () => {
    expect(describeError(Object.assign(new Error("x"), { status: 429, requestID: "req_1" }))).toBe("Error status=429 request=req_1")
  })
})
