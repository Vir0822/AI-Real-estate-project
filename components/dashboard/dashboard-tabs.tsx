"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"

const TABS = [
  { href: "/dashboard", label: "Resumen" },
  { href: "/dashboard/actividad", label: "Actividad" },
]

export function DashboardTabs() {
  const pathname = usePathname()

  return (
    <div className="mt-6 flex w-fit gap-1 rounded-full border border-border bg-card p-1">
      {TABS.map((tab) => {
        const active = pathname === tab.href
        return (
          <Link
            key={tab.href}
            href={tab.href}
            className={`rounded-full px-4 py-1.5 max-lg:inline-flex max-lg:min-h-11 max-lg:items-center text-sm font-medium transition-colors ${
              active ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"
            }`}
          >
            {tab.label}
          </Link>
        )
      })}
    </div>
  )
}
