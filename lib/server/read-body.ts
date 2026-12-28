import 'server-only';
import { NextResponse } from "next/server"
import type { z } from "zod"
import { securityEvent } from "@/lib/server/security-log"

/**
 * Reads a request body up to `maxBytes`, tracking the bytes actually received (not the client-supplied
 * Content-Length, which can't be trusted). Returns null if the body exceeds the limit. Route Handlers,
 * unlike Server Actions, have no built-in body size cap, so every route that reads a body goes through this.
 */
async function readBodyWithLimit(request: Request, maxBytes: number): Promise<string | null> {
  const declaredLength = Number(request.headers.get("content-length") ?? 0)
  if (declaredLength > maxBytes) return null

  const reader = request.body?.getReader()
  if (!reader) return ""

  const chunks: Uint8Array[] = []
  let receivedBytes = 0
  for (;;) {
    const { done, value } = await reader.read()
    if (done) break
    receivedBytes += value.byteLength
    if (receivedBytes > maxBytes) {
      await reader.cancel()
      return null
    }
    chunks.push(value)
  }
  return Buffer.concat(chunks).toString("utf-8")
}

/** The answer to a request that isn't one the site itself would send. It doesn't say why. */
export function invalidRequestResponse(status: 400 | 403 = 400): NextResponse {
  return NextResponse.json({ error: "Solicitud inválida." }, { status })
}

/**
 * Reads and validates a JSON body. Whatever arrives (too big, cut off halfway, not JSON, or another shape:
 * null, [null], numbers...) ends in a 4xx answer ready to return, never in an unhandled 500.
 */
export async function readJsonBody<T>(
  request: Request,
  schema: z.ZodType<T>,
  { maxBytes, ip, route }: { maxBytes: number; ip: string; route: string }
): Promise<{ ok: true; data: T } | { ok: false; response: NextResponse }> {
  let json: unknown
  try {
    const rawBody = await readBodyWithLimit(request, maxBytes)
    if (rawBody === null) {
      securityEvent("body_too_large", ip, { route })
      return { ok: false, response: NextResponse.json({ error: "Solicitud demasiado grande." }, { status: 413 }) }
    }
    json = JSON.parse(rawBody)
  } catch {
    return { ok: false, response: invalidRequestResponse() }
  }

  const parsed = schema.safeParse(json)
  return parsed.success ? { ok: true, data: parsed.data } : { ok: false, response: invalidRequestResponse() }
}
