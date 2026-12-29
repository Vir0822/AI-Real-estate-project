import 'server-only';
import { z } from "zod"
import { EMBEDDING_MODEL } from "@/lib/config/embedding-model"
import type { Property } from "@/types/property"
import propertyEmbeddings from "@/mocks/property-embeddings.json"

interface PropertyEmbedding {
  id: string
  embedding: number[]
}

/** Vectors of another length can't be compared: the ranking would be noise presented as real results. */
const voyageResponse = z.object({
  data: z.array(z.object({ embedding: z.array(z.number()).length(propertyEmbeddings[0].embedding.length) })).min(1),
})

/** Cosine similarity between two equal-dimension vectors. 1 = identical, 0 = unrelated, -1 = opposite. */
export function cosineSimilarity(a: number[], b: number[]): number {
  let dot = 0
  let normA = 0
  let normB = 0
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i]
    normA += a[i] * a[i]
    normB += b[i] * b[i]
  }
  if (normA === 0 || normB === 0) return 0
  return dot / (Math.sqrt(normA) * Math.sqrt(normB))
}

async function embedQuery(query: string, signal: AbortSignal): Promise<number[]> {
  const apiKey = process.env.VOYAGE_API_KEY
  if (!apiKey) throw new Error("VOYAGE_API_KEY not configured")

  const response = await fetch("https://api.voyageai.com/v1/embeddings", {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({ model: EMBEDDING_MODEL, input: [query], input_type: "query" }),
    // Without a limit, a stalled Voyage call would hold the assistant request open.
    signal: AbortSignal.any([signal, AbortSignal.timeout(8_000)]),
  })

  if (!response.ok) {
    throw Object.assign(new Error("Voyage API error"), { status: response.status })
  }

  return voyageResponse.parse(await response.json()).data[0].embedding
}

/**
 * Semantic search (RAG): embeds the free-text query, compares it by cosine similarity against
 * the catalog descriptions' precalculated embeddings (mocks/property-embeddings.json, generated
 * by scripts/generate-embeddings.mjs), and returns the best-ranked real properties — never
 * invents properties or data.
 */
export async function semanticSearchProperties(
  query: string,
  properties: Property[],
  topK: number,
  signal: AbortSignal
): Promise<Property[]> {
  const queryEmbedding = await embedQuery(query, signal)
  const embeddings = propertyEmbeddings as PropertyEmbedding[]

  const ranked = embeddings
    .map((entry) => ({ id: entry.id, score: cosineSimilarity(queryEmbedding, entry.embedding) }))
    .sort((a, b) => b.score - a.score)
    .slice(0, topK)

  return ranked
    .map((entry) => properties.find((property) => property.id === entry.id))
    .filter((property): property is Property => property !== undefined)
}
