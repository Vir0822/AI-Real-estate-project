import type { AnalyzedProperty } from "@/lib/finance/analysis"
import type { InvestmentMetrics } from "@/lib/finance/investment"
import type { InvestorProfile } from "@/lib/assistant/investor-profile-schema"
import type { RiskAssessment } from "@/lib/finance/risk"
import type { Property } from "@/types/property"

/** What the assistant route sends the client alongside the text reply, to render cards. */
export type ToolResultEntry =
  | { type: "properties"; properties: Property[] }
  | { type: "metrics"; property: Property; metrics: InvestmentMetrics }
  | { type: "risk"; property: Property; risk: RiskAssessment }
  | { type: "compare"; items: AnalyzedProperty[] }
  | { type: "profile"; profile: InvestorProfile }
  | { type: "semantic_properties"; query: string; properties: Property[] }
