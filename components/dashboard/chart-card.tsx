"use client"

import { useEffect, useState, type ReactNode } from "react"
import { Heading } from "@/components/ui/heading"

/** Card frame shared by the dashboard charts. */
export function ChartCard({ title, subtitle, children }: { title: string; subtitle: string; children: ReactNode }) {
  return (
    <div className="rounded-3xl border border-border bg-card p-6 shadow-sm transition-shadow duration-300 hover:shadow-md">
      <Heading as="h3" size="card">{title}</Heading>
      <p className="mt-1 text-xs text-muted-foreground">{subtitle}</p>
      {children}
    </div>
  )
}

/** False on the first paint, true on the next frame: lets CSS transitions grow a chart in from zero. */
export function useGrowIn() {
  const [grown, setGrown] = useState(false)

  useEffect(() => {
    const id = requestAnimationFrame(() => setGrown(true))
    return () => cancelAnimationFrame(id)
  }, [])

  return grown
}
