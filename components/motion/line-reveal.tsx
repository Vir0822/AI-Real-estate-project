"use client"

import { motion } from "motion/react"
import type { ElementType, ReactNode } from "react"

// Delay between one line and the next.
const STAGGER_SECONDS = 0.12

interface LineRevealProps {
  lines: ReactNode | ReactNode[]
  className?: string
  delay?: number
  as?: ElementType
}

export function LineReveal({ lines, className, delay = 0, as: Tag = "span" }: LineRevealProps) {
  const items = Array.isArray(lines) ? lines : [lines]

  return (
    <Tag className={className}>
      {items.map((line, index) => (
        <span key={index} className="block overflow-hidden">
          <motion.span
            className="block"
            initial={{ y: "100%", opacity: 0 }}
            animate={{ y: "0%", opacity: 1 }}
            transition={{ duration: 0.9, delay: delay + index * STAGGER_SECONDS, ease: [0.215, 0.61, 0.355, 1] }}
          >
            {line}
          </motion.span>
        </span>
      ))}
    </Tag>
  )
}
