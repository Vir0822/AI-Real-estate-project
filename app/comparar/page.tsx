"use client"

import { useState } from "react"
import Image from "next/image"
import Link from "next/link"
import { Scale, X } from "lucide-react"
import { Button } from "@/components/ui/button"
import { DataRow } from "@/components/ui/data-row"
import { ButtonArrow } from "@/components/ui/button-arrow"
import { Slider } from "@/components/ui/slider"
import { useCompare } from "@/components/compare/compare-context"
import { PropertyRoomCounts } from "@/components/property/property-room-counts"
import { PropertyLocation } from "@/components/property/property-location"
import { Heading } from "@/components/ui/heading"
import { PageContainer } from "@/components/layout/page-container"
import { getPropertyById, properties } from "@/mocks/properties"
import { analyzeProperty } from "@/lib/finance/analysis"
import { LAND_SCORE_NOTE, PRICE_REFERENCE_LABELS } from "@/lib/finance/investment"
import { calculateMortgage, calculateScenarioCashflow, SCENARIOS, type ScenarioKey } from "@/lib/finance/scenarios"
import { formatPrice, formatCurrency, formatPercent, formatScore, propertyTypeLabels } from "@/lib/config/format"
import { MAX_COMPARE } from "@/lib/config/limits"
import { RISK_TEXT_CLASS } from "@/lib/finance/risk-styles"

export default function ComparePage() {
  const { ids, remove, hydrated } = useCompare()
  const selected = ids.map((id) => getPropertyById(id)).filter((property) => property !== undefined)
  const [scenario, setScenario] = useState<ScenarioKey>("base")
  const [downPaymentPct, setDownPaymentPct] = useState(20)
  const [interestRatePct, setInterestRatePct] = useState(9)
  const [termYears, setTermYears] = useState(20)

  // Until the saved selection is read, show a neutral placeholder instead of flashing "nothing to compare".
  if (!hydrated) {
    return (
      <PageContainer aria-busy="true">
        <div className="h-9 w-72 max-w-full animate-pulse rounded-xl bg-muted" />
        <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2].map((index) => (
            <div key={index} className="aspect-[4/5] animate-pulse rounded-3xl bg-muted" />
          ))}
        </div>
      </PageContainer>
    )
  }

  if (selected.length === 0) {
    return (
      <div className="mx-auto flex max-w-xl flex-col items-center px-4 pt-32 pb-20 text-center">
        <span className="flex h-14 w-14 items-center justify-center rounded-full bg-muted">
          <Scale className="h-6 w-6 text-muted-foreground" strokeWidth={1.75} />
        </span>
        <h1 className="mt-5 font-heading text-2xl font-medium tracking-[-0.02em] text-foreground">
          Todavía no has elegido propiedades para comparar
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Desde el catálogo, toca &ldquo;Comparar&rdquo; en hasta {MAX_COMPARE} propiedades para verlas lado a lado.
        </p>
        <Button asChild className="mt-6">
          <Link href="/propiedades">
            Explorar propiedades
            <ButtonArrow />
          </Link>
        </Button>
      </div>
    )
  }

  return (
    <PageContainer>
      <Heading as="h1" size="page">
        Comparar propiedades
      </Heading>
      <p className="mt-2 text-sm text-muted-foreground">
        {selected.length} de {MAX_COMPARE} propiedades seleccionadas. El precio se compara con la mediana de mercado o, si no la hay, con propiedades del mismo tipo y ciudad.
      </p>

      <div className="mt-6 rounded-3xl border border-border bg-card p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-heading text-sm font-medium text-foreground">Escenario de financiamiento</h2>
          <div className="flex gap-1.5">
            {(Object.keys(SCENARIOS) as ScenarioKey[]).map((key) => (
              <button
                key={key}
                type="button"
                onClick={() => setScenario(key)}
                className={`rounded-full px-3 py-1 max-lg:min-h-11 max-lg:px-4 text-xs font-medium transition-colors ${
                  scenario === key ? "bg-gold text-gold-foreground" : "bg-muted text-muted-foreground hover:text-foreground"
                }`}
              >
                {SCENARIOS[key].label}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-3">
          <LabeledSlider label="Enganche" display={`${downPaymentPct}%`} value={downPaymentPct} min={5} max={50} step={1} onChange={setDownPaymentPct} />
          <LabeledSlider label="Tasa de interés anual" display={`${interestRatePct}%`} value={interestRatePct} min={3} max={18} step={0.5} onChange={setInterestRatePct} />
          <LabeledSlider label="Plazo" display={`${termYears} años`} value={termYears} min={5} max={30} step={1} onChange={setTermYears} />
        </div>
      </div>

      <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {selected.map((property) => {
          const { metrics, risk } = analyzeProperty(property, properties)
          const mortgage = calculateMortgage({ price: property.price, downPaymentPct, interestRatePct, termYears })
          const cashflow =
            metrics.estimatedMonthlyRent !== null
              ? calculateScenarioCashflow({ estimatedMonthlyRent: metrics.estimatedMonthlyRent, mortgage, scenario })
              : null

          return (
            <div key={property.id} className="flex flex-col rounded-3xl border border-border bg-card shadow-sm">
              <div className="relative aspect-[4/3] w-full overflow-hidden rounded-t-3xl">
                <Image src={property.images[0]} alt={property.title} fill sizes="400px" className="object-cover" />
                <span className="absolute top-3 left-3 inline-flex items-center rounded-full bg-secondary/90 px-3 py-1 text-xs font-semibold text-secondary-foreground">
                  {propertyTypeLabels[property.type]}
                </span>
                <button
                  type="button"
                  onClick={() => remove(property.id)}
                  aria-label="Quitar de comparación"
                  className="absolute top-3 right-3 flex h-8 w-8 max-lg:size-11 items-center justify-center rounded-full bg-white/90 text-foreground shadow-sm transition-transform hoverable:scale-105 dark:bg-background/90"
                >
                  <X className="h-4 w-4" strokeWidth={1.75} />
                </button>
              </div>

              <div className="flex flex-1 flex-col p-5">
                <Link href={`/propiedades/${property.id}`} className="hover:underline max-lg:flex max-lg:min-h-11 max-lg:items-center">
                  <Heading size="card">
                    {property.title}
                  </Heading>
                </Link>
                <PropertyLocation property={property} />
                <p className="mt-3 font-heading text-xl font-medium text-foreground">{formatPrice(property)}</p>

                <div className="mt-3 flex items-center gap-4 border-t border-border pt-3 text-xs text-muted-foreground">
                  <PropertyRoomCounts property={property} />
                  <span>{property.area} m²</span>
                </div>

                <div className="mt-4 space-y-2.5 border-t border-border pt-4 text-sm">
                  <DataRow
                    label="Score de inversión"
                    value={formatScore(metrics)}
                    valueClassName="text-gold"
                  />
                  <DataRow
                    label="Riesgo"
                    value={`${risk.riskScore}/100 · ${risk.riskLabel}`}
                    valueClassName={RISK_TEXT_CLASS[risk.riskLabel]}
                  />
                  <DataRow label="Precio / m²" value={formatCurrency(metrics.pricePerM2, property.currency)} />
                  <DataRow
                    label={metrics.priceReference ? PRICE_REFERENCE_LABELS[metrics.priceReference.source].versus : "Precio de referencia"}
                    value={
                      metrics.priceReference
                        ? formatPercent(metrics.priceReference.differencePct, { signed: true })
                        : "Sin comparables"
                    }
                  />
                  {metrics.grossYieldPct !== null && (
                    <>
                      <DataRow label="Rentabilidad bruta" value={formatPercent(metrics.grossYieldPct)} />
                      <DataRow label="Cap rate (neto)" value={formatPercent(metrics.capRatePct!)} />
                      <DataRow label="Recuperación" value={`${metrics.paybackYears!.toFixed(1)} años`} />
                    </>
                  )}
                  {metrics.capRatePct === null && (
                    <p className="text-xs leading-relaxed text-muted-foreground">{LAND_SCORE_NOTE}</p>
                  )}
                  {cashflow && (
                    <>
                      <DataRow label="Gastos operativos al mes" value={formatCurrency(cashflow.monthlyOperatingCosts, property.currency)} />
                      <DataRow label="Pago mensual hipoteca" value={formatCurrency(mortgage.monthlyPayment, property.currency)} />
                      <DataRow
                        label={`Flujo mensual (${SCENARIOS[scenario].label.toLowerCase()})`}
                        value={`${cashflow.monthlyCashFlow >= 0 ? "+" : ""}${formatCurrency(cashflow.monthlyCashFlow, property.currency)}`}
                        valueClassName={cashflow.monthlyCashFlow >= 0 ? "text-emerald-600" : "text-red-600"}
                      />
                    </>
                  )}
                </div>

                <Button asChild variant="outline" className="mt-5 w-full">
                  <Link href={`/propiedades/${property.id}`}>Ver ficha completa</Link>
                </Button>
              </div>
            </div>
          )
        })}
      </div>
    </PageContainer>
  )
}

function LabeledSlider({
  label,
  display,
  value,
  min,
  max,
  step,
  onChange,
}: {
  label: string
  display: string
  value: number
  min: number
  max: number
  step: number
  onChange: (value: number) => void
}) {
  return (
    <div>
      <div className="flex items-center justify-between text-xs text-muted-foreground">
        <span>{label}</span>
        <span className="font-medium text-foreground">{display}</span>
      </div>
      <Slider className="mt-2" value={[value]} min={min} max={max} step={step} onValueChange={([v]) => onChange(v)} />
    </div>
  )
}
