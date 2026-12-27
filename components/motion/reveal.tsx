"use client"

import { motion } from "motion/react"
import type { ReactNode } from "react"
import { EASE_ENTRANCE } from "@/components/motion/easing"

interface RevealProps {
  children: ReactNode
  delay?: number
  className?: string
  y?: number
}

export function Reveal({ children, delay = 0, className, y = 24 }: RevealProps) {
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6, delay, ease: EASE_ENTRANCE }}
    >
      {children}
    </motion.div>
  )
}
