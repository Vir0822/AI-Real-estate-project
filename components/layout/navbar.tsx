"use client"

import Image from "next/image"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { useEffect, useState } from "react"
import { ArrowUpRight, Mail, Phone, X } from "lucide-react"
import { Button } from "@/components/ui/button"
import { ButtonArrow } from "@/components/ui/button-arrow"
import { Sheet, SheetContent, SheetTrigger, SheetTitle } from "@/components/ui/sheet"
import { ThemeToggle } from "@/components/theme/theme-toggle"
import { ContactLink } from "@/components/layout/contact-link"
import { NAV_LINKS } from "@/lib/config/nav-links"
import { CONTACT_INFO } from "@/lib/contact/contact-info"

export function Navbar() {
  const [open, setOpen] = useState(false)
  const [tappedHref, setTappedHref] = useState<string | null>(null)
  const [scrolled, setScrolled] = useState(false)
  const pathname = usePathname()
  // At the top of the home page the bar sits on the full-bleed hero photo instead of the page background.
  const overHero = pathname === "/" && !scrolled
  const elevation = scrolled ? "shadow-lg shadow-foreground/5" : "shadow-sm"

  function handleOpenChange(next: boolean) {
    if (next) setTappedHref(null)
    setOpen(next)
  }

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8)
    onScroll()
    window.addEventListener("scroll", onScroll, { passive: true })
    return () => window.removeEventListener("scroll", onScroll)
  }, [])

  return (
    <header className="fixed inset-x-0 top-0 z-50 px-6 pt-[max(1.5rem,env(safe-area-inset-top))] sm:px-7 sm:pt-[max(1.75rem,env(safe-area-inset-top))]">
      {/* Two floating buttons bridged by a slim glass bar; both circles sit flush with the bar's own rounded ends so they land exactly on top of it, with nothing peeking out */}
      <div className="relative mx-auto flex max-w-6xl items-center justify-between">
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-x-0 top-1/2 h-11 -translate-y-1/2 rounded-full border backdrop-blur-xl transition-[box-shadow,background-color,border-color] duration-300 sm:h-12 ${
            overHero
              ? "border-white/15 bg-black/20"
              : "border-white/40 bg-white/35 dark:border-white/10 dark:bg-background/60"
          } ${elevation}`}
        />

        <Link
          href="/"
          aria-label="Inicio"
          className="group relative flex items-center gap-2.5"
        >
          <span
            className={`flex h-11 w-11 items-center justify-center rounded-full border border-border/50 bg-white/95 transition duration-300 dark:bg-background group-hover:scale-105 group-active:scale-95 sm:h-12 sm:w-12 ${elevation}`}
          >
            <Image src="/logo-icon.png" alt="" width={198} height={186} className="h-7 w-7 object-contain sm:h-8 sm:w-8 dark:hidden" />
            <Image src="/logo-icon-dark.png" alt="" width={198} height={186} className="hidden h-7 w-7 object-contain sm:h-8 sm:w-8 dark:block" />
          </span>
          <span
            className={`text-[0.95rem] font-semibold tracking-[-0.01em] transition-colors duration-300 ${
              overHero ? "text-white" : "text-foreground"
            }`}
          >
            AI Real Estate
          </span>
        </Link>

        <Sheet open={open} onOpenChange={handleOpenChange}>
          <SheetTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              className={`relative h-11 w-11 rounded-full border border-border/50 bg-white/95 transition duration-300 ease-snappy dark:bg-background hoverable:scale-105 hoverable:bg-white/90 dark:hoverable:bg-background active:scale-95 active:duration-100 sm:h-12 sm:w-12 ${elevation}`}
              aria-label={open ? "Cerrar menú" : "Abrir menú"}
            >
              <span className="relative flex h-4 w-4 flex-col items-center justify-center">
                <span
                  className={`absolute h-px w-4 rounded-full bg-foreground transition duration-300 ${
                    open ? "rotate-45" : "-translate-y-1.5"
                  }`}
                />
                <span
                  className={`absolute h-px w-4 rounded-full bg-foreground transition duration-300 ${
                    open ? "scale-0 opacity-0" : "opacity-100"
                  }`}
                />
                <span
                  className={`absolute h-px w-4 rounded-full bg-foreground transition duration-300 ${
                    open ? "-rotate-45" : "translate-y-1.5"
                  }`}
                />
              </span>
            </Button>
          </SheetTrigger>
          <SheetContent
            className="w-80 rounded-l-3xl border-white/30 bg-white dark:border-white/10 dark:bg-background"
            showCloseButton={false}
            onOpenAutoFocus={(event) => event.preventDefault()}
          >
            <SheetTitle className="sr-only">Menú de navegación</SheetTitle>
            <div className="flex items-center justify-between border-b border-border/60 px-5 pt-5 pb-4">
              <span className="font-heading text-lg font-medium tracking-[-0.02em]">Menú</span>
              <div className="flex items-center gap-1">
                <ThemeToggle />
                <Button
                  variant="ghost"
                  size="icon"
                  className="rounded-full"
                  onClick={() => setOpen(false)}
                  aria-label="Cerrar menú"
                >
                  <X className="h-5 w-5" />
                </Button>
              </div>
            </div>

            <div className="flex flex-1 flex-col">
              <nav className="flex flex-col px-3 pt-2">
                {NAV_LINKS.map((link, index) => {
                  const isCurrent = link.href === pathname
                  // The tapped link stays lit while the panel slides away, so the tap visibly "lands".
                  const isHighlighted = isCurrent || tappedHref === link.href
                  return (
                    <Link
                      key={link.label}
                      href={link.href}
                      prefetch={false}
                      aria-current={isCurrent ? "page" : undefined}
                      data-highlighted={isHighlighted || undefined}
                      onClick={() => {
                        setTappedHref(link.href)
                        setOpen(false)
                      }}
                      className="group relative flex items-center justify-between gap-4 rounded-2xl px-2 py-4 transition-transform duration-300 ease-snappy active:scale-[0.97] active:duration-100"
                    >
                      <span className="pointer-events-none absolute inset-0 scale-95 rounded-2xl bg-accent opacity-0 transition duration-300 ease-snappy group-hover:scale-100 group-hover:opacity-100 group-active:scale-100 group-active:opacity-100 group-active:duration-75 group-data-[highlighted]:scale-100 group-data-[highlighted]:opacity-100" />
                      <span className="relative flex items-baseline gap-3">
                        <span className="text-xs font-medium tabular-nums text-muted-foreground/50">
                          0{index + 1}
                        </span>
                        <span className="font-heading text-2xl font-medium tracking-[-0.01em] text-foreground transition-colors duration-300 group-hover:text-gold group-active:text-gold group-active:duration-75 group-data-[highlighted]:text-gold">
                          {link.label}
                        </span>
                      </span>
                      <ArrowUpRight
                        className="relative h-4 w-4 shrink-0 text-muted-foreground/40 transition duration-300 ease-snappy group-hover:translate-x-1 group-hover:-translate-y-1 group-hover:text-gold group-active:translate-x-1 group-active:-translate-y-1 group-active:text-gold group-active:duration-100 group-data-[highlighted]:text-gold"
                        strokeWidth={1.75}
                      />
                    </Link>
                  )
                })}
              </nav>

              <div className="px-5 pt-3">
                <Button
                  asChild
                  className="w-full dark:border-white/15 dark:bg-background dark:text-foreground dark:hover:bg-muted"
                >
                  <Link href="/contacto" onClick={() => setOpen(false)}>
                    Agendar visita
                    <ButtonArrow />
                  </Link>
                </Button>
              </div>

              <div className="mt-auto flex flex-col gap-2.5 border-t border-border/60 px-5 py-5 text-sm text-muted-foreground">
                <ContactLink icon={Phone} href={CONTACT_INFO.phoneHref} text={CONTACT_INFO.phone} className="w-fit" />
                <ContactLink icon={Mail} href={CONTACT_INFO.emailHref} text={CONTACT_INFO.email} className="w-fit" />
              </div>
            </div>
          </SheetContent>
        </Sheet>
      </div>
    </header>
  )
}
