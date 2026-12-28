import type { ReactNode } from "react"
import type { LucideIcon } from "lucide-react"
import { EyebrowBadge } from "@/components/ui/eyebrow-badge"

/** Centered message that takes the place of a page: the error screen and the 404. `children` is the way out. */
export function StatusPage({
  icon,
  eyebrow,
  title,
  description,
  children,
}: {
  icon: LucideIcon
  eyebrow: string
  title: string
  description: string
  children: ReactNode
}) {
  return (
    <div className="mx-auto flex max-w-xl flex-col items-center gap-5 px-4 pt-40 pb-20 text-center">
      <EyebrowBadge icon={icon}>{eyebrow}</EyebrowBadge>
      <h1 className="text-balance font-heading text-4xl leading-[1.1] font-medium tracking-[-0.03em] text-foreground sm:text-5xl">
        {title}
      </h1>
      <p className="text-pretty leading-relaxed text-muted-foreground">{description}</p>
      {children}
    </div>
  )
}
