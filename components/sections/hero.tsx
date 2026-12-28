"use client"

import Image from "next/image"
import Link from "next/link"
import { useRef, type PointerEvent } from "react"
import { motion, useInView } from "motion/react"
import { ArrowRight, PhoneCall } from "lucide-react"
import { LineReveal } from "@/components/motion/line-reveal"
import { LiquidReveal } from "@/components/motion/liquid-reveal"
import { HoverArrow } from "@/components/ui/hover-arrow"
import { LinkPending } from "@/components/ui/link-pending"
import { StaggerGroup, StaggerItem } from "@/components/motion/stagger"
import { getPropertyById } from "@/mocks/properties"
import { formatCount, formatPrice } from "@/lib/config/format"

// Shared shape: lifts 1px on hover and sinks back the instant it is pressed (no spring, so it never lags
// behind the cursor), clear focus ring. Full width and centered on phones (thumb-friendly when the two
// stack), auto width from sm up.
const HERO_CTA_CLASS =
  "group relative isolate inline-flex h-12 w-full items-center justify-center gap-2.5 overflow-hidden rounded-xl text-sm font-medium whitespace-nowrap transition-[transform,box-shadow,background-color,border-color] duration-200 ease-snappy outline-none hover:-translate-y-px active:translate-y-0 active:scale-[0.98] active:duration-75 focus-visible:ring-2 focus-visible:ring-white/80 focus-visible:ring-offset-2 focus-visible:ring-offset-zinc-950/40 motion-reduce:transition-none motion-reduce:hover:translate-y-0 motion-reduce:active:scale-100 sm:w-auto"

// Exposes the cursor position inside the button as --spot-x / --spot-y for the lights that follow it.
function trackSpot(event: PointerEvent<HTMLAnchorElement>) {
  if (event.pointerType !== "mouse") return
  const element = event.currentTarget
  const rect = element.getBoundingClientRect()
  element.style.setProperty("--spot-x", `${event.clientX - rect.left}px`)
  element.style.setProperty("--spot-y", `${event.clientY - rect.top}px`)
}

// A 1px rim lit only where the cursor is: the gradient is masked down to the border ring.
const EDGE_LIGHT_CLASS =
  "pointer-events-none absolute inset-0 rounded-[inherit] p-px opacity-0 transition-opacity duration-300 [mask:linear-gradient(#000_0_0)_content-box,linear-gradient(#000_0_0)] [mask-composite:exclude] group-hover:opacity-100"

export function Hero() {
  const featured = getPropertyById("1")!
  const watermarkRef = useRef<HTMLDivElement>(null)
  const isWatermarkVisible = useInView(watermarkRef)

  return (
    <div className="bg-background px-3 pt-3">
      <section className="relative isolate overflow-hidden rounded-3xl max-sm:bg-secondary">
        {/* Phones: this tall section would crop the landscape photo to a narrow slice, so there it only covers
            the top, showing the whole house, and fades into the section's dark background. */}
        <motion.div
          className="absolute inset-0 max-sm:bottom-auto max-sm:h-[90vw]"
          initial={{ scale: 1.1 }}
          animate={{ scale: 1 }}
          transition={{ duration: 2.5, ease: "easeOut" }}
        >
          <LiquidReveal
            beforeSrc="https://images.unsplash.com/photo-1757356657991-c3fd6e2e812e?auto=format&fit=crop&w=1920&q=80"
            afterSrc="https://images.unsplash.com/photo-1604014237800-1c9102c219da?auto=format&fit=crop&w=1920&q=80"
            alt="Casa moderna con piscina, interior a la vista al mover el cursor"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-secondary/95 via-secondary/45 to-secondary/10 max-sm:-bottom-0.5 max-sm:from-secondary max-sm:from-3% max-sm:via-secondary/10 max-sm:via-40% max-sm:to-transparent" />
          {/* Extra shade in the bottom-right corner, where the headline and subtitle sit over the bright pool. */}
          <div className="absolute inset-0 bg-gradient-to-tl from-black/60 via-black/20 to-transparent max-sm:hidden" />
          {/* Top shade so the floating navbar (logo, menu) reads cleanly over the sky. */}
          <div className="absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-black/60 to-transparent" />
        </motion.div>

        {/* Watermark with a light sweep. The sweep is a narrow window sliding across a bright copy of the
            text while the copy slides the opposite way (so it looks still): transform-only, so the GPU runs
            it without repainting the text every frame — animating background-position kept phones busy. It only
            exists while the text is on screen: running all the time slowed the scroll of the whole page. */}
        <div
          ref={watermarkRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-10 z-[5] font-heading text-[11vw] leading-none font-bold tracking-tight whitespace-nowrap select-none sm:bottom-14 sm:text-[10vw] lg:bottom-16 lg:text-[8vw]"
        >
          <p className="text-center text-white/[0.08]">AI REAL ESTATE</p>
          {isWatermarkVisible && (
            <div className="absolute inset-y-0 left-0 w-1/4 overflow-hidden [mask-image:linear-gradient(90deg,transparent,black,transparent)] motion-safe:animate-[watermark-shine-window_7s_ease-in-out_infinite] motion-reduce:hidden">
              <p className="absolute inset-y-0 left-0 w-[400%] text-center text-white/40 motion-safe:animate-[watermark-shine-text_7s_ease-in-out_infinite]">
                AI REAL ESTATE
              </p>
            </div>
          )}
        </div>

        {/* --hero-pb clears the watermark: its bottom offset + its font size (same values as the watermark
            above, per breakpoint) + 1.5rem of air. The featured card's lift is measured from it too. */}
        <StaggerGroup className="relative z-10 flex min-h-[max(600px,calc(100dvh-0.75rem))] flex-col p-5 pt-[78vw] pb-(--hero-pb) [--hero-pb:calc(2.5rem_+_11vw_+_1.5rem)] sm:p-8 sm:pt-32 sm:pb-(--hero-pb) sm:[--hero-pb:calc(3.5rem_+_10vw_+_1.5rem)] lg:p-12 lg:pt-36 lg:pb-(--hero-pb) lg:[--hero-pb:calc(4rem_+_8vw_+_1.5rem)]">
          {/* Phones read top to bottom: headline, buttons, card. Larger screens put the card first. */}
          <div className="mt-auto flex flex-col gap-10 sm:flex-col-reverse lg:flex-row-reverse lg:items-end lg:justify-between lg:gap-12">
            <div className="max-w-2xl lg:text-right">
              <StaggerItem>
                <LineReveal
                  as="h1"
                  delay={0.1}
                  className="text-balance font-heading text-5xl leading-[1.08] font-medium tracking-[-0.01em] text-white sm:text-6xl lg:text-7xl"
                  lines={["Invierte con datos,", "no con intuición"]}
                />
              </StaggerItem>
              <StaggerItem>
                <p className="mt-6 text-pretty text-sm tracking-wide text-white/90 [text-shadow:0_1px_12px_rgb(0_0_0/0.55)] lg:ml-auto lg:max-w-md">
                  Rentabilidad, comparables de zona y un asistente de IA que te explica cada número — todo en un
                  mismo lugar, para que elijas con confianza.
                </p>
              </StaggerItem>
              <StaggerItem className="mt-7 flex flex-wrap items-center gap-3 lg:justify-end">
                <Link
                  href="/propiedades"
                  onPointerMove={trackSpot}
                  className={`border border-white/60 bg-gradient-to-b from-[#FBF9F4] to-[#ECE6D9] pr-6 pl-7 tracking-tight text-zinc-950 shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_1px_2px_rgba(0,0,0,0.25),0_12px_28px_-8px_rgba(0,0,0,0.55)] hover:shadow-[inset_0_1px_0_rgba(255,255,255,1),0_1px_2px_rgba(0,0,0,0.25),0_18px_36px_-10px_rgba(0,0,0,0.6)] ${HERO_CTA_CLASS}`}
                >
                  {/* Light that follows the cursor across the ivory (position from trackSpot). */}
                  <span
                    aria-hidden
                    className="absolute inset-0 -z-10 bg-[radial-gradient(140px_circle_at_var(--spot-x,50%)_var(--spot-y,50%),rgba(255,255,255,0.95),transparent_70%)] opacity-0 transition-opacity duration-300 group-hover:opacity-100"
                  />
                  <span
                    aria-hidden
                    className={`bg-[radial-gradient(80px_circle_at_var(--spot-x,50%)_var(--spot-y,50%),rgba(120,113,108,0.55),transparent_70%)] ${EDGE_LIGHT_CLASS}`}
                  />
                  Explorar propiedades
                  {/* Arrow exits right while a twin slides in from the left. */}
                  <LinkPending>
                    <span aria-hidden className="relative h-4 w-4 overflow-hidden">
                      <ArrowRight className="absolute inset-0 h-4 w-4 stroke-[1.75] transition-transform duration-300 ease-snappy group-hover:translate-x-full motion-reduce:transition-none" />
                      <ArrowRight className="absolute inset-0 h-4 w-4 -translate-x-full stroke-[1.75] transition-transform duration-300 ease-snappy group-hover:translate-x-0 motion-reduce:transition-none" />
                    </span>
                  </LinkPending>
                </Link>
                <Link
                  href="/contacto"
                  onPointerMove={trackSpot}
                  className={`border border-white/15 border-t-white/30 bg-zinc-950/65 px-6 text-zinc-100 shadow-[inset_0_1px_0_rgba(255,255,255,0.08),0_12px_28px_-10px_rgba(0,0,0,0.6)] hover:border-white/25 hover:border-t-white/40 hover:bg-zinc-900/75 ${HERO_CTA_CLASS}`}
                >
                  {/* Soft light that follows the cursor through the smoked glass. */}
                  <span
                    aria-hidden
                    className="absolute inset-0 -z-10 bg-[radial-gradient(160px_circle_at_var(--spot-x,50%)_var(--spot-y,50%),rgba(255,255,255,0.1),transparent_70%)] opacity-0 transition-opacity duration-300 group-hover:opacity-100"
                  />
                  <span
                    aria-hidden
                    className={`bg-[radial-gradient(80px_circle_at_var(--spot-x,50%)_var(--spot-y,50%),rgba(255,255,255,0.7),transparent_70%)] ${EDGE_LIGHT_CLASS}`}
                  />
                  <LinkPending>
                    <PhoneCall
                      className="h-4 w-4 text-zinc-300 transition duration-300 ease-snappy group-hover:-rotate-12 group-hover:text-white motion-reduce:transition-none"
                      strokeWidth={1.5}
                    />
                  </LinkPending>
                  Hablar con un asesor
                </Link>
              </StaggerItem>
            </div>

            <StaggerItem className="w-full max-w-xs lg:w-72 lg:shrink-0 lg:translate-y-[calc(var(--hero-pb)_-_22rem)]">
              <div className="rounded-3xl border border-white/25 bg-white/15 p-3 shadow-xl backdrop-blur-xl">
                <div className="relative aspect-[4/3] overflow-hidden rounded-2xl">
                  <Image
                    src={featured.images[0]}
                    alt={featured.title}
                    fill
                    sizes="288px"
                    className="object-cover"
                  />
                  <span className="absolute top-3 left-3 inline-flex items-center rounded-full bg-gold/95 px-3 py-1 text-xs font-semibold text-gold-foreground">
                    Propiedad destacada
                  </span>
                </div>
                <div className="px-1 pt-3 pb-1">
                  <p className="font-heading text-base font-medium text-white">{featured.title}</p>
                  <p className="mt-1 text-xs text-white/65">
                    {featured.neighborhood} · {featured.bedrooms} rec · {formatCount(featured.bathrooms, "baño", "baños")}
                  </p>
                  <div className="mt-3 flex items-center justify-between">
                    <span className="font-heading text-lg font-medium text-white">{formatPrice(featured)}</span>
                    <Link
                      href={`/propiedades/${featured.id}`}
                      className="group inline-flex items-center gap-1 max-lg:min-h-11 text-xs font-semibold text-white transition-colors hover:text-gold"
                    >
                      Ver propiedad
                      <HoverArrow strokeWidth={2} />
                    </Link>
                  </div>
                </div>
              </div>
            </StaggerItem>
          </div>
        </StaggerGroup>
      </section>
    </div>
  )
}
