import type { ReactNode } from "react"
import type { LucideIcon } from "lucide-react"

/** The small gold label above a page title: an icon and a word or two. */
export function EyebrowBadge({ icon: Icon, children }: { icon: LucideIcon; children: ReactNode }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-gold/15 px-3 py-1 text-xs font-medium text-gold">
      <Icon className="h-3.5 w-3.5" strokeWidth={1.75} />
      {children}
    </span>
  )
}
