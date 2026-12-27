import { getInvestmentMetrics, type InvestmentMetrics } from "@/lib/finance/investment"
import { getRiskAssessment, type RiskAssessment } from "@/lib/finance/risk"
import type { Property } from "@/types/property"

/** A property with everything the engine says about it. */
export interface AnalyzedProperty {
  property: Property
  metrics: InvestmentMetrics
  risk: RiskAssessment
}

/** Metrics and risk of a property against the rest of the catalog, computed once each. */
export function analyzeProperty(property: Property, allProperties: Property[]): AnalyzedProperty {
  const metrics = getInvestmentMetrics(property, allProperties)
  return { property, metrics, risk: getRiskAssessment(property, allProperties, metrics) }
}
