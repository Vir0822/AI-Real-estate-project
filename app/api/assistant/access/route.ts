import { NextResponse, type NextRequest } from "next/server"
import { z } from "zod"
import {
  ACCESS_COOKIE,
  ACCESS_COOKIE_PATH,
  ACCESS_TTL_MS,
  accessStatus,
  assistantUnavailableResponse,
  createAccessPass,
  isAccessCodeValid,
} from "@/lib/server/assistant-access"
import { checkRateLimit, getClientIp, retryAfterMinutes } from "@/lib/server/rate-limit"
import { invalidRequestResponse, readJsonBody } from "@/lib/server/read-body"
import { isSameOriginRequest } from "@/lib/server/request-origin"
import { securityEvent } from "@/lib/server/security-log"

export const runtime = "nodejs"

/** Few tries per visitor: enough for typos, far too few to guess the code by trying. */
const ATTEMPT_LIMIT = { maxRequests: 5, windowMs: 15 * 60 * 1000 }
/**
 * Tries from everybody together: the per-visitor limit alone can be dodged by rotating addresses. High
 * enough that nobody hits it by accident; passes already handed out keep working when it is reached.
 */
const GLOBAL_ATTEMPT_LIMIT = { maxRequests: 300, windowMs: 60 * 60 * 1000 }
const MAX_BODY_BYTES = 1_000

const bodySchema = z.object({ code: z.string().min(1).max(200) })

function tooManyAttempts(retryAfterMs: number) {
  return NextResponse.json(
    { error: `Demasiados intentos. Prueba de nuevo en ${retryAfterMinutes(retryAfterMs)} minuto(s).` },
    { status: 429 }
  )
}

/** Whether this visitor already holds a valid pass: the chat panel asks before showing the code field. */
export function GET(request: NextRequest) {
  return NextResponse.json({ status: accessStatus(request.cookies.get(ACCESS_COOKIE)?.value) })
}

/** Checks the access code and, if it is right, hands out the pass in an HttpOnly cookie. */
export async function POST(request: NextRequest) {
  const ip = getClientIp(request.headers)

  if (!isSameOriginRequest(request.headers)) {
    securityEvent("origin_rejected", ip, { route: "assistant-access" })
    return invalidRequestResponse(403)
  }

  const limited = await checkRateLimit(`assistant-access:${ip}`, ATTEMPT_LIMIT)
  if (!limited.allowed) {
    securityEvent("rate_limited", ip, { route: "assistant-access", scope: "visitor" })
    return tooManyAttempts(limited.retryAfterMs)
  }

  const body = await readJsonBody(request, bodySchema, { maxBytes: MAX_BODY_BYTES, ip, route: "assistant-access" })
  if (!body.ok) return body.response

  const pass = createAccessPass()
  if (!pass) {
    // No code configured: outside production the assistant is open, so there is nothing to unlock.
    if (accessStatus(undefined) === "granted") return NextResponse.json({ status: "granted" })
    return assistantUnavailableResponse("ASSISTANT_ACCESS_CODE missing or too short")
  }

  // Also before the check: past the cap not even the right code gets in, or guessing could go on.
  const globallyLimited = await checkRateLimit("assistant-access-global", GLOBAL_ATTEMPT_LIMIT)
  if (!globallyLimited.allowed) {
    securityEvent("rate_limited", ip, { route: "assistant-access", scope: "global" })
    return tooManyAttempts(globallyLimited.retryAfterMs)
  }

  if (!isAccessCodeValid(body.data.code)) {
    securityEvent("access_code_rejected", ip)
    return NextResponse.json({ error: "Clave incorrecta." }, { status: 401 })
  }

  securityEvent("access_granted", ip)
  const response = NextResponse.json({ status: "granted" })
  response.cookies.set(ACCESS_COOKIE, pass, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: ACCESS_COOKIE_PATH,
    maxAge: ACCESS_TTL_MS / 1000,
  })
  return response
}
