"use client"

import { AnimatedNumber } from "@/components/motion/animated-number"
import { formatInteger } from "@/lib/config/format"

interface CountUpProps {
  /** A number with an optional suffix, e.g. "480+" or "98%". */
  value: string
  className?: string
}

export function CountUp({ value, className }: CountUpProps) {
  const match = value.match(/^(\d+)(.*)$/)
  const target = match ? Number(match[1]) : 0
  const suffix = match ? match[2] : ""

  return (
    <span className={className}>
      <AnimatedNumber value={target} format={formatInteger} duration={1500} />
      {suffix && <span>{suffix}</span>}
    </span>
  )
}
