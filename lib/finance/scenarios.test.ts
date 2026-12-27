import { describe, expect, it } from "vitest"
import { makeProperty } from "@/lib/config/test-fixtures"
import { getInvestmentMetrics } from "@/lib/finance/investment"
import { calculateMortgage, calculateScenarioCashflow } from "@/lib/finance/scenarios"

describe("calculateMortgage", () => {
  it("calculates the loan amount from the down payment", () => {
    const { loanAmount } = calculateMortgage({ price: 200_000, downPaymentPct: 20, interestRatePct: 9, termYears: 20 })
    expect(loanAmount).toBe(160_000)
  })

  it("matches the known monthly payment of a fixed-rate loan", () => {
    // Amortization tables: 8.9973 a month per 1,000 borrowed at 9% over 20 years
    const { monthlyPayment } = calculateMortgage({ price: 200_000, downPaymentPct: 20, interestRatePct: 9, termYears: 20 })
    expect(monthlyPayment).toBeCloseTo(1_439.56, 2)
  })

  it("the bigger the down payment, the lower the monthly payment", () => {
    const low = calculateMortgage({ price: 200_000, downPaymentPct: 10, interestRatePct: 9, termYears: 20 })
    const high = calculateMortgage({ price: 200_000, downPaymentPct: 40, interestRatePct: 9, termYears: 20 })
    expect(high.monthlyPayment).toBeLessThan(low.monthlyPayment)
  })

  it("the longer the term, the lower the monthly payment", () => {
    const short = calculateMortgage({ price: 200_000, downPaymentPct: 20, interestRatePct: 9, termYears: 10 })
    const long = calculateMortgage({ price: 200_000, downPaymentPct: 20, interestRatePct: 9, termYears: 30 })
    expect(long.monthlyPayment).toBeLessThan(short.monthlyPayment)
  })

  it("with a 0% rate, the monthly payment is the loan split into equal installments", () => {
    const { loanAmount, monthlyPayment } = calculateMortgage({ price: 120_000, downPaymentPct: 20, interestRatePct: 0, termYears: 10 })
    expect(monthlyPayment).toBeCloseTo(loanAmount / 120)
  })
})

describe("calculateScenarioCashflow", () => {
  const mortgage = calculateMortgage({ price: 200_000, downPaymentPct: 20, interestRatePct: 9, termYears: 20 })

  it("the optimistic scenario gives a better cash flow than the conservative one", () => {
    const conservative = calculateScenarioCashflow({ estimatedMonthlyRent: 1_200, mortgage, scenario: "conservador" })
    const optimistic = calculateScenarioCashflow({ estimatedMonthlyRent: 1_200, mortgage, scenario: "optimista" })
    expect(optimistic.monthlyCashFlow).toBeGreaterThan(conservative.monthlyCashFlow)
  })

  it("the annual flow is 12 times the monthly one", () => {
    const result = calculateScenarioCashflow({ estimatedMonthlyRent: 1_200, mortgage, scenario: "base" })
    expect(result.annualCashFlow).toBeCloseTo(result.monthlyCashFlow * 12)
  })

  it.each([
    { scenario: "conservador", rent: 807.5 }, // 5% less rent, 85% occupied
    { scenario: "base", rent: 950 }, // same rent, 95% occupied
    { scenario: "optimista", rent: 1_058.4 }, // 8% more rent, 98% occupied
  ] as const)("turns a rent of 1,000 into $rent in the $scenario scenario", ({ scenario, rent }) => {
    const result = calculateScenarioCashflow({ estimatedMonthlyRent: 1_000, mortgage, scenario })
    expect(result.adjustedMonthlyRent).toBeCloseTo(rent)
  })

  it("subtracts the operating costs, which don't depend on the scenario", () => {
    const base = calculateScenarioCashflow({ estimatedMonthlyRent: 1_000, mortgage, scenario: "base" })
    const conservative = calculateScenarioCashflow({ estimatedMonthlyRent: 1_000, mortgage, scenario: "conservador" })

    expect(base.monthlyOperatingCosts).toBeCloseTo(200)
    expect(conservative.monthlyOperatingCosts).toBeCloseTo(200)
    expect(base.monthlyCashFlow).toBeCloseTo(950 - 200 - mortgage.monthlyPayment)
  })

  it("agrees with the cap rate: the base scenario without a mortgage earns exactly the net income", () => {
    const property = makeProperty({ id: "1", city: "Puebla", price: 3_000_000, area: 120 })
    const { estimatedMonthlyRent, capRatePct } = getInvestmentMetrics(property, [property])
    const { annualCashFlow } = calculateScenarioCashflow({
      estimatedMonthlyRent: estimatedMonthlyRent!,
      mortgage: { loanAmount: 0, monthlyPayment: 0 },
      scenario: "base",
    })

    expect((annualCashFlow / property.price) * 100).toBeCloseTo(capRatePct!)
  })

  it("can give a negative cash flow if the mortgage payment exceeds the adjusted rent", () => {
    const bigMortgage = calculateMortgage({ price: 900_000, downPaymentPct: 5, interestRatePct: 15, termYears: 10 })
    const result = calculateScenarioCashflow({ estimatedMonthlyRent: 1_000, mortgage: bigMortgage, scenario: "conservador" })
    expect(result.monthlyCashFlow).toBeLessThan(0)
  })
})
