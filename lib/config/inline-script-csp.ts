import { createHash } from "node:crypto"

const INLINE_SCRIPT = /<script(?![^>]*\ssrc=)[^>]*>([\s\S]*?)<\/script>/g
const CHARSET = /<meta charset="utf-8"\s*\/?>/i
const POLICY_TAG = '<meta http-equiv="Content-Security-Policy" content="'

/** Whether the page already got its policy, so a second pass doesn't add it twice. */
export function hasInlineScriptPolicy(html: string): boolean {
  return html.includes(POLICY_TAG)
}

/**
 * Adds to a prerendered page a second policy that only lets its own inline scripts run, by their SHA-256.
 *
 * The CSP header (proxy.ts) is the same for every page, so it has to allow any inline script. Browsers enforce
 * a <meta> policy on top of the header, and a script needs the approval of both: an injected one has no hash
 * here and is blocked. Throws when the page isn't as expected, so the build fails rather than ship it unprotected.
 */
export function addInlineScriptPolicy(html: string): string {
  const charset = CHARSET.exec(html)
  if (!charset) throw new Error("no <meta charset> to put the policy after")
  const insertAt = charset.index + charset[0].length
  // A <meta> policy doesn't cover what comes before it.
  if (html.slice(0, insertAt).includes("<script")) throw new Error("a script comes before the policy")

  const hashes = [...html.matchAll(INLINE_SCRIPT)].map(
    ([, code]) => `'sha256-${createHash("sha256").update(code).digest("base64")}'`
  )
  const policy = ["script-src 'self'", ...new Set(hashes)].join(" ")
  return `${html.slice(0, insertAt)}${POLICY_TAG}${policy}"/>${html.slice(insertAt)}`
}
