"use client"

import { useSearchParams } from "next/navigation"
import { PropertyCard } from "@/components/property/property-card"
import { PropertyFilters } from "@/components/property/property-filters"
import { StaggerGroup, StaggerItem } from "@/components/motion/stagger"
import { EmptyState } from "@/components/ui/empty-state"
import { formatCount, normalizeText } from "@/lib/config/format"
import { properties } from "@/mocks/properties"

const cities = Array.from(new Set(properties.map((property) => property.city))).sort()

export function PropertyCatalog() {
  const searchParams = useSearchParams()
  return <PropertyCatalogView type={searchParams.get("type")} city={searchParams.get("city")} />
}

export function PropertyCatalogView({
  type = null,
  city = null,
}: {
  type?: string | null
  city?: string | null
}) {
  const filtered = properties.filter((property) => {
    const matchesType = !type || property.type === type
    const matchesCity = !city || normalizeText(property.city) === normalizeText(city)
    return matchesType && matchesCity
  })

  return (
    <>
      <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <PropertyFilters cities={cities} activeType={type} activeCity={city} />
        <p className="text-sm text-muted-foreground">
          {formatCount(filtered.length, "propiedad", "propiedades")}
        </p>
      </div>

      {filtered.length === 0 ? (
        <EmptyState title="No encontramos propiedades con esos filtros." hint="Prueba con otro tipo o ciudad." />
      ) : (
        <StaggerGroup className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((property) => (
            <StaggerItem key={property.id}>
              <PropertyCard property={property} />
            </StaggerItem>
          ))}
        </StaggerGroup>
      )}
    </>
  )
}
