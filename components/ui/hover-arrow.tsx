import { ArrowUpRight } from "lucide-react"

/** Small arrow after a link's text that drifts up and right when its `group` parent is hovered. */
export function HoverArrow({ strokeWidth = 1.75 }: { strokeWidth?: number }) {
  return (
    <ArrowUpRight
      className="h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
      strokeWidth={strokeWidth}
    />
  )
}
