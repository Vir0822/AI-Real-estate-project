import { describe, expect, it } from "vitest"
import { searchProperties } from "@/lib/assistant/property-search"
import { makeProperty } from "@/lib/config/test-fixtures"

describe("searchProperties", () => {
  const catalog = [
    makeProperty({ id: "1", city: "CDMX", type: "departamento", price: 200_000, area: 80, bedrooms: 2 }),
    makeProperty({ id: "2", city: "Puebla", type: "casa", price: 150_000, area: 80, bedrooms: 3 }),
    makeProperty({ id: "3", city: "CDMX", type: "local", price: 500_000, area: 80, bedrooms: 0 }),
  ]

  it("returns the whole catalog with no filters", () => {
    expect(searchProperties(catalog, {})).toHaveLength(3)
  })

  it("filters by city case-insensitively", () => {
    const results = searchProperties(catalog, { city: "cdmx" })
    expect(results.map((p) => p.id)).toEqual(["1", "3"])
  })

  it.each([
    ["Cancun", "Cancún"],
    ["CANCÚN", "Cancún"],
    ["CDMX", "Ciudad de México"],
    ["Ciudad de Mexico", "Ciudad de México"],
  ])("understands %s as %s", (written, city) => {
    const cities = ["Cancún", "Ciudad de México", "Puebla"].map((name, i) => makeProperty({ id: String(i), city: name, price: 100_000, area: 80 }))
    expect(searchProperties(cities, { city: written }).map((p) => p.city)).toEqual([city])
  })

  it("filters by max price", () => {
    const results = searchProperties(catalog, { maxPrice: 180_000 })
    expect(results.map((p) => p.id)).toEqual(["2"])
  })

  it("filters by min price", () => {
    const results = searchProperties(catalog, { minPrice: 180_000 })
    expect(results.map((p) => p.id)).toEqual(["1", "3"])
  })

  it("includes a property priced exactly at the limit, on both ends", () => {
    const results = searchProperties(catalog, { minPrice: 150_000, maxPrice: 200_000 })
    expect(results.map((p) => p.id)).toEqual(["1", "2"])
  })

  it("filters by minimum bedrooms", () => {
    const results = searchProperties(catalog, { minBedrooms: 3 })
    expect(results.map((p) => p.id)).toEqual(["2"])
  })

  it("combines several filters at once", () => {
    const results = searchProperties(catalog, { city: "CDMX", type: "departamento" })
    expect(results.map((p) => p.id)).toEqual(["1"])
  })

  it("returns an empty array when nothing matches", () => {
    expect(searchProperties(catalog, { city: "Monterrey" })).toEqual([])
  })

  it("limits results to 10", () => {
    const bigCatalog = Array.from({ length: 25 }, (_, i) => makeProperty({ id: String(i), city: "CDMX", price: 100_000, area: 80 }))
    expect(searchProperties(bigCatalog, {})).toHaveLength(10)
  })
})
