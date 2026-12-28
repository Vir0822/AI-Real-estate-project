import { MapPin } from "lucide-react"
import type { Property } from "@/types/property"

/** "Neighborhood, City" with a pin, under a property's title on cards. */
export function PropertyLocation({ property }: { property: Pick<Property, "neighborhood" | "city"> }) {
  return (
    <p className="mt-1 flex items-center gap-1.5 text-sm text-muted-foreground">
      <MapPin className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />
      {property.neighborhood}, {property.city}
    </p>
  )
}
