import { z } from "zod"

/**
 * Investor profile the assistant extracts from the conversation (the `set_investor_profile` tool).
 * Always validated with this schema before use: the AI never passes the profile straight to the client.
 */
export const investorProfileSchema = z.object({
  budget: z.number().positive("Budget must be greater than 0.").max(100_000_000),
  objective: z.enum(["renta", "plusvalia", "flipping"]),
  horizonYears: z.number().positive().max(50).optional(),
  riskTolerance: z.enum(["bajo", "medio", "alto"]),
  preferredCities: z.array(z.string().trim().min(1).max(80)).max(10).optional(),
})

export type InvestorProfile = z.infer<typeof investorProfileSchema>
