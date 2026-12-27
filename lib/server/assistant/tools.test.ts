import { describe, expect, it } from "vitest"
import type { ToolResultEntry } from "@/lib/assistant/assistant-types"
import { executeTool } from "@/lib/server/assistant/tools"

async function compare(propertyIds: string[]) {
  const collected: ToolResultEntry[] = []
  const output: unknown = JSON.parse(await executeTool("compare_properties", { propertyIds }, collected, new AbortController().signal))
  return { output, collected }
}

describe("compare_properties", () => {
  it("returns the metrics and risk of each property, in the order asked", async () => {
    const { output, collected } = await compare(["16", "1"])
    expect(output).toMatchObject([{ property: { id: "16" }, metrics: {}, risk: {} }, { property: { id: "1" } }])
    expect(collected).toHaveLength(1)
  })

  it("compares each property once when the model repeats an id", async () => {
    expect((await compare(["1", "16", "1"])).output).toHaveLength(2)
  })

  it.each([[["1", "1"]], [["1", "made-up"]], [["1", "16", "made-up"]], [["made-up", "invented"]]])("tells the model when %j can't be compared, and shows no card", async (ids) => {
    const { output, collected } = await compare(ids)
    expect(output).toEqual({ error: expect.any(String) })
    expect(collected).toEqual([])
  })
})

describe("set_investor_profile", () => {
  async function saveProfile(input: unknown) {
    const collected: ToolResultEntry[] = []
    const output: unknown = JSON.parse(await executeTool("set_investor_profile", input, collected, new AbortController().signal))
    return { output, collected }
  }
  const profile = { budget: 3_000_000, objective: "renta", riskTolerance: "bajo" }

  it("saves a valid profile and shows it to the visitor", async () => {
    const { output, collected } = await saveProfile(profile)
    expect(output).toEqual({ saved: true, profile })
    expect(collected).toEqual([{ type: "profile", profile }])
  })

  it("refuses an invalid profile and shows nothing", async () => {
    const { output, collected } = await saveProfile({ ...profile, budget: -1 })
    expect(output).toEqual({ error: expect.any(String) })
    expect(collected).toEqual([])
  })
})
