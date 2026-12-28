import { DataRow } from "@/components/ui/data-row"
import { CATALOG_CURRENCY, formatCurrency } from "@/lib/config/format"
import type { InvestorProfile } from "@/lib/assistant/investor-profile-schema"

const OBJECTIVE_LABELS: Record<InvestorProfile["objective"], string> = {
  renta: "Renta pasiva",
  plusvalia: "Plusvalía",
  flipping: "Flipping",
}

const RISK_TOLERANCE_LABELS: Record<InvestorProfile["riskTolerance"], string> = {
  bajo: "Bajo",
  medio: "Medio",
  alto: "Alto",
}

export function ProfileCard({ profile }: { profile: InvestorProfile }) {
  return (
    <div className="space-y-1.5 rounded-xl border border-gold/30 bg-gold/5 p-3 text-[11px] max-lg:text-xs">
      <p className="text-xs font-medium text-foreground">Perfil de inversión guardado</p>
      <DataRow label="Presupuesto" value={formatCurrency(profile.budget, CATALOG_CURRENCY)} />
      <DataRow label="Objetivo" value={OBJECTIVE_LABELS[profile.objective]} />
      <DataRow label="Tolerancia al riesgo" value={RISK_TOLERANCE_LABELS[profile.riskTolerance]} />
      {profile.horizonYears !== undefined && <DataRow label="Horizonte" value={`${profile.horizonYears} años`} />}
      {profile.preferredCities && profile.preferredCities.length > 0 && (
        <DataRow label="Zonas de interés" value={profile.preferredCities.join(", ")} />
      )}
    </div>
  )
}
