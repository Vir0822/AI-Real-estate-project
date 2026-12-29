import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { cosineSimilarity, semanticSearchProperties } from "@/lib/server/rag"
import propertyEmbeddings from "@/mocks/property-embeddings.json"
import { properties } from "@/mocks/properties"

describe("cosineSimilarity", () => {
  it("returns 1 for identical vectors", () => {
    expect(cosineSimilarity([1, 2, 3], [1, 2, 3])).toBeCloseTo(1)
  })

  it("returns 0 for orthogonal vectors", () => {
    expect(cosineSimilarity([1, 0], [0, 1])).toBeCloseTo(0)
  })

  it("returns -1 for opposite vectors", () => {
    expect(cosineSimilarity([1, 2], [-1, -2])).toBeCloseTo(-1)
  })

  it("returns 0 with no NaN when a vector is all zeros", () => {
    expect(cosineSimilarity([0, 0], [1, 2])).toBe(0)
  })
})

describe("the saved embeddings", () => {
  // A listing without its embedding would never show up in semantic search, and nothing would say so.
  it("cover every listing once, and no other", () => {
    const listed = properties.map(({ id }) => id).sort()
    const embedded = propertyEmbeddings.map(({ id }) => id).sort()
    expect(embedded).toEqual(listed)
  })
})

describe("semanticSearchProperties", () => {
  const search = (body: unknown) => {
    vi.stubGlobal("fetch", async () => Response.json(body))
    return semanticSearchProperties("algo tranquilo", properties, 3, new AbortController().signal)
  }

  beforeEach(() => vi.stubEnv("VOYAGE_API_KEY", "test-key"))
  afterEach(() => {
    vi.unstubAllEnvs()
    vi.unstubAllGlobals()
  })

  it("returns the catalog's closest properties, best first", async () => {
    const target = propertyEmbeddings[4]
    const results = await search({ data: [{ embedding: target.embedding }] })
    expect(results).toHaveLength(3)
    expect(results[0].id).toBe(target.id)
  })

  it.each([
    ["no results", { data: [] }],
    ["a vector of another length", { data: [{ embedding: [1, 2, 3] }] }],
    ["something that isn't a vector", { data: [{ embedding: "x" }] }],
    ["an error page", { error: "x" }],
  ])("fails instead of ranking at random when Voyage answers with %s", async (_case, body) => {
    await expect(search(body)).rejects.toThrow()
  })
})
