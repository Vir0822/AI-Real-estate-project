import { describe, expect, it } from "vitest"
import { investorProfileSchema } from "@/lib/assistant/investor-profile-schema"

describe("investorProfileSchema", () => {
  it("accepts a complete valid profile", () => {
    const result = investorProfileSchema.safeParse({
      budget: 200_000,
      objective: "renta",
      horizonYears: 5,
      riskTolerance: "bajo",
      preferredCities: ["CDMX", "Puebla"],
    })
    expect(result.success).toBe(true)
  })

  it("accepts a minimal valid profile (no horizon or cities)", () => {
    const result = investorProfileSchema.safeParse({
      budget: 50_000,
      objective: "flipping",
      riskTolerance: "alto",
    })
    expect(result.success).toBe(true)
  })

  it("rejects a negative or zero budget", () => {
    expect(investorProfileSchema.safeParse({ budget: 0, objective: "renta", riskTolerance: "bajo" }).success).toBe(false)
    expect(investorProfileSchema.safeParse({ budget: -10, objective: "renta", riskTolerance: "bajo" }).success).toBe(false)
  })

  it("rejects an objective outside the enum", () => {
    const result = investorProfileSchema.safeParse({ budget: 100_000, objective: "ganar_rapido", riskTolerance: "bajo" })
    expect(result.success).toBe(false)
  })

  it("rejects riskTolerance outside the enum", () => {
    const result = investorProfileSchema.safeParse({ budget: 100_000, objective: "renta", riskTolerance: "extremo" })
    expect(result.success).toBe(false)
  })

  it("rejects more than 10 preferred cities", () => {
    const result = investorProfileSchema.safeParse({
      budget: 100_000,
      objective: "renta",
      riskTolerance: "bajo",
      preferredCities: Array.from({ length: 11 }, (_, i) => `Ciudad ${i}`),
    })
    expect(result.success).toBe(false)
  })

  it("rejects absurdly large budgets", () => {
    const result = investorProfileSchema.safeParse({ budget: 999_999_999_999, objective: "renta", riskTolerance: "bajo" })
    expect(result.success).toBe(false)
  })

  it("rejects when required fields are missing", () => {
    expect(investorProfileSchema.safeParse({ objective: "renta", riskTolerance: "bajo" }).success).toBe(false)
    expect(investorProfileSchema.safeParse({ budget: 100_000, riskTolerance: "bajo" }).success).toBe(false)
    expect(investorProfileSchema.safeParse({ budget: 100_000, objective: "renta" }).success).toBe(false)
  })

  it("rejects a city name too long to be one", () => {
    const profile = { budget: 1_000_000, objective: "renta", riskTolerance: "bajo", preferredCities: ["x".repeat(81)] }
    expect(investorProfileSchema.safeParse(profile).success).toBe(false)
  })
})
