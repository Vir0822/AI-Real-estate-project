import type { ReactNode } from "react"
import { DataRow } from "@/components/ui/data-row"
import { formatCurrency, formatPercent, formatScore } from "@/lib/config/format"
import type { AnalyzedProperty } from "@/lib/finance/analysis"
import type { InvestmentMetrics } from "@/lib/finance/investment"
import type { RiskAssessment } from "@/lib/finance/risk"
import { RISK_TEXT_CLASS } from "@/lib/finance/risk-styles"
import type { Property } from "@/types/property"
import { PropertyMiniCard } from "@/components/assistant/cards/property-cards"

/** One property's analysis: the property on top, its figures below. */
function AnalysisCard({ property, children }: { property: Property; children: ReactNode }) {
  return (
    <div className="space-y-2.5 rounded-xl border border-border bg-background p-3">
      <PropertyMiniCard property={property} />
      {children}
    </div>
  )
}

export function MetricsCard({ property, metrics }: { property: Property; metrics: InvestmentMetrics }) {
  return (
    <AnalysisCard property={property}>
      <div className="space-y-1.5 border-t border-border pt-2 text-[11px] max-lg:text-xs">
        <DataRow label="Score de inversión" value={formatScore(metrics)} />
        <DataRow label="Precio / m²" value={formatCurrency(metrics.pricePerM2, property.currency)} />
        {metrics.capRatePct !== null && <DataRow label="Cap rate" value={formatPercent(metrics.capRatePct)} />}
        {metrics.grossYieldPct !== null && <DataRow label="Rentabilidad bruta" value={formatPercent(metrics.grossYieldPct)} />}
      </div>
    </AnalysisCard>
  )
}

export function RiskCard({ property, risk }: { property: Property; risk: RiskAssessment }) {
  return (
    <AnalysisCard property={property}>
      <div className="flex items-center justify-between border-t border-border pt-2 text-[11px] max-lg:text-xs">
        <span className="text-muted-foreground">Score de riesgo</span>
        <span className={`text-xs font-semibold ${RISK_TEXT_CLASS[risk.riskLabel]}`}>
          {risk.riskScore}/100 · {risk.riskLabel}
        </span>
      </div>
      <ul className="space-y-1 text-[11px] max-lg:text-xs">
        {risk.factors.map((factor) => (
          <li key={factor.key} className="flex items-center justify-between gap-2 text-muted-foreground">
            <span>{factor.label}</span>
            <span className="font-medium text-foreground">{factor.score}</span>
          </li>
        ))}
      </ul>
    </AnalysisCard>
  )
}

export function CompareList({ items }: { items: AnalyzedProperty[] }) {
  return (
    <div className="space-y-2">
      {items.map((item) => (
        <div key={item.property.id} className="space-y-2 rounded-xl border border-border bg-background p-3">
          <PropertyMiniCard property={item.property} />
          <div className="space-y-1 border-t border-border pt-2 text-[11px] max-lg:text-xs">
            <DataRow label="Score de inversión" value={formatScore(item.metrics)} />
            <DataRow label="Riesgo" value={`${item.risk.riskScore}/100 · ${item.risk.riskLabel}`} />
          </div>
        </div>
      ))}
    </div>
  )
}
