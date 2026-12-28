import type { Metadata } from "next"
import { LayoutDashboard } from "lucide-react"
import { DashboardTabs } from "@/components/dashboard/dashboard-tabs"
import { ActivityTable } from "@/components/dashboard/activity-table"
import { EyebrowBadge } from "@/components/ui/eyebrow-badge"
import { PageHeader } from "@/components/layout/page-header"
import { PageContainer } from "@/components/layout/page-container"
import { properties } from "@/mocks/properties"
import { getRankedProperties } from "@/lib/finance/dashboard-stats"

export const metadata: Metadata = {
  title: "Actividad | AI Real Estate",
  description: "Busca, filtra y ordena todo el catálogo de propiedades, y expórtalo a CSV.",
}

export default function DashboardActivityPage() {
  const rows = getRankedProperties(properties)

  return (
    <PageContainer>
      <PageHeader
        reveal
        eyebrow={<EyebrowBadge icon={LayoutDashboard}>Dashboard</EyebrowBadge>}
        title="Actividad"
        description="Busca, filtra y ordena el catálogo completo de propiedades. Los totales de arriba se recalculan con lo que esté filtrado, no con el catálogo completo."
      />

      <DashboardTabs />

      <div className="mt-8">
        <ActivityTable rows={rows} />
      </div>
    </PageContainer>
  )
}
