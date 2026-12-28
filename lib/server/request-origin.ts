import 'server-only';
/**
 * Defense-in-depth CSRF check for state-changing requests: the browser-sent Origin must match the
 * Host the request reached. A request without Origin is rejected too — the site's own form and chat
 * panel are invoked via fetch, which always sends it.
 */
export function isSameOriginRequest(headers: { get(name: string): string | null }): boolean {
  const origin = headers.get("origin")
  const host = headers.get("host")
  if (!origin || !host) return false
  try {
    return new URL(origin).host === host
  } catch {
    return false
  }
}
