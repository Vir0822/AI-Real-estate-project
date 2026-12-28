"use client"

import { useState } from "react"
import { AnimatedNumber } from "@/components/motion/animated-number"
import { EASE_ENTRANCE_CSS } from "@/components/motion/easing"
import { formatInteger } from "@/lib/config/format"
import { ChartCard, useGrowIn } from "@/components/dashboard/chart-card"

interface DonutSlice {
  label: string
  value: number
  strokeClassName: string
  /** Same color, for the dot in the legend. */
  dotClassName: string
}

const SIZE = 160
const STROKE = 20
const RADIUS = (SIZE - STROKE) / 2
const CIRCUMFERENCE = 2 * Math.PI * RADIUS

export function DonutChart({
  title,
  subtitle,
  slices,
  centerLabel,
  centerValue,
}: {
  title: string
  subtitle: string
  slices: DonutSlice[]
  centerLabel: string
  centerValue: number
}) {
  const grown = useGrowIn()
  const [hoveredLabel, setHoveredLabel] = useState<string | null>(null)

  const total = slices.reduce((sum, slice) => sum + slice.value, 0) || 1
  const segments = slices.reduce<{ slice: DonutSlice; dash: number; dashOffset: number }[]>((acc, slice) => {
    const length = (slice.value / total) * CIRCUMFERENCE
    const gap = slices.length > 1 ? 2 : 0
    const dash = Math.max(length - gap, 0)
    const previousOffset =
      acc.length > 0 ? acc[acc.length - 1].dashOffset + (acc[acc.length - 1].slice.value / total) * CIRCUMFERENCE : 0
    acc.push({ slice, dash, dashOffset: previousOffset })
    return acc
  }, [])

  return (
    <ChartCard title={title} subtitle={subtitle}>
      <div className="mt-5 flex flex-col items-center gap-6 sm:flex-row">
        <svg
          width={SIZE}
          height={SIZE}
          viewBox={`0 0 ${SIZE} ${SIZE}`}
          className="shrink-0 -rotate-90"
          role="img"
          aria-label={slices.map((slice) => `${slice.label}: ${slice.value}`).join(", ")}
        >
          <circle cx={SIZE / 2} cy={SIZE / 2} r={RADIUS} fill="none" strokeWidth={STROKE} className="stroke-muted" />
          {segments.map(({ slice, dash, dashOffset }, index) => {
            const isDimmed = hoveredLabel !== null && hoveredLabel !== slice.label
            return (
              <circle
                key={slice.label}
                cx={SIZE / 2}
                cy={SIZE / 2}
                r={RADIUS}
                fill="none"
                strokeWidth={STROKE}
                strokeLinecap="round"
                strokeDasharray={grown ? `${dash} ${CIRCUMFERENCE - dash}` : `0 ${CIRCUMFERENCE}`}
                strokeDashoffset={-dashOffset}
                className={`${slice.strokeClassName} cursor-pointer`}
                style={{
                  transition: `stroke-dasharray 900ms ${EASE_ENTRANCE_CSS} ${index * 110}ms, opacity 250ms ease, filter 250ms ease`,
                  opacity: isDimmed ? 0.3 : 1,
                  filter: hoveredLabel === slice.label ? "brightness(1.12)" : undefined,
                }}
                onMouseEnter={() => setHoveredLabel(slice.label)}
                onMouseLeave={() => setHoveredLabel(null)}
              >
                <title>{`${slice.label}: ${slice.value}`}</title>
              </circle>
            )
          })}
          <text
            x={SIZE / 2}
            y={SIZE / 2}
            textAnchor="middle"
            dominantBaseline="middle"
            className="rotate-90 fill-foreground font-heading text-2xl font-medium"
            style={{ transformOrigin: "center", transformBox: "fill-box" }}
          >
            <AnimatedNumber as="tspan" value={centerValue} format={formatInteger} />
          </text>
        </svg>

        <div className="flex-1 space-y-2.5">
          <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">{centerLabel}</p>
          {slices.map((slice) => {
            const isDimmed = hoveredLabel !== null && hoveredLabel !== slice.label
            return (
              <button
                key={slice.label}
                type="button"
                onMouseEnter={() => setHoveredLabel(slice.label)}
                onMouseLeave={() => setHoveredLabel(null)}
                onFocus={() => setHoveredLabel(slice.label)}
                onBlur={() => setHoveredLabel(null)}
                aria-label={`${slice.label}: ${slice.value}`}
                className="-mx-2 flex w-[calc(100%+1rem)] items-center justify-between gap-3 rounded-lg px-2 py-0.5 max-lg:min-h-11 text-left text-sm transition-colors hover:bg-muted/50"
                style={{ opacity: isDimmed ? 0.5 : 1, transition: "opacity 250ms ease, background-color 150ms ease" }}
              >
                <span className="flex items-center gap-2 text-foreground">
                  <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${slice.dotClassName}`} />
                  {slice.label}
                </span>
                <AnimatedNumber value={slice.value} format={formatInteger} className="tabular-nums text-muted-foreground" />
              </button>
            )
          })}
        </div>
      </div>
    </ChartCard>
  )
}
