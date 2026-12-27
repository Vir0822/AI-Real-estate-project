"use client"

import { useEffect, useRef, type RefObject } from "react"
import { useMotionValue, useReducedMotion, useSpring } from "motion/react"

interface AnimatedNumberProps {
  value: number
  /** Must be stable (module-level or memoized): it is an effect dependency. */
  format: (value: number) => string
  className?: string
  duration?: number
  /** Use "tspan" when the number sits inside an SVG <text>. */
  as?: "span" | "tspan"
}

export function AnimatedNumber({ value, format, className, duration = 1100, as = "span" }: AnimatedNumberProps) {
  // useSpring/useMotionValue aren't covered by the app-wide MotionConfig (that only
  // intercepts declarative motion.* components), so reduced motion is handled by hand here.
  const prefersReducedMotion = useReducedMotion()
  const ref = useRef<Element>(null)
  const motionValue = useMotionValue(0)
  const spring = useSpring(motionValue, { duration, bounce: 0 })

  useEffect(() => {
    if (prefersReducedMotion) {
      if (ref.current) ref.current.textContent = format(value)
      return
    }
    motionValue.set(value)
  }, [motionValue, value, prefersReducedMotion, format])

  useEffect(() => {
    if (prefersReducedMotion) return
    return spring.on("change", (latest) => {
      if (ref.current) ref.current.textContent = format(latest)
    })
  }, [spring, format, prefersReducedMotion])

  return as === "tspan" ? (
    <tspan ref={ref as RefObject<SVGTSpanElement>} className={className}>
      {format(0)}
    </tspan>
  ) : (
    <span ref={ref as RefObject<HTMLSpanElement>} className={className}>
      {format(0)}
    </span>
  )
}
