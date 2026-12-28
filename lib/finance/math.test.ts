import { describe, expect, it } from "vitest"
import { average, clamp } from "@/lib/finance/math"

describe("average", () => {
  it("returns the mean of the values", () => {
    expect(average([2, 4, 6])).toBe(4)
  })

  it("returns 0 for an empty list instead of NaN", () => {
    expect(average([])).toBe(0)
  })
})

describe("clamp", () => {
  it("keeps a value inside the range", () => {
    expect(clamp(50, 0, 100)).toBe(50)
    expect(clamp(-5, 0, 100)).toBe(0)
    expect(clamp(150, 0, 100)).toBe(100)
  })
})
