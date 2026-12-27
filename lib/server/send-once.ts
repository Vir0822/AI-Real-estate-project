import 'server-only';
import { LRUCache } from "lru-cache"
import { KEY_PREFIX, describeStoreError, getRedis, toStoredKey } from "@/lib/server/rate-limit"

/**
 * Keeps the same message from being sent twice (a direct double request, or a retry after a dropped
 * connection whose first try did arrive). Shared through Redis like the rate limits, with the same in-memory
 * fallback: if the store fails, a repeated message is better than a lost one.
 *
 * Only a keyed hash of the message is stored, never its text.
 */
type SendStatus = "new" | "sending" | "sent"

/** Longer than the webhook may take (10 s), so a crash mid-send only blocks the retry briefly. */
const SENDING_TTL_SECONDS = 30
const SENT_TTL_SECONDS = 10 * 60

const memory = new LRUCache<string, "sending" | "sent">({ max: 1_000 })

/** Claims the message. Only the caller that gets "new" may send it, and must then call `finishSend`. */
export async function beginSend(message: string): Promise<SendStatus> {
  const key = storedKey(message)
  try {
    const redis = getRedis()
    if (redis) {
      // `nx` makes the claim atomic: of two simultaneous requests, one gets it.
      if (await redis.set(key, "sending", { nx: true, ex: SENDING_TTL_SECONDS })) return "new"
      return (await redis.get(key)) === "sent" ? "sent" : "sending"
    }
  } catch (error) {
    console.error("Send-once store unavailable, using the in-memory fallback:", describeStoreError(error))
  }

  const status = memory.get(key)
  if (status) return status
  memory.set(key, "sending", { ttl: SENDING_TTL_SECONDS * 1000 })
  return "new"
}

/** Remembers a delivered message; frees a failed one so that it can be retried at once. */
export async function finishSend(message: string, delivered: boolean): Promise<void> {
  const key = storedKey(message)
  if (delivered) memory.set(key, "sent", { ttl: SENT_TTL_SECONDS * 1000 })
  else memory.delete(key)

  try {
    const redis = getRedis()
    if (!redis) return
    if (delivered) await redis.set(key, "sent", { ex: SENT_TTL_SECONDS })
    else await redis.del(key)
  } catch (error) {
    console.error("Send-once store unavailable:", describeStoreError(error))
  }
}

function storedKey(message: string): string {
  return `${KEY_PREFIX}:sent:${toStoredKey(message)}`
}
