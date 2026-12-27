import { ArrowRight } from "lucide-react"
import { cn } from "cn"

const sizes = {
  default: "size-7 [&_svg]:size-3.5",
  lg: "size-8 [&_svg]:size-4",
}

interface ButtonArrowProps {
  size?: keyof typeof sizes
}

/** Trailing icon chip for CTA buttons: a gold circle with an arrow, set off against the button's own color. */
export function ButtonArrow({ size = "default" }: ButtonArrowProps) {
  return (
    <span
      data-icon="inline-end"
      className={cn(
        "flex shrink-0 items-center justify-center rounded-full bg-gold text-gold-foreground transition duration-300 ease-snappy group-hover/button:translate-x-0.5 group-hover/button:scale-110 group-active/button:translate-x-1 group-active/button:duration-100",
        sizes[size]
      )}
    >
      <ArrowRight strokeWidth={2.25} />
    </span>
  )
}
