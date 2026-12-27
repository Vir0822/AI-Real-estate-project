import type { InvestmentMetrics } from "@/lib/finance/investment"
import type { Property } from "@/types/property"

export function formatPrice(property: Pick<Property, "price" | "currency">): string {
  return formatCurrency(property.price, property.currency)
}

/** Currency of the whole catalog: use it for totals and averages that aren't tied to one property. */
export const CATALOG_CURRENCY: Property["currency"] = "MXN"

// Prices are in Mexican pesos; in es-MX they show with a bare "$", as on Mexican listings ("$5,380,000").
export function formatCurrency(amount: number, currency: Property["currency"]): string {
  return new Intl.NumberFormat("es-MX", {
    style: "currency",
    currency,
    currencyDisplay: "symbol",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount)
}

export const propertyTypeLabels: Record<Property["type"], string> = {
  casa: "Casa",
  departamento: "Departamento",
  terreno: "Terreno",
  oficina: "Oficina",
  local: "Local comercial",
}

/** One decimal and the sign %, as every rate on the site: "6.9%". `signed` adds the "+" to a positive difference. */
export function formatPercent(value: number, { signed = false } = {}): string {
  return `${signed && value > 0 ? "+" : ""}${value.toFixed(1)}%`
}

/** The investment score with its label, "81 · Excelente", or "No aplica" for land. */
export function formatScore({ investmentScore, scoreLabel }: Pick<InvestmentMetrics, "investmentScore" | "scoreLabel">): string {
  return investmentScore === null ? "No aplica" : `${investmentScore} · ${scoreLabel}`
}

/** Text as a comparison key, without accents, capitals or outer spaces: "Cancun" and "CANCÚN" are the same. */
export function normalizeText(text: string): string {
  return text.normalize("NFD").replace(/\p{M}/gu, "").trim().toLowerCase()
}

/** A count with its noun in singular or plural: "1 baño", "2 baños". */
export function formatCount(count: number, singular: string, plural: string): string {
  return `${count} ${count === 1 ? singular : plural}`
}

/** A number rounded to a whole value, without separators: used by animated counters. */
export function formatInteger(value: number): string {
  return `${Math.round(value)}`
}
