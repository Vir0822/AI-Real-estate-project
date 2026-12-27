import Image from "next/image"
import { Award, Building2, MapPin, Star } from "lucide-react"
import { CountUp } from "@/components/motion/count-up"
import { LineReveal } from "@/components/motion/line-reveal"
import { Reveal } from "@/components/motion/reveal"
import { StaggerGroup, StaggerItem } from "@/components/motion/stagger"
import { companyStats, testimonial } from "@/mocks/agents"

const stats = [
  { icon: Award, ...companyStats.experience },
  { icon: Building2, ...companyStats.analyzed },
  { icon: MapPin, ...companyStats.cities },
  { icon: Star, value: "98%", label: "Clientes satisfechos" },
]

export function WhyChooseUs() {
  return (
    <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
      <div className="grid grid-cols-1 gap-10 lg:grid-cols-2 lg:gap-16">
        <Reveal className="relative aspect-[4/5] rounded-[1.75rem] p-1.5 ring-1 ring-border sm:aspect-[5/4] lg:aspect-auto">
          <div className="relative h-full w-full overflow-hidden rounded-[1.4rem] ring-1 ring-inset ring-white/15">
            <Image
              src="https://images.unsplash.com/photo-1754613389158-3b13a051a81a?auto=format&fit=crop&w=1000&q=80"
              alt="Sala de estar acogedora con luz natural"
              fill
              sizes="(min-width: 1024px) 50vw, 100vw"
              className="object-cover"
            />
            <div className="absolute inset-x-4 bottom-4 rounded-2xl border border-white/30 bg-white/80 p-4 backdrop-blur-xl dark:border-white/10 dark:bg-background/80 sm:inset-x-6 sm:bottom-6 sm:p-5">
              <p className="text-sm text-pretty text-foreground">&ldquo;{testimonial.quote}&rdquo;</p>
              <p className="mt-2 text-xs font-medium text-muted-foreground">
                {testimonial.name}, {testimonial.role.toLowerCase()}
              </p>
            </div>
          </div>
        </Reveal>

        <div className="flex flex-col justify-center">
          <Reveal>
            <LineReveal
              as="h2"
              className="text-balance font-heading text-4xl leading-[1.1] font-medium tracking-[-0.03em] text-foreground sm:text-5xl"
              lines={["¿Por qué elegirnos?"]}
            />
            <p className="mt-5 max-w-md text-pretty leading-relaxed text-muted-foreground">
              Combinamos datos reales de cada zona con un asistente de IA que te explica cada número — nada de
              presión, nada de letras chicas, solo cifras claras para decidir con confianza.
            </p>
          </Reveal>

          <StaggerGroup className="mt-10 grid grid-cols-2 gap-x-8 gap-y-8">
            {stats.map((stat, index) => (
              <StaggerItem
                key={stat.label}
                className={`group pt-4 transition-colors duration-300 ${index % 2 === 1 ? "border-l border-border pl-8 hover:border-l-gold/40" : ""} ${
                  index < 2 ? "border-b border-border pb-8" : ""
                }`}
              >
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-gold/10 transition duration-300 group-hover:scale-110 group-hover:bg-gold/20">
                  <stat.icon className="h-4 w-4 text-gold" strokeWidth={1.75} />
                </span>
                <CountUp
                  value={stat.value}
                  className="mt-3 block font-sans text-3xl font-semibold tracking-[-0.02em] tabular-nums text-foreground transition-transform duration-300 group-hover:translate-x-0.5 sm:text-4xl"
                />
                <p className="mt-1.5 text-sm text-muted-foreground transition-colors duration-300 group-hover:text-foreground">
                  {stat.label}
                </p>
              </StaggerItem>
            ))}
          </StaggerGroup>
        </div>
      </div>
    </section>
  )
}
