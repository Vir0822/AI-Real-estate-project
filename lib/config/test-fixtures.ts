import type { Property } from "@/types/property"

/** Builds a complete Property for unit tests: only the fields a test is about need to be given. */
export function makeProperty(overrides: Partial<Property> & Pick<Property, "id" | "city" | "price" | "area">): Property {
  return {
    title: "Propiedad de prueba",
    description: "",
    currency: "MXN",
    type: "departamento",
    neighborhood: "",
    address: "",
    bedrooms: 2,
    bathrooms: 1,
    parking: 0,
    featured: false,
    images: [],
    amenities: [],
    yearBuilt: 2020,
    legalStatus: "regularizado",
    floodRisk: "bajo",
    ...overrides,
  }
}
