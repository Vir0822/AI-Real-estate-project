import { PropertyCardFrame } from "@/components/property/property-card-frame"
import { formatPercent } from "@/lib/config/format"
import type { AnalyzedProperty } from "@/lib/finance/analysis"
import { RISK_DOT_CLASS } from "@/lib/finance/risk-styles"

const METRIC_LABEL_CLASS = "text-[0.65rem] max-lg:text-xs font-medium tracking-[0.14em] text-muted-foreground uppercase"

export function InvestmentPropertyCard({ property, metrics, risk }: AnalyzedProperty) {
  return (
    <PropertyCardFrame
      property={property}
    >
      <div className="flex items-end justify-between gap-4 border-t border-border pt-4">
        <dl className="flex gap-6">
          <div>
            <dt className={METRIC_LABEL_CLASS}>Score</dt>
            <dd className="mt-1 text-sm font-medium text-foreground tabular-nums">
              {metrics.investmentScore ?? "No aplica"}
              {metrics.scoreLabel && <span className="font-normal text-muted-foreground"> · {metrics.scoreLabel}</span>}
            </dd>
          </div>
          {metrics.capRatePct !== null && (
            <div>
              <dt className={METRIC_LABEL_CLASS}>Cap rate</dt>
              <dd className="mt-1 text-sm font-medium text-foreground tabular-nums">{formatPercent(metrics.capRatePct)}</dd>
            </div>
          )}
        </dl>
        <span className="inline-flex shrink-0 items-center gap-1.5 pb-0.5 text-xs text-muted-foreground">
          <span aria-hidden className={`h-1.5 w-1.5 rounded-full ${RISK_DOT_CLASS[risk.riskLabel]}`} />
          Riesgo {risk.riskLabel.toLowerCase()}
        </span>
      </div>
    </PropertyCardFrame>
  )
}
