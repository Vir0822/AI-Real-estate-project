import type { ToolResultEntry } from "@/lib/assistant/assistant-types"
import { CompareList, MetricsCard, RiskCard } from "@/components/assistant/cards/analysis-cards"
import { ProfileCard } from "@/components/assistant/cards/profile-card"
import { PropertiesList, SemanticPropertiesList } from "@/components/assistant/cards/property-cards"

/** The card that shows one tool result under an assistant reply, picked by the result's type. */
export function ToolResultCard({ entry }: { entry: ToolResultEntry }) {
  switch (entry.type) {
    case "properties":
      return <PropertiesList properties={entry.properties} />
    case "semantic_properties":
      return <SemanticPropertiesList query={entry.query} properties={entry.properties} />
    case "metrics":
      return <MetricsCard property={entry.property} metrics={entry.metrics} />
    case "risk":
      return <RiskCard property={entry.property} risk={entry.risk} />
    case "compare":
      return <CompareList items={entry.items} />
    case "profile":
      return <ProfileCard profile={entry.profile} />
    default:
      return null
  }
}
