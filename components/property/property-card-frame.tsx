"use client"

import type { ReactNode } from "react"
import Image from "next/image"
import Link from "next/link"
import { Scale } from "lucide-react"
import { Card, CardContent } from "@/components/ui/card"
import { PropertyLocation } from "@/components/property/property-location"
import { formatPrice, propertyTypeLabels } from "@/lib/config/format"
import { useCompare } from "@/components/compare/compare-context"
import { Heading } from "@/components/ui/heading"
import type { Property } from "@/types/property"

/** Dark chip for labels laid over the card photo. No backdrop blur: the catalog shows dozens, and each one slowed scrolling and hovering. */
export const PHOTO_CHIP_CLASS = "border border-white/15 bg-black/65 text-zinc-200"

/** Shared card shell: photo with type tag and compare control, title, location and price. Variants fill the optional bottom image tag and the footer row. */
export function PropertyCardFrame({
  property,
  bottomTag,
  children,
}: {
  property: Property
  bottomTag?: ReactNode
  children: ReactNode
}) {
  const { toggle, isSelected, isFull } = useCompare()
  const selected = isSelected(property.id)

  return (
    <Card className="group gap-0 overflow-hidden border-none py-0 shadow-sm transition-[transform,box-shadow] duration-300 hover:-translate-y-1 hover:shadow-xl">
      <div className="relative aspect-[4/3] w-full overflow-hidden">
        <Link href={`/propiedades/${property.id}`} className="absolute inset-0">
          <Image
            src={property.images[0]}
            alt={property.title}
            fill
            // 80vw although the card fills the phone: with 100vw a 3x screen picks the 1920px file for each of
            // the ~20 cards, and decoding them all stutters the scroll. 1080px looks the same there.
            sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 80vw"
            className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-secondary/55 via-transparent to-transparent" />

          <span className={`absolute top-3 left-3 inline-flex items-center rounded-full px-3 py-1 text-xs font-medium tracking-wide ${PHOTO_CHIP_CLASS}`}>
            {propertyTypeLabels[property.type]}
          </span>
          {bottomTag}
        </Link>

        {/* Beside the link, not inside it: a button within a link is invalid HTML. */}
        <button
          type="button"
          onClick={() => toggle(property.id)}
          disabled={!selected && isFull}
          aria-pressed={selected}
          aria-label={selected ? "Quitar de comparación" : "Agregar a comparación"}
          title={!selected && isFull ? "Ya tienes el máximo de propiedades para comparar" : undefined}
          className={`absolute bottom-3 left-3 flex items-center gap-1.5 rounded-full px-2.5 py-1 max-lg:min-h-11 max-lg:px-4 text-[0.7rem] max-lg:text-xs font-medium tracking-wide transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${
            selected
              ? "border border-transparent bg-gold text-gold-foreground"
              : `${PHOTO_CHIP_CLASS} hover:bg-black/70`
          }`}
        >
          <Scale className="h-3 w-3" strokeWidth={2} />
          Comparar
        </button>
      </div>

      <CardContent className="space-y-4 pt-5 pb-7">
        <div className="flex items-start justify-between gap-3">
          <Link href={`/propiedades/${property.id}`} className="min-w-0">
            <Heading as="h3" size="card" className="text-pretty sm:truncate">
              {property.title}
            </Heading>
            <PropertyLocation property={property} />
          </Link>
          <span className="shrink-0 font-heading text-base font-medium whitespace-nowrap text-foreground tabular-nums">
            {formatPrice(property)}
          </span>
        </div>

        {children}
      </CardContent>
    </Card>
  )
}
