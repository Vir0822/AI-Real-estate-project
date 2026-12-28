import Link from "next/link"
import { notFound } from "next/navigation"
import type { Metadata } from "next"
import { ArrowLeft, BedDouble, Bath, Car, Ruler, MapPin, Check } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { ButtonArrow } from "@/components/ui/button-arrow"
import { Separator } from "@/components/ui/separator"
import { getPropertyById, properties } from "@/mocks/properties"
import { formatCount, formatPrice, propertyTypeLabels } from "@/lib/config/format"
import { Reveal } from "@/components/motion/reveal"
import { InvestmentAnalysis } from "@/components/property/investment-analysis"
import { PropertyGallery } from "@/components/property/property-gallery"
import { Heading } from "@/components/ui/heading"
import { PageContainer } from "@/components/layout/page-container"

interface PropertyPageProps {
  params: Promise<{ id: string }>
}

// Every property is prerendered, so any other id is a plain 404. Without this, each made-up id would be
// rendered and cached for a year: free work and storage for whoever loops over random URLs.
export const dynamicParams = false

export function generateStaticParams() {
  return properties.map((property) => ({ id: property.id }))
}

export async function generateMetadata({ params }: PropertyPageProps): Promise<Metadata> {
  const { id } = await params
  const property = getPropertyById(id)
  return { title: property ? `${property.title} | AI Real Estate` : "Propiedad no encontrada" }
}

export default async function PropertyPage({ params }: PropertyPageProps) {
  const { id } = await params
  const property = getPropertyById(id)

  if (!property) {
    notFound()
  }

  return (
    <PageContainer>
      <Link
        href="/propiedades"
        className="group inline-flex items-center gap-1.5 max-lg:min-h-11 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
      >
        <ArrowLeft className="h-3.5 w-3.5 transition-transform duration-300 group-hover:-translate-x-0.5" strokeWidth={1.75} />
        Volver a propiedades
      </Link>

      <div className="mt-6 grid grid-cols-1 gap-10 lg:grid-cols-3">
        <Reveal className="lg:col-span-2">
          <PropertyGallery images={property.images} title={property.title} />

          <div className="mt-8 flex flex-wrap items-center gap-2">
            <Badge className="capitalize">{propertyTypeLabels[property.type]}</Badge>
          </div>

          <Heading as="h1" size="page" className="mt-3">
            {property.title}
          </Heading>
          <p className="mt-2 flex items-center gap-1.5 text-muted-foreground">
            <MapPin className="h-4 w-4 text-muted-foreground" />
            {property.address}, {property.neighborhood}, {property.city}
          </p>

          <Separator className="my-6" />

          <div className="flex flex-wrap gap-6 text-sm text-foreground">
            {property.bedrooms > 0 && (
              <span className="flex items-center gap-2">
                <BedDouble className="h-4 w-4 text-muted-foreground" strokeWidth={1.75} /> {formatCount(property.bedrooms, "recámara", "recámaras")}
              </span>
            )}
            {property.bathrooms > 0 && (
              <span className="flex items-center gap-2">
                <Bath className="h-4 w-4 text-muted-foreground" strokeWidth={1.75} /> {formatCount(property.bathrooms, "baño", "baños")}
              </span>
            )}
            {property.parking > 0 && (
              <span className="flex items-center gap-2">
                <Car className="h-4 w-4 text-muted-foreground" strokeWidth={1.75} /> {formatCount(property.parking, "estacionamiento", "estacionamientos")}
              </span>
            )}
            <span className="flex items-center gap-2">
              <Ruler className="h-4 w-4 text-muted-foreground" strokeWidth={1.75} /> {property.area} m²
            </span>
          </div>

          <Separator className="my-6" />

          <Heading>Descripción</Heading>
          <p className="mt-3 text-pretty leading-relaxed text-muted-foreground">{property.description}</p>

          <Heading className="mt-10">Comodidades</Heading>
          <ul className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
            {property.amenities.map((amenity) => (
              <li key={amenity} className="flex items-center gap-2 text-sm text-muted-foreground">
                <Check className="h-4 w-4 text-primary-foreground rounded-full bg-primary p-0.5" strokeWidth={2.5} />{" "}
                {amenity}
              </li>
            ))}
          </ul>

          <div className="mt-10">
            <InvestmentAnalysis property={property} allProperties={properties} />
          </div>
        </Reveal>

        <Reveal delay={0.15} y={16} className="h-fit rounded-3xl bg-card p-6 shadow-sm lg:sticky lg:top-28">
          <p className="font-heading text-3xl font-medium tracking-[-0.02em] text-foreground">
            {formatPrice(property)}
          </p>
          <p className="mt-1 text-sm text-muted-foreground">Consulta sin compromiso por esta propiedad.</p>
          <Button asChild className="mt-5 w-full">
            <Link href={`/contacto?propiedad=${property.id}`}>
              Contactar asesor
              <ButtonArrow />
            </Link>
          </Button>
          <Button asChild variant="outline" className="mt-3 w-full">
            <Link href="/propiedades">Ver más propiedades</Link>
          </Button>
        </Reveal>
      </div>
    </PageContainer>
  )
}
