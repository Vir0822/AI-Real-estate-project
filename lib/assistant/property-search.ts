import { normalizeText } from "@/lib/config/format"
import type { Property, PropertyType } from "@/types/property"

interface PropertySearchFilters {
  city?: string
  type?: PropertyType
  maxPrice?: number
  minPrice?: number
  minBedrooms?: number
}

/** Maximum results the assistant's tool can return in a single call. */
const MAX_RESULTS = 10

/** Other names people use for a catalog city, already without accents or capitals. */
const CITY_ALIASES: Record<string, string> = {
  cdmx: "ciudad de mexico",
  df: "ciudad de mexico",
  "mexico city": "ciudad de mexico",
}

/** The city as a comparison key: "Cancun", "CANCÚN" and "Cancún" are the same one, and so are "CDMX" and "Ciudad de México". */
function cityKey(city: string): string {
  const plain = normalizeText(city)
  return CITY_ALIASES[plain] ?? plain
}

/**
 * Filters the catalog with simple criteria (city, type, price range, minimum bedrooms).
 * Pure, deterministic code: the AI only decides which filters to pass, never the results.
 */
export function searchProperties(properties: Property[], filters: PropertySearchFilters): Property[] {
  const results = properties.filter((property) => {
    if (filters.city && cityKey(property.city) !== cityKey(filters.city)) return false
    if (filters.type && property.type !== filters.type) return false
    if (filters.maxPrice !== undefined && property.price > filters.maxPrice) return false
    if (filters.minPrice !== undefined && property.price < filters.minPrice) return false
    if (filters.minBedrooms !== undefined && property.bedrooms < filters.minBedrooms) return false
    return true
  })

  return results.slice(0, MAX_RESULTS)
}
