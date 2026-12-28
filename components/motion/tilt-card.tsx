"use client"

import { useRef, type MouseEvent, type ReactNode } from "react"
import { motion, useMotionValue, useReducedMotion, useSpring, useTransform } from "motion/react"

interface TiltCardProps {
  children: ReactNode
  className?: string
}

/** Wraps children in a card that tilts subtly toward the cursor in 3D, resetting on mouse leave. */
export function TiltCard({ children, className }: TiltCardProps) {
  // useSpring/useMotionValue aren't covered by the app-wide MotionConfig (that only
  // intercepts declarative motion.* components), so reduced motion is handled by hand here.
  const prefersReducedMotion = useReducedMotion()
  const ref = useRef<HTMLDivElement>(null)
  const x = useMotionValue(0)
  const y = useMotionValue(0)

  const springConfig = { stiffness: 150, damping: 20, mass: 0.5 }
  const rotateX = useSpring(useTransform(y, [-0.5, 0.5], [7, -7]), springConfig)
  const rotateY = useSpring(useTransform(x, [-0.5, 0.5], [-7, 7]), springConfig)

  function handleMouseMove(event: MouseEvent<HTMLDivElement>) {
    if (prefersReducedMotion) return
    const rect = ref.current?.getBoundingClientRect()
    if (!rect) return
    x.set((event.clientX - rect.left) / rect.width - 0.5)
    y.set((event.clientY - rect.top) / rect.height - 0.5)
  }

  function handleMouseLeave() {
    x.set(0)
    y.set(0)
  }

  return (
    <motion.div
      ref={ref}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      style={{ rotateX, rotateY, transformPerspective: 800 }}
      className={className}
    >
      {children}
    </motion.div>
  )
}
