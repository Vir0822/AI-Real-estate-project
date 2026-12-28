import { describe, expect, it } from "vitest"
import { getRiskAssessment } from "@/lib/finance/risk"
import { makeProperty as makeBaseProperty } from "@/lib/config/test-fixtures"

const THIS_YEAR = new Date().getFullYear()

// Risk scores penalize age, so these tests default to a brand-new building. An office, because there is no market
// data for that type: the price reference is then the other listings of each test.
function makeProperty(overrides: Parameters<typeof makeBaseProperty>[0]) {
  return makeBaseProperty({ type: "oficina", yearBuilt: THIS_YEAR, ...overrides })
}

/** Other listings in Puebla at 1,000 MXN/m². */
function makeNeighbors(count: number) {
  return Array.from({ length: count }, (_, i) => makeProperty({ id: `neighbor-${i}`, city: "Puebla", price: 100_000, area: 100 }))
}

describe("getRiskAssessment", () => {
  it("gives a low score to a new, regularized property with no environmental risk and zone-average price", () => {
    const target = makeProperty({ id: "1", city: "CDMX", price: 300_000, area: 100 })
    const comparableA = makeProperty({ id: "2", city: "CDMX", price: 290_000, area: 100 })
    const comparableB = makeProperty({ id: "3", city: "CDMX", price: 310_000, area: 100 })

    const assessment = getRiskAssessment(target, [target, comparableA, comparableB])

    expect(assessment.riskLabel).toBe("Bajo")
    expect(assessment.riskScore).toBeLessThan(35)
  })

  it("says so when there is nothing similar in the city to compare the price with", () => {
    const alone = makeProperty({ id: "1", city: "Monterrey", price: 600_000, area: 100 })
    const elsewhere = makeProperty({ id: "2", city: "Puebla", price: 300_000, area: 100 })
    const factor = getRiskAssessment(alone, [alone, elsewhere]).factors.find((f) => f.key === "sobreprecio")!

    expect(factor.score).toBe(0)
    expect(factor.detail).toContain("no se puede evaluar el sobreprecio")
  })

  it("detects overpricing against the market even when the catalog has no dearer listing", () => {
    // 51% above the median of Puebla houses (19,837 MXN/m²), yet cheaper than the only comparable
    const house = makeProperty({ id: "1", city: "Puebla", type: "casa", price: 2_995_387, area: 100 })
    const dearer = makeProperty({ id: "2", city: "Puebla", type: "casa", price: 4_000_000, area: 100 })
    const factor = getRiskAssessment(house, [house, dearer]).factors.find((f) => f.key === "sobreprecio")!

    expect(factor.score).toBe(100)
    expect(factor.detail).toBe("Está 51.0% por encima de la mediana de mercado en Puebla.")
  })

  it("doesn't count buildings as comparables of land, nor give it a construction age", () => {
    const land = makeProperty({ id: "1", city: "Puebla", type: "terreno", price: 300_000, area: 100, yearBuilt: 1950 })
    const house = makeProperty({ id: "2", city: "Puebla", type: "casa", price: 2_000_000, area: 100 })
    const { factors } = getRiskAssessment(land, [land, house])

    expect(factors.find((f) => f.key === "liquidez")!.detail).toContain("0 comparable(s) del mismo tipo en Puebla")
    expect(factors.find((f) => f.key === "antiguedad")).toMatchObject({ score: 0, detail: expect.stringContaining("No aplica") })
  })

  it.each([
    { factor: "sobreprecio", change: { price: 120_000 }, neighbors: 2, score: 50 }, // 20% above the zone
    { factor: "antiguedad", change: { yearBuilt: THIS_YEAR - 15 }, neighbors: 2, score: 0 },
    { factor: "antiguedad", change: { yearBuilt: THIS_YEAR - 22 }, neighbors: 2, score: 20 },
    { factor: "antiguedad", change: { yearBuilt: THIS_YEAR - 50 }, neighbors: 2, score: 100 },
    { factor: "legal", change: { legalStatus: "regularizado" }, neighbors: 2, score: 5 },
    { factor: "legal", change: { legalStatus: "en trámite" }, neighbors: 2, score: 70 },
    { factor: "ambiental", change: { floodRisk: "bajo" }, neighbors: 2, score: 5 },
    { factor: "ambiental", change: { floodRisk: "medio" }, neighbors: 2, score: 45 },
    { factor: "ambiental", change: { floodRisk: "alto" }, neighbors: 2, score: 85 },
    { factor: "liquidez", change: {}, neighbors: 0, score: 70 },
    { factor: "liquidez", change: {}, neighbors: 1, score: 35 },
    { factor: "liquidez", change: {}, neighbors: 2, score: 10 },
  ] as const)("scores $factor $score with $change and $neighbors comparable(s)", ({ factor, change, neighbors, score }) => {
    const target = makeProperty({ id: "target", city: "Puebla", price: 100_000, area: 100, ...change })
    const { factors } = getRiskAssessment(target, [target, ...makeNeighbors(neighbors)])

    expect(factors.find((f) => f.key === factor)!.score).toBe(score)
  })

  // In legal process, high flood risk and two comparables add up to 28.25; age and overprice give the rest.
  it.each([
    { age: 26, price: 100_000, score: 34, label: "Bajo" },
    { age: 27, price: 100_000, score: 35, label: "Moderado" },
    { age: 50, price: 121_600, score: 64, label: "Moderado" },
    { age: 50, price: 122_400, score: 65, label: "Alto" },
  ])("labels a total risk of $score as $label", ({ age, price, score, label }) => {
    const target = makeProperty({
      id: "target",
      city: "Puebla",
      price,
      area: 100,
      yearBuilt: THIS_YEAR - age,
      legalStatus: "en trámite",
      floodRisk: "alto",
    })
    const assessment = getRiskAssessment(target, [target, ...makeNeighbors(2)])

    expect(assessment.riskScore).toBe(score)
    expect(assessment.riskLabel).toBe(label)
  })

  it("the factor weights sum to 1", () => {
    const target = makeProperty({ id: "1", city: "CDMX", price: 300_000, area: 100 })
    const assessment = getRiskAssessment(target, [target])

    const totalWeight = assessment.factors.reduce((sum, factor) => sum + factor.weight, 0)
    expect(totalWeight).toBeCloseTo(1)
  })

  it("never returns a score outside 0-100 or NaN", () => {
    const target = makeProperty({ id: "1", city: "CDMX", price: 1, area: 1, yearBuilt: 1900, legalStatus: "en trámite", floodRisk: "alto" })
    const assessment = getRiskAssessment(target, [target])

    expect(assessment.riskScore).toBeGreaterThanOrEqual(0)
    expect(assessment.riskScore).toBeLessThanOrEqual(100)
    expect(Number.isNaN(assessment.riskScore)).toBe(false)
    for (const factor of assessment.factors) {
      expect(factor.score).toBeGreaterThanOrEqual(0)
      expect(factor.score).toBeLessThanOrEqual(100)
    }
  })
})
