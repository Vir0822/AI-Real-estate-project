import type { Property } from "@/types/property"
import { getComparables, getInvestmentMetrics, type InvestmentMetrics } from "@/lib/finance/investment"
import { clamp } from "@/lib/finance/math"
import { formatPercent } from "@/lib/config/format"

/** Age (in years) from which a property starts adding wear-and-tear risk. */
const AGE_RISK_THRESHOLD_YEARS = 15

interface RiskFactor {
  key: "sobreprecio" | "antiguedad" | "legal" | "ambiental" | "liquidez"
  label: string
  /** 0 (no risk) to 100 (maximum risk) for this individual factor. */
  score: number
  /** This factor's weight in the total score (they add up to 1). */
  weight: number
  detail: string
}

export interface RiskAssessment {
  riskScore: number
  riskLabel: "Bajo" | "Moderado" | "Alto"
  factors: RiskFactor[]
}

function labelForRisk(score: number): RiskAssessment["riskLabel"] {
  if (score < 35) return "Bajo"
  if (score < 65) return "Moderado"
  return "Alto"
}

/**
 * Computes a 0-100 risk score (higher = riskier) from deterministic factors: overpricing vs. the
 * price reference, age, legal status, environmental risk and liquidity (comparables available in the
 * zone). Pure code, no AI: the assistant only explains this result.
 */
export function getRiskAssessment(
  property: Property,
  allProperties: Property[],
  precomputedMetrics?: InvestmentMetrics
): RiskAssessment {
  const metrics = precomputedMetrics ?? getInvestmentMetrics(property, allProperties)
  const currentYear = new Date().getFullYear()
  const age = currentYear - property.yearBuilt

  const comparables = getComparables(property, allProperties)
  const isLand = property.type === "terreno"

  const { priceReference } = metrics
  const sobreprecioScore = priceReference ? clamp(priceReference.differencePct * 2.5, 0, 100) : 0
  const antiguedadScore = isLand ? 0 : clamp(((age - AGE_RISK_THRESHOLD_YEARS) / 35) * 100, 0, 100)
  const legalScore = property.legalStatus === "en trámite" ? 70 : 5
  const ambientalScore = property.floodRisk === "alto" ? 85 : property.floodRisk === "medio" ? 45 : 5
  const liquidezScore = comparables.length === 0 ? 70 : comparables.length === 1 ? 35 : 10

  const reference =
    priceReference?.source === "market"
      ? `de la mediana de mercado en ${property.city}`
      : `del promedio de ${comparables.length} comparable(s) del mismo tipo en ${property.city}`

  const factors: RiskFactor[] = [
    {
      key: "sobreprecio",
      label: "Sobreprecio",
      score: Math.round(sobreprecioScore),
      weight: 0.3,
      detail: !priceReference
        ? "Sin datos de mercado ni comparables del mismo tipo en la ciudad: no se puede evaluar el sobreprecio."
        : priceReference.differencePct > 0
          ? `Está ${formatPercent(priceReference.differencePct)} por encima ${reference}.`
          : `Está ${formatPercent(Math.abs(priceReference.differencePct))} por debajo ${reference}, sin señal de sobreprecio.`,
    },
    {
      key: "antiguedad",
      label: "Antigüedad",
      score: Math.round(antiguedadScore),
      weight: 0.2,
      detail: isLand
        ? "No aplica: un terreno no tiene construcción."
        : `Construida en ${property.yearBuilt} (${age} años). Riesgo de desgaste a partir de ${AGE_RISK_THRESHOLD_YEARS} años.`,
    },
    {
      key: "legal",
      label: "Situación legal",
      score: legalScore,
      weight: 0.2,
      detail:
        property.legalStatus === "en trámite"
          ? "La situación registral está en trámite: mayor riesgo hasta regularizarse."
          : "Situación registral regularizada.",
    },
    {
      key: "ambiental",
      label: "Riesgo ambiental",
      score: ambientalScore,
      weight: 0.15,
      detail: `Riesgo de inundación/sismo en la zona clasificado como ${property.floodRisk}.`,
    },
    {
      key: "liquidez",
      label: "Liquidez de reventa",
      score: liquidezScore,
      weight: 0.15,
      detail: `${comparables.length} comparable(s) del mismo tipo en ${property.city}: ${
        comparables.length === 0 ? "poca evidencia de demanda" : comparables.length === 1 ? "evidencia limitada" : "mercado activo"
      }.`,
    },
  ]

  const riskScore = Math.round(factors.reduce((sum, factor) => sum + factor.score * factor.weight, 0))

  return {
    riskScore,
    riskLabel: labelForRisk(riskScore),
    factors,
  }
}
