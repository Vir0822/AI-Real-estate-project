"use client"

import type { ReactNode } from "react"
import { useLinkStatus } from "next/link"
import { LoaderCircle } from "lucide-react"

/**
 * Swaps a link's icon for a spinner from the instant it is clicked until the next page shows, so the button
 * never looks stuck while that page loads. Must sit inside the <Link>.
 */
export function LinkPending({ children }: { children: ReactNode }) {
  const { pending } = useLinkStatus()
  if (!pending) return children
  return <LoaderCircle aria-hidden className="h-4 w-4 animate-spin stroke-[1.75] motion-reduce:animate-none" />
}
