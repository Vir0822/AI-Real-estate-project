import Link from "next/link"
import { formatCurrency, formatPercent, propertyTypeLabels } from "@/lib/config/format"
import { RISK_TEXT_CLASS } from "@/lib/finance/risk-styles"
import type { Property } from "@/types/property"
import type { InvestmentMetrics } from "@/lib/finance/investment"
import type { RiskAssessment } from "@/lib/finance/risk"

// Below the laptop breakpoint each row is shown as a card, and each cell labels itself with data-label.
export const STACKED_BODY_CLASS = "max-lg:grid max-lg:grid-cols-1 sm:max-lg:grid-cols-2"
export const STACKED_ROW_CLASS = "max-lg:grid max-lg:grid-cols-2 max-lg:content-start max-lg:gap-x-3 max-lg:p-4"
export const STACKED_CELL_CLASS =
  "max-lg:block max-lg:p-0 max-lg:py-1 max-lg:text-left max-lg:before:block max-lg:before:text-xs max-lg:before:font-normal max-lg:before:text-muted-foreground max-lg:before:content-[attr(data-label)]"

/** Cells shared by the dashboard's top table and the full activity table, so both rows read the same. */
export function PropertyHeaderCells() {
  return (
    <>
      <th className="px-4 py-3 font-medium">Propiedad</th>
      <th className="px-4 py-3 font-medium">Ciudad</th>
      <th className="px-4 py-3 font-medium">Tipo</th>
    </>
  )
}

export function PropertyIdentityCells({ property }: { property: Property }) {
  return (
    <>
      <td className="px-4 py-3 max-lg:col-span-2 max-lg:block max-lg:p-0">
        <Link href={`/propiedades/${property.id}`} className="font-medium text-foreground hover:underline max-lg:flex max-lg:min-h-11 max-lg:items-center">
          {property.title}
        </Link>
      </td>
      <td data-label="Ciudad" className={`px-4 py-3 text-muted-foreground ${STACKED_CELL_CLASS}`}>{property.city}</td>
      <td data-label="Tipo" className={`px-4 py-3 text-muted-foreground ${STACKED_CELL_CLASS}`}>{propertyTypeLabels[property.type]}</td>
      <td data-label="Precio" className={`px-4 py-3 text-right tabular-nums text-foreground ${STACKED_CELL_CLASS}`}>
        {formatCurrency(property.price, property.currency)}
      </td>
    </>
  )
}

export function CapRateCell({ metrics }: { metrics: InvestmentMetrics }) {
  return (
    <td data-label="Cap rate" className={`px-4 py-3 text-right tabular-nums text-muted-foreground ${STACKED_CELL_CLASS}`}>
      {metrics.capRatePct !== null ? formatPercent(metrics.capRatePct) : "—"}
    </td>
  )
}

export function ScoreCell({ metrics }: { metrics: InvestmentMetrics }) {
  return <td data-label="Score" className={`px-4 py-3 text-right font-medium tabular-nums text-foreground ${STACKED_CELL_CLASS}`}>{metrics.investmentScore ?? "—"}</td>
}

export function RiskCell({ risk }: { risk: RiskAssessment }) {
  return <td data-label="Riesgo" className={`px-4 py-3 font-medium ${STACKED_CELL_CLASS} ${RISK_TEXT_CLASS[risk.riskLabel]}`}>{risk.riskLabel}</td>
}
