import type { Metadata } from "next"
import Link from "next/link"
import { LayoutDashboard, ArrowUpRight } from "lucide-react"
import { StatTile } from "@/components/dashboard/stat-tile"
import { CapRateCell, PropertyHeaderCells, PropertyIdentityCells, RiskCell, ScoreCell, STACKED_BODY_CLASS, STACKED_ROW_CLASS } from "@/components/dashboard/property-table-cells"
import { RankedBars } from "@/components/dashboard/ranked-bars"
import { DonutChart } from "@/components/dashboard/donut-chart"
import { DashboardTabs } from "@/components/dashboard/dashboard-tabs"
import { EyebrowBadge } from "@/components/ui/eyebrow-badge"
import { PageHeader } from "@/components/layout/page-header"
import { Reveal } from "@/components/motion/reveal"
import { Heading } from "@/components/ui/heading"
import { PageContainer } from "@/components/layout/page-container"
import { properties } from "@/mocks/properties"
import { CATALOG_CURRENCY, formatCurrency, formatPercent, propertyTypeLabels } from "@/lib/config/format"
import { RISK_DOT_CLASS } from "@/lib/finance/risk-styles"
import {
  getDashboardSummary,
  getPricePerM2ByCity,
  getCapRateByType,
  getTypeDistribution,
  getRiskDistribution,
  getRankedProperties,
} from "@/lib/finance/dashboard-stats"

// Both classes are written out in full: Tailwind only generates the ones it finds in the code as they are.
const TYPE_DONUT_COLORS = [
  { strokeClassName: "stroke-gold", dotClassName: "bg-gold" },
  { strokeClassName: "stroke-primary", dotClassName: "bg-primary" },
  { strokeClassName: "stroke-sky-500", dotClassName: "bg-sky-500" },
  { strokeClassName: "stroke-violet-400", dotClassName: "bg-violet-400" },
  { strokeClassName: "stroke-rose-400", dotClassName: "bg-rose-400" },
]
const RISK_SLICES = [
  { level: "Bajo", label: "Riesgo bajo", strokeClassName: "stroke-emerald-500" },
  { level: "Moderado", label: "Riesgo moderado", strokeClassName: "stroke-amber-500" },
  { level: "Alto", label: "Riesgo alto", strokeClassName: "stroke-red-500" },
] as const

export const metadata: Metadata = {
  title: "Dashboard | AI Real Estate",
  description: "Compara precios y rentabilidad entre ciudades, tipos de propiedad y oportunidades de inversión.",
}

const TOP_COUNT = 5

export default function DashboardPage() {
  const ranked = getRankedProperties(properties)
  const summary = getDashboardSummary(ranked)
  const priceByCity = getPricePerM2ByCity(properties)
  const capRateByType = getCapRateByType(ranked)
  const typeDistribution = getTypeDistribution(properties)
  const riskDistribution = getRiskDistribution(ranked)
  const maxPricePerM2 = Math.max(...priceByCity.map((stat) => stat.avgPricePerM2))

  return (
    <PageContainer>
      <div className="flex flex-col gap-8 lg:flex-row lg:items-center lg:justify-between">
        <PageHeader
          reveal
          eyebrow={<EyebrowBadge icon={LayoutDashboard}>Dashboard</EyebrowBadge>}
          title={
            <>
              Comparar precios <span className="text-gold">e inversiones</span>
            </>
          }
          description="Una vista agregada de todo el catálogo: dónde cuesta más o menos invertir, qué tipo de propiedad rinde mejor y cómo se reparte el riesgo. Todo calculado con las mismas fórmulas del comparador, no estimaciones genéricas."
        />

        <Reveal delay={0.15} className="hidden shrink-0 lg:block">
          <div className="relative flex h-56 w-72 flex-col justify-between overflow-hidden rounded-3xl bg-secondary p-6 shadow-sm xl:h-64 xl:w-80">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 opacity-[0.07] [background-image:radial-gradient(circle_at_1px_1px,white_1px,transparent_0)] [background-size:16px_16px]"
            />
            <div className="relative flex items-end gap-2.5">
              {priceByCity.slice(0, 5).map((stat, index) => {
                const heightPct = Math.max(18, (stat.avgPricePerM2 / maxPricePerM2) * 100)
                return (
                  <div key={stat.city} className="flex flex-1 flex-col items-center gap-2">
                    <div className="flex h-28 w-full items-end overflow-hidden rounded-md bg-white/10">
                      <div
                        className={`w-full rounded-md ${index === 0 ? "bg-gold" : "bg-white/40"}`}
                        style={{ height: `${heightPct}%` }}
                      />
                    </div>
                    <span className="text-[0.65rem] max-lg:text-xs font-medium text-white/50">{stat.city.slice(0, 3)}</span>
                  </div>
                )
              })}
            </div>
            <div className="relative">
              <p className="text-xs font-medium text-white/60">Score de inversión promedio</p>
              <p className="font-heading text-3xl font-medium text-white">{summary.avgInvestmentScore}/100</p>
            </div>
          </div>
        </Reveal>
      </div>

      <DashboardTabs />

      <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatTile label="Valor total del catálogo" value={formatCurrency(summary.totalValue, CATALOG_CURRENCY)} />
        <StatTile
          label="Precio / m² promedio"
          value={formatCurrency(summary.avgPricePerM2, CATALOG_CURRENCY)}
          sublabel={`${summary.propertyCount} propiedades`}
        />
        <StatTile label="Score de inversión promedio" value={`${summary.avgInvestmentScore}/100`} />
        <StatTile label="Cap rate promedio" value={formatPercent(summary.avgCapRatePct)} />
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
        <RankedBars
          title="Precio / m² promedio por ciudad"
          subtitle="Dónde cuesta más o menos invertir por metro cuadrado."
          barClassName="bg-gold"
          items={priceByCity.map((stat) => ({
            label: stat.city,
            value: stat.avgPricePerM2,
          }))}
          format="currency"
        />
        <RankedBars
          title="Cap rate promedio por tipo de propiedad"
          subtitle="Qué tipo de propiedad rinde más, en términos de renta neta anual vs. precio. No incluye terrenos: no se rentan por m²."
          barClassName="bg-primary"
          items={capRateByType.map((stat) => ({
            label: propertyTypeLabels[stat.type],
            value: stat.avgCapRatePct,
          }))}
          format="percent"
        />
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
        <DonutChart
          title="Propiedades por tipo"
          subtitle="Cómo se reparte el catálogo entre casas, departamentos, terrenos, oficinas y locales."
          centerLabel="Total"
          centerValue={summary.propertyCount}
          slices={typeDistribution.map((stat, index) => ({
            label: propertyTypeLabels[stat.type],
            value: stat.count,
            ...TYPE_DONUT_COLORS[index % TYPE_DONUT_COLORS.length],
          }))}
        />
        <DonutChart
          title="Propiedades por nivel de riesgo"
          subtitle="Calculado con el mismo score de riesgo que ves en cada ficha y en el comparador."
          centerLabel="Total"
          centerValue={summary.propertyCount}
          slices={RISK_SLICES.map(({ level, label, strokeClassName }) => ({
            label,
            value: riskDistribution[level],
            strokeClassName,
            dotClassName: RISK_DOT_CLASS[level],
          })).filter((slice) => slice.value > 0)}
        />
      </div>

      <div className="mt-10">
        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
          <Heading>
            Top {TOP_COUNT} oportunidades por score
          </Heading>
          <Link
            href="/dashboard/actividad"
            className="inline-flex shrink-0 items-center gap-1 max-lg:min-h-11 text-sm font-medium text-foreground transition-colors hover:text-gold"
          >
            Ver todas, buscar y exportar
            <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={1.75} />
          </Link>
        </div>
        <div className="mt-4 overflow-x-auto rounded-3xl border border-border bg-card shadow-sm">
          <table className="w-full text-sm lg:min-w-[720px] max-lg:block">
            <thead className="max-lg:hidden">
              <tr className="border-b border-border text-left text-xs tracking-wide text-muted-foreground uppercase">
                <PropertyHeaderCells />
                <th className="px-4 py-3 text-right font-medium">Precio</th>
                <th className="px-4 py-3 text-right font-medium">Cap rate</th>
                <th className="px-4 py-3 font-medium">Riesgo</th>
                <th className="px-4 py-3 text-right font-medium">Score</th>
              </tr>
            </thead>
            <tbody className={STACKED_BODY_CLASS}>
              {ranked.slice(0, TOP_COUNT).map(({ property, metrics, risk }) => (
                <tr key={property.id} className={`border-b border-border last:border-0 hover:bg-muted/50 ${STACKED_ROW_CLASS}`}>
                  <PropertyIdentityCells property={property} />
                  <CapRateCell metrics={metrics} />
                  <RiskCell risk={risk} />
                  <ScoreCell metrics={metrics} />
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </PageContainer>
  )
}
