import 'server-only';
import { z } from "zod"
import type { PropertyType } from "@/types/property"

/**
 * Input schemas for the assistant's tools. The arguments come from the model, which a visitor can steer
 * with their messages, so they are untrusted: each tool validates them here instead of casting.
 * An invalid input becomes an error message for the model, never an exception that fails the request.
 */
export const PROPERTY_TYPES = ["casa", "departamento", "terreno", "oficina", "local"] as const satisfies PropertyType[]

const propertyId = z.string().trim().min(1).max(64)
const amount = z.number().finite().nonnegative().max(1_000_000_000)

export const searchPropertiesInput = z.object({
  city: z.string().trim().min(1).max(80).optional(),
  type: z.enum(PROPERTY_TYPES).optional(),
  minPrice: amount.optional(),
  maxPrice: amount.optional(),
  minBedrooms: z.number().finite().nonnegative().max(50).optional(),
})

export const semanticSearchInput = z.object({
  query: z.string().trim().min(1).max(300),
  topK: z.number().finite().optional(),
})

export const propertyIdInput = z.object({ propertyId })

export const compareInput = z.object({ propertyIds: z.array(propertyId).min(2).max(3) })

type ToolInputResult<T> = { ok: true; data: T } | { ok: false; error: string }

/**
 * Validates a tool's raw input. Models sometimes send `null` for an optional field they mean to skip,
 * so null entries are dropped first; anything else that doesn't fit the schema is reported back.
 */
export function parseToolInput<T>(schema: z.ZodType<T>, input: unknown): ToolInputResult<T> {
  const cleaned =
    input !== null && typeof input === "object" && !Array.isArray(input)
      ? Object.fromEntries(Object.entries(input).filter(([, value]) => value !== null))
      : input

  const parsed = schema.safeParse(cleaned)
  if (parsed.success) return { ok: true, data: parsed.data }

  const detail = parsed.error.issues.map((issue) => `${issue.path.join(".") || "input"}: ${issue.message}`).join("; ")
  return { ok: false, error: `Invalid tool input (${detail}).` }
}
