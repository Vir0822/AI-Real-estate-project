import type { Property, PropertyType } from "@/types/property"

/**
 * Real market data: sale price per m² (MXN) published by Mexican real-estate portals, collected for
 * this project in December 2026. Each figure is kept as reported by its source; the reference used
 * is the median of the sources, so no single figure decides it.
 *
 * Only city/type pairs with published data are listed. Commercial premises are left out on purpose:
 * the available figures are for 500 m²+ units, not comparable with the catalog's small ones.
 */

interface SourceFigure {
  source: string
  pricePerM2Mxn: number
}

const MARKET_SALE_PRICE_PER_M2: Partial<Record<string, Partial<Record<PropertyType, SourceFigure[]>>>> = {
  "Ciudad de México": {
    departamento: [
      { source: "Inmuebles24 (promedio de noviembre, vía Centro Urbano)", pricePerM2Mxn: 50_924 },
      { source: "Inmuebles24 (índice de junio)", pricePerM2Mxn: 52_087 },
    ],
  },
  Guadalajara: {
    // Metropolitan area, Zapopan included: inmuebles24.com/blog/wp-content/uploads/2026/11/INDEX_GUADA_REPORTE_2026-10.pdf
    departamento: [{ source: "Inmuebles24 (índice de octubre)", pricePerM2Mxn: 62_238 }],
  },
  Puebla: {
    departamento: [
      { source: "Mudafy", pricePerM2Mxn: 27_790 },
      { source: "bienes.ai", pricePerM2Mxn: 27_064 },
      { source: "Doomos", pricePerM2Mxn: 29_497 },
      { source: "Aptologia", pricePerM2Mxn: 23_000 },
      { source: "Laar", pricePerM2Mxn: 30_486 },
    ],
    casa: [
      { source: "bienes.ai", pricePerM2Mxn: 19_118 },
      { source: "Laar", pricePerM2Mxn: 20_556 },
    ],
  },
  Cancún: {
    departamento: [
      { source: "Mudafy", pricePerM2Mxn: 70_525 },
      { source: "Pincali (mediana)", pricePerM2Mxn: 58_074 },
    ],
  },
  Monterrey: {
    departamento: [
      { source: "Lamudi", pricePerM2Mxn: 67_457 },
      { source: "Mitula", pricePerM2Mxn: 68_889 },
      { source: "Pincali", pricePerM2Mxn: 70_892 },
      { source: "Aptologia", pricePerM2Mxn: 72_000 },
    ],
  },
}

export function median(values: number[]): number {
  const sorted = [...values].sort((a, b) => a - b)
  const middle = Math.floor(sorted.length / 2)
  return sorted.length % 2 === 0 ? (sorted[middle - 1] + sorted[middle]) / 2 : sorted[middle]
}

interface MarketReference {
  /** Median of the sources, in MXN per m² (the catalog's currency, so it compares directly). */
  medianPricePerM2: number
  /** How far the property's price/m² is from the market median, in %. */
  vsMarketPct: number
  sources: SourceFigure[]
}

/** Market reference for the property's city and type, or null when there's no published data for it. */
export function getMarketReference(property: Pick<Property, "city" | "type" | "price" | "area">): MarketReference | null {
  const sources = MARKET_SALE_PRICE_PER_M2[property.city]?.[property.type]
  if (!sources?.length) return null

  const medianPricePerM2 = median(sources.map((figure) => figure.pricePerM2Mxn))
  const pricePerM2 = property.price / property.area

  return {
    medianPricePerM2,
    vsMarketPct: ((pricePerM2 - medianPricePerM2) / medianPricePerM2) * 100,
    sources,
  }
}
