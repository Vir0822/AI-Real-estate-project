"use client"

import { motion } from "motion/react"
import { usePathname } from "next/navigation"
import type { ReactNode } from "react"
import { EASE_ENTRANCE } from "@/components/motion/easing"

/**
 * Plain mount-in fade, no AnimatePresence/exit phase: an exit-wait stage
 * briefly keeps the outgoing page mounted, which has caused real navigation
 * (not just the animation) to look stuck, so we keep this intentionally simple.
 */
export function PageTransition({ children }: { children: ReactNode }) {
  const pathname = usePathname()

  return (
    <motion.div
      key={pathname}
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25, ease: EASE_ENTRANCE }}
    >
      {children}
    </motion.div>
  )
}
