"use client"

import { useMemo, useState } from "react"
import { ArrowUpDown, Download, Search } from "lucide-react"
import { CATALOG_CURRENCY, formatCurrency, formatPercent, normalizeText, propertyTypeLabels } from "@/lib/config/format"
import { StatTile } from "@/components/dashboard/stat-tile"
import { CapRateCell, PropertyHeaderCells, PropertyIdentityCells, RiskCell, ScoreCell, STACKED_BODY_CLASS, STACKED_ROW_CLASS, STACKED_CELL_CLASS } from "@/components/dashboard/property-table-cells"
import type { AnalyzedProperty } from "@/lib/finance/analysis"
import { getDashboardSummary } from "@/lib/finance/dashboard-stats"

type SortKey = "price" | "pricePerM2" | "capRate" | "score"

const SORTABLE_COLUMNS: { key: SortKey; label: string }[] = [
  { key: "price", label: "Precio" },
  { key: "pricePerM2", label: "Precio/m²" },
  { key: "capRate", label: "Cap rate" },
  { key: "score", label: "Score" },
]

function sortValue(row: AnalyzedProperty, key: SortKey): number {
  switch (key) {
    case "price":
      return row.property.price
    case "pricePerM2":
      return row.metrics.pricePerM2
    case "capRate":
      return row.metrics.capRatePct ?? -1
    case "score":
      return row.metrics.investmentScore ?? -1
  }
}

function toCsv(rows: AnalyzedProperty[]): string {
  const header = ["Propiedad", "Ciudad", "Tipo", "Precio", "Precio/m2", "Cap rate %", "Riesgo", "Score"]
  // A leading =+-@ (or tab / carriage return) would run as a formula when the file is opened in Excel/Sheets (CSV injection).
  const escape = (value: string) => `"${value.replace(/^[=+\-@\t\r]/, "'$&").replace(/"/g, '""')}"`

  const lines = rows.map(({ property, metrics, risk }) =>
    [
      escape(property.title),
      escape(property.city),
      escape(propertyTypeLabels[property.type]),
      property.price,
      Math.round(metrics.pricePerM2),
      metrics.capRatePct !== null ? metrics.capRatePct.toFixed(1) : "",
      risk.riskLabel,
      metrics.investmentScore ?? "",
    ].join(",")
  )

  return [header.join(","), ...lines].join("\n")
}

function downloadCsv(rows: AnalyzedProperty[]) {
  const csv = toCsv(rows)
  // The leading mark (BOM) tells Excel the file is UTF-8: without it "Cancún" opens as "CancÃºn".
  const blob = new Blob(["\uFEFF", csv], { type: "text/csv;charset=utf-8;" })
  const url = URL.createObjectURL(blob)
  const link = document.createElement("a")
  link.href = url
  link.download = "propiedades.csv"
  link.click()
  URL.revokeObjectURL(url)
}

export function ActivityTable({ rows }: { rows: AnalyzedProperty[] }) {
  const [search, setSearch] = useState("")
  const [typeFilter, setTypeFilter] = useState<string>("todos")
  const [sortKey, setSortKey] = useState<SortKey>("score")
  const [sortDesc, setSortDesc] = useState(true)

  const types = useMemo(() => Array.from(new Set(rows.map((row) => row.property.type))), [rows])

  const filtered = useMemo(() => {
    const term = normalizeText(search)
    return rows.filter((row) => {
      const matchesSearch =
        !term ||
        [row.property.title, row.property.city, row.property.neighborhood].some((text) => normalizeText(text).includes(term))
      const matchesType = typeFilter === "todos" || row.property.type === typeFilter
      return matchesSearch && matchesType
    })
  }, [rows, search, typeFilter])

  const sorted = useMemo(() => {
    const copy = [...filtered]
    copy.sort((a, b) => (sortDesc ? sortValue(b, sortKey) - sortValue(a, sortKey) : sortValue(a, sortKey) - sortValue(b, sortKey)))
    return copy
  }, [filtered, sortKey, sortDesc])

  const summary = getDashboardSummary(filtered)

  function toggleSort(key: SortKey) {
    if (key === sortKey) {
      setSortDesc((value) => !value)
    } else {
      setSortKey(key)
      setSortDesc(true)
    }
  }

  return (
    <div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatTile label="Propiedades mostradas" value={`${filtered.length}`} sublabel={`de ${rows.length} en total`} />
        <StatTile label="Valor filtrado" value={formatCurrency(summary.totalValue, CATALOG_CURRENCY)} />
        <StatTile label="Cap rate promedio filtrado" value={formatPercent(summary.avgCapRatePct)} />
      </div>

      <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-1 flex-col gap-3 sm:flex-row">
          <div className="relative w-full sm:max-w-xs">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input
              type="text"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              aria-label="Buscar propiedades por título, ciudad o colonia"
              placeholder="Buscar por título, ciudad o colonia"
              className="w-full rounded-lg border border-input bg-transparent py-2 max-lg:min-h-11 pr-3 pl-9 text-base lg:text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
            />
          </div>
          <select
            aria-label="Filtrar por tipo de propiedad"
            value={typeFilter}
            onChange={(event) => setTypeFilter(event.target.value)}
            className="w-full rounded-lg border border-input bg-transparent px-3 py-2 max-lg:min-h-11 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 sm:w-56"
          >
            <option value="todos">Todos los tipos</option>
            {types.map((type) => (
              <option key={type} value={type}>
                {propertyTypeLabels[type]}
              </option>
            ))}
          </select>
        </div>

        <button
          type="button"
          onClick={() => downloadCsv(sorted)}
          className="flex shrink-0 items-center justify-center gap-1.5 rounded-lg border border-input px-3 py-2 max-lg:min-h-11 text-sm font-medium text-foreground transition-colors hover:bg-muted"
        >
          <Download className="h-4 w-4" strokeWidth={1.75} />
          Exportar CSV
        </button>
      </div>

      <div className="mt-4 overflow-x-auto rounded-3xl border border-border bg-card shadow-sm">
        <table className="w-full text-sm lg:min-w-[760px] max-lg:block">
          <thead className="max-lg:block">
            <tr className="border-b border-border text-left text-xs tracking-wide text-muted-foreground uppercase max-lg:flex max-lg:flex-wrap max-lg:gap-2 max-lg:p-3 max-lg:[&>th:not([data-sortable])]:hidden">
              <PropertyHeaderCells />
              {SORTABLE_COLUMNS.map((column) => (
                <th key={column.key} data-sortable className="px-4 py-3 text-right font-medium max-lg:p-0">
                  <button
                    type="button"
                    onClick={() => toggleSort(column.key)}
                    className="inline-flex items-center gap-1 transition-colors hover:text-foreground max-lg:min-h-11 max-lg:rounded-full max-lg:border max-lg:border-input max-lg:px-4"
                  >
                    {column.label}
                    <ArrowUpDown className={`h-3 w-3 ${sortKey === column.key ? "text-gold" : ""}`} strokeWidth={1.75} />
                  </button>
                </th>
              ))}
              <th className="px-4 py-3 font-medium">Riesgo</th>
            </tr>
          </thead>
          <tbody className={STACKED_BODY_CLASS}>
            {sorted.length === 0 ? (
              <tr className="max-lg:col-span-full max-lg:block">
                <td colSpan={8} className="max-lg:block px-4 py-8 text-center text-muted-foreground">
                  No encontramos propiedades con esa búsqueda.
                </td>
              </tr>
            ) : (
              sorted.map(({ property, metrics, risk }) => (
                <tr key={property.id} className={`border-b border-border last:border-0 hover:bg-muted/50 ${STACKED_ROW_CLASS}`}>
                  <PropertyIdentityCells property={property} />
                  <td data-label="Precio/m²" className={`px-4 py-3 text-right tabular-nums text-muted-foreground ${STACKED_CELL_CLASS}`}>
                    {formatCurrency(metrics.pricePerM2, property.currency)}
                  </td>
                  <CapRateCell metrics={metrics} />
                  <ScoreCell metrics={metrics} />
                  <RiskCell risk={risk} />
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}
