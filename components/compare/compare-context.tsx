"use client"

import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react"
import { usePathname } from "next/navigation"
import { MAX_COMPARE } from "@/lib/config/limits"

const STORAGE_KEY = "ai-real-estate:compare"

interface CompareContextValue {
  ids: string[]
  toggle: (id: string) => void
  remove: (id: string) => void
  clear: () => void
  isSelected: (id: string) => boolean
  isFull: boolean
  /** False until the saved selection has been read from localStorage (after mount). */
  hydrated: boolean
}

const CompareContext = createContext<CompareContextValue | null>(null)

export function CompareProvider({ children }: { children: ReactNode }) {
  const [ids, setIds] = useState<string[]>([])
  const [hydrated, setHydrated] = useState(false)

  useEffect(() => {
    // One-time hydration from localStorage after mount, so SSR and the first client render both start empty (no mismatch).
    try {
      const stored = window.localStorage.getItem(STORAGE_KEY)
      // Storage is outside our control (other tabs, extensions, manual edits): accept only a short list of string ids.
      const parsed: unknown = stored ? JSON.parse(stored) : []
      if (Array.isArray(parsed)) {
        const valid = [...new Set(parsed.filter((id): id is string => typeof id === "string" && id.length <= 64))]
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setIds(valid.slice(0, MAX_COMPARE))
      }
    } catch {
      // ignore corrupted storage
    }
    setHydrated(true)
  }, [])

  useEffect(() => {
    if (!hydrated) return
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(ids))
    } catch {
      // Storage blocked or full: the comparison still works, it just isn't remembered. Uncaught, this would
      // take down every page, since the provider wraps the whole site.
    }
  }, [ids, hydrated])

  const value = useMemo<CompareContextValue>(
    () => ({
      ids,
      toggle: (id) =>
        setIds((current) =>
          current.includes(id)
            ? current.filter((existing) => existing !== id)
            : current.length >= MAX_COMPARE
              ? current
              : [...current, id]
        ),
      remove: (id) => setIds((current) => current.filter((existing) => existing !== id)),
      clear: () => setIds([]),
      isSelected: (id) => ids.includes(id),
      isFull: ids.length >= MAX_COMPARE,
      hydrated,
    }),
    [ids, hydrated]
  )

  return <CompareContext.Provider value={value}>{children}</CompareContext.Provider>
}

export function useCompare() {
  const context = useContext(CompareContext)
  if (!context) throw new Error("useCompare must be used within CompareProvider")
  return context
}

/** Whether the compare bar shows. Not on /comparar itself: it would only point back to that page and cover the cards. */
export function useCompareBarVisible(): boolean {
  const { ids } = useCompare()
  const pathname = usePathname()
  return ids.length > 0 && pathname !== "/comparar"
}
