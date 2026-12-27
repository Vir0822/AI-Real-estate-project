import type { ReactNode } from "react"

const SIZE_CLASS = {
  page: "text-3xl font-medium tracking-[-0.03em] text-foreground sm:text-4xl",
  section: "text-xl font-medium tracking-[-0.02em] text-foreground",
  card: "text-base font-medium tracking-[-0.01em] text-foreground",
}

/** Title in the heading font. `as` sets its level in the page outline and `size` how it looks. */
export function Heading({
  as: Tag = "h2",
  size = "section",
  className = "",
  children,
}: {
  as?: "h1" | "h2" | "h3"
  size?: keyof typeof SIZE_CLASS
  /** Extra classes such as a margin; not for changing the size or color. */
  className?: string
  children: ReactNode
}) {
  return <Tag className={`${className} font-heading ${SIZE_CLASS[size]}`.trim()}>{children}</Tag>
}
