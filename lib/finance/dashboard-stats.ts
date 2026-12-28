import type { Property } from "@/types/property"
import { analyzeProperty, type AnalyzedProperty } from "@/lib/finance/analysis"
import { average } from "@/lib/finance/math"
import type { RiskAssessment } from "@/lib/finance/risk"

interface DashboardSummary {
  totalValue: number
  avgPricePerM2: number
  avgInvestmentScore: number
  avgCapRatePct: number
  propertyCount: number
}

interface CityPriceStat {
  city: string
  avgPricePerM2: number
}

interface TypeCapRateStat {
  type: Property["type"]
  avgCapRatePct: number
}

interface TypeCountStat {
  type: Property["type"]
  count: number
}

/** Metrics + risk for every property, computed once each, sorted by investment score descending; land, which has none, goes last. */
export function getRankedProperties(properties: Property[]): AnalyzedProperty[] {
  return properties
    .map((property) => analyzeProperty(property, properties))
    .sort((a, b) => (b.metrics.investmentScore ?? -1) - (a.metrics.investmentScore ?? -1))
}

/** The cap rates of the listings that have one (land doesn't). */
function capRatesOf(analyzed: AnalyzedProperty[]): number[] {
  return analyzed.map(({ metrics }) => metrics.capRatePct).filter((value) => value !== null)
}

/** Totals and averages of a set of listings (the whole catalog, or what a filter leaves); 0 for an empty one. */
export function getDashboardSummary(analyzed: AnalyzedProperty[]): DashboardSummary {
  return {
    totalValue: analyzed.reduce((sum, { property }) => sum + property.price, 0),
    avgPricePerM2: average(analyzed.map(({ metrics }) => metrics.pricePerM2)),
    avgInvestmentScore: Math.round(average(analyzed.map(({ metrics }) => metrics.investmentScore).filter((score) => score !== null))),
    avgCapRatePct: average(capRatesOf(analyzed)),
    propertyCount: analyzed.length,
  }
}

/** Average price/m² by city, to compare where it costs more or less to invest. Sorted descending. */
export function getPricePerM2ByCity(properties: Property[]): CityPriceStat[] {
  const cities = Array.from(new Set(properties.map((property) => property.city)))

  return cities
    .map((city) => {
      const inCity = properties.filter((property) => property.city === city)
      return {
        city,
        avgPricePerM2: average(inCity.map((property) => property.price / property.area)),
      }
    })
    .sort((a, b) => b.avgPricePerM2 - a.avgPricePerM2)
}

/**
 * Average cap rate by property type, to compare which type yields more. Sorted descending.
 * Excludes types with no calculable cap rate at all (e.g. "terreno", which isn't rented by m²).
 */
export function getCapRateByType(analyzed: AnalyzedProperty[]): TypeCapRateStat[] {
  const types = Array.from(new Set(analyzed.map(({ property }) => property.type)))

  return types
    .map((type) => ({ type, capRates: capRatesOf(analyzed.filter(({ property }) => property.type === type)) }))
    .filter(({ capRates }) => capRates.length > 0)
    .map(({ type, capRates }) => ({ type, avgCapRatePct: average(capRates) }))
    .sort((a, b) => b.avgCapRatePct - a.avgCapRatePct)
}

/** How many properties there are of each type, sorted descending. */
export function getTypeDistribution(properties: Property[]): TypeCountStat[] {
  const types = Array.from(new Set(properties.map((property) => property.type)))
  return types
    .map((type) => ({ type, count: properties.filter((property) => property.type === type).length }))
    .sort((a, b) => b.count - a.count)
}

/** How many properties fall into each risk level. */
export function getRiskDistribution(analyzed: AnalyzedProperty[]): Record<RiskAssessment["riskLabel"], number> {
  const countOf = (label: RiskAssessment["riskLabel"]) => analyzed.filter(({ risk }) => risk.riskLabel === label).length
  return { Bajo: countOf("Bajo"), Moderado: countOf("Moderado"), Alto: countOf("Alto") }
}
