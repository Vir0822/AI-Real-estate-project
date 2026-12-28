import type { ReactNode } from "react"
import { Reveal } from "@/components/motion/reveal"

interface PageHeaderProps {
  title: ReactNode
  description: ReactNode
  /** Small label above the title. */
  eyebrow?: ReactNode
  /** Fade the header in on load. */
  reveal?: boolean
}

/** The title block at the top of an inner page: optional label, big serif title and a short description. */
export function PageHeader({ title, description, eyebrow, reveal = false }: PageHeaderProps) {
  const content = (
    <>
      {eyebrow}
      <h1
        className={`${eyebrow ? "mt-5 " : ""}text-balance font-heading text-5xl leading-[1.08] font-medium tracking-[-0.03em] text-foreground sm:text-6xl`}
      >
        {title}
      </h1>
      <p className="mt-5 max-w-xl text-pretty leading-relaxed text-muted-foreground">{description}</p>
    </>
  )

  return reveal ? <Reveal className="max-w-2xl">{content}</Reveal> : <div className="max-w-2xl">{content}</div>
}
