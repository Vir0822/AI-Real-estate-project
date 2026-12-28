import 'server-only';
import { createHash, createHmac, timingSafeEqual } from "node:crypto"
import { NextResponse } from "next/server"

/**
 * Access code for the assistant: the only part of the site that spends money (every question is billed by
 * Anthropic), so it is the only part behind a gate. The catalog, comparator and dashboard stay public.
 *
 * The visitor types the code once; the server answers with a pass in an HttpOnly cookie (page scripts can't
 * read it, so an XSS can't steal it). The pass is "<expiry>.<HMAC of the expiry>", signed with a key derived
 * from the code itself: changing ASSISTANT_ACCESS_CODE invalidates every pass already handed out.
 *
 * Without ASSISTANT_ACCESS_CODE the gate fails closed in production (the assistant is unavailable) and is
 * open elsewhere, so development and tests work without it.
 */
export const ACCESS_COOKIE = "assistant_access"
/** The cookie only travels with requests to the assistant's API, never with page loads. */
export const ACCESS_COOKIE_PATH = "/api/assistant"
export const ACCESS_TTL_MS = 7 * 24 * 60 * 60 * 1000

const DERIVATION_LABEL = "inmoai:assistant-access-pass:v1"

export type AccessStatus = "granted" | "required" | "unavailable"

/** A shorter code could be guessed within the global cap on attempts: in production it counts as not configured. */
const MIN_CODE_LENGTH = 16

function configuredCode(): string | null {
  const code = process.env.ASSISTANT_ACCESS_CODE
  if (!code) return null
  return process.env.NODE_ENV === "production" && code.length < MIN_CODE_LENGTH ? null : code
}

/** Constant-time equality: comparing hashes keeps lengths equal, so the time taken reveals nothing. */
function safeEqual(a: string, b: string): boolean {
  const hash = (value: string) => createHash("sha256").update(value).digest()
  return timingSafeEqual(hash(a), hash(b))
}

function sign(code: string, expiresAt: number): string {
  const key = createHmac("sha256", code).update(DERIVATION_LABEL).digest()
  return createHmac("sha256", key).update(String(expiresAt)).digest("base64url")
}

export function isAccessCodeValid(candidate: string): boolean {
  const code = configuredCode()
  return code !== null && safeEqual(candidate, code)
}

/** The pass the cookie carries; null when there is no code to sign it with. */
export function createAccessPass(now = Date.now()): string | null {
  const code = configuredCode()
  if (!code) return null
  const expiresAt = now + ACCESS_TTL_MS
  return `${expiresAt}.${sign(code, expiresAt)}`
}

/** Whether a request carrying this pass (the cookie's value, if any) may use the assistant. */
export function accessStatus(pass: string | undefined, now = Date.now()): AccessStatus {
  const code = configuredCode()
  if (!code) return process.env.NODE_ENV === "production" ? "unavailable" : "granted"
  if (!pass) return "required"

  const [expiry, signature] = pass.split(".")
  const expiresAt = Number(expiry)
  if (!signature || !Number.isSafeInteger(expiresAt) || expiresAt <= now) return "required"
  return safeEqual(signature, sign(code, expiresAt)) ? "granted" : "required"
}

/** The answer when the server is missing a setting. Its name only goes to the log: visitors don't need to learn how the server is set up. */
export function assistantUnavailableResponse(reason: string): NextResponse {
  console.error(`Assistant misconfigured: ${reason}`)
  return NextResponse.json({ error: "El asistente no está disponible en este momento." }, { status: 503 })
}
