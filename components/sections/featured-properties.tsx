import Link from "next/link"
import { Button } from "@/components/ui/button"
import { ButtonArrow } from "@/components/ui/button-arrow"
import { PropertyCard } from "@/components/property/property-card"
import { StaggerGroup, StaggerItem } from "@/components/motion/stagger"
import { SectionIntro } from "@/components/sections/section-intro"
import { getFeaturedProperties } from "@/mocks/properties"

export function FeaturedProperties() {
  const properties = getFeaturedProperties()

  return (
    <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
      <SectionIntro
        title={["Nuestra lista", "corta"]}
        description="Las propiedades que más nos emocionan ahora mismo — elegidas por su ubicación, estado y valor."
      >
        <Button asChild variant="secondary" className="mt-1">
          <Link href="/propiedades">
            Ver todas las propiedades
            <ButtonArrow />
          </Link>
        </Button>
      </SectionIntro>

      <StaggerGroup className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {properties.map((property) => (
          <StaggerItem key={property.id}>
            <PropertyCard property={property} />
          </StaggerItem>
        ))}
      </StaggerGroup>
    </section>
  )
}
