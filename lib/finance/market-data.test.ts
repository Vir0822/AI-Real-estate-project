import { describe, expect, it } from "vitest"
import { getMarketReference, median } from "@/lib/finance/market-data"

describe("median", () => {
  it("takes the middle value of an odd list, in any order", () => {
    expect(median([30, 10, 20])).toBe(20)
  })

  it("averages the two middle values of an even list", () => {
    expect(median([10, 40, 20, 30])).toBe(25)
  })
})

describe("getMarketReference", () => {
  it("uses the median of the portals for the property's city and type", () => {
    // Puebla apartments: 23,000 · 27,064 · 27,790 · 29,497 · 30,486 → median 27,790
    const reference = getMarketReference({ city: "Puebla", type: "departamento", price: 100_000, area: 50 })
    expect(reference?.medianPricePerM2).toBe(27_790)
    expect(reference?.sources).toHaveLength(5)
  })

  it("reports how far the property is from the market median", () => {
    const market = 19_837 // Puebla houses: median of 19,118 and 20,556 (MXN/m²)
    const atMarket = getMarketReference({ city: "Puebla", type: "casa", price: market * 100, area: 100 })!
    expect(atMarket.vsMarketPct).toBeCloseTo(0)

    const tenPercentAbove = getMarketReference({ city: "Puebla", type: "casa", price: market * 110, area: 100 })!
    expect(tenPercentAbove.vsMarketPct).toBeCloseTo(10)
  })

  it("works with a single source, as for Guadalajara apartments", () => {
    const reference = getMarketReference({ city: "Guadalajara", type: "departamento", price: 6_223_800, area: 100 })
    expect(reference).toMatchObject({ medianPricePerM2: 62_238, vsMarketPct: 0 })
    expect(reference?.sources).toHaveLength(1)
  })

  it("returns null where there's no published data, instead of guessing", () => {
    expect(getMarketReference({ city: "Guadalajara", type: "casa", price: 1, area: 1 })).toBeNull()
    expect(getMarketReference({ city: "Ciudad de México", type: "oficina", price: 1, area: 1 })).toBeNull()
  })
})
