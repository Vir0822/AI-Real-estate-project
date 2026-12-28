"use client"

import { X } from "lucide-react"
import { useRouter } from "next/navigation"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { propertyTypeLabels } from "@/lib/config/format"

export function PropertyFilters({
  cities,
  activeType: type,
  activeCity: city,
}: {
  cities: string[]
  activeType: string | null
  activeCity: string | null
}) {
  const router = useRouter()

  const activeType = type ?? "todos"
  const activeCity = city ?? "todas"
  const hasActiveFilters = activeType !== "todos" || activeCity !== "todas"

  function updateParam(key: string, value: string) {
    const params = new URLSearchParams()
    if (type) params.set("type", type)
    if (city) params.set("city", city)
    if (value === "todos" || value === "todas") {
      params.delete(key)
    } else {
      params.set(key, value)
    }
    router.push(`/propiedades${params.toString() ? `?${params.toString()}` : ""}`)
  }

  return (
    <div className="flex flex-wrap items-center gap-3">
      <Select value={activeType} onValueChange={(value) => updateParam("type", value)}>
        <SelectTrigger className="w-full sm:w-56">
          <SelectValue placeholder="Tipo de propiedad" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="todos">Todos los tipos</SelectItem>
          {Object.entries(propertyTypeLabels).map(([value, label]) => (
            <SelectItem key={value} value={value}>
              {label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <Select value={activeCity} onValueChange={(value) => updateParam("city", value)}>
        <SelectTrigger className="w-full sm:w-56">
          <SelectValue placeholder="Ciudad" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="todas">Todas las ciudades</SelectItem>
          {cities.map((city) => (
            <SelectItem key={city} value={city}>
              {city}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      {hasActiveFilters && (
        <button
          type="button"
          onClick={() => router.push("/propiedades")}
          className="flex items-center gap-1.5 rounded-full px-3 py-2 max-lg:min-h-11 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
        >
          <X className="h-3.5 w-3.5" strokeWidth={2} />
          Quitar filtros
        </button>
      )}
    </div>
  )
}
