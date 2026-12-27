import 'server-only';
import type { Tool } from "@anthropic-ai/sdk/resources/messages"
import { properties } from "@/mocks/properties"
import { getInvestmentMetrics } from "@/lib/finance/investment"
import { getRiskAssessment } from "@/lib/finance/risk"
import { analyzeProperty } from "@/lib/finance/analysis"
import { describeError } from "@/lib/server/describe-error"
import { searchProperties } from "@/lib/assistant/property-search"
import { semanticSearchProperties } from "@/lib/server/rag"
import { investorProfileSchema } from "@/lib/assistant/investor-profile-schema"
import {
  compareInput,
  parseToolInput,
  PROPERTY_TYPES,
  propertyIdInput,
  searchPropertiesInput,
  semanticSearchInput,
} from "@/lib/server/assistant-tool-schemas"
import type { ToolResultEntry } from "@/lib/assistant/assistant-types"
import type { Property } from "@/types/property"

/**
 * The assistant's six tools: what the model is told about each one (`tools`) and what running it does
 * (`executeTool`). Every input is validated with Zod before it touches the engine; every figure comes from it.
 */
const propertyIdToolSchema: Tool["input_schema"] = {
  type: "object",
  properties: { propertyId: { type: "string" } },
  required: ["propertyId"],
}

export const tools: Tool[] = [
  {
    name: "search_properties",
    description:
      "Searches the catalog of properties (all of them for sale) by city, type, price range or minimum bedrooms. Use it before recommending anything, instead of making up properties. Returns at most 10 results.",
    input_schema: {
      type: "object",
      properties: {
        city: { type: "string", description: "City, for example 'Puebla', 'Cancún' or 'Ciudad de México'." },
        type: { type: "string", enum: [...PROPERTY_TYPES] },
        minPrice: { type: "number" },
        maxPrice: { type: "number" },
        minBedrooms: { type: "number" },
      },
      required: [],
    },
  },
  {
    name: "semantic_search_properties",
    description:
      "Searches properties by intent or free-form natural-language description (e.g. 'something quiet near the beach', 'ideal for renting to students', 'for a family just starting out'), when the request doesn't translate well into search_properties' exact filters. Uses embeddings and semantic similarity over the catalog's real descriptions — complements search_properties, doesn't replace it: if the request already has exact filters (city, price, type), prefer search_properties.",
    input_schema: {
      type: "object",
      properties: {
        query: { type: "string", description: "The user's intent or free-form description, as they expressed it." },
        topK: { type: "number", description: "How many results to return, defaults to 5." },
      },
      required: ["query"],
    },
  },
  {
    name: "get_property_metrics",
    description:
      "Returns the already-calculated investment metrics (score, cap rate, gross yield, payback years, price/m² vs. its price reference) of a catalog property, by its id. Never calculate these numbers yourself. priceReference says what the price is compared with: source 'market' is the median published by real-estate portals for that city and type, 'catalog' is the average of similar listings in this catalog; differencePct is negative when the property is cheaper. If priceReference is null, say there is nothing to compare the price with. The score measures rental potential: land earns no rent, so its score is null; say it doesn't apply, and that this says nothing about its future value.",
    input_schema: propertyIdToolSchema,
  },
  {
    name: "get_risk_assessment",
    description:
      "Returns the 0-100 risk score (higher = more risk) of a catalog property, by its id, with the breakdown by factor (overprice, age, legal status, environmental risk, liquidity).",
    input_schema: propertyIdToolSchema,
  },
  {
    name: "compare_properties",
    description: "Compares between 2 and 3 catalog properties by id: returns investment and risk metrics for each.",
    input_schema: {
      type: "object",
      properties: {
        propertyIds: { type: "array", items: { type: "string" }, minItems: 2, maxItems: 3 },
      },
      required: ["propertyIds"],
    },
  },
  {
    name: "set_investor_profile",
    description:
      "Save the investor's profile as soon as you have it, even if partial: budget, objective (renta, plusvalia or flipping) and risk tolerance are required; horizon in years and preferred cities are optional.",
    input_schema: {
      type: "object",
      properties: {
        budget: { type: "number" },
        objective: { type: "string", enum: ["renta", "plusvalia", "flipping"] },
        horizonYears: { type: "number" },
        riskTolerance: { type: "string", enum: ["bajo", "medio", "alto"] },
        preferredCities: { type: "array", items: { type: "string" } },
      },
      required: ["budget", "objective", "riskTolerance"],
    },
  },
]

/** What the model gets about a property: everything but the long description and the image URLs. */
function propertySummary(property: Property) {
  const { description, images, ...summary } = property
  return summary
}

/** Finds the catalog property a tool call asks about; the error text is what goes back to the model. */
function propertyFromInput(input: unknown): { property: Property } | { error: string } {
  const parsed = parseToolInput(propertyIdInput, input)
  if (!parsed.ok) return { error: parsed.error }
  const property = properties.find((p) => p.id === parsed.data.propertyId)
  return property ? { property } : { error: "No property with that id exists in the catalog." }
}

/**
 * Executes a tool and returns the text (JSON) sent back to the model as the tool_result. `signal` is the
 * turn's deadline: it cuts short the only tool that calls an external service.
 */
export async function executeTool(
  name: string,
  input: unknown,
  collected: ToolResultEntry[],
  signal: AbortSignal
): Promise<string> {
  const invalid = (error: string) => JSON.stringify({ error })

  switch (name) {
    case "search_properties": {
      const parsed = parseToolInput(searchPropertiesInput, input)
      if (!parsed.ok) return invalid(parsed.error)
      const results = searchProperties(properties, parsed.data)
      collected.push({ type: "properties", properties: results })
      return JSON.stringify(results.map(propertySummary))
    }

    case "semantic_search_properties": {
      const parsed = parseToolInput(semanticSearchInput, input)
      if (!parsed.ok) return invalid(parsed.error)
      if (!process.env.VOYAGE_API_KEY) {
        // This text reaches the model, which may repeat it to the visitor: no configuration details in it.
        console.error("Semantic search misconfigured: missing VOYAGE_API_KEY")
        return invalid("Semantic search is temporarily unavailable; use search_properties instead.")
      }
      const { query } = parsed.data
      // topK comes from the model, which a user can steer: keep it within the same bound as search_properties.
      const topK = parsed.data.topK === undefined ? 5 : Math.min(Math.max(Math.round(parsed.data.topK), 1), 10)
      try {
        const results = await semanticSearchProperties(query, properties, topK, signal)
        collected.push({ type: "semantic_properties", query, properties: results })
        return JSON.stringify(results.map(propertySummary))
      } catch (error) {
        console.error("Semantic search failed", describeError(error))
        return invalid("Could not complete the semantic search.")
      }
    }

    case "get_property_metrics": {
      const found = propertyFromInput(input)
      if ("error" in found) return invalid(found.error)
      const { property } = found
      const metrics = getInvestmentMetrics(property, properties)
      collected.push({ type: "metrics", property, metrics })
      return JSON.stringify({ property: propertySummary(property), metrics })
    }

    case "get_risk_assessment": {
      const found = propertyFromInput(input)
      if ("error" in found) return invalid(found.error)
      const { property } = found
      const risk = getRiskAssessment(property, properties)
      collected.push({ type: "risk", property, risk })
      return JSON.stringify({ property: propertySummary(property), ...risk })
    }

    case "compare_properties": {
      const parsed = parseToolInput(compareInput, input)
      if (!parsed.ok) return invalid(parsed.error)
      // The model may repeat an id or make one up: say so, rather than compare a property with nothing.
      const ids = [...new Set(parsed.data.propertyIds)]
      const items = ids
        .map((id) => properties.find((p) => p.id === id))
        .filter((property) => property !== undefined)
        .map((property) => analyzeProperty(property, properties))
      if (items.length < ids.length) return invalid("Some of those ids don't exist in the catalog.")
      if (items.length < 2) return invalid("Those ids are all the same property: a comparison needs at least 2.")
      collected.push({ type: "compare", items })
      return JSON.stringify(items.map((item) => ({ ...item, property: propertySummary(item.property) })))
    }

    case "set_investor_profile": {
      const parsed = parseToolInput(investorProfileSchema, input)
      if (!parsed.ok) return invalid(parsed.error)
      collected.push({ type: "profile", profile: parsed.data })
      return JSON.stringify({ saved: true, profile: parsed.data })
    }

    default:
      return invalid(`Unknown tool: ${name}`)
  }
}
