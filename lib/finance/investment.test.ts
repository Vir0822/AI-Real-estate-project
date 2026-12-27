import { describe, expect, it } from "vitest"
import { getInvestmentMetrics } from "@/lib/finance/investment"
import { getMarketReference } from "@/lib/finance/market-data"
import { makeProperty } from "@/lib/config/test-fixtures"
import { properties } from "@/mocks/properties"

describe("getInvestmentMetrics", () => {
  it("compares the price with the market median when portals publish one, ignoring the catalog", () => {
    const target = makeProperty({ id: "1", city: "Puebla", type: "casa", price: 1_983_700, area: 100 })
    const listing = makeProperty({ id: "2", city: "Puebla", type: "casa", price: 9_000_000, area: 100 })

    // Puebla houses: median of 19,118 and 20,556 MXN/m²
    const { priceReference } = getInvestmentMetrics(target, [target, listing])
    expect(priceReference).toEqual({ source: "market", pricePerM2: 19_837, differencePct: 0, sampleSize: 2 })
  })

  it("without market data, averages the listings of the same type in the same city", () => {
    const target = makeProperty({ id: "1", city: "Guadalajara", type: "casa", price: 450_000, area: 100 })
    const all = [
      target,
      makeProperty({ id: "2", city: "Guadalajara", type: "casa", price: 200_000, area: 100 }),
      makeProperty({ id: "3", city: "Guadalajara", type: "casa", price: 400_000, area: 100 }),
      makeProperty({ id: "4", city: "Guadalajara", type: "departamento", price: 900_000, area: 100 }),
      makeProperty({ id: "5", city: "Cancún", type: "casa", price: 900_000, area: 100 }),
    ]

    const { priceReference } = getInvestmentMetrics(target, all)
    expect(priceReference).toEqual({ source: "catalog", pricePerM2: 3_000, differencePct: 50, sampleSize: 2 })
  })

  it("has no reference, and a neutral price part, when nothing similar exists in the city", () => {
    const target = makeProperty({ id: "1", city: "Monterrey", type: "oficina", price: 5_000_000, area: 100 })
    const elsewhere = makeProperty({ id: "2", city: "Cancún", type: "oficina", price: 100_000, area: 100 })

    const metrics = getInvestmentMetrics(target, [target, elsewhere])
    expect(metrics.priceReference).toBeNull()
    expect(metrics.investmentScore).toBe(getInvestmentMetrics(target, [target]).investmentScore)
  })

  it.each([
    { price: 0, area: 100 },
    { price: -1, area: 100 },
    { price: Number.NaN, area: 100 },
    { price: 1_000_000, area: 0 },
    { price: 1_000_000, area: -5 },
  ])("refuses a listing with price $price and area $area instead of scoring it", ({ price, area }) => {
    const target = makeProperty({ id: "bad", city: "Puebla", price, area })
    expect(() => getInvestmentMetrics(target, [target])).toThrow("Property bad")
  })

  it("estimates rent from the city's rent benchmark for a for-sale property", () => {
    const target = makeProperty({ id: "1", city: "Ciudad de México", price: 480_000, area: 100 })

    const metrics = getInvestmentMetrics(target, [target])

    // Ciudad de México benchmark: 303 MXN/m²/month
    const expectedRent = 303 * 100
    expect(metrics.estimatedMonthlyRent).toBe(expectedRent)
    const annualRent = expectedRent * 12
    const netAnnualIncome = annualRent * 0.75 // EXPENSE_RATIO = 0.25
    expect(metrics.grossYieldPct).toBeCloseTo((annualRent / 480_000) * 100, 5)
    expect(metrics.capRatePct).toBeCloseTo((netAnnualIncome / 480_000) * 100, 5)
    expect(metrics.paybackYears).toBeCloseTo(480_000 / netAnnualIncome, 5)
  })

  it("uses the average benchmark when the city doesn't have its own", () => {
    const target = makeProperty({ id: "1", city: "Monterrey", price: 300_000, area: 100 })

    const metrics = getInvestmentMetrics(target, [target])

    expect(metrics.estimatedMonthlyRent).toBe(284 * 100)
  })

  it("leaves profitability and score null for land (terreno), which isn't rented by m²", () => {
    const target = makeProperty({ id: "1", city: "CDMX", type: "terreno", price: 12_000, area: 80 })
    const metrics = getInvestmentMetrics(target, [target])

    expect(metrics.estimatedMonthlyRent).toBeNull()
    expect(metrics.grossYieldPct).toBeNull()
    expect(metrics.capRatePct).toBeNull()
    expect(metrics.paybackYears).toBeNull()
    expect(metrics.investmentScore).toBeNull()
    expect(metrics.scoreLabel).toBeNull()
  })

  it("never returns NaN or Infinity, even for the only listing in the catalog", () => {
    const target = makeProperty({ id: "1", city: "CDMX", price: 300_000, area: 100 })
    const metrics = getInvestmentMetrics(target, [target])

    for (const value of [
      metrics.pricePerM2,
      metrics.estimatedMonthlyRent,
      metrics.grossYieldPct,
      metrics.capRatePct,
      metrics.paybackYears,
      metrics.investmentScore,
    ]) {
      expect(Number.isFinite(value)).toBe(true)
    }
  })

  // Worked out by hand: with nothing to compare with, the price part is 17.5 (35% of 50); the rest is 65% of the
  // cap rate placed between 2% (0) and 8% (100).
  it.each([
    { capRate: 7.31, score: 75, label: "Excelente" },
    { capRate: 7.21, score: 74, label: "Alto" },
    { capRate: 5.47, score: 55, label: "Alto" },
    { capRate: 5.37, score: 54, label: "Moderado" },
    { capRate: 3.62, score: 35, label: "Moderado" },
    { capRate: 3.52, score: 34, label: "Bajo" },
  ])("gives a $capRate% cap rate a score of $score ($label)", ({ capRate, score, label }) => {
    // Puebla: 229 MXN/m²/month x 100 m² x 12 months, minus 25% of expenses
    const netAnnualIncome = 206_100
    const target = makeProperty({ id: "1", city: "Puebla", type: "oficina", price: netAnnualIncome / (capRate / 100), area: 100 })
    const metrics = getInvestmentMetrics(target, [target])

    expect(metrics.investmentScore).toBe(score)
    expect(metrics.scoreLabel).toBe(label)
  })

  it("never gives land a building as reference", () => {
    const land = makeProperty({ id: "1", city: "Puebla", type: "terreno", price: 300_000, area: 100 })
    const house = makeProperty({ id: "2", city: "Puebla", type: "casa", price: 2_000_000, area: 100 })

    expect(getInvestmentMetrics(land, [land, house]).priceReference).toBeNull()
  })
})

describe("the score makes sense to an investor", () => {
  const scored = properties.map((property) => ({ property, metrics: getInvestmentMetrics(property, properties) }))

  it("never calls Excelente a listing priced 50% or more above its reference, however good its rent", () => {
    // Guadalajara offices so cheap that the cap rate part is at its maximum
    const target = makeProperty({ id: "1", city: "Guadalajara", type: "oficina", price: 1_500_000, area: 100 })
    const cheaper = makeProperty({ id: "2", city: "Guadalajara", type: "oficina", price: 1_000_000, area: 100 })
    const metrics = getInvestmentMetrics(target, [target, cheaper])
    expect(metrics.capRatePct).toBeGreaterThan(8)
    expect(metrics.scoreLabel).not.toBe("Excelente")

    for (const { metrics } of scored) {
      if ((metrics.priceReference?.differencePct ?? 0) >= 50) expect(metrics.scoreLabel).not.toBe("Excelente")
    }
  })

  it("never raises a listing's score when its price goes up", () => {
    for (const property of properties.filter(({ type }) => type !== "terreno")) {
      const scores = [0.5, 0.8, 1, 1.2, 1.5, 2].map(
        (factor) => getInvestmentMetrics({ ...property, price: property.price * factor }, properties).investmentScore!
      )
      expect(scores, `listing ${property.id}`).toEqual([...scores].sort((a, b) => b - a))
    }
  })

  it("judges every listing with market data by the market, not by the catalog", () => {
    for (const { property, metrics } of scored) {
      const market = getMarketReference(property)
      if (market) expect(metrics.priceReference).toMatchObject({ source: "market", differencePct: market.vsMarketPct })
    }
  })
})
