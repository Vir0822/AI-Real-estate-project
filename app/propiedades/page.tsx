import { Suspense } from "react"
import type { Metadata } from "next"
import { PropertyCatalog, PropertyCatalogView } from "@/components/property/property-catalog"
import { PageHeader } from "@/components/layout/page-header"
import { PageContainer } from "@/components/layout/page-container"

export const metadata: Metadata = {
  title: "Propiedades | AI Real Estate",
}

// Filtering runs in the browser (from the URL's ?type=&city=) so this page stays static and
// fully prefetchable; the prerendered HTML is the unfiltered catalog.
export default function PropertiesPage() {
  return (
    <PageContainer>
      <PageHeader title="Propiedades" description="Explora nuestro catálogo completo de propiedades en venta." />

      <Suspense fallback={<PropertyCatalogView />}>
        <PropertyCatalog />
      </Suspense>
    </PageContainer>
  )
}
