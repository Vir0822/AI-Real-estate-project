import { Bath, BedDouble } from "lucide-react"
import { formatCount } from "@/lib/config/format"
import type { Property } from "@/types/property"

/** Bedroom and bathroom counts with icons; each is skipped when zero (land, offices). */
export function PropertyRoomCounts({ property }: { property: Property }) {
  return (
    <>
      {property.bedrooms > 0 && (
        <span className="flex items-center gap-1">
          <BedDouble className="h-3.5 w-3.5" strokeWidth={1.75} /> {property.bedrooms} rec
        </span>
      )}
      {property.bathrooms > 0 && (
        <span className="flex items-center gap-1">
          <Bath className="h-3.5 w-3.5" strokeWidth={1.75} /> {formatCount(property.bathrooms, "baño", "baños")}
        </span>
      )}
    </>
  )
}
