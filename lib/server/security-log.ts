import 'server-only';
import { createHash, randomBytes } from "node:crypto"

/**
 * Security events (rejected origins, rate limits, honeypot hits, forged requests...), one JSON line each,
 * so abuse shows up in the platform's logs before it shows up on the bill.
 *
 * Never put personal data here: no message text, no email, no raw IP. The IP is pseudonymized with a
 * salted hash — enough to see that many events come from the same visitor, not to tell who it is.
 * LOG_SALT keeps the hash stable across instances and deploys; without it each instance uses a random
 * salt, so events still correlate within an instance and an unsalted IPv4 hash is never brute-forced back.
 */
type SecurityEvent =
  | "origin_rejected"
  | "rate_limited"
  | "body_too_large"
  | "forged_assistant_turn"
  | "daily_budget_exhausted"
  | "honeypot_triggered"
  | "access_code_rejected"
  | "access_pass_rejected"
  | "access_granted"

const processSalt = randomBytes(16).toString("hex")

export function pseudonymizeIp(ip: string): string {
  const salt = process.env.LOG_SALT || processSalt
  return createHash("sha256").update(`${salt}:${ip}`).digest("hex").slice(0, 16)
}

export function securityEvent(event: SecurityEvent, ip: string, details: Record<string, string | number> = {}): void {
  console.warn(
    JSON.stringify({ type: "security", event, ipHash: pseudonymizeIp(ip), ...details, at: new Date().toISOString() })
  )
}
