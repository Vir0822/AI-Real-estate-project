import type { ReactNode } from "react"
import { LineReveal } from "@/components/motion/line-reveal"
import { Reveal } from "@/components/motion/reveal"

/** Top of a home page section: big title on the left, short text and a link (`children`) on the right. */
export function SectionIntro({
  title,
  description,
  children,
}: {
  /** One string, or one per line to choose where the title breaks. */
  title: string | string[]
  description: string
  children: ReactNode
}) {
  return (
    <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
      <Reveal>
        <LineReveal
          as="h2"
          className="max-w-sm text-balance font-heading text-4xl leading-[1.1] font-medium tracking-[-0.03em] text-foreground sm:text-5xl"
          lines={title}
        />
      </Reveal>
      <Reveal delay={0.1} className="flex flex-col items-start gap-3 sm:items-end">
        <p className="max-w-xs text-pretty text-sm leading-relaxed text-muted-foreground">{description}</p>
        {children}
      </Reveal>
    </div>
  )
}
