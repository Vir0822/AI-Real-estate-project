import Image from "next/image"
import type { Metadata } from "next"
import { Mail, Phone } from "lucide-react"
import { CountUp } from "@/components/motion/count-up"
import { LineReveal } from "@/components/motion/line-reveal"
import { Reveal } from "@/components/motion/reveal"
import { StaggerGroup, StaggerItem } from "@/components/motion/stagger"
import { PageContainer } from "@/components/layout/page-container"
import { agents, companyStats } from "@/mocks/agents"

const stats = [
  companyStats.experience,
  companyStats.analyzed,
  companyStats.cities,
  { value: "24/7", label: "Asistente de inversión con IA" },
]

export const metadata: Metadata = {
  title: "Sobre nosotros | AI Real Estate",
}

export default function AboutPage() {
  return (
    <PageContainer>
      <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-2">
        <div>
          <Reveal>
            <span className="flex items-center gap-2.5 text-sm font-medium tracking-[0.2em] text-muted-foreground uppercase">
              <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-primary" />
              Nuestra historia
            </span>
            <LineReveal
              as="h1"
              className="mt-5 text-balance font-heading text-5xl leading-[1.1] font-medium tracking-[-0.03em] text-foreground sm:text-6xl"
              lines={[
                <span key="sobre-ai-real-estate">
                  Sobre <span className="text-gold">AI Real Estate</span>
                </span>,
              ]}
            />
          </Reveal>
          <Reveal delay={0.15}>
            <p className="mt-5 text-pretty leading-relaxed text-muted-foreground">
              AI Real Estate nació de una pregunta simple: ¿por qué decidir la inversión más grande de tu vida a partir
              de fotos bonitas y la palabra de un vendedor? Desde 2019 combinamos conocimiento profundo de cada zona
              de México con un motor propio de análisis que calcula rentabilidad real, comparables de mercado y
              proyección de ingresos — para que cada decisión se apoye en datos, no en intuición.
            </p>
            <p className="mt-4 text-pretty leading-relaxed text-muted-foreground">
              Nuestro asistente de inteligencia artificial no reemplaza a nuestro equipo: lo potencia. La tecnología
              explica cada cifra en segundos; las personas detrás de cada operación aportan respaldo legal,
              negociación y acompañamiento real — la combinación que hace que los clientes vuelvan cuando llega su
              próxima inversión.
            </p>
          </Reveal>

          <StaggerGroup className="mt-10 grid grid-cols-2 gap-x-6 gap-y-8 sm:grid-cols-4 sm:gap-x-8">
            {stats.map((stat, index) => (
              // Two columns on phones, four from sm up: the divider goes before every column but the first.
              <StaggerItem
                key={stat.label}
                className={`border-border ${index % 2 === 1 ? "border-l pl-6 sm:pl-8" : index > 0 ? "sm:border-l sm:pl-8" : ""}`}
              >
                <CountUp
                  value={stat.value}
                  className="block font-heading text-2xl font-medium tracking-[-0.03em] text-foreground sm:text-3xl"
                />
                <p className="mt-1.5 text-xs text-muted-foreground sm:text-sm">{stat.label}</p>
              </StaggerItem>
            ))}
          </StaggerGroup>
        </div>
        <Reveal delay={0.1} className="relative aspect-[4/3] overflow-hidden rounded-3xl">
          <Image
            src="https://images.unsplash.com/photo-1774200981075-a728eaaa3824?auto=format&fit=crop&w=1000&q=80"
            alt="Interior moderno de una de nuestras propiedades, con acabados en madera natural"
            fill
            sizes="(min-width: 1024px) 50vw, 100vw"
            className="object-cover"
          />
        </Reveal>
      </div>

      <section className="mt-24" aria-labelledby="equipo">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <h2
            id="equipo"
            className="font-heading text-4xl leading-[1.1] font-medium tracking-[-0.03em] text-foreground sm:text-5xl"
          >
            Nuestro equipo
          </h2>
          <p className="max-w-xs text-pretty text-sm leading-relaxed text-muted-foreground sm:text-right">
            Las personas detrás de cada operación: respaldo legal, negociación y acompañamiento real.
          </p>
        </div>

        <ul className="mt-12 grid grid-cols-1 gap-8 sm:grid-cols-2 sm:gap-x-6 sm:gap-y-12 lg:grid-cols-3">
          {agents.map((agent) => (
            <li key={agent.id} className="group flex items-start gap-5 sm:flex-col sm:gap-0">
              {/* Portrait: small beside the text on phones, full-width above it from sm up. */}
              <div className="relative aspect-[4/5] w-28 shrink-0 overflow-hidden rounded-2xl bg-muted sm:w-full sm:rounded-3xl">
                <Image
                  src={agent.photo}
                  alt={agent.name}
                  fill
                  sizes="(min-width: 1024px) 400px, (min-width: 640px) 50vw, 112px"
                  className="object-cover object-top transition-transform duration-500 group-hover:scale-[1.03] motion-reduce:transition-none motion-reduce:group-hover:scale-100"
                />
              </div>

              <div className="min-w-0 sm:mt-5 sm:w-full">
                <h3 className="font-heading text-xl font-medium tracking-[-0.02em] text-foreground sm:text-2xl">
                  {agent.name}
                </h3>
                <p className="mt-1 text-sm text-muted-foreground">{agent.role}</p>

                <div className="mt-4 space-y-1.5 border-t border-border pt-4 text-sm text-muted-foreground">
                  <p className="flex items-center gap-2.5 break-all">
                    <Mail className="h-4 w-4 shrink-0 text-gold" strokeWidth={1.75} aria-hidden />
                    {agent.email}
                  </p>
                  <p className="flex items-center gap-2.5">
                    <Phone className="h-4 w-4 shrink-0 text-gold" strokeWidth={1.75} aria-hidden />
                    {agent.phone}
                  </p>
                </div>
              </div>
            </li>
          ))}
        </ul>
      </section>
    </PageContainer>
  )
}
