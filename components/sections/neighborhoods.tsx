import Link from "next/link"
import { ArrowUpRight } from "lucide-react"
import { CountUp } from "@/components/motion/count-up"
import { ParallaxImage } from "@/components/motion/parallax-image"
import { StaggerGroup, StaggerItem } from "@/components/motion/stagger"
import { TiltCard } from "@/components/motion/tilt-card"
import { SectionIntro } from "@/components/sections/section-intro"
import { cities } from "@/mocks/cities"
import { properties } from "@/mocks/properties"
import { CATALOG_CURRENCY, formatCurrency } from "@/lib/config/format"

export function Neighborhoods() {
  return (
    <section id="zonas" className="mx-auto max-w-7xl scroll-mt-8 px-4 py-20 sm:px-6 lg:px-8">
      <SectionIntro
        title="Zonas que conocemos bien"
        description="Operamos en las ciudades donde más se mueve el mercado inmobiliario mexicano."
      >
        <Link href="/propiedades" className="text-sm font-medium text-foreground underline underline-offset-4 max-lg:inline-flex max-lg:min-h-11 max-lg:items-center">
          Explorar todas las zonas →
        </Link>
      </SectionIntro>

      <StaggerGroup className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {cities.map((city) => {
          const cityProperties = properties.filter((property) => property.city === city.name)
          const fromPrice =
            cityProperties.length > 0
              ? formatCurrency(Math.min(...cityProperties.map((property) => property.price)), CATALOG_CURRENCY)
              : null

          return (
          <StaggerItem key={city.id} className="group transition-transform duration-300 hover:-translate-y-1">
            <Link
              href={`/propiedades?city=${encodeURIComponent(city.name)}`}
              aria-label={`Ver propiedades en ${city.name}`}
              className="block"
            >
              <TiltCard className="relative aspect-[3/4] overflow-hidden rounded-3xl">
                <ParallaxImage
                  src={city.image}
                  alt={city.name}
                  sizes="(min-width: 1024px) 25vw, (min-width: 640px) 50vw, 100vw"
                  className="object-cover transition-transform duration-500 group-hover:scale-[1.04]"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-secondary/90 via-secondary/20 to-transparent" />

                <span className="absolute top-4 left-4 inline-flex items-center gap-1 rounded-full bg-secondary/90 px-3 py-1 text-xs font-semibold text-secondary-foreground">
                  <CountUp value={`${cityProperties.length}`} /> propiedades
                </span>

                <div className="absolute inset-x-4 bottom-4">
                  <div className="flex items-start justify-between gap-3">
                    <h3 className="font-heading text-xl font-medium tracking-[-0.02em] text-white">{city.name}</h3>
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/30 text-white transition duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:border-gold group-hover:bg-gold group-hover:text-gold-foreground">
                      <ArrowUpRight className="h-4 w-4" strokeWidth={1.75} />
                    </span>
                  </div>
                  <p className="mt-2 text-sm text-pretty text-white/75">{city.description}</p>
                  {fromPrice && (
                    <div className="mt-4 border-t border-white/20 pt-3 text-sm text-white/85">
                      Desde <span className="font-medium text-white">{fromPrice}</span>
                    </div>
                  )}
                </div>
              </TiltCard>
            </Link>
          </StaggerItem>
          )
        })}
      </StaggerGroup>
    </section>
  )
}
