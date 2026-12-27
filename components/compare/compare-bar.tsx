"use client"

import Link from "next/link"
import { AnimatePresence, motion } from "motion/react"
import { Scale, X } from "lucide-react"
import { useCompare, useCompareBarVisible } from "@/components/compare/compare-context"
import { EASE_ENTRANCE } from "@/components/motion/easing"
import { Button } from "@/components/ui/button"

export function CompareBar() {
  const { ids, clear } = useCompare()
  const visible = useCompareBarVisible()

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-[max(1rem,env(safe-area-inset-bottom))] z-40 flex justify-center px-4">
      <AnimatePresence>
        {visible && (
          <motion.div
            initial={{ opacity: 0, y: 16, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.96 }}
            transition={{ duration: 0.25, ease: EASE_ENTRANCE }}
            className="pointer-events-auto flex items-center gap-4 rounded-full border border-border/60 bg-card/95 py-2.5 pr-2.5 pl-5 shadow-xl"
          >
            <span className="flex items-center gap-2 text-sm font-medium text-foreground">
              <Scale className="h-4 w-4 text-gold" strokeWidth={1.75} />
              <span>{ids.length} {ids.length === 1 ? "propiedad" : "propiedades"}<span className="max-sm:hidden"> para comparar</span></span>
            </span>
            <Button asChild size="sm">
              <Link href="/comparar">Comparar</Link>
            </Button>
            <button
              type="button"
              onClick={clear}
              aria-label="Vaciar comparación"
              className="flex h-7 w-7 max-lg:size-11 shrink-0 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            >
              <X className="h-4 w-4" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
