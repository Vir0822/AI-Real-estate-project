import Image from "next/image"
import Link from "next/link"
import { Sparkles } from "lucide-react"
import { formatPrice } from "@/lib/config/format"
import type { Property } from "@/types/property"

export function PropertyMiniCard({ property }: { property: Property }) {
  return (
    <Link
      href={`/propiedades/${property.id}`}
      className="flex items-center gap-3 rounded-xl border border-border bg-background p-2.5 transition-colors hover:border-gold/50"
    >
      <div className="relative h-11 w-11 shrink-0 overflow-hidden rounded-lg">
        <Image src={property.images[0]} alt={property.title} fill sizes="44px" className="object-cover" />
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate text-xs font-medium text-foreground">{property.title}</p>
        <p className="truncate text-[11px] max-lg:text-xs text-muted-foreground">
          {property.neighborhood}, {property.city}
        </p>
      </div>
      <p className="shrink-0 text-xs font-semibold text-gold">{formatPrice(property)}</p>
    </Link>
  )
}

export function PropertiesList({ properties }: { properties: Property[] }) {
  if (properties.length === 0) {
    return (
      <p className="rounded-xl border border-border bg-background p-3 text-[11px] max-lg:text-xs text-muted-foreground">
        No encontré propiedades con esos filtros.
      </p>
    )
  }
  return (
    <div className="space-y-2">
      {properties.map((property) => (
        <PropertyMiniCard key={property.id} property={property} />
      ))}
    </div>
  )
}

export function SemanticPropertiesList({ query, properties }: { query: string; properties: Property[] }) {
  return (
    <div className="space-y-2">
      <span className="inline-flex items-center gap-1.5 rounded-full bg-gold/15 px-2.5 py-1 text-[10px] max-lg:text-xs font-medium text-gold">
        <Sparkles className="h-3 w-3" strokeWidth={1.75} />
        Búsqueda semántica · &ldquo;{query}&rdquo;
      </span>
      <PropertiesList properties={properties} />
    </div>
  )
}
