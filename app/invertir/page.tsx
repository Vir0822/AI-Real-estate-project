import type { Metadata } from "next"
import Link from "next/link"
import { Scale } from "lucide-react"
import { Button } from "@/components/ui/button"
import { ButtonArrow } from "@/components/ui/button-arrow"
import { InvestmentPropertyCard } from "@/components/property/investment-property-card"
import { StaggerGroup, StaggerItem } from "@/components/motion/stagger"
import { Reveal } from "@/components/motion/reveal"
import { PageHeader } from "@/components/layout/page-header"
import { EmptyState } from "@/components/ui/empty-state"
import { PageContainer } from "@/components/layout/page-container"
import { properties } from "@/mocks/properties"
import { MAX_COMPARE } from "@/lib/config/limits"
import { getRankedProperties } from "@/lib/finance/dashboard-stats"
import type { Property } from "@/types/property"

export const metadata: Metadata = {
  title: "Invertir | AI Real Estate",
  description:
    "Propiedades y terrenos seleccionados para inversión, con score, riesgo y rentabilidad estimada.",
}

const INVESTABLE_TYPES: Property["type"][] = ["casa", "departamento", "terreno", "oficina"]

export default function InvertirPage() {
  const investable = getRankedProperties(properties).filter(({ property }) => INVESTABLE_TYPES.includes(property.type))

  return (
    <PageContainer>
      <PageHeader
        reveal
        eyebrow={
          <p className="-mb-1 text-xs font-medium tracking-[0.2em] text-amber-700 uppercase dark:text-amber-400/90">
            Inteligencia de inversión
          </p>
        }
        title="Invertir"
        description={`Activos en venta con score, riesgo y rentabilidad calculados con datos de mercado y comparables del catálogo. Compara hasta ${MAX_COMPARE} y simula tu financiamiento.`}
      />

      <Reveal delay={0.1} className="mt-6 flex flex-wrap gap-3">
        <Button asChild variant="outline">
          <Link href="/comparar">
            <Scale className="h-4 w-4" strokeWidth={1.75} />
            Ver comparador
            <ButtonArrow />
          </Link>
        </Button>
      </Reveal>

      {investable.length === 0 ? (
        <EmptyState title="No encontramos propiedades de inversión disponibles." hint="Vuelve a intentarlo más tarde." />
      ) : (
        <StaggerGroup className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {investable.map((analyzed) => (
            <StaggerItem key={analyzed.property.id}>
              <InvestmentPropertyCard {...analyzed} />
            </StaggerItem>
          ))}
        </StaggerGroup>
      )}
    </PageContainer>
  )
}
