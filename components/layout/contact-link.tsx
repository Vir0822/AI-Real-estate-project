import type { LucideIcon } from "lucide-react"

/** Phone or email link with its icon, as listed in the menu and the footer. */
export function ContactLink({
  icon: Icon,
  href,
  text,
  className = "",
}: {
  icon: LucideIcon
  href: string
  text: string
  className?: string
}) {
  return (
    <a href={href} className={`${className} flex items-center gap-2 max-lg:min-h-11 transition-colors hover:text-gold`.trim()}>
      <Icon className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />
      {text}
    </a>
  )
}
