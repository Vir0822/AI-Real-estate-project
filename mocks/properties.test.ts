import { describe, expect, it } from "vitest"
import { z } from "zod"
import { properties } from "@/mocks/properties"

const count = z.number().int().nonnegative()
const text = z.string().trim().min(1)

const listing = z.object({
  id: text,
  title: text,
  description: text,
  price: z.number().positive(),
  currency: z.literal("MXN"),
  city: text,
  neighborhood: text,
  address: text,
  bedrooms: count,
  bathrooms: count,
  parking: count,
  area: z.number().positive(),
  images: z.array(z.url()).min(1),
  yearBuilt: z.number().int().min(1500).max(new Date().getFullYear()),
})

describe("the catalog", () => {
  it("has possible data in every listing", () => {
    const problems = properties.flatMap((property) =>
      (listing.safeParse(property).error?.issues ?? []).map((issue) => `${property.id}: ${issue.path.join(".")} ${issue.message}`)
    )
    expect(problems).toEqual([])
  })

  it("never repeats an id", () => {
    expect(new Set(properties.map(({ id }) => id)).size).toBe(properties.length)
  })
})
