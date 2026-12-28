import type { ReactNode } from "react"
import { TrendingDown, TrendingUp, Minus } from "lucide-react"
import { Heading } from "@/components/ui/heading"
import { EXPENSE_RATIO, getInvestmentMetrics, LAND_SCORE_NOTE, PRICE_REFERENCE_LABELS } from "@/lib/finance/investment"
import { formatCount, formatCurrency, formatPercent } from "@/lib/config/format"
import { getMarketReference } from "@/lib/finance/market-data"
import type { Property } from "@/types/property"

export function InvestmentAnalysis({
  property,
  allProperties,
}: {
  property: Property
  allProperties: Property[]
}) {
  const metrics = getInvestmentMetrics(property, allProperties)
  const market = getMarketReference(property)
  const { priceReference } = metrics

  return (
    <div className="rounded-3xl border border-border bg-card p-6 shadow-sm">
      <div className="flex items-start justify-between gap-4">
        <div>
          <Heading>
            Análisis de inversión
          </Heading>
          <p className="mt-1 max-w-sm text-sm text-muted-foreground">
            {market
              ? "Precio comparado con la mediana publicada por portales inmobiliarios."
              : priceReference
                ? "Precio comparado con propiedades del mismo tipo y ciudad en el catálogo."
                : "No hay datos con los que comparar el precio de esta propiedad."}
          </p>
        </div>
        <ScoreBadge score={metrics.investmentScore} label={metrics.scoreLabel} />
      </div>

      <div className="mt-6 grid grid-cols-2 gap-x-5 gap-y-6 sm:grid-cols-3">
        <Metric label="Precio por m²" value={formatCurrency(metrics.pricePerM2, property.currency)} />
        {priceReference ? (
          <>
            <Metric label={PRICE_REFERENCE_LABELS[priceReference.source].name} value={formatCurrency(priceReference.pricePerM2, property.currency)} />
            <DeltaMetric label={PRICE_REFERENCE_LABELS[priceReference.source].versus} pct={priceReference.differencePct} />
          </>
        ) : (
          <Metric label="Precio de referencia" value="Sin comparables" />
        )}

        {metrics.estimatedMonthlyRent !== null && (
          <>
            <Metric
              label="Renta estimada"
              value={`${formatCurrency(metrics.estimatedMonthlyRent, property.currency)}/mes`}
            />
            <Metric label="Rentabilidad bruta" value={formatPercent(metrics.grossYieldPct!)} />
            <Metric label="Cap rate (neto)" value={formatPercent(metrics.capRatePct!)} />
            <Metric label="Recuperación estimada" value={`${metrics.paybackYears!.toFixed(1)} años`} />
          </>
        )}
      </div>

      <p className="mt-6 text-xs leading-relaxed text-muted-foreground">
        {metrics.capRatePct === null
          ? LAND_SCORE_NOTE
          : `Renta estimada a partir de un valor de referencia de mercado por m² para ${property.city}, descontando un ${EXPENSE_RATIO * 100}% por mantenimiento, vacancia e impuestos.`}{" "}
        Referencia orientativa, no asesoría financiera.
      </p>
      {market && (
        <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
          Mediana de mercado: precio/m² de propiedades del mismo tipo en venta en {property.city}, según {formatCount(market.sources.length, "fuente", "fuentes")} (
          {market.sources.map((figure) => figure.source).join(", ")}). Precios en pesos mexicanos (MXN).
        </p>
      )}
    </div>
  )
}

function Metric({ label, value, className = "text-foreground" }: { label: string; value: ReactNode; className?: string }) {
  return (
    <div>
      <p className="text-xs tracking-wide text-muted-foreground uppercase">{label}</p>
      <p className={`mt-1 font-heading text-lg font-medium ${className}`}>{value}</p>
    </div>
  )
}

function DeltaMetric({ label, pct }: { label: string; pct: number }) {
  const favorable = pct < -0.5
  const neutral = Math.abs(pct) <= 0.5
  const Icon = neutral ? Minus : favorable ? TrendingDown : TrendingUp

  return (
    <Metric
      label={label}
      className={`flex items-center gap-1 ${favorable ? "text-gold" : "text-foreground"}`}
      value={
        <>
          <Icon className="h-4 w-4" strokeWidth={2} />
          {formatPercent(pct, { signed: true })}
        </>
      }
    />
  )
}

function ScoreBadge({ score, label }: { score: number | null; label: string | null }) {
  const strong = score !== null && score >= 55

  return (
    <div
      className={`flex shrink-0 flex-col items-center justify-center rounded-2xl border px-4 py-3 text-center ${
        strong ? "border-gold/30 bg-gold/15" : "border-border bg-muted"
      }`}
    >
      <span className={`font-heading text-2xl font-medium ${strong ? "text-gold" : "text-foreground"}`}>{score ?? "—"}</span>
      <span className="text-[0.65rem] max-lg:text-xs font-medium tracking-wide text-muted-foreground uppercase">{label ?? "No aplica"}</span>
    </div>
  )
}
