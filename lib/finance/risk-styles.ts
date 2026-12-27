import type { RiskAssessment } from "@/lib/finance/risk"

type RiskLabel = RiskAssessment["riskLabel"]

/** Text color for a risk label shown inline (tables, comparison, assistant cards). */
export const RISK_TEXT_CLASS: Record<RiskLabel, string> = {
  Bajo: "text-emerald-600",
  Moderado: "text-amber-600",
  Alto: "text-red-600",
}

/** Small status dot paired with a muted "Riesgo …" label (property cards). */
export const RISK_DOT_CLASS: Record<RiskLabel, string> = {
  Bajo: "bg-emerald-500",
  Moderado: "bg-amber-500",
  Alto: "bg-red-500",
}
