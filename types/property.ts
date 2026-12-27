export type PropertyType = "casa" | "departamento" | "terreno" | "oficina" | "local"

type LegalStatus = "regularizado" | "en trámite"

type FloodRisk = "bajo" | "medio" | "alto"

export interface Property {
  id: string
  title: string
  description: string
  price: number
  currency: "MXN"
  type: PropertyType
  city: string
  neighborhood: string
  address: string
  bedrooms: number
  bathrooms: number
  area: number
  parking: number
  featured: boolean
  images: string[]
  amenities: string[]
  /** Year built, used by the risk score (age). */
  yearBuilt: number
  /** Legal/registry status of the property, used by the risk score. */
  legalStatus: LegalStatus
  /** Environmental risk of the area (flood/earthquake grouped together), used by the risk score. */
  floodRisk: FloodRisk
}

export interface Agent {
  id: string
  name: string
  role: string
  email: string
  phone: string
  photo: string
}

export interface Testimonial {
  name: string
  role: string
  quote: string
}
