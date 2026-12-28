"use client"

import { AnimatedNumber } from "@/components/motion/animated-number"
import { EASE_ENTRANCE_CSS } from "@/components/motion/easing"
import { CATALOG_CURRENCY, formatCurrency, formatPercent } from "@/lib/config/format"
import { ChartCard, useGrowIn } from "@/components/dashboard/chart-card"

interface RankedBarItem {
  label: string
  value: number
}

const FORMATTERS = {
  currency: (value: number) => formatCurrency(value, CATALOG_CURRENCY),
  percent: (value: number) => formatPercent(value),
}

export function RankedBars({
  title,
  subtitle,
  items,
  format,
  barClassName,
}: {
  title: string
  subtitle: string
  items: RankedBarItem[]
  format: keyof typeof FORMATTERS
  barClassName: string
}) {
  const max = Math.max(...items.map((item) => item.value), 1)
  const grown = useGrowIn()

  return (
    <ChartCard title={title} subtitle={subtitle}>
      <div className="mt-5 space-y-4">
        {items.map((item, index) => (
          <div
            key={item.label}
            title={`${item.label}: ${FORMATTERS[format](item.value)}`}
            className="group -mx-2 rounded-xl px-2 py-1 transition-colors hover:bg-muted/50"
          >
            <div className="flex items-baseline justify-between gap-3 text-sm">
              <span className="font-medium text-foreground">{item.label}</span>
              <span className="tabular-nums text-muted-foreground">
                <AnimatedNumber value={item.value} format={FORMATTERS[format]} />
              </span>
            </div>
            <div className="mt-1.5 h-3 w-full overflow-hidden rounded-full bg-muted">
              <div
                className={`h-full rounded-full ${barClassName} group-hover:brightness-110`}
                style={{
                  width: grown ? `${Math.max((item.value / max) * 100, 4)}%` : "0%",
                  transition: `width 900ms ${EASE_ENTRANCE_CSS} ${index * 90}ms, filter 300ms ease`,
                }}
              />
            </div>
          </div>
        ))}
      </div>
    </ChartCard>
  )
}
