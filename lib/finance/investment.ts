import type { Property } from "@/types/property"
import { getMarketReference } from "@/lib/finance/market-data"
import { average, clamp } from "@/lib/finance/math"

/** Share of gross rent lost while the property is empty: the base scenario's 95% occupancy (scenarios.ts). */
const VACANCY_RATIO = 0.05
/** Share of gross rent spent on maintenance and taxes. They are paid whether or not it is rented. */
export const OPERATING_COST_RATIO = 0.2
/** Share of gross rent assumed lost to maintenance, vacancy and taxes when estimating net income. */
export const EXPENSE_RATIO = VACANCY_RATIO + OPERATING_COST_RATIO

/** Shown where a land listing's score would be, so its absence isn't read as a verdict on its future value. */
export const LAND_SCORE_NOTE =
  "El score mide el potencial de renta. Un terreno no genera renta, así que no lleva score: eso no dice nada de su posible plusvalía."

/**
 * MXN/m²/month market-rent benchmarks per city. Every listing is for sale (the catalog is about
 * investing), so the rent a property could earn comes from these benchmarks, not from rental listings.
 */
const RENT_PER_M2_BY_CITY: Record<string, number> = {
  "Ciudad de México": 303,
  Guadalajara: 291,
  Cancún: 313,
  Puebla: 229,
}
/** MXN/m²/month for a city with no benchmark of its own (e.g. Monterrey): average of the ones above. */
const FALLBACK_RENT_PER_M2 = 284

/** What a property's price/m² is judged against. The score, the risk and the assistant all use this same one. */
interface PriceReference {
  /** "market": median published by portals for its city and type. "catalog": average of comparable listings. */
  source: "market" | "catalog"
  pricePerM2: number
  /** How far the property's price/m² is from the reference, in %. Negative is cheaper. */
  differencePct: number
  /** Portal figures or listings behind the reference. */
  sampleSize: number
}

/** How each kind of reference is named on screen. */
export const PRICE_REFERENCE_LABELS: Record<PriceReference["source"], { name: string; versus: string }> = {
  market: { name: "Mediana de mercado", versus: "Vs. mediana de mercado" },
  catalog: { name: "Promedio de comparables", versus: "Vs. comparables" },
}

export interface InvestmentMetrics {
  pricePerM2: number
  /** Null when there is no market figure nor any listing of the same type in the same city. */
  priceReference: PriceReference | null
  estimatedMonthlyRent: number | null
  grossYieldPct: number | null
  capRatePct: number | null
  paybackYears: number | null
  /** Null for land: the score measures rental potential, and land earns no rent. */
  investmentScore: number | null
  scoreLabel: "Bajo" | "Moderado" | "Alto" | "Excelente" | null
}

/** Returns the city's MXN/m²/month rent benchmark, or the overall average if it doesn't have its own. */
function rentPerM2ForCity(city: string): number {
  return RENT_PER_M2_BY_CITY[city] ?? FALLBACK_RENT_PER_M2
}

function labelForScore(score: number): NonNullable<InvestmentMetrics["scoreLabel"]> {
  if (score >= 75) return "Excelente"
  if (score >= 55) return "Alto"
  if (score >= 35) return "Moderado"
  return "Bajo"
}

/**
 * The other listings a property can be compared with: same type and same city. A house costs less per m² than
 * an apartment in the same street, so mixing types made every house look like a bargain.
 */
export function getComparables(property: Property, allProperties: Property[]): Property[] {
  return allProperties.filter((p) => p.id !== property.id && p.type === property.type && p.city === property.city)
}

/** Published market data if there is any; otherwise comparable listings; otherwise nothing, rather than a poor match. */
function getPriceReference(property: Property, allProperties: Property[]): PriceReference | null {
  const market = getMarketReference(property)
  if (market) {
    return {
      source: "market",
      pricePerM2: market.medianPricePerM2,
      differencePct: market.vsMarketPct,
      sampleSize: market.sources.length,
    }
  }

  const comparables = getComparables(property, allProperties)
  if (comparables.length === 0) return null
  const pricePerM2 = average(comparables.map((p) => p.price / p.area))
  return {
    source: "catalog",
    pricePerM2,
    differencePct: ((property.price / property.area - pricePerM2) / pricePerM2) * 100,
    sampleSize: comparables.length,
  }
}

/** A price or area of 0 would come out as a perfect score: stop instead (the pages are prerendered, so the build fails). */
function assertValidListing({ id, price, area }: Property): void {
  if (!(Number.isFinite(price) && price > 0 && Number.isFinite(area) && area > 0)) {
    throw new RangeError(`Property ${id}: price and area must be greater than 0`)
  }
}

/**
 * Computes a property's investment metrics: its price/m² against the price reference, and the yield and cap
 * rate from the city's market-rent benchmark (see RENT_PER_M2_BY_CITY).
 */
export function getInvestmentMetrics(property: Property, allProperties: Property[]): InvestmentMetrics {
  assertValidListing(property)
  const pricePerM2 = property.price / property.area
  const priceReference = getPriceReference(property, allProperties)

  let estimatedMonthlyRent: number | null = null
  let grossYieldPct: number | null = null
  let capRatePct: number | null = null
  let paybackYears: number | null = null
  let investmentScore: number | null = null

  // Land isn't rented by m² like a finished unit: without that basis, yield doesn't apply.
  if (property.type !== "terreno") {
    const rentRate = rentPerM2ForCity(property.city)
    estimatedMonthlyRent = rentRate * property.area
    const annualRent = estimatedMonthlyRent * 12
    const netAnnualIncome = annualRent * (1 - EXPENSE_RATIO)

    grossYieldPct = (annualRent / property.price) * 100
    capRatePct = (netAnnualIncome / property.price) * 100
    paybackYears = property.price / netAnnualIncome

    // The cap rate dominates the score; pricing below the reference is a milder upside signal. Without a
    // reference the price counts as neutral (50).
    const yieldComponent = clamp(((capRatePct - 2) / 6) * 100, 0, 100)
    const priceComponent = priceReference ? clamp(50 - priceReference.differencePct * 1.5, 0, 100) : 50
    investmentScore = Math.round(yieldComponent * 0.65 + priceComponent * 0.35)
  }

  return {
    pricePerM2,
    priceReference,
    estimatedMonthlyRent,
    grossYieldPct,
    capRatePct,
    paybackYears,
    investmentScore,
    scoreLabel: investmentScore === null ? null : labelForScore(investmentScore),
  }
}
