import 'server-only';
/**
 * What to log about a failed outgoing call: its type and codes, never its message. fetch() puts the whole URL or
 * the header value in some messages, and both can hold a secret (the webhook's URL, an API key).
 */
export function describeError(error: unknown): string {
  if (!(error instanceof Error)) return "unknown error"
  const { status, requestID } = error as { status?: unknown; requestID?: unknown }
  const code = (error.cause as { code?: unknown } | undefined)?.code
  return [
    error.name,
    typeof status === "number" && `status=${status}`,
    typeof code === "string" && `code=${code}`,
    typeof requestID === "string" && `request=${requestID}`,
  ]
    .filter(Boolean)
    .join(" ")
}
