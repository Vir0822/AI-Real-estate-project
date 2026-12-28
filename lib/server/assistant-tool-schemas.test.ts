import { describe, expect, it } from "vitest"
import {
  compareInput,
  parseToolInput,
  propertyIdInput,
  searchPropertiesInput,
  semanticSearchInput,
} from "@/lib/server/assistant-tool-schemas"

describe("parseToolInput", () => {
  it("accepts valid search filters and keeps their values", () => {
    const result = parseToolInput(searchPropertiesInput, { city: "Puebla", type: "casa", maxPrice: 300_000 })
    expect(result).toEqual({ ok: true, data: { city: "Puebla", type: "casa", maxPrice: 300_000 } })
  })

  it("accepts an empty filter set (every field is optional)", () => {
    expect(parseToolInput(searchPropertiesInput, {}).ok).toBe(true)
  })

  it("drops null fields the model sends for filters it wants to skip", () => {
    const result = parseToolInput(searchPropertiesInput, { city: "Cancún", minPrice: null, type: null })
    expect(result).toEqual({ ok: true, data: { city: "Cancún" } })
  })

  it("rejects a city that is not a string instead of letting it crash the search", () => {
    const result = parseToolInput(searchPropertiesInput, { city: 12345 })
    expect(result.ok).toBe(false)
  })

  it("rejects an unknown property type, a negative price and a non-finite number", () => {
    expect(parseToolInput(searchPropertiesInput, { type: "castillo" }).ok).toBe(false)
    expect(parseToolInput(searchPropertiesInput, { minPrice: -5 }).ok).toBe(false)
    expect(parseToolInput(searchPropertiesInput, { maxPrice: Number.POSITIVE_INFINITY }).ok).toBe(false)
  })

  it("rejects inputs that are not objects at all", () => {
    expect(parseToolInput(searchPropertiesInput, "casa").ok).toBe(false)
    expect(parseToolInput(searchPropertiesInput, null).ok).toBe(false)
    expect(parseToolInput(searchPropertiesInput, [1, 2]).ok).toBe(false)
  })

  it("reports which field was wrong", () => {
    const result = parseToolInput(propertyIdInput, { propertyId: 7 })
    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.error).toContain("propertyId")
  })
})

describe("tool schemas", () => {
  it("semantic search needs a non-empty query of at most 300 characters", () => {
    expect(parseToolInput(semanticSearchInput, { query: "algo tranquilo cerca de la playa" }).ok).toBe(true)
    expect(parseToolInput(semanticSearchInput, { query: "   " }).ok).toBe(false)
    expect(parseToolInput(semanticSearchInput, { query: "a".repeat(301) }).ok).toBe(false)
  })

  it("property ids are short non-empty strings", () => {
    expect(parseToolInput(propertyIdInput, { propertyId: "7" }).ok).toBe(true)
    expect(parseToolInput(propertyIdInput, { propertyId: "" }).ok).toBe(false)
    expect(parseToolInput(propertyIdInput, { propertyId: "x".repeat(65) }).ok).toBe(false)
  })

  it("compare takes between 2 and 3 ids", () => {
    expect(parseToolInput(compareInput, { propertyIds: ["1"] }).ok).toBe(false)
    expect(parseToolInput(compareInput, { propertyIds: ["1", "2"] }).ok).toBe(true)
    expect(parseToolInput(compareInput, { propertyIds: ["1", "2", "3", "4"] }).ok).toBe(false)
  })
})
