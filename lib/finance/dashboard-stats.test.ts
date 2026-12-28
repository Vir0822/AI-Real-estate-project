import { describe, expect, it } from "vitest"
import {
  getDashboardSummary,
  getPricePerM2ByCity,
  getCapRateByType,
  getTypeDistribution,
  getRiskDistribution,
  getRankedProperties,
} from "@/lib/finance/dashboard-stats"
import { makeProperty } from "@/lib/config/test-fixtures"

describe("getDashboardSummary", () => {
  it("sums the total value and averages price/m2, score and cap rate", () => {
    const a = makeProperty({ id: "1", city: "Ciudad de México", type: "oficina", price: 200_000, area: 100 })
    const b = makeProperty({ id: "2", city: "Ciudad de México", type: "oficina", price: 300_000, area: 100 })

    const summary = getDashboardSummary(getRankedProperties([a, b]))

    expect(summary.totalValue).toBe(500_000)
    expect(summary.propertyCount).toBe(2)
    expect(summary.avgPricePerM2).toBe(2_500)
    // Scores 100 and 65; net income of 272,700 a year (303 MXN/m² x 100 m² x 12, minus 25%) over each price
    expect(summary.avgInvestmentScore).toBe(83)
    expect(summary.avgCapRatePct).toBeCloseTo((136.35 + 90.9) / 2)
  })

  it("leaves land out of the average score instead of counting it as 0", () => {
    const office = makeProperty({ id: "1", city: "Puebla", type: "oficina", price: 3_000_000, area: 100 })
    const land = makeProperty({ id: "2", city: "Puebla", type: "terreno", price: 300_000, area: 100 })
    const [ranked] = getRankedProperties([office])

    expect(getDashboardSummary(getRankedProperties([office, land])).avgInvestmentScore).toBe(ranked.metrics.investmentScore)
  })

  it("doesn't blow up with an empty catalog", () => {
    const summary = getDashboardSummary([])
    expect(summary.totalValue).toBe(0)
    expect(summary.propertyCount).toBe(0)
    expect(Number.isFinite(summary.avgPricePerM2)).toBe(true)
  })
})

describe("getRankedProperties", () => {
  it("puts the best investment score first", () => {
    const expensive = makeProperty({ id: "expensive", city: "Puebla", price: 9_000_000, area: 100 })
    const cheap = makeProperty({ id: "cheap", city: "Puebla", price: 2_000_000, area: 100 })

    expect(getRankedProperties([expensive, cheap]).map(({ property }) => property.id)).toEqual(["cheap", "expensive"])
  })
})

describe("getRankedProperties with land", () => {
  it("puts land, which has no score, after everything else", () => {
    const land = makeProperty({ id: "land", city: "Puebla", type: "terreno", price: 100_000, area: 100 })
    const overpriced = makeProperty({ id: "overpriced", city: "Puebla", price: 90_000_000, area: 100 })

    expect(getRankedProperties([land, overpriced]).map(({ property }) => property.id)).toEqual(["overpriced", "land"])
  })
})

describe("getPricePerM2ByCity", () => {
  it("groups by city and sorts price/m2 descending", () => {
    const cheap = makeProperty({ id: "1", city: "Puebla", price: 100_000, area: 100 })
    const expensive = makeProperty({ id: "2", city: "Cancún", price: 400_000, area: 100 })

    const result = getPricePerM2ByCity([cheap, expensive])

    expect(result[0].city).toBe("Cancún")
    expect(result[0].avgPricePerM2).toBe(4_000)
    expect(result[1].city).toBe("Puebla")
    expect(result[1].avgPricePerM2).toBe(1_000)
  })
})

describe("getCapRateByType", () => {
  it("groups by type, sorts cap rate descending and leaves out land, which has none", () => {
    const land = makeProperty({ id: "3", city: "CDMX", price: 50_000, area: 100, type: "terreno" })
    const office = makeProperty({ id: "1", city: "CDMX", price: 1_000_000, area: 100, type: "oficina" })
    const house = makeProperty({ id: "2", city: "CDMX", price: 50_000, area: 100, type: "casa" })

    const result = getCapRateByType(getRankedProperties([office, house, land]))

    expect(result).toHaveLength(2)
    // the much cheaper property (same rent price/m2) has a better cap rate
    expect(result[0].type).toBe("casa")
    expect(result[1].type).toBe("oficina")
  })
})

describe("getTypeDistribution", () => {
  it("counts properties by type and sorts descending", () => {
    const a = makeProperty({ id: "1", city: "CDMX", price: 100_000, area: 100, type: "casa" })
    const b = makeProperty({ id: "2", city: "CDMX", price: 100_000, area: 100, type: "departamento" })
    const c = makeProperty({ id: "3", city: "CDMX", price: 100_000, area: 100, type: "departamento" })

    const result = getTypeDistribution([a, b, c])

    expect(result[0]).toEqual({ type: "departamento", count: 2 })
    expect(result[1]).toEqual({ type: "casa", count: 1 })
  })
})

describe("getRiskDistribution", () => {
  it("counts how many properties fall in each risk level", () => {
    const lowRisk = makeProperty({
      id: "1",
      city: "CDMX",
      price: 200_000,
      area: 100,
      yearBuilt: 2023,
      legalStatus: "regularizado",
      floodRisk: "bajo",
    })
    const higherRisk = makeProperty({
      id: "2",
      city: "CDMX",
      price: 200_000,
      area: 100,
      yearBuilt: 1970,
      legalStatus: "en trámite",
      floodRisk: "alto",
    })

    const distribution = getRiskDistribution(getRankedProperties([lowRisk, higherRisk]))

    expect(distribution).toEqual({ Bajo: 1, Moderado: 1, Alto: 0 })
  })
})
