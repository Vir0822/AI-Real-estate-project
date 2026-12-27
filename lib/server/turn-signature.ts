import 'server-only';
import { createHmac, timingSafeEqual } from "node:crypto"

/**
 * Signs the assistant's replies so a client can't make up past assistant turns.
 *
 * The browser keeps the conversation and sends it back on every request. Without a signature anyone can
 * send a history where "the assistant" already agreed to break its rules — the most effective way to
 * jailbreak a chatbot through its history. The server signs each reply it produces (HMAC-SHA256) and only
 * accepts assistant turns that carry a valid signature, so every assistant turn the model sees is one it
 * really wrote. A genuine reply can be replayed in another conversation, but its text can't be changed.
 *
 * Key: ASSISTANT_TURN_SECRET if set; otherwise one derived from ANTHROPIC_API_KEY (an HMAC of it, so the
 * API key itself is never used as a signing key nor revealed). Changing either one invalidates the
 * signatures of open conversations: the client is told to start over.
 */
const DERIVATION_LABEL = "inmoai:assistant-turn-signature:v1"

function signingKey(): Buffer | null {
  const explicit = process.env.ASSISTANT_TURN_SECRET
  if (explicit) return Buffer.from(explicit)
  const apiKey = process.env.ANTHROPIC_API_KEY
  return apiKey ? createHmac("sha256", apiKey).update(DERIVATION_LABEL).digest() : null
}

export function signTurn(content: string): string {
  const key = signingKey()
  if (!key) throw new Error("No key to sign assistant turns (ASSISTANT_TURN_SECRET or ANTHROPIC_API_KEY)")
  return createHmac("sha256", key).update(content).digest("base64url")
}

export function verifyTurn(content: string, signature: string | undefined): boolean {
  if (!signature || !signingKey()) return false
  const expected = Buffer.from(signTurn(content))
  const received = Buffer.from(signature)
  return expected.length === received.length && timingSafeEqual(expected, received)
}
