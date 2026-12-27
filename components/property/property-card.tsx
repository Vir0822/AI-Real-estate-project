import { PHOTO_CHIP_CLASS, PropertyCardFrame } from "@/components/property/property-card-frame"
import { PropertyRoomCounts } from "@/components/property/property-room-counts"
import { HoverArrow } from "@/components/ui/hover-arrow"
import type { Property } from "@/types/property"

export function PropertyCard({ property }: { property: Property }) {
  return (
    <PropertyCardFrame
      property={property}
      bottomTag={
        <span className={`absolute right-3 bottom-3 rounded-full px-2.5 py-1 text-[0.7rem] max-lg:text-xs font-medium tracking-wide tabular-nums ${PHOTO_CHIP_CLASS}`}>
          {property.area} m²
        </span>
      }
    >
      <div className="flex items-center gap-4 border-t border-border pt-3 text-xs text-muted-foreground">
        <PropertyRoomCounts property={property} />
        <span className="ml-auto inline-flex items-center gap-1.5 font-medium text-foreground">
          Ver detalles
          <HoverArrow />
        </span>
      </div>
    </PropertyCardFrame>
  )
}
