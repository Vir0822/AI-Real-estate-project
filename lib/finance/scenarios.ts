import { OPERATING_COST_RATIO } from "@/lib/finance/investment"

export type ScenarioKey = "conservador" | "base" | "optimista"

export const SCENARIOS: Record<ScenarioKey, { label: string; occupancyPct: number; rentDeltaPct: number }> = {
  conservador: { label: "Conservador", occupancyPct: 85, rentDeltaPct: -5 },
  base: { label: "Base", occupancyPct: 95, rentDeltaPct: 0 },
  optimista: { label: "Optimista", occupancyPct: 98, rentDeltaPct: 8 },
}

interface MortgageInputs {
  price: number
  /** 0-100 */
  downPaymentPct: number
  /** Annual rate, 0-100 */
  interestRatePct: number
  termYears: number
}

interface MortgageResult {
  loanAmount: number
  monthlyPayment: number
}

/** Fixed-rate mortgage, standard French amortization. Pure, deterministic code. */
export function calculateMortgage({ price, downPaymentPct, interestRatePct, termYears }: MortgageInputs): MortgageResult {
  const loanAmount = price * (1 - downPaymentPct / 100)
  const totalPayments = termYears * 12
  const monthlyRate = interestRatePct / 100 / 12

  if (monthlyRate === 0) {
    return { loanAmount, monthlyPayment: loanAmount / totalPayments }
  }

  const monthlyPayment = (loanAmount * monthlyRate) / (1 - Math.pow(1 + monthlyRate, -totalPayments))
  return { loanAmount, monthlyPayment }
}

interface ScenarioCashflowInputs {
  estimatedMonthlyRent: number
  mortgage: MortgageResult
  scenario: ScenarioKey
}

interface ScenarioCashflowResult {
  adjustedMonthlyRent: number
  /** Maintenance and taxes. */
  monthlyOperatingCosts: number
  monthlyCashFlow: number
  annualCashFlow: number
}

/**
 * Adjusts the estimated rent by the scenario's occupancy and rent variation, and subtracts the operating
 * costs and the mortgage payment to get the monthly/annual cash flow. All deterministic, no AI.
 * In the base scenario, what is left before the mortgage is exactly the net income behind the cap rate.
 */
export function calculateScenarioCashflow({
  estimatedMonthlyRent,
  mortgage,
  scenario,
}: ScenarioCashflowInputs): ScenarioCashflowResult {
  const { occupancyPct, rentDeltaPct } = SCENARIOS[scenario]
  const adjustedMonthlyRent = estimatedMonthlyRent * (1 + rentDeltaPct / 100) * (occupancyPct / 100)
  const monthlyOperatingCosts = estimatedMonthlyRent * OPERATING_COST_RATIO
  const monthlyCashFlow = adjustedMonthlyRent - monthlyOperatingCosts - mortgage.monthlyPayment

  return {
    adjustedMonthlyRent,
    monthlyOperatingCosts,
    monthlyCashFlow,
    annualCashFlow: monthlyCashFlow * 12,
  }
}
